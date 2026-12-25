    // =========================================================
    // REHBERLİK: RİSK SKORU & PANO
    // =========================================================
    function computeStudentRiskProfile(stu) {
      const track = inferStudentTrack(stu);
      const todayTr = todayStr(0);
      const todayLog = state.logs.find(l => l.studentId === stu.id && l.date === todayTr);
      const todayQ = todayLog ? sumCounts(todayLog.counts) : 0;

      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const prevWeekLogs = getLogsInRange(13, 7).filter(l => l.studentId === stu.id || l.username === stu.username);

      const weekTotal = weekLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);
      const prevWeekTotal = prevWeekLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);

      let lastLogDaysAgo = 999;
      for (let off = 0; off <= 90; off++) {
        const dStr = todayStr(-off);
        const found = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === dStr);
        const q = found ? sumCounts(found.counts) : 0;
        if (q > 0) {
          lastLogDaysAgo = off;
          break;
        }
      }

      const goal = getStudentDailyTarget(stu);
      const weeklyGoal = goal * 7;
      const reasons = [];
      let score = 0;

      if (lastLogDaysAgo >= 3) {
        score += 40;
        reasons.push(`${lastLogDaysAgo} gündür kayıt yok`);
      } else if (lastLogDaysAgo === 2) {
        score += 22;
        reasons.push("2 gündür kayıt girmedi");
      }

      if (todayQ === 0) {
        score += 15;
        reasons.push("Bugün giriş yapmadı");
      }

      if (weekTotal < weeklyGoal * 0.45) {
        score += 20;
        reasons.push(`Haftalık soru düşük (${weekTotal}/${weeklyGoal})`);
      }

      if (prevWeekTotal > 0 && weekTotal < prevWeekTotal * 0.7) {
        score += 15;
        reasons.push(`Haftalık temposu düştü (${prevWeekTotal}→${weekTotal})`);
      }

      const stat = computeLastNStatsForStudents([stu], 3)[0];
      if (stat.deltaNet !== null && stat.deltaNet <= -2) {
        score += 15;
        reasons.push(`Son deneme neti düştü (${stat.deltaNet.toFixed(2)})`);
      }
      const hwStreak = typeof hwFailStreak === "function" ? hwFailStreak(stu) : { n: 0 };
      if (hwStreak.n >= 2) {
        score += 15;
        reasons.push(`Son ${hwStreak.n} ödevini üst üste yapmadı`);
      }

      return {
        score: Math.min(100, score),
        todayQ,
        weekTotal,
        lastLogDaysAgo,
        reasons
      };
    }

    function renderTeacherGuidanceBoard(studentsList) {
      const panel = document.getElementById("teacherGuidanceCard");
      if (!panel || currentUser?.role !== "teacher") {
        panel?.classList.add("hidden");
        return;
      }
      // Görünürlük sekme sistemi (applyActiveSectionTabs) tarafından yönetilir.
      renderTeacherHelp();
      renderTeacherAssignments();
      if (state.activeTeacherTab === "homework") renderTeacherHomework();

      const todayTr = todayStr(0);
      const missingToday = studentsList.filter(s => {
        const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
        const q = log ? sumCounts(log.counts) : 0;
        return q === 0;
      });

      const chipsEl = document.getElementById("missingTodayQuickChips");
      if (chipsEl) {
        chipsEl.innerHTML = missingToday.length
          ? missingToday.map(s =>
              `<button type="button" class="chip-btn" onclick="openStudentDetailModal('${escapeHtml(s.id)}')">${escapeHtml(s.name)} (${escapeHtml(s.branch)} • ${escapeHtml(inferStudentTrack(s))})</button>`
            ).join("")
          : `<span class="pill pill-green">Harika! Seçili listedeki tüm öğrenciler bugün kayıt girdi.</span>`;
      }

      const errorPatternEl = document.getElementById("examErrorPatternStrip");
      if (errorPatternEl) {
        const stuIds = new Set(studentsList.map(s => s.id));
        const groupExams = state.exams.filter(e => stuIds.has(e.studentId));
        const tagCounts = {};
        groupExams.forEach(e => {
          const t = e.errorTag || "Genel Değerlendirme";
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        });
        const totalEx = groupExams.length || 1;
        errorPatternEl.innerHTML =
          `<strong>🧪 Deneme Hata Etiketi Dağılımı (${groupExams.length} Deneme):</strong> ` +
          Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([tag, cnt]) => `<span class="pill pill-amber" style="margin-left:6px;">${escapeHtml(tag)}: %${Math.round((cnt / totalEx) * 100)} (${cnt})</span>`)
            .join("");
      }

      const profiles = studentsList.map(s => ({
        student: s,
        risk: computeStudentRiskProfile(s),
        stat: computeLastNStatsForStudents([s], 3)[0]
      }));

      const risky = profiles
        .filter(p => p.risk.score >= 25)
        .sort((a, b) => b.risk.score - a.risk.score);

      renderTodayActionStrip(missingToday, risky, studentsList);
      const warnEl = document.getElementById("earlyWarningList");
      if (warnEl) {
        warnEl.innerHTML = risky.length
          ? risky.slice(0, 8).map(p => {
              const badgeCls = p.risk.score >= 55 ? "pill-red" : "pill-amber";
              return `
                <div style="padding:7px 0; border-bottom:1px solid var(--border); cursor:pointer;" onclick="openStudentDetailModal('${escapeHtml(p.student.id)}')">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong>${escapeHtml(p.student.name)} (${escapeHtml(p.student.branch)})</strong>
                    <span class="pill ${badgeCls}">Risk: ${p.risk.score}/100</span>
                  </div>
                  <div style="color:var(--muted); font-size:0.8rem; margin-top:2px;">${escapeHtml(p.risk.reasons.join(" • "))}</div>
                </div>
              `;
            }).join("")
          : emptyStateHtml("🎉", "Kritik uyarı yok", "Seçili kapsamdaki öğrencilerde risk skoru 25'in üzerinde değil.");
      }

      const subLossAgg = {};
      profiles.forEach(p => {
        Object.entries(p.stat.subLoss || {}).forEach(([sub, loss]) => {
          if (!subLossAgg[sub]) subLossAgg[sub] = { sum: 0, count: 0 };
          subLossAgg[sub].sum += loss;
          subLossAgg[sub].count += 1;
        });
      });
      const weakSubs = Object.entries(subLossAgg)
        .map(([sub, obj]) => ({ sub, avgLoss: obj.count ? obj.sum / obj.count : 0 }))
        .filter(x => x.avgLoss > 0)
        .sort((a, b) => b.avgLoss - a.avgLoss)
        .slice(0, 5);

      const weakEl = document.getElementById("weakSubjectSummary");
      if (weakEl) {
        weakEl.innerHTML = weakSubs.length
          ? weakSubs.map(w => `
              <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border);">
                <span><strong>${escapeHtml(w.sub)}</strong></span>
                <span class="pill pill-red">Ort. -${w.avgLoss.toFixed(1)} net kayıp</span>
              </div>
            `).join("")
          : `<div style="color:var(--muted);">Henüz ders bazlı net kaybı verisi oluşmadı.</div>`;
      }

      const coached = studentsList.filter(s => (s.specialNote && s.specialNote.trim()) || (s.actionTask && s.actionTask.trim()) || s.studentFeedback || s.parentNoteToTeacher);
      const coachEl = document.getElementById("activeCoachingList");
      if (coachEl) {
        coachEl.innerHTML = coached.length
          ? coached.slice(0, 8).map(s => {
              const statusPill = s.actionTask
                ? (s.actionCompleted ? `<span class="pill pill-green">Görev Tamam</span>` : `<span class="pill pill-amber">Görev Bekliyor</span>`)
                : `<span class="pill pill-blue">Not Aktif</span>`;
              const fbLine = s.studentFeedback
                ? `<div style="font-size:0.78rem; color:var(--primary); margin-top:2px;">💬 Öğrenci: "${escapeHtml(s.studentFeedback)}"</div>`
                : "";
              const pLine = s.parentNoteToTeacher
                ? `<div style="font-size:0.78rem; color:var(--success); margin-top:2px;">👨‍👩‍👧 Veli: "${escapeHtml(s.parentNoteToTeacher)}"</div>`
                : "";
              return `
                <div style="padding:7px 0; border-bottom:1px solid var(--border); cursor:pointer;" onclick="openStudentDetailModal('${escapeHtml(s.id)}')">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong>${escapeHtml(s.name)} (${escapeHtml(s.branch)})</strong>
                    ${statusPill}
                  </div>
                  <div style="color:var(--muted); font-size:0.8rem; margin-top:2px;">${escapeHtml(s.actionTask || s.specialNote || s.parentNoteToTeacher || "")}</div>
                  ${fbLine}
                  ${pLine}
                </div>
              `;
            }).join("")
          : emptyStateHtml("🧭", "Aktif koçluk notu yok", "Bir öğrencinin adına tıklayıp not veya haftalık görev atayabilirsiniz.");
      }

      const heatEl = document.getElementById("guidanceTopicHeatmap");
      if (heatEl) {
        const agg = {};
        studentsList.forEach(s => {
          computeTopicWeakness(s).forEach(t => {
            const key = t.subject + "||" + normalizeTopicKey(t.topic);
            if (!agg[key]) agg[key] = { subject: t.subject, topic: t.topic, wrong: 0, names: [] };
            agg[key].wrong += t.wrong;
            agg[key].names.push(s.name);
          });
        });
        const sortedTopics = Object.values(agg)
          .sort((a, b) => b.names.length - a.names.length || b.wrong - a.wrong)
          .slice(0, 10);
        heatEl.innerHTML = sortedTopics.length
          ? sortedTopics.map(t =>
              `<span class="pill topic-heat-pill ${t.names.length >= 2 ? "pill-red" : "pill-amber"}" style="padding:5px 10px;" title="${escapeHtml(t.names.join(", "))}">${escapeHtml(t.subject)} • ${escapeHtml(t.topic)} — ${t.names.length} öğrenci, ${t.wrong} soru</span>`
            ).join("")
          : `<span style="color:var(--muted); font-size:0.84rem;">Öğrencilerin tekrar listesine eklediği konular burada ısı haritası olarak görünür.</span>`;
      }
    }

    function copyWeeklyMentorSummary() {
      const studentsList = getVisibleStudents();
      const profiles = studentsList.map(s => ({
        student: s,
        risk: computeStudentRiskProfile(s),
        stat: computeLastNStatsForStudents([s], 3)[0]
      }));
      const riskyNames = profiles.filter(p => p.risk.score >= 25).map(p => `${p.student.name} (${p.risk.score})`);
      const completedTasks = studentsList.filter(s => s.actionTask && s.actionCompleted).map(s => s.name);

      const summary = [
        `📊 Ykp's Takip — Haftalık Rehberlik Özeti (${todayStr(0)} • Kademe: ${state.activeTrackFilter})`,
        `• İncelenen Öğrenci Sayısı: ${studentsList.length}`,
        `• Erken Uyarı / Riskli (${riskyNames.length}): ${riskyNames.length ? riskyNames.join(", ") : "Yok"}`,
        `• Haftalık Koçluk Adımını Tamamlayanlar (${completedTasks.length}): ${completedTasks.length ? completedTasks.join(", ") : "Henüz yok"}`
      ].join("\n");

      copyTextWithFeedback(summary, "Haftalık mentör özeti panoya kopyalandı");
    }

    function copyBatchParentWeeklyDigest() {
      const studentsList = getStudentsForExport();
      if (!studentsList.length) return alert("Özet oluşturulacak öğrenci bulunamadı.");
      const digest = studentsList
        .slice(0, 15)
        .map(s => buildParentSummaryText(s))
        .join("\n----------------------------------------\n");
      copyTextWithFeedback(digest, `${Math.min(15, studentsList.length)} öğrenci için toplu veli haftalık özeti panoya kopyalandı`);
    }

    // =========================================================
    // TELEGRAM / ÖZET KONSOLU
    // =========================================================
    function buildTelegramBotReport(rawCmd = "/eksikler") {
      const cmd = (rawCmd || "/eksikler").trim().toLowerCase();
      const track = state.activeTrackFilter || "ALL";
      const studentsList = state.students.filter(s => track === "ALL" || inferStudentTrack(s) === track);
      const todayTr = todayStr(0);

      if (cmd === "/bugun") {
        const entered = [];
        const missing = [];
        studentsList.forEach(s => {
          const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
          const q = log ? sumCounts(log.counts) : 0;
          if (q > 0) entered.push(`${s.name} (${s.branch}): ${q} soru`);
          else missing.push(`${s.name} (${s.branch} • ${inferStudentTrack(s)})`);
        });
        return [
          `📅 /bugun Raporu (${todayTr} • Kademe: ${track})`,
          `✅ Giriş Yapan (${entered.length}): ${entered.length ? entered.join(", ") : "Kimse girmedi"}`,
          `⏳ Eksik (${missing.length}): ${missing.length ? missing.join(", ") : "Eksik yok"}`
        ].join("\n");
      }

      if (cmd === "/rapor") {
        const weekLogs = getLogsInRange(6, 0);
        const lines = studentsList.map(s => {
          const wQ = weekLogs.filter(l => l.studentId === s.id || l.username === s.username).reduce((sum, l) => sum + sumCounts(l.counts), 0);
          const st = computeLastNStatsForStudents([s], 3)[0];
          const netTxt = st.avgNet !== null ? `Son 3 Ort. Net: ${st.avgNet.toFixed(2)}` : "Deneme yok";
          return `• [${inferStudentTrack(s)}] ${s.name} (${s.branch}): 7G Soru=${wQ} | ${netTxt}`;
        });
        return [`📈 /rapor Haftalık Özet (${todayTr} • Kademe: ${track})`, ...lines].join("\n");
      }

      if (cmd === "/veli_ozeti") {
        const lines = studentsList.map(s => {
          const r = computeStudentRiskProfile(s);
          const st = computeLastNStatsForStudents([s], 3)[0];
          return `• ${s.name} (${s.branch}, ${inferStudentTrack(s)}): 7G Soru=${r.weekTotal}, Son Net=${st.lastNet !== null ? st.lastNet.toFixed(2) : "-"}, Risk=${r.score}/100`;
        });
        return [`👨‍👩‍👧 /veli_ozeti (${todayTr} • Kademe: ${track})`, ...lines].join("\n");
      }

      const missingToday = studentsList.filter(s => {
        const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
        const q = log ? sumCounts(log.counts) : 0;
        return q === 0;
      });
      const risky = studentsList
        .map(s => ({ s, r: computeStudentRiskProfile(s) }))
        .filter(x => x.r.score >= 25)
        .sort((a, b) => b.r.score - a.r.score);

      return [
        `🚨 /eksikler & Erken Uyarı Raporu (${todayTr} • Kademe: ${track})`,
        `⏱️ Bugün Kayıt Girmeyen (${missingToday.length}): ${missingToday.length ? missingToday.map(s => `${s.name} (${s.branch})`).join(", ") : "Yok"}`,
        `⚠️ Risk Skoru ≥25 (${risky.length}): ${risky.length ? risky.map(x => `${x.s.name} [${x.r.score}/100: ${x.r.reasons.join(", ")}]`).join(" | ") : "Yok"}`
      ].join("\n");
    }

    function runTelegramBotCommand(presetCmd = null) {
      const inp = document.getElementById("telegramCmdInput");
      const cmd = presetCmd || inp?.value || "/eksikler";
      if (inp && presetCmd) inp.value = presetCmd;
      const out = buildTelegramBotReport(cmd);
      const consoleEl = document.getElementById("telegramBotConsole");
      if (consoleEl) consoleEl.textContent = out;
      return out;
    }

    function recordTelegramDigestDraft() {
      const text = document.getElementById("telegramBotConsole")?.textContent || buildTelegramBotReport("/eksikler");
      const chatId = state.telegram?.teacherChatId || "Tanımlanmadı";
      state.telegram = state.telegram || { teacherChatId: "", history: [] };
      state.telegram.history = state.telegram.history || [];
      state.telegram.history.unshift({
        id: "tg_" + Date.now(),
        at: nowTrTimestamp(),
        chatId,
        track: state.activeTrackFilter || "ALL",
        preview: text.slice(0, 140)
      });
      state.telegram.history = state.telegram.history.slice(0, 10);
      saveState();
      renderTelegramHistoryBox();
      showNotice(`Telegram gönderim taslağı kaydedildi (Hedef Chat ID: ${chatId}).`);
    }

    function renderTelegramHistoryBox() {
      const box = document.getElementById("telegramDispatchLogBox");
      if (!box) return;
      const hist = state.telegram?.history || [];
      const chatId = state.telegram?.teacherChatId || "Henüz girilmedi";
      if (!hist.length) {
        box.innerHTML = `<strong>Telegram Bildirim Hazırlığı (Chat ID: ${escapeHtml(chatId)}):</strong> Henüz kayıtlı gönderim taslağı yok.`;
        return;
      }
      box.innerHTML =
        `<strong>Telegram Bildirim Hazırlığı (Chat ID: ${escapeHtml(chatId)}):</strong> ` +
        hist.slice(0, 3).map(h => `<div style="margin-top:4px; font-size:0.82rem;">• <strong>${escapeHtml(h.at)}</strong> [${escapeHtml(h.track)}]: ${escapeHtml(h.preview)}...</div>`).join("");
    }

    function copyTelegramBotOutput() {
      const txt = document.getElementById("telegramBotConsole")?.textContent || "";
      if (!txt) return;
      copyTextWithFeedback(txt, "Bot çıktısı panoya kopyalandı");
    }

    // =========================================================
    // ANA ÇİZİM & BAŞLATMA
    // =========================================================
    function renderDashboard() {
      if (!currentUser) return;
      try { uiEnhanceTablists(); } catch (_) {}
      try { ensureQuickSearchButton(); } catch (_) {}
      try { presenceTick(false); if (currentUser.role === "teacher" && !state._presLoaded) { state._presLoaded = true; loadPresence(); } } catch (_) {}
      renderPersonalMilestonesStrip();
      renderStudentExamCountdownBanner();
      renderNextExamStrips();
      applyActiveSectionTabs();
      try { renderHeaderTg(); } catch (e) { console.error("tg", e); }
      if (currentUser.role === "teacher" && state.activeTeacherTab === "dagilim") { try { renderDagilim(); } catch (e) { console.error("dagilim", e); } }
      try { renderBadgeBoxes(); } catch (e) { console.error("badges", e); }
      try { renderPhase4Student(); } catch (e) { console.error("p4", e); }
      try { renderAttendanceViews(); } catch (e) { console.error("att", e); }
      try { renderTargetBoxes(); } catch (e) { console.error("targets", e); }
      try { renderMorningBrief(); renderEngagementBoxes(); } catch (e) { console.error("brief", e); }

      if (currentUser.role === "parent") {
        applyParentTab();
        renderParentDashboard();
        const ppb = document.getElementById("parentPercentileBox");
        if (ppb) ppb.innerHTML = percentileCardHtml(getLinkedStudentForParent(), true);
        return;
      }

      const studentsList = getVisibleStudents();
      if (currentUser.role === "teacher") {
        renderSuperAdminLists();
        renderTeacherGuidanceBoard(studentsList);
        if (currentUser.superAdmin) { try { renderSchoolDashboard(); renderTeacherActivity(); } catch (e) { console.error("p3", e); } }
      } else if (currentUser.role === "student") {
        updateStudentStats();
      }
      renderMainChart(studentsList);
      renderRankingAndBreakdown(studentsList);
      renderExamsSection(studentsList);
    }

    // Pencereler: Esc tuşu veya arka plana tıklama ile kapatma
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!document.getElementById("credentialsModal")?.classList.contains("hidden")) return closeCredentialsModal();
      if (!document.getElementById("studentDetailModal")?.classList.contains("hidden")) closeStudentDetailModal();
      else if (!document.getElementById("top3Modal")?.classList.contains("hidden")) closeTop3Modal();
      else if (!document.getElementById("studentLoginNoteModal")?.classList.contains("hidden")) closeStudentLoginNoteModal(true);
    });
    document.getElementById("studentDetailModal")?.addEventListener("click", (e) => {
      if (e.target.id === "studentDetailModal") closeStudentDetailModal();
    });
    document.getElementById("top3Modal")?.addEventListener("click", (e) => {
      if (e.target.id === "top3Modal") closeTop3Modal();
    });

    // =========================================================
    // 🧭 ADRES ÇUBUĞU YÖNLENDİRİCİSİ (#/ogretmen/odev/kontrol …) — Geri tuşu & yer imleri
    // =========================================================
    const RT = {
      teacher: { pre: "ogretmen", tabs: { guidance: "rehberlik", homework: "odev", entry: "giris", reports: "rapor", analytics: "analiz", admin: "ayarlar", comm: "iletisim", att: "yoklama", dagilim: "dagilim" } },
      student: { pre: "ogrenci", tabs: { stu_entry: "giris", stu_coach: "hedef", stu_homework: "odev", stu_analytics: "grafik", stu_exams: "deneme", stu_comm: "iletisim" } },
      parent: { pre: "veli", tabs: { ozet: "ozet", odev: "odev", mesaj: "mesaj" } }
    };
    const RT_HW = { kontrol: "kontrol", give: "ver", books: "kitaplar", test: "test", curr: "mufredat", pool: "havuz", students: "ogrenciler", check: "kontrol-liste", track: "takip" };
    const _rtInitHash = location.hash;
    let _rtBusy = false;
    const rtInv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
    function routeHash() {
      if (!currentUser) return "";
      const r = RT[currentUser.role]; if (!r) return "";
      const parts = [r.pre];
      if (currentUser.role === "parent") parts.push(r.tabs[state.activeParentTab || "ozet"] || "ozet");
      else if (currentUser.role === "student") parts.push(r.tabs[state.activeStudentTab || "stu_entry"] || "giris");
      else {
        if (document.getElementById("kbOv")) { parts.push("pano", kb.kind === "help" ? "sorular" : "odev"); return "#/" + parts.join("/"); }
        const t = state.activeTeacherTab || "guidance"; parts.push(r.tabs[t] || "rehberlik");
        if (t === "homework") parts.push(RT_HW[state.hwSubTab || "kontrol"] || "kontrol");
      }
      return "#/" + parts.join("/");
    }
    function syncHash(push = true) {
      if (_rtBusy || !currentUser) return;
      const h = routeHash(); if (!h || location.hash === h) return;
      try { history[push ? "pushState" : "replaceState"](null, "", location.pathname + location.search + h); } catch (_) {}
      document.title = "Ykp's Takip • " + h.slice(2).split("/").slice(1).join(" › ");
    }
    function routeValid(hash) { const p = String(hash || "").replace(/^#\/?/, "").split("/"); return currentUser && RT[currentUser.role] && p[0] === RT[currentUser.role].pre; }
    function applyRoute(hash) {
      if (!routeValid(hash)) return false;
      const p = String(hash).replace(/^#\/?/, "").split("/").map(decodeURIComponent);
      const r = RT[currentUser.role];
      _rtBusy = true;
      try {
        if (currentUser.role === "parent") { const k = rtInv(r.tabs)[p[1]]; if (k && k !== state.activeParentTab) _rt.switchParentTab(k); }
        else if (currentUser.role === "student") { const k = rtInv(r.tabs)[p[1]]; if (k && k !== state.activeStudentTab) _rt.switchSectionTab(k); }
        else {
          if (p[1] === "pano") { const kind = p[2] === "sorular" ? "help" : "hw"; if (!document.getElementById("kbOv") || kb.kind !== kind) _rt.kbOpen(kind); return true; }
          if (document.getElementById("kbOv")) _rt.kbClose();
          const k = rtInv(r.tabs)[p[1]];
          if (k && k !== state.activeTeacherTab) _rt.switchSectionTab(k);
          if (k === "homework" && p[2]) { const sk = rtInv(RT_HW)[p[2]]; if (sk && sk !== (state.hwSubTab || "kontrol")) _rt.switchHwSubTab(sk); }
        }
      } catch (e) { console.error("route", e); }
      finally { _rtBusy = false; }
      return true;
    }
    const _rt = { switchSectionTab, switchHwSubTab, switchParentTab, kbOpen, kbClose, afterLogin, logout };
    switchSectionTab = function (...a) { const r = _rt.switchSectionTab.apply(this, a); syncHash(); return r; };
    switchHwSubTab = function (...a) { const r = _rt.switchHwSubTab.apply(this, a); syncHash(); return r; };
    switchParentTab = function (...a) { const r = _rt.switchParentTab.apply(this, a); syncHash(); return r; };
    kbOpen = function (...a) { const wasOpen = !!document.getElementById("kbOv"); const r = _rt.kbOpen.apply(this, a); syncHash(!wasOpen); return r; };
    kbClose = function (...a) { const r = _rt.kbClose.apply(this, a); syncHash(); return r; };
    afterLogin = async function (...a) {
      const r = await _rt.afterLogin.apply(this, a);
      const want = location.hash || _rtInitHash;
      if (!(want && applyRoute(want))) syncHash(false); else syncHash(false);
      return r;
    };
    logout = async function (...a) {
      const r = await _rt.logout.apply(this, a);
      if (!currentUser) try { history.replaceState(null, "", location.pathname + location.search); document.title = "Ykp's Takip"; } catch (_) {}
      return r;
    };
    window.addEventListener("popstate", () => { if (currentUser && !applyRoute(location.hash)) syncHash(false); });

    initSupabaseClient();
    try { navigator.storage?.persist?.(); } catch (_) { /* desteklenmiyor */ }
    registerServiceWorker();
    renderInstallHint();
    renderNetStatus();
    (async () => {
      // Yeni giriş ekranı: kayıtlı oturum kendiliğinden açılmaz; kullanıcı rol kartına dokununca açılır.
      try { setupPasswordEyes(); resetLoginScreen(); } catch (err) { console.error(err); }
      const resumed = false;
      if (navigator.onLine === false && supaClient) updateDbBadge(false, "Supabase: Çevrimdışı");
      if (!resumed && navigator.onLine !== false) detectAuthAvailability();
    })();
    setInterval(() => {
      if (currentUser?.role === "student") {
        renderStudentExamCountdownBanner();
      } else if (currentUser?.role === "parent") {
        const stu = getLinkedStudentForParent();
        if (stu) {
          const track = inferStudentTrack(stu);
          const targetDate = state.examDates?.[track] || "";
          const parts = getLiveCountdownPartsTr(targetDate);
          const cdStrip = document.getElementById("parentCountdownStrip");
          if (cdStrip && targetDate && parts && !parts.isPast) {
            const diffDays = diffDaysFromTodayTr(targetDate);
            cdStrip.innerHTML = `
              <div>
                <div class="exam-countdown-title">⏳ SINAVA KALAN SÜRE • ${escapeHtml(track)} GERİ SAYIM</div>
                <div class="exam-countdown-main">${escapeHtml(formatTurkishLongDate(targetDate))}</div>
                <div class="exam-countdown-sub">Öğrencinizin sınav hazırlık sürecini düzenli takip ediyorsunuz.</div>
              </div>
              <div class="exam-countdown-clock-row">
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.days}</div><div class="exam-clock-lbl">Gün</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.hours}</div><div class="exam-clock-lbl">Saat</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.minutes}</div><div class="exam-clock-lbl">Dakika</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.seconds}</div><div class="exam-clock-lbl">Saniye</div></div>
              </div>
              <div class="exam-countdown-pill">
                <div class="exam-countdown-days">${diffDays > 0 ? diffDays : (diffDays === 0 ? "BUGÜN" : Math.abs(diffDays))}</div>
                <div class="exam-countdown-days-lbl">${diffDays > 0 ? "GÜN KALDI" : (diffDays === 0 ? "SINAV GÜNÜ" : "GÜN GEÇTİ")}</div>
              </div>
            `;
          }
        }
      }
    }, 1000);