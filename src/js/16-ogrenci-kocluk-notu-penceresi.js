    // =========================================================
    // ÖĞRENCİ: KOÇLUK NOTU PENCERESİ
    // =========================================================
    function openStudentLoginNoteModal(stu) {
      document.getElementById("loginNoteMeta").textContent =
        `Gönderen: ${stu.noteAuthor || "Öğretmen"} • Tarih: ${stu.noteUpdatedAt || todayStr(0)}`;
      document.getElementById("loginNoteBody").textContent = stu.specialNote || "Öğretmeniniz size haftalık bir koçluk hedefi tanımladı.";
      const actBox = document.getElementById("loginActionBox");
      if (stu.actionTask && stu.actionTask.trim()) {
        actBox.classList.remove("hidden");
        const statusTxt = stu.actionCompleted ? ` [Tamamlandı${stu.actionCompletedAt ? " • " + stu.actionCompletedAt : ""}]` : " [Devam Ediyor]";
        actBox.innerHTML = `<strong>🎯 Haftalık Koçluk Adımı${escapeHtml(statusTxt)}:</strong> ${escapeHtml(stu.actionTask)}${stu.actionDueDate ? ` (Hedef Tarih: ${escapeHtml(stu.actionDueDate)})` : ""}`;
      } else {
        actBox.classList.add("hidden");
      }
      const fbInp = document.getElementById("modalStudentFeedbackInput");
      if (fbInp) fbInp.value = stu.studentFeedback || "";
      document.getElementById("studentLoginNoteModal").classList.remove("hidden");
    }

    async function markStudentActionCompleted(closeAfter = false, inlineFeedback = null) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const modalFb = document.getElementById("modalStudentFeedbackInput")?.value.trim();
      const resolvedFb = inlineFeedback !== null ? inlineFeedback : modalFb;
      if (resolvedFb) stu.studentFeedback = resolvedFb;
      stu.noteReadAt = stu.noteReadAt || nowTrTimestamp();
      stu.actionCompleted = true;
      stu.actionCompletedAt = nowTrTimestamp();
      saveState();
      await upsertCoachingToCloud(stu, ["studentAction"]);
      loadStudentTodayForm();
      showNotice("Haftalık koçluk adımı 'Tamamlandı' olarak işaretlendi ve öğretmeninize iletildi.");
      if (closeAfter) closeStudentLoginNoteModal(false);
    }

    async function sendInlineStudentFeedback() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const fb = (document.getElementById("inlineStudentFeedbackInput")?.value || "").trim();
      if (!fb) return alert("Lütfen öğretmeninize iletilecek kısa notu yazın.");
      stu.studentFeedback = fb;
      stu.noteReadAt = stu.noteReadAt || nowTrTimestamp();
      saveState();
      await upsertCoachingToCloud(stu, ["studentAction"]);
      loadStudentTodayForm();
      showNotice("Kısa geri bildiriminiz öğretmeninize kaydedildi.");
    }

    function closeStudentLoginNoteModal(markRead = true) {
      if (markRead && currentUser?.role === "student") {
        const stu = state.students.find(s => s.id === currentUser.id);
        if (stu) {
          const modalFb = document.getElementById("modalStudentFeedbackInput")?.value.trim();
          if (modalFb) stu.studentFeedback = modalFb;
          stu.noteReadAt = nowTrTimestamp();
          saveState();
          upsertCoachingToCloud(stu, ["studentAction"]);
          loadStudentTodayForm();
        }
      }
      document.getElementById("studentLoginNoteModal").classList.add("hidden");
      if (currentUser?.role === "student") {
        checkAndShowTop3Modal(currentUser.id);
      }
    }

    // =========================================================
    // İSTATİSTİK, SERİ, ROZET & ODAK SAYACI
    // =========================================================
    function getLogsInRange(daysAgoStart, daysAgoEnd = 0) {
      const start = todayStr(-daysAgoStart);
      const end = todayStr(-daysAgoEnd);
      return state.logs.filter(l => l.date >= start && l.date <= end);
    }

    function computeStudentStreak(studentId) {
      let streak = 0;
      for (let offset = 0; offset <= 180; offset++) {
        const dStr = todayStr(-offset);
        const log = state.logs.find(l => l.studentId === studentId && l.date === dStr);
        const total = log ? sumCounts(log.counts) : 0;
        if (total > 0) {
          streak++;
        } else if (offset === 0) {
          continue;
        } else {
          break;
        }
      }
      return streak;
    }

    function getPersonalBadgesForStudent(stu) {
      if (!stu) return [];
      const badges = [];
      const streak = computeStudentStreak(stu.id);
      if (streak >= 3) badges.push(`🔥 ${streak} Günlük Seri`);
      const completedRepeats = (stu.mistakeReviews || []).filter(m => m.d1 || m.d7 || m.d21).length;
      if (completedRepeats >= 1) badges.push(`🔁 Tekrar Sadakati (${completedRepeats})`);
      const totalPages = state.logs
        .filter(l => l.studentId === stu.id || l.username === stu.username)
        .reduce((sum, l) => sum + (Number(l.bookPages) || 0), 0);
      if (totalPages >= 50) badges.push(`📚 Okuma Dostu (${totalPages} sf)`);
      const habitDoneCount = (stu.habitDays || []).filter(Boolean).length;
      if (habitDoneCount >= 3) badges.push(`✅ Haftalık Söz (${habitDoneCount}/7 Gün)`);
      return badges;
    }

    function renderPersonalMilestonesStrip() {
      const strip = document.getElementById("personalMilestonesStrip");
      if (!strip) return;
      const targetStu = currentUser?.role === "student"
        ? (state.students.find(s => s.id === currentUser.id) || currentUser)
        : (currentUser?.role === "parent" ? getLinkedStudentForParent() : null);

      if (!targetStu) {
        strip.innerHTML = "";
        return;
      }
      const badges = getPersonalBadgesForStudent(targetStu);
      strip.innerHTML = badges.map(b => `<span class="personal-badge-pill">${escapeHtml(b)}</span>`).join("");
    }

    function renderFocusClockBadge() {
      const badge = document.getElementById("focusTimerClockBadge");
      if (!badge) return;
      const mins = String(Math.floor(focusRemainingSeconds / 60)).padStart(2, "0");
      const secs = String(focusRemainingSeconds % 60).padStart(2, "0");
      badge.textContent = `⏱️ Odak: ${mins}:${secs}`;
    }

    function toggleFocusTimerPanel() {
      document.getElementById("focusTimerPanel")?.classList.toggle("hidden");
      renderFocusClockBadge();
    }

    function setFocusPresetMinutes(mins, btnEl) {
      pauseFocusCountdown();
      focusPresetMinutes = mins;
      focusRemainingSeconds = mins * 60;
      document.querySelectorAll("#focusTimerPanel .chip-btn").forEach(b => b.classList.remove("active"));
      if (btnEl) btnEl.classList.add("active");
      renderFocusClockBadge();
    }

    function startFocusCountdown() {
      if (focusTimerInterval) return;
      focusTimerInterval = setInterval(() => {
        if (focusRemainingSeconds > 0) {
          focusRemainingSeconds--;
          renderFocusClockBadge();
        } else {
          completeFocusCountdown(true);
        }
      }, 1000);
    }

    function pauseFocusCountdown() {
      if (focusTimerInterval) {
        clearInterval(focusTimerInterval);
        focusTimerInterval = null;
      }
    }

    function completeFocusCountdown(showMsg = true) {
      pauseFocusCountdown();
      if (currentUser?.role === "student") {
        const stu = state.students.find(s => s.id === currentUser.id);
        if (stu) {
          stu.focusMinutesToday = getFocusMinutesToday(stu) + focusPresetMinutes;
          stu.focusDate = todayStr(0);
          saveState();
          upsertCoachingToCloud(stu, ["studentGrowth"]);
          updateStudentStats();
          if (showMsg) showNotice(`${focusPresetMinutes} dakikalık odak seansı kaydedildi (Bugün toplam: ${stu.focusMinutesToday} dk).`);
        }
      }
      focusRemainingSeconds = focusPresetMinutes * 60;
      renderFocusClockBadge();
    }

    function computeStudentPeriodRankings(studentId) {
      const targetStu = state.students.find(s => s.id === studentId);
      const stuTrack = inferStudentTrack(targetStu);
      const cohort = state.students.filter(s => inferStudentTrack(s) === stuTrack);

      const periods = [
        { key: "yesterday", label: "Dün", logs: getLogsInRange(1, 1) },
        { key: "week", label: "Son 1 Hafta", logs: getLogsInRange(6, 0) },
        { key: "month", label: "Son 1 Ay", logs: getLogsInRange(29, 0) }
      ];
      const out = {};
      periods.forEach(p => {
        const totals = cohort.map(s => ({
          id: s.id,
          total: p.logs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0)
        })).sort((a, b) => b.total - a.total);
        const rank = totals.findIndex(x => x.id === studentId) + 1;
        out[p.key] = { rank: rank || cohort.length, totalStudents: cohort.length, label: p.label, track: stuTrack };
      });
      return out;
    }

    function getRewardSymbolsForStudent(studentId) {
      const stu = state.students.find(s => s.id === studentId);
      const track = inferStudentTrack(stu);
      const cohort = state.students.filter(s => inferStudentTrack(s) === track);
      const weekLogs = getLogsInRange(6, 0);
      const allTotals = cohort.map(s => ({
        id: s.id,
        total: weekLogs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0)
      })).sort((a, b) => b.total - a.total);

      const rankIndex = allTotals.findIndex(x => x.id === studentId);
      const isTop10 = rankIndex >= 0 && rankIndex < 10 && (allTotals[rankIndex]?.total || 0) > 0;

      const avgTotal = allTotals.length ? allTotals.reduce((a, b) => a + b.total, 0) / allTotals.length : 0;
      const myTotal = allTotals[rankIndex]?.total || 0;
      const weeklyTarget = getStudentDailyTarget(stu) * 7;
      const isAboveAvgAndTarget = myTotal > avgTotal && myTotal >= weeklyTarget;

      let symbols = "";
      if (isTop10) symbols += '<span class="reward-symbol" title="İlk 10">🫰</span>';
      if (isAboveAvgAndTarget) symbols += '<span class="reward-symbol" title="Ortalama ve Hedef Üstü">👏🌟</span>';
      return { symbolsHtml: symbols, isTop10, isAboveAvgAndTarget, rankNum: rankIndex + 1 };
    }

    function checkAndShowTop3Modal(studentId) {
      const ranks = computeStudentPeriodRankings(studentId);
      const topEntries = Object.values(ranks).filter(r => r.rank >= 1 && r.rank <= 3);
      if (!topEntries.length) return;
      document.getElementById("top3Title").textContent = "🏆 Tebrikler! İlk 3'tesiniz";
      document.getElementById("top3Ranks").textContent =
        topEntries.map(t => `${t.label} (${t.track}): ${t.rank}. sıra (${t.totalStudents} öğrenci arasında)`).join(" • ");
      document.getElementById("top3Modal").classList.remove("hidden");
    }

    function closeTop3Modal() {
      document.getElementById("top3Modal").classList.add("hidden");
    }

    // =========================================================
    // GİRİŞ SONRASI KURULUM
    // =========================================================
    function renderRoleCapabilities() {
      const stuBox = document.getElementById("studentCapabilitiesBox");
      if (stuBox) {
        const trackLabel = inferStudentTrack(currentUser);
        const fieldLabel = trackLabel === "YKS" ? ` (${inferStudentFieldType(currentUser)})` : "";
        stuBox.innerHTML =
          `<strong>${escapeHtml(trackLabel)}${escapeHtml(fieldLabel)} Öğrenci Yetkileri:</strong> Türkiye saati ile yalnızca mevcut gün (${escapeHtml(todayStr(0))}) için doğrudan sayı girişi yapabilir, hızlı ekleme butonlarını kullanabilir veya dünkü dağılımı şablon alarak giriş yapabilir, odak sayacını kullanabilir ve <strong>Hedef, Tekrar &amp; Check-in</strong> sekmesinden yanlış tekrar döngünüzü yönetebilirsiniz.`;
      }

      const tchBox = document.getElementById("teacherCapabilitiesBox");
      if (tchBox) {
        tchBox.innerHTML = currentUser?.superAdmin
          ? `<strong>Süper Admin Yetkileri:</strong> LGS ve YKS sınav tarihlerini ayarlayabilir, kademeleri birlikte veya ayrı filtreleyerek yönetebilir, tekli veya toplu öğrenci ekleyebilir/silebilir, şifre sıfırlayabilir ve rehberlik/risk panosunu kullanabilirsiniz.`
          : `<strong>Öğretmen Yetkileri:</strong> LGS ve YKS öğrencilerinizin erken uyarılarını izleyebilir, kendi mentör öğrencilerinizde soru/deneme düzenleyebilir ve öğrenciye tıklayarak koçluk aksiyonu ve görüşme notu atayabilirsiniz.`;
      }

      const entryBox = document.getElementById("teacherEntryCapabilitiesBox");
      if (entryBox) {
        entryBox.innerHTML =
          `<strong>Kayıt &amp; Deneme Girişi:</strong> Seçtiğiniz öğrencinin kademesine (LGS veya YKS — TYT/AYT ve SAY/EA/SÖZ alanına) göre ders ve net hesaplama otomatik ayarlanır.`;
      }
    }

    async function afterLogin(alreadySynced = false) {
      applyAdminModeFlag();
      rememberLogin();
      renderNetStatus();
      if (authState.active && supaClient) setupRealtimeSubscription();
      document.getElementById("loginSection").classList.add("hidden");
      document.getElementById("appSection").classList.remove("hidden");
      const badge = document.getElementById("userBadge");
      badge.classList.remove("hidden");

      if (currentUser.role === "parent") {
        const linkedStu = getLinkedStudentForParent();
        badge.innerHTML = `Veli • ${escapeHtml(linkedStu?.name || currentUser.name)} (No: ${escapeHtml(linkedStu?.studentNo || currentUser.linkedStudentNo || "-")})`;
        document.getElementById("welcomeTitle").textContent = `Veli İzleme Paneli — ${linkedStu?.name || currentUser.name}`;
        document.getElementById("welcomeSub").textContent =
          `Öğrenci No: ${linkedStu?.studentNo || currentUser.linkedStudentNo || "-"} • Şube: ${linkedStu?.branch || "-"} • ${gradeLabel(studentGrade(linkedStu))} • ${trackShort(inferStudentTrack(linkedStu))} • Bugün (TSİ): ${todayStr(0)}`;
      } else {
        const rewardInfo = currentUser.role === "student" ? getRewardSymbolsForStudent(currentUser.id) : { symbolsHtml: "" };
        const trackTag = currentUser.role === "student"
          ? ` • ${trackShort(inferStudentTrack(currentUser))}${inferStudentTrack(currentUser) === "YKS" ? "/" + inferStudentFieldType(currentUser) : ""}`
          : "";
        const roleLabel = currentUser.role === "student"
          ? `Öğrenci${trackTag}`
          : (currentUser.superAdmin ? "Süper Admin" : (currentUser._realSA ? "Öğretmen görünümü" : "Öğretmen"));
        badge.innerHTML = `${escapeHtml(currentUser.name)} (${escapeHtml(roleLabel)}) ${rewardInfo.symbolsHtml}`;

        document.getElementById("welcomeTitle").innerHTML = `${greetWord()}, ${escapeHtml(String(currentUser.name || "").split(" ")[0])}${currentUser.role === "teacher" ? " Hoca" : ""} ${rewardInfo.symbolsHtml} <small class="welcome-date">${escapeHtml(formatTurkishLongDate(todayStr(0)))}</small>`;
        document.getElementById("welcomeSub").textContent = currentUser.role === "student"
          ? `${gradeLabel(studentGrade(currentUser))} • ${trackShort(inferStudentTrack(currentUser))}${inferStudentTrack(currentUser) === "YKS" ? " • Alan: " + inferStudentFieldType(currentUser) : ""} • No: ${currentUser.studentNo || "-"} • Şube: ${currentUser.branch} • Bugün (TSİ): ${todayStr(0)}`
          : `${roleLabel} Paneli • 5–12. sınıf rehberlik, mentör takibi ve deneme analizi (öncelik LGS & YKS)`;
      }

      renderPersonalMilestonesStrip();
      renderStudentExamCountdownBanner();

      const isTeacher = currentUser.role === "teacher";
      const isSuperAdmin = isTeacher && !!currentUser.superAdmin;
      try { applyRoleSkin(); } catch (e) { console.error(e); }
      document.getElementById("chartStudentPickerWrap")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("analyticsTrackWrap")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("analyticsSearchInput")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("superAdminSettingsTab").classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("superAdminBackupsPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("branchTeacherPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("systemStatusPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("clientErrorsPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("schoolsPanel")?.classList.toggle("hidden", !(isSuperAdmin && isPlatformAdmin()));
      document.getElementById("sysSetupHeader")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("notifyDevicesPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("teacherTelegramAutoCard")?.classList.toggle("hidden", !isSuperAdmin);
      setTimeout(updateSettingsDividers, 0);
      setTimeout(renderSetupChecklist, 0);
      document.getElementById("schoolDashPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("monthlyApprovalPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("targetProgramPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("teacherActivityPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("termPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("hwCutoffPanel")?.classList.toggle("hidden", !isSuperAdmin);
      if (isSuperAdmin) setTimeout(renderHwCutoffAdmin, 0);
      if (currentUser.role === "student") { clearInterval(window._logCutT); window._logCutT = setInterval(() => { try { renderLogCutInfo(); } catch (_) {} }, 60000); }
      document.getElementById("linkStatusPanel")?.classList.toggle("hidden", !isTeacher);
      ["examDatesPanel", "studentAddPanel", "studentImportPanel", "studentListPanel"].forEach(id => document.getElementById(id)?.classList.toggle("hidden", !isSuperAdmin));
      document.getElementById("srReportBtn")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("sieOpenBtn")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("superAdminControls").classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("passwordRequestsPanel")?.classList.toggle("hidden", !(isSuperAdmin && authState.active));
      passwordRequests = [];
      renderPasswordRequests();

      applyActiveSectionTabs();

      const bdInp = document.getElementById("breakdownDateInput");
      if (bdInp && !bdInp.value) bdInp.value = todayStr(-1);
      const pBdInp = document.getElementById("parentBreakdownDate");
      if (pBdInp && !pBdInp.value) pBdInp.value = todayStr(-1);

      renderRoleCapabilities();

      if (currentUser.role === "student") {
        loadStudentTodayForm();
        loadStudentCoachTab();
      } else if (currentUser.role === "teacher") {
        {
          const lgsInp = document.getElementById("cfgLgsExamDate");
          const yksInp = document.getElementById("cfgYksExamDate");
          if (lgsInp) lgsInp.value = state.examDates?.LGS || "";
          if (yksInp) yksInp.value = state.examDates?.YKS || "";
          renderExamDatesStatus();
          renderNextExamEditor();
        }
        if (isSuperAdmin) {
          document.getElementById("cfgSupaUrl").value = state.supabase?.url || DEFAULT_SUPABASE_URL;
          document.getElementById("cfgSupaKey").value = state.supabase?.anonKey || DEFAULT_SUPABASE_KEY;
          document.getElementById("cfgChatId").value = state.telegram?.teacherChatId || "";
          renderCoachingSyncStatus();
          renderSecurityStatus();
          renderBackups();
          renderBranchTeacherAdmin();
          renderTermPanel();
        }
        document.getElementById("cfgDailyTarget").value = state.dailyTarget || 80;
        document.getElementById("cfgYksDailyTarget").value = state.yksDailyTarget || 150;
        if (document.getElementById("cfgOrtaDailyTarget")) document.getElementById("cfgOrtaDailyTarget").value = state.ortaDailyTarget || 50;
        if (document.getElementById("cfgLiseDailyTarget")) document.getElementById("cfgLiseDailyTarget").value = state.liseDailyTarget || 100;
        fillGoalInputs();
        toggleNewStudentFieldSelector();
        setGuidanceQuickFilter(state.guidanceQuickFilter || "ALL");
        syncTrackFilter(state.activeTrackFilter || "ALL");
        populateTeacherSelectors();
        loadTeacherDateEditor();
        onExamStudentChange();
        renderTelegramHistoryBox();
      }

      if (supaClient && !alreadySynced) await syncFromSupabase(false);
      else renderDashboard();
      tgState.pendingLink = {};
      await refreshPushState().catch(() => {});
      await loadGoalSettings();
      renderDashboard();
      await loadTelegramState();
      await loadConsents();
      await loadCommFromCloud();
      renderCommAll();
      await loadPhase4FromCloud();
      renderPhase4Student();
      await loadAttendanceFromCloud();
      renderAttendanceViews();
      await loadTargetsFromCloud();
      renderTargetBoxes();
      if (isSuperAdmin) renderTargetProgramAdmin();
      if (isTeacher && state.activeTeacherTab === "att") renderAttendance();
      checkKarneLink();
      if (isSuperAdmin) loadMonthlyBatches().catch(e => console.error("karne onay", e));
      if (isTeacher) renderLinkStatusPanel();
      if (isSuperAdmin) renderSystemStatus();
      if (!isTeacher) setTimeout(() => maybeAskConsent(), 300);
      if (isSuperAdmin && authState.active) {
        await loadPasswordRequests();
        const n = passwordRequests.filter(r => r.status === "pending").length;
        if (n) showNotice(`${n} bekleyen şifre talebi var. Rehberlik panosundan veya Kullanıcı & Ayarlar sekmesinden yanıtlayabilirsiniz.`);
      }
    }

    function updateDailyTarget() {
      const val = parseInt(document.getElementById("cfgDailyTarget").value, 10);
      const yksVal = parseInt(document.getElementById("cfgYksDailyTarget")?.value, 10);
      state.dailyTarget = Number.isNaN(val) || val < 1 ? 80 : val;
      state.yksDailyTarget = Number.isNaN(yksVal) || yksVal < 1 ? 150 : yksVal;
      const ortaVal = parseInt(document.getElementById("cfgOrtaDailyTarget")?.value, 10);
      const liseVal = parseInt(document.getElementById("cfgLiseDailyTarget")?.value, 10);
      state.ortaDailyTarget = Number.isNaN(ortaVal) || ortaVal < 1 ? 50 : ortaVal;
      state.liseDailyTarget = Number.isNaN(liseVal) || liseVal < 1 ? 100 : liseVal;
      saveState();
      saveGoalSettings();
      renderDashboard();
    }
    async function saveGoalSettings() {
      if (!usingCloudData()) { showNotice("✅ Günlük hedefler kaydedildi."); return; }
      if (!currentUser?.superAdmin) { showNotice("Genel hedefleri yalnızca Süper Admin değiştirebilir."); return loadGoalSettings().then(renderDashboard); }
      const { error } = await supaClient.rpc("set_goal_settings", { p_lgs: state.dailyTarget, p_yks: state.yksDailyTarget, p_orta: state.ortaDailyTarget, p_lise: state.liseDailyTarget });
      if (error) { alert("Hedefler kaydedilemedi: " + error.message); return loadGoalSettings().then(renderDashboard); }
      showNotice(`✅ Günlük hedefler kaydedildi: LGS ${state.dailyTarget} • YKS ${state.yksDailyTarget} • Ortaokul ${state.ortaDailyTarget} • Lise ${state.liseDailyTarget}. Tüm öğrenci ve veli ekranlarında ve Telegram hatırlatmalarında geçerli.`);
    }

    // =========================================================
    // ÖĞRENCİ: GÜNLÜK GİRİŞ, HEDEF & TEKRAR
    // =========================================================
    function enforceStudentTodayLock() {
      const todayTr = logActiveDate();
      try { renderLogCutInfo(); } catch (_) {}
      const dateInp = document.getElementById("stuLogDate");
      if (dateInp) {
        dateInp.value = todayTr;
        dateInp.min = todayTr;
        dateInp.max = todayTr;
        dateInp.readOnly = true;
      }
      return todayTr;
    }

    function copyYesterdayDistributionToToday() {
      if (!currentUser || currentUser.role !== "student") return;
      const yesterdayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(-1));
      if (!yesterdayLog) {
        return alert("Dün tarihine ait kayıtlı bir soru dağılımı bulunamadı.");
      }
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        const sub = inp.dataset.sub;
        inp.value = yesterdayLog.counts?.[sub] ?? 0;
      });
      if (yesterdayLog.bookTitle && !document.getElementById("bookTitle").value.trim()) {
        document.getElementById("bookTitle").value = yesterdayLog.bookTitle;
      }
      updateStudentStats();
      showNotice("Dünkü soru dağılımınız bugünkü kutulara yüklendi. Kaydetmek için 'Bugünün Kaydını Kaydet' butonuna basın.");
    }

    function quickIncrementSubject(delta) {
      const subName = document.getElementById("quickAddSubjectSelect")?.value;
      if (!subName) return;
      const inp = document.querySelector(`#subjectInputs input[data-sub="${CSS.escape(subName)}"]`);
      if (!inp) return;
      const cur = Math.max(0, parseInt(inp.value, 10) || 0);
      inp.value = Math.min(500, cur + delta);
      updateStudentStats();
    }

    function clearDraftSubjectInputs() {
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        inp.value = 0;
      });
      updateStudentStats();
    }

    function renderStudentTodayFocusStrip(freshStu, draftTotal) {
      const strip = document.getElementById("studentTodayFocusStrip");
      if (!strip || !freshStu) return;
      const track = inferStudentTrack(freshStu);
      const goal = getStudentDailyTarget(freshStu);
      const remaining = Math.max(0, goal - draftTotal);
      const stat = computeLastNStatsForStudents([freshStu], 3)[0];
      const weakLabel = stat.weakestSubject ? `${stat.weakestSubject.key} (-${stat.weakestSubject.loss.toFixed(1)} net)` : "Henüz deneme kaydı yok";
      const taskText = freshStu.actionTask
        ? `${freshStu.actionTask}${freshStu.actionCompleted ? " (Tamamlandı ✅)" : " (Bekliyor)"}`
        : "Haftalık koçluk adımı yok";

      const pct = goal ? Math.min(100, Math.round(draftTotal / goal * 100)) : 0;
      const streak = typeof computeStudentStreak === "function" ? computeStudentStreak(freshStu.id) : 0;
      const today = todayStr(0);
      const revs = freshStu.mistakeReviews || [];
      const stageBox = REVIEW_STAGES.map(([key, off, label]) => {
        const waiting = revs.filter(m => { const st = nextReviewStage(m); return st && st.key === key && st.due && st.due <= today; }).length;
        const done = revs.filter(m => m[key]).length;
        const state = waiting ? "wait" : (done ? "ok" : "idle");
        return `<div class="bento-stage ${state}"><b>${off}. Gün</b><span>${state === "wait" ? "⏳" : state === "ok" ? "✅" : "🕒"}</span><small>${state === "wait" ? waiting + " soru" : state === "ok" ? "Tamam" : "Bekliyor"}</small></div>`;
      }).join("");
      const hwOpen = (typeof myHomeworks === "function" ? myHomeworks(freshStu) : []).filter(h => !hwDone(h, freshStu.username)).length;
      const R = 34, C = 2 * Math.PI * R;
      // Haftalık hedef halkası + bugün kalan görev sayacı + seri (tek kart)
      const wkDays = Array.from({ length: 7 }, (_, i) => todayStr(i - 6));
      const wkSum = wkDays.reduce((a, d) => a + (d === today ? draftTotal : (state.logs || []).filter(l => l.studentId === freshStu.id && l.date === d).reduce((x, l) => x + Object.values(l.counts || {}).reduce((p, q) => p + (Number(q) || 0), 0), 0)), 0);
      const wkGoal = Math.max(1, goal * 7), wkPct = Math.min(100, Math.round(wkSum / wkGoal * 100));
      const dueRev = typeof computeDueReviews === "function" ? computeDueReviews(freshStu).length : 0;
      const planLeft = (typeof todayPlanItems === "function" ? todayPlanItems(freshStu) : []).filter(it => !planItemDone(freshStu, it)).length;
      const tasksLeft = (remaining ? 1 : 0) + hwOpen + (dueRev ? 1 : 0) + planLeft;
      const R2 = 30, C2 = 2 * Math.PI * R2;
      const hero = `<div class="bento-hero no-ico">
          <div class="bh-ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${R2}" class="trk"/><circle cx="36" cy="36" r="${R2}" class="val" stroke-dasharray="${(C2 * wkPct / 100).toFixed(1)} ${C2.toFixed(1)}"/></svg><b>%${wkPct}</b></div>
          <div class="bh-txt"><small>Haftalık hedef</small><b>${wkSum.toLocaleString("tr-TR")} <em>/ ${wkGoal.toLocaleString("tr-TR")} soru</em></b></div>
          <div class="bh-sep"></div>
          <div class="bh-stat ${tasksLeft ? "" : "ok"}"><span class="bh-num">${tasksLeft}</span><small>${tasksLeft ? "görev kaldı" : "hepsi bitti 🎉"}</small></div>
          <div class="bh-stat fire"><span class="bh-flame${streak >= 3 ? " hot" : ""}">🔥</span><span class="bh-num">${streak}</span><small>gün seri</small></div>
        </div>`;
      const bento = hero + `<div class="bento">
          <div class="bento-card bento-goal" onclick="document.getElementById('studentEntryHeader')?.scrollIntoView({behavior:'smooth'})">
            <svg viewBox="0 0 80 80" class="bento-ring" aria-hidden="true"><circle cx="40" cy="40" r="${R}" class="trk"/><circle cx="40" cy="40" r="${R}" class="val" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}"/></svg>
            <div><b class="big">${draftTotal} / ${goal}</b><small>Soru (%${pct})</small><span class="bento-cta">${remaining ? remaining + " soru kaldı" : "Hedef tamam 🎉"}</span></div>
          </div>
          <div class="bento-card bento-streak"><span class="fire">🔥</span><b class="big">${streak} gün</b><small>Kesintisiz seri</small></div>
          <div class="bento-card bento-review" onclick="switchSectionTab('stu_coach')"><div class="bento-h">1-7-21 Gün Tekrarı</div><div class="bento-stages">${stageBox}</div></div>
          <div class="bento-card bento-hw"><div class="bento-h">Ödevlerim</div><small>${hwOpen ? hwOpen + " ödev bekliyor" : "Bekleyen ödev yok"}</small><button type="button" class="bento-btn" onclick="switchSectionTab('stu_homework')">📷 Çek &amp; Yükle</button></div>
        </div>`;
      strip.innerHTML = bento + `<details class="bento-more"><summary>Planımın ayrıntıları</summary>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <strong style="color:var(--primary); font-size:0.95rem;">⚡ Bugün Ne Yapmalıyım? (Tek Bakışta Planım)</strong>
          <span class="pill ${remaining === 0 ? "pill-green" : "pill-blue"}">${remaining === 0 ? "Günlük Hedef Tamamlandı 🎉" : `Hedefe Kalan: ${remaining} Soru`}</span>
        </div>
        <div style="font-size:0.86rem; color:var(--text);">
          <div>• <strong>Haftalık Koçluk Adımı:</strong> ${escapeHtml(taskText)}</div>
          <div>• <strong>Deneme Öncelikli Odak Dersi:</strong> ${escapeHtml(weakLabel)}</div>
          ${(() => { const t = todayStr(0); const hw = (typeof myHomeworks === "function" ? myHomeworks(freshStu) : []).filter(h => !hwDone(h, freshStu.username) && !hwStatusRow(h, freshStu.username)?.teacher_status && (!h.due_date || h.due_date >= todayStr(-3))).sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"))); if (!hw.length) return `<div>• <strong>Ödev:</strong> Bekleyen ödevin yok 👏</div>`; const h = hw[0]; const late = h.due_date && h.due_date < t; return `<div>• <strong>Sıradaki Ödevin:</strong> ${escapeHtml(h.subject)} • ${escapeHtml(h.title || h.unit || "")}${h.due_date ? ` <span class="pill ${late ? "pill-red" : (h.due_date === t ? "pill-amber" : "pill-blue")}">${late ? "gecikti" : (h.due_date === t ? "bugün" : "son gün " + ddmm(h.due_date))}</span>` : ""}${hw.length > 1 ? ` <small class="muted">(+${hw.length - 1} ödev daha)</small>` : ""} <button type="button" class="link-btn" onclick="switchSectionTab('stu_homework')">Aç →</button></div>`; })()}
          ${(() => { const its = todayPlanItems(freshStu); if (!its.length) return ""; const ok = its.filter(it => planItemDone(freshStu, it)).length; return `<div>• <strong>Bugünkü Planım (${ok}/${its.length}):</strong> ${its.map(it => `${escapeHtml(it.subject)}${it.topic ? " – " + escapeHtml(it.topic) : ""}${Number(it.target) ? " " + Number(it.target) + " soru" : ""}${planItemDone(freshStu, it) ? " ✅" : ""}`).join(" • ")}</div>`; })()}
          ${(() => { const n = computeDueReviews(freshStu).length; return n ? `<div>• <strong>Yanlış Tekrarı:</strong> Bugün ${n} soru tekrarını bekliyor <button type="button" class="link-btn" onclick="switchSectionTab('stu_coach')">Aç →</button></div>` : ""; })()}
          ${freshStu.habitContract ? `<div>• <strong>Haftalık Kişisel Sözüm:</strong> ${escapeHtml(freshStu.habitContract)} (${(freshStu.habitDays || []).filter(Boolean).length}/7 gün)</div>` : ""}
        </div></details>
      `;
    }

    function loadStudentTodayForm() {
      if (!currentUser || currentUser.role !== "student") return;
      renderStudentExamCountdownBanner();
      renderStudentAssignments();
      renderStudentHelp();
      renderStudentHomework();
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      const track = inferStudentTrack(freshStu);
      const subjectList = getDailySubjectsForTrack(track);

      const quickSel = document.getElementById("quickAddSubjectSelect");
      if (quickSel) {
        const prevSub = quickSel.value;
        quickSel.innerHTML = subjectList.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
        if (subjectList.includes(prevSub)) quickSel.value = prevSub;
      }

      const pNoteBanner = document.getElementById("studentParentNoteBanner");
      if (pNoteBanner) {
        if (freshStu.parentNoteToStudent && freshStu.parentNoteToStudent.trim()) {
          pNoteBanner.classList.remove("hidden");
          if (!freshStu.parentNoteReadAt && state.students.includes(freshStu)) {
            freshStu.parentNoteReadAt = nowTrTimestamp();
            saveState();
            upsertCoachingToCloud(freshStu, ["parentReaction"]);
          }
          const reacted = freshStu.parentNoteReaction || "";
          pNoteBanner.innerHTML = `<strong>💙 Velinden Not (${escapeHtml(freshStu.parentNoteToStudentAt || "")}):</strong> ${escapeHtml(freshStu.parentNoteToStudent)}
            <div class="reaction-row">
              <small class="muted">Velime tepki gönder:</small>
              ${["💙", "👍", "🙏", "💪"].map(e => `<button type="button" class="chip-btn reaction-btn ${reacted === e ? "active" : ""}" onclick="reactToParentNote('${e}')" aria-label="Tepki ${e}">${e}</button>`).join("")}
              ${reacted ? `<small class="muted">Gönderildi ✓</small>` : ""}
            </div>`;
        } else {
          pNoteBanner.classList.add("hidden");
        }
      }

      const headerEl = document.getElementById("studentEntryHeader");
      if (headerEl) headerEl.textContent = `${track} Günlük Soru ve Kitap Girişi`;

      const actionBanner = document.getElementById("studentWeeklyActionBanner");
      if (actionBanner) {
        if ((freshStu.actionTask && freshStu.actionTask.trim()) || (freshStu.specialNote && freshStu.specialNote.trim())) {
          actionBanner.classList.remove("hidden");
          const doneBtnHtml = freshStu.actionTask
            ? (freshStu.actionCompleted
              ? `<span class="pill pill-green" style="margin-left:8px;">Tamamlandı (${escapeHtml(freshStu.actionCompletedAt || "Onaylı")})</span>`
              : `<button type="button" class="success" style="padding:5px 11px; font-size:0.8rem; margin-left:8px;" onclick="markStudentActionCompleted(false, document.getElementById('inlineStudentFeedbackInput')?.value?.trim() || '')"><img class="si" src="img/si-onay.webp?v=5" alt="" /> Tamamladım</button>`)
            : "";
          actionBanner.innerHTML = `
            <div><strong>🎯 Haftalık Koçluk Adımın:</strong> ${escapeHtml(freshStu.actionTask || freshStu.specialNote)}${freshStu.actionDueDate ? ` <em>(Hedef Tarih: ${escapeHtml(freshStu.actionDueDate)})</em>` : ""} ${doneBtnHtml}</div>
            <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
              <input id="inlineStudentFeedbackInput" value="${escapeHtml(freshStu.studentFeedback || "")}" placeholder="Öğretmene tek satırlık geri bildirim / takıldığım yer..." style="max-width:440px; margin-top:0;" />
              <button type="button" class="link-btn" onclick="sendInlineStudentFeedback()"><img class="si" src="img/si-mesaj.webp?v=5" alt="" /> Öğretmene Not İlet</button>
            </div>
          `;
        } else {
          actionBanner.classList.add("hidden");
        }
      }

      const todayTr = enforceStudentTodayLock();
      const existing = state.logs.find(l => l.studentId === currentUser.id && l.date === todayTr);

      document.getElementById("subjectInputs").innerHTML = subjectList.map(sub => {
        const val = existing?.counts?.[sub] ?? 0;
        return `
          <div class="sub-box" style="padding:10px;">
            <label>${escapeHtml(sub)}</label>
            <input type="number" min="0" max="500" data-sub="${escapeHtml(sub)}" value="${val}" oninput="updateStudentStats()" />
          </div>
        `;
      }).join("");

      document.getElementById("bookTitle").value = existing?.bookTitle || "";
      document.getElementById("bookPages").value = existing?.bookPages ?? 0;
      renderFocusClockBadge();
      updateStudentStats();
    }

    function renderStudentHabitDayChips(stu) {
      const row = document.getElementById("stuHabitDaysRow");
      if (!row || !stu) return;
      const days = stu.habitDays || [false, false, false, false, false, false, false];
      row.innerHTML = HABIT_DAY_LABELS.map((lbl, idx) =>
        `<button type="button" class="day-chip ${days[idx] ? "done" : ""}" onclick="toggleStudentHabitDay(${idx})">${escapeHtml(lbl)}</button>`
      ).join("");
    }

    function toggleStudentHabitDay(dayIdx) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.habitDays = stu.habitDays || [false, false, false, false, false, false, false];
      stu.habitDays[dayIdx] = !stu.habitDays[dayIdx];
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentHabitDayChips(stu);
      renderPersonalMilestonesStrip();
    }

    function loadStudentCoachTab() {
      if (!currentUser || currentUser.role !== "student") return;
      renderStudentExamCountdownBanner();
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      renderWeeklyPlan(freshStu, "stuWeeklyPlanBox", "stu", true);
      const track = inferStudentTrack(freshStu);

      document.getElementById("stuTargetGoalLabel").value = freshStu.targetGoalLabel || "";
      document.getElementById("stuTargetNetInput").value = freshStu.targetNet || "";
      document.getElementById("stuCheckinBestInput").value = freshStu.weeklyCheckin?.best || "";
      document.getElementById("stuCheckinHardInput").value = freshStu.weeklyCheckin?.hard || "";
      document.getElementById("stuHabitContractInput").value = freshStu.habitContract || "";
      document.getElementById("stuFeedbackSelfInput").value = freshStu.studentFeedback || "";
      renderStudentHabitDayChips(freshStu);

      const stat = computeLastNStatsForStudents([freshStu], 3)[0];
      const targetNet = Number(freshStu.targetNet) || 0;
      const gapBox = document.getElementById("stuTargetGapSummary");
      if (gapBox) {
        if (targetNet > 0 && stat.lastNet !== null) {
          const diff = Number((Number(stat.lastNet) - targetNet).toFixed(2));
          const needed = Math.max(0, Number((targetNet - Number(stat.lastNet)).toFixed(2)));
          const halfNeed = (needed / 2).toFixed(2);
          gapBox.innerHTML = (diff >= 0
            ? `<strong>Harika!</strong> Son deneme netiniz (<strong>${Number(stat.lastNet).toFixed(2)}</strong>) hedef netinizin (<strong>${targetNet}</strong>) <strong>+${diff} net</strong> üzerinde.`
            : `<strong>Hedef Fark Analizi:</strong> Son deneme netiniz <strong>${Number(stat.lastNet).toFixed(2)}</strong> • Hedef netiniz <strong>${targetNet}</strong> (Kalan fark: <strong>${needed} net</strong>).`)
            + targetPlanHtml(freshStu, stat, targetNet);
        } else if (targetNet > 0) {
          gapBox.innerHTML = `Hedefiniz <strong>${escapeHtml(freshStu.targetGoalLabel || track)}</strong> için <strong>${targetNet} Net</strong> olarak kaydedildi. Deneme girdikçe fark ve senaryo otomatik hesaplanır.`;
        } else {
          gapBox.innerHTML = `Hedef okul/bölüm ve hedef netinizi kaydederek her denemede hedefinize kaç net kaldığını ve simülasyon önerisini görebilirsiniz.`;
        }
      }

      const subSel = document.getElementById("stuMistakeSubjectSelect");
      if (subSel) {
        const prevSub = subSel.value;
        subSel.innerHTML = getDailySubjectsForTrack(track).map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
        if (prevSub && getDailySubjectsForTrack(track).includes(prevSub)) subSel.value = prevSub;
        refreshMistakeTopicDatalist();
      }
      renderStudentMistakeReviewsTable(freshStu);
      renderScoreSimulator(freshStu, "stuScoreSim");
      try { renderTargetBoxes(); } catch (e) { console.error("targets", e); }
    }

    function saveStudentSelfGrowth() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;

      stu.targetGoalLabel = document.getElementById("stuTargetGoalLabel").value.trim();
      stu.targetNet = Math.max(0, Number(document.getElementById("stuTargetNetInput").value) || 0);
      stu.habitContract = document.getElementById("stuHabitContractInput")?.value.trim() || stu.habitContract || "";
      stu.weeklyCheckin = {
        best: document.getElementById("stuCheckinBestInput").value.trim(),
        hard: document.getElementById("stuCheckinHardInput").value.trim(),
        updatedAt: todayStr(0)
      };
      const fb = document.getElementById("stuFeedbackSelfInput").value.trim();
      if (fb) stu.studentFeedback = fb;

      saveState();
      upsertCoachingToCloud(stu, ["studentAction", "studentGrowth"]);
      loadStudentCoachTab();
      renderPersonalMilestonesStrip();
      showNotice("Kişisel hedef netiniz, haftalık alışkanlık sözünüz ve öz-değerlendirmeniz kaydedildi.");
    }

    async function addStudentMistakeReviewItem() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subject = document.getElementById("stuMistakeSubjectSelect").value;
      const reason = document.getElementById("stuMistakeReasonSelect")?.value || "Konu Eksikliği";
      const rawTopic = document.getElementById("stuMistakeTopicInput").value.trim();
      if (!rawTopic) return alert("Lütfen yanlış/boş kalan konuyu yazın veya listeden seçin.");
      const topic = matchCatalogTopic(subject, rawTopic);
      const wrongCount = Math.min(50, Math.max(1, Math.round(Number(document.getElementById("stuMistakeCountInput")?.value) || 1)));
      const source = (document.getElementById("stuMistakeSourceInput")?.value || "").trim();

      stu.mistakeReviews = stu.mistakeReviews || [];
      const newItem = {
        id: "mr_" + Date.now(),
        subject,
        reason,
        topic,
        wrongCount,
        source,
        addedAt: todayStr(0),
        d1: false,
        d7: false,
        d21: false
      };
      const photoInput = document.getElementById("stuMistakePhotoInput");
      const photoFile = photoInput?.files && photoInput.files[0];
      if (photoFile) {
        try {
          showNotice("Fotoğraf yükleniyor…");
          await attachPhotoToMistake(stu, newItem, photoFile);
        } catch (e) {
          if (!await uiConfirm((e.message || "Fotoğraf yüklenemedi.") + "\n\nYanlışı fotoğrafsız kaydedeyim mi?")) return;
        }
        photoInput.value = "";
      }
      stu.mistakeReviews.unshift(newItem);
      document.getElementById("stuMistakeTopicInput").value = "";
      const cntEl = document.getElementById("stuMistakeCountInput"); if (cntEl) cntEl.value = 1;
      const srcEl = document.getElementById("stuMistakeSourceInput"); if (srcEl) srcEl.value = "";
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
      showNotice("Konu ve hata nedeni 24 Saat – 7 Gün – 21 Gün tekrar döngüsüne eklendi.");
    }

    function toggleMistakeReviewCheck(itemId, stageKey) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      const item = stu?.mistakeReviews?.find(m => m.id === itemId);
      if (!item) return;
      item[stageKey] = !item[stageKey];
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
      renderPersonalMilestonesStrip();
    }

    function deleteMistakeReviewItem(itemId) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const gone = (stu.mistakeReviews || []).find(m => m.id === itemId);
      if (gone?.photoPath && useCloudPhotos()) {
        supaClient.storage.from(MISTAKE_PHOTO_BUCKET).remove([gone.photoPath]).catch(() => {});
      }
      stu.mistakeReviews = (stu.mistakeReviews || []).filter(m => m.id !== itemId);
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
    }

    function renderStudentMistakeReviewsTable(stu) {
      const box = document.getElementById("stuMistakeReviewTable");
      const summaryEl = document.getElementById("stuMistakeReasonSummary");
      const list = stu.mistakeReviews || [];
      renderStudentTopicWeakness(stu);
      renderStudentDueReviews(stu);

      if (summaryEl) {
        if (!list.length) {
          summaryEl.innerHTML = `<strong>Hata Dağılımım:</strong> Henüz tekrar kaydı eklenmedi.`;
        } else {
          const counts = {};
          list.forEach(m => {
            const r = m.reason || "Konu Eksikliği";
            counts[r] = (counts[r] || 0) + 1;
          });
          summaryEl.innerHTML = `<strong>Hata Dağılımım (${list.length} Kayıt):</strong> ` +
            Object.entries(counts).map(([r, c]) => `<span class="pill pill-amber" style="margin-left:6px;">${escapeHtml(r)}: %${Math.round((c / list.length) * 100)} (${c})</span>`).join("");
        }
      }

      if (!box) return;
      if (!list.length) {
        box.innerHTML = emptyStateHtml("🔁", "Tekrar listen boş", "Denemede yanlış yaptığın konuları yukarıdan ekle; 1., 7. ve 21. günde tekrar edip işaretle.", `<button type="button" class="link-btn" onclick="document.getElementById('stuMistakeTopicInput')?.focus()">+ İlk konuyu ekle</button>`);
        return;
      }
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ders</th>
                <th>Hata Nedeni</th>
                <th>Foto</th>
                <th>Konu</th>
                <th>Soru</th>
                <th>Eklenme</th>
                <th>1. Gün (24s)</th>
                <th>7. Gün (1 Hf)</th>
                <th>21. Gün (3 Hf)</th>
                <th>Durum</th>
                <th>Sil</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(m => {
                const doneAll = m.d1 && m.d7 && m.d21;
                const st = nextReviewStage(m);
                const dueNow = st && st.due && st.due <= todayStr(0);
                const hl = key => (dueNow && st.key === key) ? ' class="due-stage-today" title="Tekrar zamanı geldi"' : "";
                return `
                  <tr>
                    <td><strong>${escapeHtml(m.subject)}</strong></td>
                    <td><span class="pill pill-blue">${escapeHtml(m.reason || "Konu Eksikliği")}</span></td>
                    <td>${mistakeHasPhoto(m) ? mistakeThumbHtml(stu.id, m) : `<button type="button" class="mr-photo-btn" onclick="pickPhotoForMistake('${escapeHtml(m.id)}')" title="Fotoğraf ekle">📷 Ekle</button>`}</td>
                    <td>${escapeHtml(m.topic)}${m.source ? `<div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(m.source)}</div>` : ""}</td>
                    <td>${Math.max(1, Number(m.wrongCount) || 1)}</td>
                    <td>${escapeHtml(m.addedAt)}</td>
                    <td><input type="checkbox"${hl("d1")} ${m.d1 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd1')" /></td>
                    <td><input type="checkbox"${hl("d7")} ${m.d7 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd7')" /></td>
                    <td><input type="checkbox"${hl("d21")} ${m.d21 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd21')" /></td>
                    <td>${doneAll ? '<span class="pill pill-green">Pekiştirildi</span>' : (dueNow ? '<span class="pill pill-red">Bugün tekrar!</span>' : `<span class="pill pill-amber" title="Sıradaki: ${st ? escapeHtml(st.label + " • " + st.due) : ""}">Sıradaki: ${st ? escapeHtml(st.due) : "-"}</span>`)}</td>
                    <td><button type="button" class="danger" style="padding:4px 9px; min-height:28px;" onclick="deleteMistakeReviewItem('${escapeHtml(m.id)}')">Sil</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      hydrateMistakeThumbs(box);
    }

    async function updateOwnStudentPassword() {
      if (!currentUser || currentUser.role !== "student") return;
      const p1 = document.getElementById("stuNewPassword").value;
      const p2 = document.getElementById("stuNewPasswordConfirm").value;
      const minLen = authState.active ? 6 : 3;
      if (!p1 || p1.length < minLen) return alert(`Lütfen en az ${minLen} karakterli yeni şifre girin.`);
      if (p1 !== p2) return alert("Şifre tekrarı eşleşmiyor.");
      if (await pwLeakBlock(p1)) return;

      if (authState.active) {
        const { error } = await supaClient.auth.updateUser({ password: p1 });
        if (error) return alert("Şifre güncellenemedi: " + (error.message || ""));
        document.getElementById("stuNewPassword").value = "";
        document.getElementById("stuNewPasswordConfirm").value = "";
        return showNotice("Hesap şifreniz güncellendi. Veliniz de bundan sonra yeni şifreyle giriş yapmalı.");
      }

      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.password = p1;
      currentUser.password = p1;
      saveState();
      document.getElementById("stuNewPassword").value = "";
      document.getElementById("stuNewPasswordConfirm").value = "";
      showNotice("Hesap şifreniz güncellendi.");
    }

    async function saveStudentLogs() {
      if (!currentUser || currentUser.role !== "student") return;
      const todayTr = enforceStudentTodayLock();
      const submittedDate = document.getElementById("stuLogDate").value;
      if (submittedDate !== todayTr) {
        return alert(`Kayıt yalnızca ${ddmm(todayTr)} tarihi için girilebilir; geçmiş günlere güncelleme yapılamaz.`);
      }
      if (logLocked()) { renderLogCutInfo(); return alert(`🔒 Bugünkü soru kaydı için son giriş saati (${logCutoff().time}) geçti. Yarın tekrar girebilirsin.`); }

      const counts = {};
      let total = 0;
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        const n = Math.max(0, parseInt(inp.value, 10) || 0);
        counts[inp.dataset.sub] = n;
        total += n;
      });

      const bookTitle = document.getElementById("bookTitle").value.trim();
      const bookPages = Math.max(0, parseInt(document.getElementById("bookPages").value, 10) || 0);
      const track = inferStudentTrack(currentUser);

      const idx = state.logs.findIndex(l => l.studentId === currentUser.id && l.date === todayTr);
      const isUpdate = idx >= 0;

      const record = {
        studentId: currentUser.id,
        track,
        studentNo: currentUser.studentNo,
        username: currentUser.username,
        studentName: currentUser.name,
        branch: currentUser.branch,
        date: todayTr,
        counts,
        bookTitle,
        bookPages
      };

      if (isUpdate) state.logs[idx] = record;
      else state.logs.push(record);

      saveState();
      await upsertLogToCloud(currentUser, todayTr, counts, bookTitle, bookPages);
      updateStudentStats();
      renderPersonalMilestonesStrip();
      renderDashboard();
      showNotice(`${currentUser.name} (${todayTr}) için ${total} soru ${isUpdate ? "güncellendi" : "kaydedildi"}${authState.active && navigator.onLine !== false ? "; öğretmenin ve velinin ekranına anında yansıdı" : ""}.`);
    }

    function updateStudentStats() {
      if (!currentUser || currentUser.role !== "student") return;
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      const track = inferStudentTrack(freshStu);
      let draftTotal = 0;
      const inputs = document.querySelectorAll("#subjectInputs input");
      if (inputs.length) {
        inputs.forEach(inp => { draftTotal += Math.max(0, parseInt(inp.value, 10) || 0); });
      } else {
        const dayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(0));
        draftTotal = dayLog ? sumCounts(dayLog.counts) : 0;
      }

      renderStudentTodayFocusStrip(freshStu, draftTotal);

      const dailyGoal = getStudentDailyTarget(freshStu);
      const pct = Math.min(100, Math.round((draftTotal / dailyGoal) * 100));
      const streak = computeStudentStreak(currentUser.id);
      const focusMins = getFocusMinutesToday(freshStu);

      const progLabel = document.getElementById("studentGoalProgressLabel");
      const progBar = document.getElementById("studentGoalProgressBar");
      const streakBadge = document.getElementById("studentStreakBadge");
      const focusBadge = document.getElementById("studentFocusBadge");
      if (progLabel) progLabel.textContent = `Bugünkü ${track} Hedef İlerlemesi: ${draftTotal} / ${dailyGoal} Soru (%${pct})`;
      if (progBar) progBar.style.width = `${pct}%`;
      renderStuRing(draftTotal, dailyGoal, pct);
      if (streakBadge) streakBadge.textContent = `🔥 Seri: ${streak} Gün`;
      if (focusBadge) focusBadge.textContent = `⏱️ Bugün Odak: ${focusMins} dk`;

      const weeklyGoal = dailyGoal * 7;
      const past6Logs = getLogsInRange(6, 1).filter(l => l.studentId === currentUser.id);
      const past6Sum = past6Logs.reduce((acc, l) => acc + sumCounts(l.counts), 0);
      const rolling7Total = past6Sum + draftTotal;
      const weeklyRem = Math.max(0, weeklyGoal - rolling7Total);
      const tempoEl = document.getElementById("studentWeeklyTempoHint");
      if (tempoEl) {
        tempoEl.innerHTML = weeklyRem === 0
          ? `🌟 <strong>Son 7 Günlük Haftalık Hedef (${weeklyGoal} soru) Tamamlandı!</strong> Toplam: <strong>${rolling7Total}</strong> soru.`
          : `📅 <strong>7 Günlük Tempo:</strong> Son 7 günde <strong>${rolling7Total} / ${weeklyGoal}</strong> soru (Haftalık hedefe kalan: <strong>${weeklyRem}</strong> soru).`;
      }

      const todayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(0));
      const pages = parseInt(document.getElementById("bookPages")?.value, 10) || todayLog?.bookPages || 0;
      const pRanks = computeStudentPeriodRankings(currentUser.id);

      document.getElementById("studentStats").innerHTML = `
        <div class="stat-box hero"><small>Bugün Soru / Günlük Hedef</small><div class="stat-num">${draftTotal} <span class="stat-of">/ ${dailyGoal}</span></div></div>
        <div class="stat-box"><small>Günlük Seri</small><div class="stat-num">${streak} gün</div></div>
        <div class="stat-box"><small>Bugün Kitap</small><div class="stat-num">${pages} sf</div></div>
        <div class="stat-box"><small>Bugün Odak</small><div class="stat-num">${focusMins} dk</div></div>
        <div class="stat-box"><small>${track} Dün Sırası</small><div class="stat-num">${pRanks.yesterday.rank}/${pRanks.yesterday.totalStudents}</div></div>
        <div class="stat-box"><small>${track} Hafta Sırası</small><div class="stat-num">${pRanks.week.rank}/${pRanks.week.totalStudents}</div></div>
        <div class="stat-box"><small>${track} Ay Sırası</small><div class="stat-num">${pRanks.month.rank}/${pRanks.month.totalStudents}</div></div>
      `;
    }
