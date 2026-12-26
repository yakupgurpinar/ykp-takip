    // =========================================================
    // BİLDİRİM & GİRİŞ / ÇIKIŞ
    // =========================================================
    let noticeTimer = null;
    function hideNotice() {
      document.getElementById("liveNotice")?.classList.add("hidden");
    }
    function showNotice(msg) {
      const box = document.getElementById("liveNotice");
      if (!box) return;
      box.innerHTML = `<div style="flex:1;"><strong>✓ Bilgi:</strong> ${escapeHtml(msg)}</div><button type="button" class="toast-close" onclick="hideNotice()" aria-label="Kapat">×</button>`;
      box.classList.remove("hidden");
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(hideNotice, 6000);
    }

    function switchLoginTab(mode) {
      const btns = document.querySelectorAll("#loginSection .tab-btn");
      btns[0].classList.toggle("active", mode === "student");
      btns[1].classList.toggle("active", mode === "parent");
      btns[2].classList.toggle("active", mode === "teacher");
      btns.forEach(b => b.setAttribute("aria-selected", b.classList.contains("active") ? "true" : "false"));
      document.getElementById("studentLoginForm").classList.toggle("hidden", mode !== "student");
      document.getElementById("parentLoginForm").classList.toggle("hidden", mode !== "parent");
      document.getElementById("teacherLoginForm").classList.toggle("hidden", mode !== "teacher");
      const box = document.getElementById("lgFormBox");
      if (box) {
        box.classList.remove("hidden");
        box.dataset.role = mode;
        document.querySelector("#loginSection .login-tabs")?.classList.add("lg-picked");
        const t = document.getElementById("lgFormTitle");
        if (t) t.textContent = { student: "🚀 Öğrenci girişi", parent: "👨‍👩‍👧 Veli girişi", teacher: "🎓 Öğretmen girişi" }[mode] || "";
      }
    }

    /* ===== v2.0 · Yeni giriş ekranı: rol kartı → form; kayıtlı oturumla tek dokunuşta giriş ===== */
    function rememberedForRole(role) {
      const last = typeof readRememberedLogin === "function" ? (readRememberedLogin() || (state.lastSecureLogin ? { ...state.lastSecureLogin, mode: "cloud" } : null)) : null;
      return last && last.role === role ? last : null;
    }
    async function pickLoginRole(role) {
      try { localStorage.setItem("ykp_last_role", role); } catch (_) {}
      const last = rememberedForRole(role);
      if (last) {
        const card = document.querySelector(`#loginSection .role-tab.role-${role === "student" ? "stu" : role === "parent" ? "par" : "tch"}`);
        card?.classList.add("lg-busy");
        let ok = false;
        try { ok = await resumeSecureSession(); } catch (err) { console.error(err); }
        card?.classList.remove("lg-busy");
        if (ok) return;
        renderLoginSaved();
        showNotice("Kayıtlı oturum sona ermiş; lütfen şifrenle giriş yap.");
      }
      switchLoginTab(role);
      const uid = { student: "stuUsername", parent: "parStudentNo", teacher: "tchUsername" }[role];
      const pid = { student: "stuPassword", parent: "parPassword", teacher: "tchPassword" }[role];
      const u = document.getElementById(uid);
      const prevUser = (readRememberedLogin() || {}).role === role ? readRememberedLogin().username : "";
      if (u && !u.value && prevUser) u.value = prevUser;
      setTimeout(() => { (u && !u.value ? u : document.getElementById(pid))?.focus(); document.getElementById("lgFormBox")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 60);
    }
    function renderLoginSaved() {
      ["student", "parent", "teacher"].forEach(role => {
        const card = document.querySelector(`#loginSection .role-tab.role-${role === "student" ? "stu" : role === "parent" ? "par" : "tch"}`);
        if (!card) return;
        const has = !!rememberedForRole(role);
        card.classList.toggle("lg-has-saved", has);
        card.querySelector(".lg-saved")?.classList.toggle("hidden", !has);
        const go = card.querySelector(".lg-go");
        if (go) go.textContent = has ? "Dokun ve gir →" : "Giriş Yap →";
      });
    }
    function resetLoginScreen() {
      document.getElementById("lgFormBox")?.classList.add("hidden");
      document.querySelector("#loginSection .login-tabs")?.classList.remove("lg-picked");
      document.querySelectorAll("#loginSection .role-tab").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      ["stuPassword", "parPassword", "tchPassword"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
      renderLoginSaved();
      try {
        const slug = typeof currentSchoolSlug === "function" ? currentSchoolSlug() : "";
        const el = document.getElementById("lgSchool");
        if (el) { el.textContent = slug && slug !== "ykp" ? "🏫 Kurum: " + slug : ""; el.classList.toggle("hidden", !slug || slug === "ykp"); }
      } catch (_) {}
    }
    function setupPasswordEyes() {
      ["stuPassword", "parPassword", "tchPassword"].forEach(id => {
        const inp = document.getElementById(id);
        if (!inp || inp.parentElement.classList.contains("lg-pw")) return;
        const w = document.createElement("div"); w.className = "lg-pw";
        inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
        const b = document.createElement("button"); b.type = "button"; b.className = "lg-eye"; b.setAttribute("aria-label", "Şifreyi göster"); b.textContent = "👁";
        b.onclick = () => { const show = inp.type === "password"; inp.type = show ? "text" : "password"; b.setAttribute("aria-label", show ? "Şifreyi gizle" : "Şifreyi göster"); b.classList.toggle("on", show); inp.focus(); };
        w.appendChild(b);
      });
    }

    async function loginStudent() {
      const key = document.getElementById("stuUsername").value.trim().toLowerCase();
      const p = document.getElementById("stuPassword").value;
      if (!key || !p) return alert("Lütfen öğrenci numaranızı ve şifrenizi girin.");
      let stu = null;
      try {
        setLoginBusy(true);
        if (await useSecureAuth()) {
          const prof = await authLogin("student", key, p);
          stu = state.students.find(s => s.username === prof.username);
        } else {
          stu = state.students.find(s =>
            (s.username.toLowerCase() === key || String(s.studentNo).toLowerCase() === key) &&
            s.password === p
          );
        }
      } catch (err) {
        return alert(err.message);
      } finally {
        setLoginBusy(false);
      }
      if (!stu) return alert("Öğrenci numarası veya şifre hatalı.");
      state.activeStudentTab = "stu_entry";
      currentUser = {
        role: "student",
        ...stu,
        track: inferStudentTrack(stu),
        fieldType: inferStudentFieldType(stu)
      };
      await afterLogin(authState.active);

      const freshStu = state.students.find(s => s.id === stu.id) || stu;
      if ((freshStu.specialNote && freshStu.specialNote.trim()) || (freshStu.actionTask && freshStu.actionTask.trim())) {
        openStudentLoginNoteModal(freshStu);
      } else {
        checkAndShowTop3Modal(freshStu.id);
      }
      maybeShowDailyEntryPrompt(freshStu);
    }

    async function loginParent() {
      state.activeParentTab = "ozet";
      const stuNoKey = document.getElementById("parStudentNo").value.trim().toLowerCase();
      const p = document.getElementById("parPassword").value;
      if (!stuNoKey || !p) return alert("Lütfen öğrenci numarasını ve şifresini girin.");

      let stu = null;
      try {
        setLoginBusy(true);
        if (await useSecureAuth()) {
          const prof = await authLogin("student", stuNoKey, p);
          stu = state.students.find(s => s.username === prof.username);
        } else {
          stu = state.students.find(s =>
            String(s.studentNo || "").trim().toLowerCase() === stuNoKey &&
            s.password === p
          );
        }
      } catch (err) {
        return alert(err.message);
      } finally {
        setLoginBusy(false);
      }
      if (!stu) return alert("Öğrenci numarası veya şifre hatalı.");

      currentUser = {
        role: "parent",
        linkedStudentId: stu.id,
        linkedStudentNo: stu.studentNo,
        name: `${stu.name} Velisi`,
        branch: stu.branch,
        track: inferStudentTrack(stu),
        fieldType: inferStudentFieldType(stu)
      };
      await afterLogin(authState.active);
    }

    async function loginTeacher() {
      const u = document.getElementById("tchUsername").value.trim().toLowerCase();
      const p = document.getElementById("tchPassword").value;
      if (!u || !p) return alert("Lütfen kullanıcı adı ve şifrenizi girin.");
      let tch = null;
      try {
        setLoginBusy(true);
        if (await useSecureAuth()) {
          const prof = await authLogin("teacher", u, p);
          tch = state.teachers.find(t => t.username === prof.username);
        } else {
          tch = state.teachers.find(t => t.username.toLowerCase() === u && t.password === p);
        }
      } catch (err) {
        return alert(err.message);
      } finally {
        setLoginBusy(false);
      }
      if (!tch) return alert("Öğretmen/Süper Admin hesabı bulunamadı veya şifre hatalı.");
      currentUser = { role: "teacher", ...tch };
      if (!state.openLastTab || !state.activeTeacherTab) state.activeTeacherTab = "dagilim";
      await afterLogin(authState.active);
    }

    async function logout() {
      try { clearInterval(window._logCutT); if (typeof focusTimerInterval !== "undefined" && focusTimerInterval) { clearInterval(focusTimerInterval); focusTimerInterval = null; } } catch (_) {}
      try { document.body.removeAttribute("data-skin"); document.body.classList.toggle("dark-theme", state.theme === "dark"); } catch (_) {}
      document.getElementById("asTeacherBar")?.remove(); document.body.classList.remove("as-teacher");
      if (document.getElementById("dailyEntryModal") && !document.getElementById("dailyEntryModal").classList.contains("hidden")) closeDailyEntryPrompt();
      if (loadOutbox().length && !await uiConfirm("Bu cihazda henüz buluta gönderilmemiş kayıtlar var. Çıkış yaparsanız bu kayıtlar kaybolur. Yine de çıkılsın mı?")) return;
      saveOutbox([]);
      forgetLogin();
      endSecureSession();
      pauseFocusCountdown();
      hideChartTooltip();
      currentUser = null;
      closeStudentDetailModal();
      closeStudentLoginNoteModal(false);
      closeTop3Modal();
      renderStudentExamCountdownBanner();
      document.getElementById("appSection").classList.add("hidden");
      document.getElementById("loginSection").classList.remove("hidden");
      try { resetLoginScreen(); } catch (_) {}
      document.getElementById("userBadge").classList.add("hidden");
      document.getElementById("headerTgBtn")?.classList.add("hidden");
      document.getElementById("headerPwBtn")?.classList.add("hidden");
      document.body.classList.remove("logged-in"); closeProfileMenu();
      ["profileBtn", "quickSearchBtn"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
      document.getElementById("liveNotice")?.classList.add("hidden");
      ["stuPassword", "parPassword", "tchPassword"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
    }

    // =========================================================
    // VELİ PANELİ
    // =========================================================
    function getLinkedStudentForParent() {
      if (!currentUser || currentUser.role !== "parent") return null;
      return state.students.find(s => s.id === currentUser.linkedStudentId || String(s.studentNo) === String(currentUser.linkedStudentNo)) || null;
    }

    function applyParentQuickNote(target, text) {
      if (target === "student") {
        const inp = document.getElementById("parentNoteToStudentInput");
        if (inp) inp.value = text;
      } else {
        const inp = document.getElementById("parentNoteToTeacherInput");
        if (inp) inp.value = text;
      }
    }

    async function saveParentNote(target) {
      const stu = getLinkedStudentForParent();
      if (!stu) return alert("Bağlı öğrenci kaydı bulunamadı.");

      const inputId = target === "student" ? "parentNoteToStudentInput" : "parentNoteToTeacherInput";
      const text = (document.getElementById(inputId)?.value || "").trim();
      if (!text) {
        return alert(target === "student" ? "Lütfen öğrencinize yazmak istediğiniz notu girin." : "Lütfen öğretmeninize yazmak istediğiniz notu girin.");
      }

      const ts = nowTrTimestamp();
      stu.parentNotesHistory = stu.parentNotesHistory || [];
      stu.parentNotesHistory.unshift({
        id: "pn_" + Date.now(),
        date: ts,
        target,
        text
      });
      stu.parentNotesHistory = stu.parentNotesHistory.slice(0, 20);

      if (target === "student") {
        stu.parentNoteToStudent = text;
        stu.parentNoteToStudentAt = ts;
        stu.parentNoteReadAt = "";
        stu.parentNoteReaction = "";
        document.getElementById("parentNoteToStudentInput").value = "";
      } else {
        stu.parentNoteToTeacher = text;
        stu.parentNoteToTeacherAt = ts;
        document.getElementById("parentNoteToTeacherInput").value = "";
      }

      saveState();
      await upsertCoachingToCloud(stu, ["parentNotes"]);
      renderParentDashboard();
      showNotice(target === "student" ? `${stu.name} öğrencisine notunuz iletildi.` : `${stu.name} öğrencisinin öğretmenine notunuz iletildi.`);
    }

    function renderParentDashboard() {
      const wrap = document.getElementById("parentDashboardSection");
      if (!wrap || currentUser?.role !== "parent") {
        wrap?.classList.add("hidden");
        return;
      }
      wrap.classList.remove("hidden");

      const stu = getLinkedStudentForParent();
      if (!stu) {
        showNotice("Bağlı öğrenci bilgisi bulunamadı. Lütfen tekrar giriş yapın.");
        return;
      }

      const track = inferStudentTrack(stu);
      const fieldType = inferStudentFieldType(stu);
      const dailyGoal = getStudentDailyTarget(stu);
      const todayTr = todayStr(0);

      const todayLog = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === todayTr);
      const todayQ = todayLog ? sumCounts(todayLog.counts) : 0;

      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const weekQ = weekLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);

      const monthLogs = getLogsInRange(29, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const monthQ = monthLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);

      const streak = computeStudentStreak(stu.id);
      const stat = computeLastNStatsForStudents([stu], 3)[0];
      const reward = getRewardSymbolsForStudent(stu.id);
      const mentorObj = state.teachers.find(t => t.username === stu.mentorUsername);

      const heroEl = document.getElementById("parentHeroBanner");
      if (heroEl) {
        heroEl.innerHTML = `
          <div>
            <div class="parent-hero-kicker">👨‍👩‍👧 VELİ İZLEME &amp; İLETİŞİM PANELİ</div>
            <div class="parent-hero-name">${escapeHtml(stu.name)} ${reward.symbolsHtml}</div>
            <div class="parent-hero-sub">
              <strong>${escapeHtml(track)}${track === "YKS" ? " • " + escapeHtml(fieldType) : ""}</strong> • Şube: <strong>${escapeHtml(stu.branch)}</strong> • Öğrenci No: <strong>${escapeHtml(stu.studentNo || "-")}</strong> • Mentör: <strong>${escapeHtml(mentorObj?.name || stu.mentorUsername || "-")}</strong>
            </div>
          </div>
          <img class="hero-mascot hero-mascot-veli" src="img/mascot-veli-s.webp" srcset="img/mascot-veli-s.webp 1x, img/mascot-veli.webp 2x" decoding="async" alt="Veli" />
          <div class="parent-observer-chip">
            <div><span class="pill pill-blue">👁️ İzleyici Modu</span></div>
            <div style="margin-top:4px;">Veriler salt-okunur izlenir; öğrencinize ve öğretmeninize not yazabilirsiniz.</div>
          </div>
        `;
      }

      document.getElementById("parentStatsGrid").innerHTML = `
        <div class="stat-box hero"><small>Bu Hafta Çözülen (Son 7 Gün)</small><div class="stat-num">${weekQ} <span class="stat-of">/ ${dailyGoal * 7} hedef</span></div></div>
        <div class="stat-box"><small>Bugün Çözülen</small><div class="stat-num">${todayQ}</div></div>
        <div class="stat-box"><small>Son 30 Gün Soru</small><div class="stat-num">${monthQ}</div></div>
        <div class="stat-box"><small>Günlük Seri</small><div class="stat-num">${streak} gün</div></div>
        <div class="stat-box"><small>Son Deneme Net</small><div class="stat-num">${stat.lastNet !== null ? stat.lastNet.toFixed(2) : "-"}</div></div>
        <div class="stat-box"><small>Son ${Math.max(1, parseInt(document.getElementById("lastNExamsInput")?.value, 10) || 3)} Deneme Ort.</small><div class="stat-num">${stat.avgNet !== null ? stat.avgNet.toFixed(2) : "-"}</div></div>
      `;

      const pct = Math.min(100, Math.round((todayQ / dailyGoal) * 100));
      document.getElementById("parentDailyGoalTitle").textContent = `Bugünkü ${track} Soru Hedefi: ${todayQ} / ${dailyGoal} Soru`;
      document.getElementById("parentDailyGoalBadge").textContent = `%${pct}`;
      document.getElementById("parentDailyGoalBar").style.width = `${pct}%`;

      const targetGapEl = document.getElementById("parentTargetNetBanner");
      if (targetGapEl) {
        if (Number(stu.targetNet) > 0) {
          const diff = stat.lastNet !== null ? (stat.lastNet - Number(stu.targetNet)).toFixed(2) : null;
          targetGapEl.innerHTML = `🎯 <strong>Hedef:</strong> ${escapeHtml(stu.targetGoalLabel || track)} (${Number(stu.targetNet)} Net)` +
            (diff !== null ? ` • <strong>Son Deneme Farkı:</strong> ${Number(diff) >= 0 ? "+" + diff : diff} Net` : "");
        } else {
          targetGapEl.innerHTML = `📌 <strong>Günlük Hedef:</strong> ${dailyGoal} soru • <strong>Bugün Kitap:</strong> ${todayLog?.bookPages ? `${todayLog.bookPages} sf (${todayLog.bookTitle || "Kitap"})` : "Henüz girilmedi"}`;
        }
      }

      const cdStrip = document.getElementById("parentCountdownStrip");
      if (cdStrip) {
        const targetDate = state.examDates?.[track] || "";
        const diffDays = diffDaysFromTodayTr(targetDate);
        if (targetDate && diffDays !== null) {
          cdStrip.innerHTML = `
            <div>
              <div class="exam-countdown-title">🗓️ ${escapeHtml(track)} SINAV GERİ SAYIMI</div>
              <div class="exam-countdown-main">${escapeHtml(formatTurkishLongDate(targetDate))}</div>
              <div class="exam-countdown-sub">Öğrencinizin sınav hazırlık sürecini düzenli takip ediyorsunuz.</div>
            </div>
            <div class="exam-countdown-pill">
              <div class="exam-countdown-days">${diffDays > 0 ? diffDays : (diffDays === 0 ? "BUGÜN" : Math.abs(diffDays))}</div>
              <div class="exam-countdown-days-lbl">${diffDays > 0 ? "GÜN KALDI" : (diffDays === 0 ? "SINAV GÜNÜ" : "GÜN GEÇTİ")}</div>
            </div>
          `;
        } else {
          cdStrip.innerHTML = `
            <div>
              <div class="exam-countdown-title">🗓️ ${escapeHtml(track)} SINAV TAKVİMİ</div>
              <div class="exam-countdown-main">Sınav Tarihi Bekleniyor</div>
              <div class="exam-countdown-sub">Sınav tarihi tanımlandığında geri sayım burada görünür.</div>
            </div>
            <div class="exam-countdown-pill">
              <div class="exam-countdown-days">—</div>
              <div class="exam-countdown-days-lbl">TAKİPTE</div>
            </div>
          `;
        }
      }

      const sPrev = document.getElementById("parentSentToStudentPreview");
      if (sPrev) {
        sPrev.innerHTML = stu.parentNoteToStudent
          ? `<div><strong>Son Not (${escapeHtml(stu.parentNoteToStudentAt || todayTr)}):</strong></div><div style="margin-top:4px;">${escapeHtml(stu.parentNoteToStudent)}</div>
             <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
               ${stu.parentNoteReadAt ? `<span class="pill pill-green">Okundu ✓ ${escapeHtml(stu.parentNoteReadAt)}</span>` : `<span class="pill pill-amber">Henüz okunmadı</span>`}
               ${stu.parentNoteReaction ? `<span class="pill pill-blue">Tepkisi: ${escapeHtml(stu.parentNoteReaction)}</span>` : ""}
             </div>`
          : `Henüz öğrenciye gönderilmiş not yok.`;
      }
      const tPrev = document.getElementById("parentSentToTeacherPreview");
      if (tPrev) {
        tPrev.innerHTML = stu.parentNoteToTeacher
          ? `<div><strong>Son Not (${escapeHtml(stu.parentNoteToTeacherAt || todayTr)}):</strong></div><div style="margin-top:4px;">${escapeHtml(stu.parentNoteToTeacher)}</div>`
          : `Henüz öğretmene gönderilmiş not yok.`;
      }

      const histBox = document.getElementById("parentNotesHistoryBox");
      if (histBox) {
        const list = stu.parentNotesHistory || [];
        histBox.innerHTML = list.length
          ? list.slice(0, 8).map(item => `
              <div class="parent-note-item">
                <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                  <span class="pill ${item.target === "student" ? "pill-blue" : "pill-green"}">${item.target === "student" ? "💙 Öğrencime" : "🩺 Öğretmenime"}</span>
                  <small style="color:var(--muted);">${escapeHtml(item.date)}</small>
                </div>
                <div style="margin-top:6px;">${escapeHtml(item.text)}</div>
              </div>
            `).join("")
          : `<small style="color:var(--muted);">Henüz gönderilmiş not kaydı bulunmuyor.</small>`;
      }

      const pDays = Math.max(7, parseInt(document.getElementById("parentPeriodSelect")?.value, 10) || 7);
      const series = computeDailySeriesForStudent(stu, pDays);
      document.getElementById("parentChartTitle").textContent = `📈 ${stu.name} — ${pDays} günlük soru`;
      document.getElementById("parentChartContainer").innerHTML =
        buildChartRhythmBarHtml(series, `${stu.name} (${track})`) +
        buildVerticalColumnChartHtml(series, dailyGoal, true);

      const bdDate = document.getElementById("parentBreakdownDate")?.value || todayStr(-1);
      if (document.getElementById("parentBreakdownDate") && !document.getElementById("parentBreakdownDate").value) {
        document.getElementById("parentBreakdownDate").value = bdDate;
      }
      const dayLog = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === bdDate);
      const subList = getDailySubjectsForTrack(track);
      const bdBox = document.getElementById("parentDailyBreakdownBox");
      if (bdBox) {
        const counts = dayLog?.counts || {};
        const daySum = subList.reduce((acc, s) => acc + (Number(counts[s]) || 0), 0);
        bdBox.innerHTML = `
          <div class="info-box" style="margin-top:10px;">
            <strong>${escapeHtml(bdDate)} Tarihli Özet:</strong> Toplam <strong>${daySum}</strong> soru • Kitap: <strong>${escapeHtml(dayLog?.bookTitle || "-")}</strong> (${Number(dayLog?.bookPages) || 0} sayfa)
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>${subList.map(s => `<th>${escapeHtml(SUBJECT_SHORT[s] || s)}</th>`).join("")}<th>Toplam</th></tr>
              </thead>
              <tbody>
                <tr>${subList.map(s => `<td>${Number(counts[s]) || 0}</td>`).join("")}<td><strong>${daySum}</strong></td></tr>
              </tbody>
            </table>
          </div>
        `;
      }

      renderParentWeeklySummary(stu);
      renderParentHeatmap(stu, bdDate);
      renderParentSubjectBars(stu);
      renderParentTaskAction(stu);

      const stuExams = state.exams
        .filter(e => e.studentId === stu.id || e.username === stu.username)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      renderParentNetTrend(stu, stuExams);
      const pExamsBox = document.getElementById("parentExamsBox");
      if (pExamsBox) {
        pExamsBox.innerHTML = stuExams.length
          ? `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>Tarih</th><th>Deneme Adı</th><th>Tür</th><th>D / Y</th><th>Net</th><th>Tahmini Puan</th><th>Kurum Sırası</th></tr>
                </thead>
                <tbody>
                  ${stuExams.map(ex => `
                    <tr>
                      <td>${escapeHtml(ex.date)}</td>
                      <td><strong>${escapeHtml(ex.name)}</strong></td>
                      <td><span class="pill ${isYksFam(ex.track) ? "pill-purple" : "pill-blue"}">${escapeHtml(ex.examType || ex.track || "LGS")}</span></td>
                      <td>${ex.correct}D / ${ex.wrong}Y</td>
                      <td><strong>${Number(ex.net).toFixed(2)}</strong></td>
                      <td>${Number(ex.score).toFixed(2)}</td>
                      <td>${escapeHtml(ex.institutionRank || "-")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `
          : emptyStateHtml("📝", "Henüz kayıtlı deneme sınavı bulunmuyor");
      }

      const pCoachBox = document.getElementById("parentCoachingReadonlyBox");
      if (pCoachBox) {
        const revList = stu.mistakeReviews || [];
        const weakTop = computeTopicWeakness(stu).slice(0, 3);
        const weakHtml = weakTop.length
          ? `<div class="info-box" style="margin-top:8px;"><strong>🎯 Çocuğunuzun şu an en çok zorlandığı konular</strong>
              <div style="font-size:0.8rem; color:var(--muted); margin-top:2px;">Akşam sohbetinde "Bu hafta ${escapeHtml(weakTop[0].topic)} nasıl gidiyor?" diye sormanız yeterli; çözmesini beklemeden ilgilenmeniz motive eder.</div>
              ${topicWeaknessListHtml(weakTop, { limit: 3 })}</div>`
          : "";
        renderWeeklyPlan(stu, "parentWeeklyPlanBox", "par", false);
        renderParentHomeworkCheck(stu); renderParentKonuGrid(stu);
        const pAsg = (state.assignments || []).filter(a => a.track === inferStudentTrack(stu) && (!a.branch || a.branch === stu.branch));
        const pSubs = pAsg.map(a => submissionOf(a, stu.username)).filter(Boolean);
        const asgLine = pAsg.length
          ? `<div class="info-box" style="margin-top:8px;"><strong>📚 Ödevler:</strong> ${pSubs.length}/${pAsg.length} teslim edildi${pSubs.length ? ` • ortalama ${(pSubs.reduce((x, y) => x + Number(y.net), 0) / pSubs.length).toFixed(2)} net` : ""}${pAsg.length > pSubs.length ? ` • bekleyen: ${pAsg.filter(a => !submissionOf(a, stu.username)).map(a => escapeHtml(a.title)).slice(0, 3).join(", ")}` : ""}</div>`
          : "";
        pCoachBox.innerHTML = homeworkSummaryHtml(stu) + asgLine + weakHtml + `
          <div class="info-box">
            <div><strong>Öğretmen Notu (${escapeHtml(stu.noteAuthor || "Mentör")} • ${escapeHtml(stu.noteUpdatedAt || "-")}):</strong> ${escapeHtml(stu.specialNote || "Henüz özel not girilmedi.")}</div>
            <div style="margin-top:6px;"><strong>Haftalık Koçluk Adımı:</strong> ${escapeHtml(stu.actionTask || "Tanımlı görev yok")} ${stu.actionTask ? `<span class="pill ${stu.actionCompleted ? "pill-green" : "pill-amber"}">${stu.actionCompleted ? "Tamamlandı" : "Devam Ediyor"}</span>` : ""}</div>
            <div style="margin-top:6px;"><strong>Haftalık Alışkanlık Sözü:</strong> ${escapeHtml(stu.habitContract || "-")} (${(stu.habitDays || []).filter(Boolean).length}/7 gün işaretli)</div>
          </div>
          <div style="font-size:0.86rem;">
            <strong>Yanlış Tekrar Listesi (${revList.length} kayıt):</strong>
            ${revList.length
              ? `<ul style="margin:6px 0 0; padding-left:18px;">${revList.map(m => `<li><strong>${escapeHtml(m.subject)}</strong> (${escapeHtml(m.reason || "Tekrar")}): ${escapeHtml(m.topic)} — 1G:${m.d1 ? "✓" : "○"} • 7G:${m.d7 ? "✓" : "○"} • 21G:${m.d21 ? "✓" : "○"}</li>`).join("")}</ul>`
              : ` <span style="color:var(--muted);">Kayıt bulunmuyor.</span>`}
          </div>
        `;
      }
    }

    // =========================================================
    // VELİ PANELİ: HAFTALIK ÖZET, TRAFİK IŞIKLARI, TAKVİM,
    // DERS DAĞILIMI, NET TRENDİ & GÖREV KARTI
    // =========================================================

    /** Boş durum kutusu (ikon + başlık + açıklama + isteğe bağlı aksiyon) */
    function emptyStateHtml(icon, title, text = "", actionHtml = "") {
      return `<div class="empty-state"><div class="es-ico es-owl-wrap"><img class="es-owl" src="img/owl-motivasyon.webp?v=8" alt="" onerror="this.remove()" /><span class="es-badge">${siFor(icon) || icon}</span></div><strong>${escapeHtml(title)}</strong>${text ? `<p>${escapeHtml(text)}</p>` : ""}${actionHtml}</div>`;
    }

    /** Öğrencinin son 7 gününe ait özet metrikler */
    function computeParentWeekInsights(stu) {
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const weeklyGoal = goal * 7;
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      let activeDays = 0, weekQ = 0, metDays = 0;
      for (let i = 0; i < 7; i++) {
        const d = todayStr(-i);
        const q = sumCounts(state.logs.find(l => mine(l) && l.date === d)?.counts);
        weekQ += q;
        if (q > 0) activeDays++;
        if (q >= goal) metDays++;
      }
      const prevWeekQ = getLogsInRange(13, 7).filter(mine).reduce((a, l) => a + sumCounts(l.counts), 0);
      const weekPages = getLogsInRange(6, 0).filter(mine).reduce((a, l) => a + (Number(l.bookPages) || 0), 0);
      const stat = computeLastNStatsForStudents([stu], 3)[0];
      return {
        track, goal, weeklyGoal, activeDays, weekQ, metDays, prevWeekQ, weekPages, stat,
        pct: Math.round((weekQ / weeklyGoal) * 100),
        firstName: String(stu.name || "Öğrenci").split(" ")[0]
      };
    }

    /** Haftalık özet cümleleri (ekranda ve paylaşımda ortak kullanılır) */
    function buildParentWeeklyLines(stu) {
      const w = computeParentWeekInsights(stu);
      const lines = [];
      lines.push({
        cls: w.activeDays >= 6 ? "good" : (w.activeDays >= 4 ? "warn" : "bad"),
        ico: w.activeDays >= 6 ? "✅" : (w.activeDays >= 4 ? "🟡" : "⚠️"),
        text: `${w.firstName} bu hafta 7 günün ${w.activeDays} gününde soru çözdü; günlük hedefi (${w.goal} soru) ${w.metDays} gün tutturdu.`
      });
      lines.push({
        cls: w.pct >= 90 ? "good" : (w.pct >= 60 ? "warn" : "bad"),
        ico: "🧮",
        text: `Toplam ${w.weekQ} soru çözdü; bu, haftalık hedefin (${w.weeklyGoal}) %${w.pct}'i.`
      });
      if (w.prevWeekQ > 0) {
        const d = w.weekQ - w.prevWeekQ;
        lines.push({
          cls: d >= 0 ? "good" : "warn",
          ico: d >= 0 ? "📈" : "📉",
          text: d >= 0
            ? `Geçen haftaya göre +${d} soru daha fazla çözdü (${w.prevWeekQ} → ${w.weekQ}).`
            : `Geçen haftaya göre ${Math.abs(d)} soru daha az çözdü (${w.prevWeekQ} → ${w.weekQ}).`
        });
      }
      const st = w.stat;
      if (st.deltaNet !== null) {
        lines.push({
          cls: st.deltaNet >= 0 ? "good" : "bad",
          ico: st.deltaNet >= 0 ? "🎯" : "🔻",
          text: st.deltaNet >= 0
            ? `Son denemede netini ${st.deltaNet.toFixed(2)} artırdı (son net: ${st.lastNet.toFixed(2)}).`
            : `Son denemede neti ${Math.abs(st.deltaNet).toFixed(2)} düştü (son net: ${st.lastNet.toFixed(2)}).`
        });
      } else if (st.lastNet !== null) {
        lines.push({ cls: "info", ico: "📝", text: `Son deneme neti: ${st.lastNet.toFixed(2)}.` });
      }
      const target = Number(stu.targetNet) || 0;
      if (target > 0 && st.lastNet !== null) {
        const gap = Number((target - st.lastNet).toFixed(2));
        lines.push({
          cls: gap <= 0 ? "good" : "info",
          ico: "🏁",
          text: gap <= 0
            ? `Hedef netin (${target}) ${Math.abs(gap)} net üzerinde.`
            : `${stu.targetGoalLabel ? stu.targetGoalLabel + " hedefi için " : ""}hedef nete (${target}) ${gap} net kaldı.`
        });
      }
      if (st.weakestSubject && st.weakestSubject.loss > 0) {
        lines.push({ cls: "warn", ico: "👀", text: `Dikkat: ${st.weakestSubject.key} dersinde denemelerde ortalama ${st.weakestSubject.loss.toFixed(1)} net kaybı var.` });
      }
      if (w.weekPages > 0) {
        lines.push({ cls: "info", ico: "📚", text: `Bu hafta ${w.weekPages} sayfa kitap okudu.` });
      }
      return { lines, w };
    }

    function renderParentWeeklySummary(stu) {
      const box = document.getElementById("parentWeeklySummaryBox");
      const lightsBox = document.getElementById("parentTrafficLights");
      if (!box || !lightsBox) return;
      const { lines, w } = buildParentWeeklyLines(stu);
      box.innerHTML = lines.map(l => `<div class="ws-line ${l.cls}"><span class="ws-ico">${l.ico}</span><span>${escapeHtml(l.text)}</span></div>`).join("");

      const st = w.stat;
      const regular = w.activeDays >= 6 ? "green" : (w.activeDays >= 4 ? "amber" : "red");
      const tempo = w.pct >= 90 ? "green" : (w.pct >= 60 ? "amber" : "red");
      let examColor = "gray", examText = "Henüz yeterli deneme yok";
      if (st.deltaNet !== null) {
        examColor = st.deltaNet >= 0 ? "green" : (st.deltaNet > -2 ? "amber" : "red");
        examText = st.deltaNet >= 0 ? `Yükselişte (+${st.deltaNet.toFixed(2)} net)` : `Düşüşte (${st.deltaNet.toFixed(2)} net)`;
      } else if (st.lastNet !== null) {
        examColor = "gray";
        examText = `Tek deneme: ${st.lastNet.toFixed(2)} net`;
      }
      const label = { green: "İyi", amber: "Takipte", red: "Destek gerekli", gray: "Veri yok" };
      const item = (color, title, sub) => `
        <div class="tl-item" title="${label[color]}">
          <span class="tl-dot ${color}" aria-label="${label[color]}">${{ green: "✓", amber: "!", red: "✕", gray: "–" }[color]}</span>
          <div><strong>${escapeHtml(title)} — ${label[color]}</strong><small>${escapeHtml(sub)}</small></div>
        </div>`;
      lightsBox.innerHTML =
        item(regular, "Düzenlilik", `${w.activeDays}/7 gün çalıştı`) +
        item(tempo, "Soru Temposu", `Haftalık hedefin %${w.pct}'i`) +
        item(examColor, "Deneme Gidişatı", examText);
    }

    function buildParentWeeklyShareText(stu) {
      const { lines, w } = buildParentWeeklyLines(stu);
      return [
        `📊 ${stu.name} — Haftalık Özet (${todayStr(-6)} / ${todayStr(0)})`,
        ...lines.map(l => `${l.ico} ${l.text}`),
        stu.actionTask ? `🧭 Öğretmen görevi: ${stu.actionTask} (${stu.actionCompleted ? "Tamamlandı" : "Devam ediyor"})` : "",
        `— Ykp's Takip (${w.track})`
      ].filter(Boolean).join("\n");
    }

    function shareParentWeeklySummary(mode = "copy") {
      const stu = getLinkedStudentForParent();
      if (!stu) return;
      const text = buildParentWeeklyShareText(stu);
      if (mode === "whatsapp") {
        window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
        return;
      }
      copyTextWithFeedback(text, "Haftalık özet panoya kopyalandı");
    }

    function selectParentDay(dateStr) {
      const inp = document.getElementById("parentBreakdownDate");
      if (!inp) return;
      inp.value = dateStr;
      renderParentDashboard();
      document.getElementById("parentBreakdownCard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /** Son 8 haftanın takvim ısı haritası (Pzt–Paz satırları) */
    function renderParentHeatmap(stu, selectedDate) {
      const box = document.getElementById("parentHeatmapBox");
      if (!box) return;
      const goal = getStudentDailyTarget(stu);
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      const todayIso = todayStr(0);
      const [ty, tm, td] = todayIso.split("-").map(Number);
      const todayIdx = (new Date(Date.UTC(ty, tm - 1, td)).getUTCDay() + 6) % 7; // Pzt = 0
      const weeks = 8;
      const startOffset = todayIdx + (weeks - 1) * 7;
      const monthNames = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

      let cells = "";
      let total = 0, active = 0, met = 0, curStreak = 0, bestStreak = 0;
      for (let w = 0; w < weeks; w++) {
        const firstOff = startOffset - w * 7;
        const firstDate = todayStr(-firstOff);
        const prevFirst = w > 0 ? todayStr(-(firstOff + 7)) : "";
        const showMonth = w === 0 || firstDate.slice(5, 7) !== prevFirst.slice(5, 7);
        cells += `<span class="hm-month">${showMonth ? monthNames[Number(firstDate.slice(5, 7)) - 1] : ""}</span>`;
        for (let dIdx = 0; dIdx < 7; dIdx++) {
          const off = firstOff - dIdx;
          if (off < 0) {
            cells += `<span class="hm-cell future" aria-hidden="true"></span>`;
            continue;
          }
          const ds = todayStr(-off);
          const q = sumCounts(state.logs.find(l => mine(l) && l.date === ds)?.counts);
          total += q;
          if (q > 0) { active++; curStreak++; bestStreak = Math.max(bestStreak, curStreak); } else if (off !== 0) { curStreak = 0; }
          if (q >= goal) met++;
          const r = q / goal;
          const lvl = q === 0 ? "" : (r < 0.5 ? "l1" : (r < 1 ? "l2" : (r < 1.25 ? "l3" : "l4")));
          const tip = `${formatTurkishLongDate(ds)}: ${q} soru`;
          cells += `<button type="button" class="hm-cell ${lvl} ${ds === todayIso ? "today" : ""} ${ds === selectedDate ? "selected" : ""}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}" onclick="selectParentDay('${ds}')"></button>`;
        }
      }

      box.innerHTML = `
        <div class="heatmap-wrap">
          <div class="heatmap-days">${HABIT_DAY_LABELS.map(d => `<span>${d}</span>`).join("")}</div>
          <div class="heatmap-grid">${cells}</div>
        </div>
        <div class="heatmap-legend">
          <span>Az</span>
          <span class="hm-cell"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span class="hm-cell l3"></span><span class="hm-cell l4"></span>
          <span>Çok</span>
          <span style="margin-left:8px;">• En koyu yeşil = hedefin %125'i ve üstü (günlük hedef: ${goal})</span>
        </div>
        <div class="heatmap-stats">
          <span>Aktif gün: <strong>${active}</strong></span>
          <span>Hedefi tutturduğu gün: <strong>${met}</strong></span>
          <span>En uzun seri: <strong>${bestStreak} gün</strong></span>
          <span>Toplam: <strong>${total}</strong> soru</span>
        </div>
      `;
    }

    /** Son 7 günün ders bazlı yatay çubukları */
    function renderParentSubjectBars(stu) {
      const box = document.getElementById("parentSubjectBarsBox");
      if (!box) return;
      const track = inferStudentTrack(stu);
      const subs = getDailySubjectsForTrack(track);
      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const totals = subs.map(sub => ({ sub, n: weekLogs.reduce((a, l) => a + (Number(l.counts?.[sub]) || 0), 0) }));
      const sum = totals.reduce((a, b) => a + b.n, 0);
      if (!sum) {
        box.innerHTML = emptyStateHtml("📭", "Son 7 günde soru kaydı yok", "Öğrenciniz kayıt girdikçe ders dağılımı burada görünecek.");
        return;
      }
      const max = Math.max(...totals.map(t => t.n), 1);
      const low = [...totals].sort((a, b) => a.n - b.n)[0];
      box.innerHTML = [...totals].sort((a, b) => b.n - a.n).map(t => `
        <div class="subj-row">
          <span class="subj-name" title="${escapeHtml(t.sub)}">${escapeHtml(t.sub)}</span>
          <div class="subj-track"><div class="subj-fill ${t.sub === low.sub ? "low" : ""}" style="width:${Math.max(t.n ? 3 : 0, Math.round((t.n / max) * 100))}%;"></div></div>
          <span class="subj-val">${t.n} • %${Math.round((t.n / sum) * 100)}</span>
        </div>
      `).join("") + `
        <div class="ws-line warn" style="margin-top:10px;">
          <span class="ws-ico">⚠️</span>
          <span>Bu hafta en az çalışılan ders: <strong>${escapeHtml(low.sub)}</strong> (${low.n} soru). Bu derse biraz daha zaman ayırması dengeyi iyileştirir.</span>
        </div>`;
    }

    /** Bir öğrencinin denemelerini grafik için hazırlar (YKS'de TYT öncelikli) */
    function prepareNetTrendList(stu, stuExams) {
      const track = inferStudentTrack(stu);
      let list = [...stuExams].sort((a, b) => String(a.date).localeCompare(String(b.date)));
      let typeLabel = track;
      if (isYksFam(track)) {
        const tyt = list.filter(e => (e.examType || "TYT") === "TYT");
        const ayt = list.filter(e => e.examType === "AYT");
        if (tyt.length || ayt.length) {
          list = tyt.length ? tyt : ayt;
          typeLabel = tyt.length ? "TYT" : "AYT";
        } else {
          typeLabel = list[list.length - 1]?.examType || track; // ör. sınıf atlamadan önceki LGS denemeleri
        }
      }
      return { list: list.slice(-12), typeLabel, track };
    }

    /** Aynı denemeye (ad + tarih + tür) giren öğrencilerin ortalama neti */
    function getExamCohortAvgNet(ex) {
      const same = state.exams.filter(e => e.name === ex.name && e.date === ex.date && (e.examType || "LGS") === (ex.examType || "LGS"));
      if (same.length < 2) return null;
      return Number((same.reduce((a, e) => a + (Number(e.net) || 0), 0) / same.length).toFixed(2));
    }

    const trendArrow = d => d > 0 ? "▲" : (d < 0 ? "▼" : "■");

    /**
     * Deneme net trendi: çizgi grafik + hedef net + (öğretmende) sınıf ortalaması + ders eğilimleri.
     * opts: { idSuffix, compare }
     */
    function buildNetTrendHtml(stu, stuExams, opts = {}) {
      if (!stuExams.length) {
        return emptyStateHtml("📝", "Henüz deneme sonucu yok", "Deneme sonucu girildiğinde net gelişimi burada çizgi grafikle görünecek.");
      }
      const sfx = opts.idSuffix || "p";
      const { list, typeLabel, track } = prepareNetTrendList(stu, stuExams);
      const target = Number(stu.targetNet) || 0;
      const showTarget = target > 0 && typeLabel !== "AYT";
      const nets = list.map(e => Number(e.net) || 0);
      const cohort = opts.compare ? list.map(getExamCohortAvgNet) : list.map(() => null);
      const cohortVals = cohort.filter(v => v !== null);

      let minY = Math.min(...nets, ...cohortVals, showTarget ? target : Infinity);
      let maxY = Math.max(...nets, ...cohortVals, showTarget ? target : -Infinity);
      const pad = Math.max(3, (maxY - minY) * 0.15);
      minY = Math.max(0, Math.floor(minY - pad));
      maxY = Math.ceil(maxY + pad);

      const W = 1000, H = 300, L = 46, R = 150, T = 30, B = 40;
      const x = i => list.length === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (list.length - 1);
      const y = v => T + (1 - (v - minY) / ((maxY - minY) || 1)) * (H - T - B);

      let grid = "";
      for (let k = 0; k <= 4; k++) {
        const v = minY + (maxY - minY) * k / 4;
        grid += `<line x1="${L}" y1="${y(v).toFixed(1)}" x2="${W - R}" y2="${y(v).toFixed(1)}" style="stroke:var(--border);" stroke-width="1"/>
                 <text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" style="fill:var(--muted);">${Math.round(v)}</text>`;
      }
      const pts = list.map((e, i) => `${x(i).toFixed(1)},${y(nets[i]).toFixed(1)}`);
      const area = `M${x(0).toFixed(1)},${y(minY).toFixed(1)} L${pts.join(" L")} L${x(list.length - 1).toFixed(1)},${y(minY).toFixed(1)} Z`;

      // Sınıf ortalaması (yalnızca öğretmen görünümü)
      let cohortSvg = "";
      if (cohortVals.length) {
        const cPts = cohort.map((v, i) => v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean);
        cohortSvg = `<polyline points="${cPts.join(" ")}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 5"/>` +
          cohort.map((v, i) => v === null ? "" : `<rect x="${(x(i) - 4).toFixed(1)}" y="${(y(v) - 4).toFixed(1)}" width="8" height="8" fill="#94a3b8"><title>Sınıf ortalaması: ${v}</title></rect>`).join("");
      }

      const dots = list.map((e, i) => {
        const v = nets[i];
        const prev = i > 0 ? nets[i - 1] : null;
        const d = prev === null ? 0 : v - prev;
        const color = prev === null ? "#2563eb" : (d >= 0 ? "#16a34a" : "#dc2626");
        const arrow = prev === null ? "" : (d >= 0 ? "▲ " : "▼ ");
        const tip = escapeHtml(`<strong>${escapeHtml(e.name)}</strong><br/>${escapeHtml(e.date)} • <strong>${v.toFixed(2)} net</strong>` +
          (prev !== null ? `<br/>Önceki denemeye göre: ${d >= 0 ? "+" : ""}${d.toFixed(2)}` : "") +
          (cohort[i] !== null ? `<br/>Sınıf ortalaması: ${cohort[i]}` : "") +
          (e.institutionRank ? `<br/>Kurum sırası: ${escapeHtml(e.institutionRank)}` : ""));
        return `<g class="net-pt" data-tip="${tip}" onclick="showTipForElement(this, this.dataset.tip)" onmouseenter="showChartTooltip(event, this.dataset.tip)" onmousemove="moveChartTooltip(event)" onmouseleave="if (!isTouchScreen()) hideChartTooltip()" style="cursor:pointer;">
          <circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="16" fill="transparent"/>
          <circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="6" fill="${color}" stroke="#fff" stroke-width="2"/>
          <text x="${x(i).toFixed(1)}" y="${(y(v) - 12).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--text);">${arrow}${v.toFixed(1)}</text>
          <text x="${x(i).toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="11" style="fill:var(--muted);">${escapeHtml(formatShortDate(e.date))}</text>
        </g>`;
      }).join("");

      let targetSvg = "";
      const last = nets[nets.length - 1];
      if (showTarget) {
        const ty2 = y(target).toFixed(1);
        targetSvg = `<line x1="${L}" y1="${ty2}" x2="${W - R}" y2="${ty2}" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 5"/>
          <text x="${L + 6}" y="${(Number(ty2) - 7).toFixed(1)}" font-size="12" font-weight="700" fill="#d97706">Hedef: ${target} net</text>`;
        const xl = x(list.length - 1);
        const gap = Number((target - last).toFixed(2));
        if (Math.abs(gap) > 0.01) {
          targetSvg += `<line x1="${(xl + 14).toFixed(1)}" y1="${y(last).toFixed(1)}" x2="${(xl + 14).toFixed(1)}" y2="${ty2}" stroke="${gap > 0 ? "#f59e0b" : "#16a34a"}" stroke-width="2" marker-end="url(#netArrow${sfx})"/>
            <text x="${(xl + 20).toFixed(1)}" y="${((y(last) + Number(ty2)) / 2 + 4).toFixed(1)}" font-size="13" font-weight="800" fill="${gap > 0 ? "#d97706" : "#16a34a"}">${gap > 0 ? gap + " net kaldı" : "+" + Math.abs(gap) + " üstünde"}</text>`;
        }
      }

      const st = computeLastNStatsForStudents([stu], 3)[0];
      return `
        <div class="net-trend-wrap">
          <svg class="net-trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(typeLabel)} deneme net trendi">
            <defs>
              <linearGradient id="netAreaGrad${sfx}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#3b82f6" stop-opacity="0.28"/>
                <stop offset="1" stop-color="#3b82f6" stop-opacity="0"/>
              </linearGradient>
              <marker id="netArrow${sfx}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#f59e0b"/>
              </marker>
            </defs>
            ${grid}
            <path d="${area}" fill="url(#netAreaGrad${sfx})"/>
            ${cohortSvg}
            <polyline points="${pts.join(" ")}" fill="none" stroke="#2563eb" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
            ${targetSvg}
            ${dots}
          </svg>
          <div class="vchart-legend" style="margin-top:4px;">
            <span><span class="legend-line" style="background:#2563eb;"></span>${escapeHtml(stu.name.split(" ")[0])}'in neti</span>
            ${showTarget ? `<span><span class="legend-dash" style="border-top-color:#f59e0b;"></span>Hedef net</span>` : ""}
            ${cohortVals.length ? `<span><span class="legend-dash" style="border-top-color:#94a3b8;"></span>Aynı denemenin sınıf ortalaması</span>` : ""}
            <span>▲ yükseliş • ▼ düşüş (önceki denemeye göre)</span>
          </div>
        </div>
        <div class="net-trend-meta">
          <span class="pill pill-blue">${escapeHtml(typeLabel)} • ${list.length} deneme</span>
          <span class="pill pill-blue">Son net: ${last.toFixed(2)}</span>
          ${st.deltaNet !== null ? `<span class="pill ${st.deltaNet >= 0 ? "pill-green" : "pill-red"}">${trendArrow(st.deltaNet)} ΔNet: ${st.deltaNet >= 0 ? "+" : ""}${st.deltaNet.toFixed(2)}</span>` : ""}
          ${st.avgNet !== null ? `<span class="pill pill-purple">Son 3 ort.: ${st.avgNet.toFixed(2)}</span>` : ""}
          ${isYksFam(track) ? `<span class="pill pill-amber">Grafikte ${escapeHtml(typeLabel)} denemeleri gösteriliyor</span>` : ""}
        </div>
        ${buildSubjectSparklinesHtml(stu, list, typeLabel)}
      `;
    }

    /** Ders bazlı küçük eğilim çizgileri (son 5 deneme) */
    function buildSubjectSparklinesHtml(stu, list, typeLabel) {
      const track = inferStudentTrack(stu);
      const examType = isYksFam(track) ? (typeLabel === "AYT" ? "AYT" : "TYT") : "LGS";
      const subDefs = getExamSubjectsForConfig(track, examType, inferStudentFieldType(stu));
      const recent = list.slice(-5);
      if (!recent.length) return "";
      const cards = subDefs.map(sd => {
        const vals = recent.map(e => e.subjects?.[sd.key]?.net).filter(v => typeof v === "number" && !Number.isNaN(v));
        if (!vals.length) return "";
        const lastV = vals[vals.length - 1];
        const d = vals.length > 1 ? Number((lastV - vals[vals.length - 2]).toFixed(2)) : null;
        const w = 110, h = 34, p = 4;
        const minV = Math.min(...vals, 0), maxV = Math.max(...vals, sd.max * 0.5, 1);
        const sx = i => vals.length === 1 ? w / 2 : p + i * (w - 2 * p) / (vals.length - 1);
        const sy = v => h - p - ((v - minV) / ((maxV - minV) || 1)) * (h - 2 * p);
        const color = d === null ? "#3b82f6" : (d >= 0 ? "#16a34a" : "#dc2626");
        const line = vals.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
        const pctOfMax = Math.round((lastV / sd.max) * 100);
        return `
          <div class="spark-card" title="${escapeHtml(sd.key)}: son ${vals.length} deneme">
            <div class="spark-head"><span>${escapeHtml(SUBJECT_SHORT[sd.key] || sd.key)}</span><small>/${sd.max}</small></div>
            <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
              <polyline points="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
              <circle cx="${sx(vals.length - 1).toFixed(1)}" cy="${sy(lastV).toFixed(1)}" r="3" fill="${color}"/>
            </svg>
            <div class="spark-foot">
              <strong>${lastV.toFixed(1)}</strong>
              ${d === null ? `<span class="muted">tek deneme</span>` : `<span style="color:${color}; font-weight:700;">${trendArrow(d)} ${d >= 0 ? "+" : ""}${d.toFixed(1)}</span>`}
            </div>
            <div class="spark-bar"><div style="width:${Math.min(100, Math.max(0, pctOfMax))}%;"></div></div>
          </div>`;
      }).join("");
      if (!cards.trim()) return "";
      return `
        <h4 style="margin:16px 0 8px;">Ders Ders Net Eğilimi <small class="muted" style="font-weight:500;">(son ${recent.length} deneme • çubuk: dersin soru sayısına oranla son net)</small></h4>
        <div class="spark-grid">${cards}</div>`;
    }

    function renderParentNetTrend(stu, stuExams) {
      const box = document.getElementById("parentNetTrendBox");
      if (!box) return;
      box.innerHTML = buildNetTrendHtml(stu, stuExams, { idSuffix: "Parent", compare: false });
    }

    /** Öğretmen görevine göre veliye somut destek önerisi */
    function getParentSupportTip(task) {
      const t = String(task || "").toLocaleLowerCase("tr-TR");
      if (t.includes("paragraf")) return "Akşam paragraf çözerken süre tutmasına yardım edebilir, bitince en çok hangi soruda zorlandığını sorabilirsiniz.";
      if (t.includes("yanlış") || t.includes("analiz")) return "Yanlış defterini birlikte açıp bu hafta kaç soruyu yeniden çözdüğünü sorabilirsiniz; suçlamadan, merakla.";
      if (t.includes("deneme")) return "Deneme gününde sessiz bir ortam ve gerçek sınav süresi sağlayın; sonuçtan çok yaptığı analize ilgi gösterin.";
      if (t.includes("kitap") || t.includes("okuma")) return "Akşamları 15 dakikalık ortak okuma saati belirleyebilirsiniz.";
      if (t.includes("%") || t.includes("hedef") || t.includes("gün")) return "Her akşam kısa bir “bugün nasıl geçti?” sohbeti ve küçük bir takdir, düzeni korumasına çok yardımcı olur.";
      return "Çalışma saatlerinde telefonsuz ve sessiz bir ortam sağlamak ve emeğini düzenli takdir etmek en etkili desteklerdir.";
    }

    function renderParentTaskAction(stu) {
      const box = document.getElementById("parentTaskActionBox");
      if (!box) return;
      const w = computeParentWeekInsights(stu);
      const habitCount = (stu.habitDays || []).filter(Boolean).length;
      let taskHtml;
      if (stu.actionTask && stu.actionTask.trim()) {
        const dd = diffDaysFromTodayTr(stu.actionDueDate);
        const dueTxt = dd === null ? "" : (dd > 0 ? `${dd} gün kaldı` : (dd === 0 ? "Kontrol günü bugün" : `Kontrol tarihi ${Math.abs(dd)} gün geçti`));
        taskHtml = `
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
            <small class="muted">Görev • ${escapeHtml(stu.noteAuthor || "Mentör öğretmen")}</small>
            <span class="pill ${stu.actionCompleted ? "pill-green" : "pill-amber"}">${stu.actionCompleted ? "Tamamlandı ✓" : "Devam ediyor"}</span>
          </div>
          <div style="font-size:1.02rem; font-weight:700; margin:6px 0 4px;">${escapeHtml(stu.actionTask)}</div>
          ${stu.actionDueDate ? `<small class="muted">Kontrol tarihi: ${escapeHtml(stu.actionDueDate)}${dueTxt ? " • " + escapeHtml(dueTxt) : ""}</small>` : ""}`;
      } else {
        taskHtml = `<div style="font-weight:700;">Bu hafta tanımlı bir öğretmen görevi yok.</div><small class="muted">Öğretmen görev atadığında burada ilerlemesiyle birlikte görünür.</small>`;
      }
      box.innerHTML = `
        <div class="task-action">
          <div class="task-box">
            ${taskHtml}
            <div style="margin-top:12px; font-size:0.84rem;">
              <div style="display:flex; justify-content:space-between;"><span>Günlük hedefi tutturduğu gün (son 7)</span><strong>${w.metDays}/7</strong></div>
              <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round(w.metDays / 7 * 100)}%;"></div></div>
              <div style="display:flex; justify-content:space-between; margin-top:8px;"><span>Alışkanlık sözünü işaretlediği gün</span><strong>${habitCount}/7</strong></div>
              <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round(habitCount / 7 * 100)}%;"></div></div>
              ${stu.habitContract ? `<small class="muted">Söz: ${escapeHtml(stu.habitContract)}</small>` : ""}
            </div>
          </div>
          <div class="tip-box">
            <strong>💡 Size düşen</strong>
            <p style="margin:6px 0 0; font-size:0.9rem;">${escapeHtml(getParentSupportTip(stu.actionTask))}</p>
          </div>
        </div>`;
    }

    /** Öğrenci: velinin notuna tepki (💙 👍 🙏 💪) */
    function reactToParentNote(emoji) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.parentNoteReaction = emoji;
      stu.parentNoteReactionAt = nowTrTimestamp();
      stu.parentNoteReadAt = stu.parentNoteReadAt || nowTrTimestamp();
      saveState();
      upsertCoachingToCloud(stu, ["parentReaction"]);
      loadStudentTodayForm();
      showNotice(`Tepkin (${emoji}) velinize iletildi.`);
    }
