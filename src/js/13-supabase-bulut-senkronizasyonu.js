    // =========================================================
    // SUPABASE BULUT SENKRONİZASYONU
    // =========================================================
    function updateDbBadge(connected, labelText) {
      const badge = document.getElementById("dbStatusBadge");
      if (!badge) return;
      badge.textContent = labelText || (connected ? "☁️ Canlı" : "Yerel mod");
      badge.style.background = connected ? "rgba(22, 163, 74, 0.35)" : "rgba(255, 255, 255, 0.18)";
    }

    function handlePassiveRealtimeEvent(messageText) {
      if (!currentUser) return;
      if (isAnyModalOpen()) {
        showNotice(`${messageText} (Açık pencereniz korunuyor; kapatınca veya 'Verileri Yenile' ile güncellenir.)`);
        return;
      }
      syncFromSupabase(false, messageText);
    }

    // ---------------------------------------------------------
    // CANLI GÜNCELLEME: öğrenci kaydı kaydeder kaydetmez öğretmen/veli ekranına düşer
    // ---------------------------------------------------------
    function mapCloudLogRow(r) {
      const stu = state.students.find(s => s.username === r.student_username);
      return {
        studentId: stu ? stu.id : r.student_username,
        track: stu ? inferStudentTrack(stu) : inferStudentTrack({ branch: r.branch }),
        studentNo: stu?.studentNo || "",
        username: r.student_username,
        studentName: r.student_name,
        branch: r.branch,
        date: String(r.log_date || "").slice(0, 10),
        bookTitle: r.book_title || "",
        bookPages: r.book_pages || 0,
        counts: r.counts || {}
      };
    }

    let liveRenderTimer = null;
    let liveNames = new Set();
    function isUserTyping() {
      const el = document.activeElement;
      return el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.closest("#loginSection");
    }
    function scheduleLiveRender() {
      clearTimeout(liveRenderTimer);
      liveRenderTimer = setTimeout(() => {
        if (!currentUser) return;
        if (isUserTyping() || isAnyModalOpen()) return scheduleLiveRender(); // yazarken ekranı bozmayalım
        const tTab = state.activeTeacherTab || "guidance";
        if (currentUser.role !== "teacher" || ["guidance", "analytics", "reports"].includes(tTab)) renderDashboard();
        if (currentUser.role === "teacher" && tTab === "homework") renderTeacherHomework();
        if (liveNames.size && currentUser.role === "teacher") {
          const names = [...liveNames];
          showNotice(`🟢 Canlı: ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` ve ${names.length - 3} öğrenci daha` : ""} soru kaydını güncelledi.`);
        }
        liveNames = new Set();
        updateLastSyncClock("Canlı");
      }, 700);
    }

    function applyRealtimeLog(payload) {
      if (!currentUser) return;
      const row = payload?.new;
      if (!row || !row.student_username || payload.eventType === "DELETE") {
        return debouncedFullSync("Günlük kayıt silindi / değişti.");
      }
      const log = mapCloudLogRow(row);
      const i = state.logs.findIndex(l => (l.username === log.username || l.studentId === log.studentId) && l.date === log.date);
      if (i >= 0) state.logs[i] = { ...state.logs[i], ...log }; else state.logs.push(log);
      saveState();
      if (row.student_username !== currentUser.username) {
        const total = Object.values(log.counts || {}).reduce((a, b) => a + (Number(b) || 0), 0);
        liveNames.add(`${log.studentName || log.username} (${total})`);
      }
      scheduleLiveRender();
    }

    let fullSyncTimer = null;
    function debouncedFullSync(msg) {
      clearTimeout(fullSyncTimer);
      fullSyncTimer = setTimeout(() => handlePassiveRealtimeEvent(msg), 1500);
    }
    let extrasTimer = null;
    function debouncedExtras() {
      clearTimeout(extrasTimer);
      extrasTimer = setTimeout(async () => {
        await loadExtrasFromCloud();
        await loadHomeworkFromCloud();
        scheduleLiveRender();
        if (currentUser?.role === "teacher" && konuVisible() && !kcPop) renderKonuCheck();
        if (document.getElementById("kbOv")) kbRenderCols();
      }, 1200);
    }

    async function setupRealtimeSubscription() {
      if (realtimeChannel && supaClient?.removeChannel) {
        supaClient.removeChannel(realtimeChannel);
        realtimeChannel = null;
      }
      if (!supaClient || typeof supaClient.channel !== "function") return;
      try {
        const { data } = await supaClient.auth.getSession();
        if (data?.session?.access_token) supaClient.realtime?.setAuth?.(data.session.access_token);
      } catch (_) { /* yoksay */ }

      realtimeChannel = supaClient
        .channel("lgs-yks-live-sync")
        .on("postgres_changes", { event: "*", schema: "public", table: "daily_logs" }, payload => {
          applyRealtimeLog(payload);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "homework_status" }, () => debouncedExtras())
        .on("postgres_changes", { event: "*", schema: "public", table: "book_homeworks" }, () => debouncedExtras())
        .on("postgres_changes", { event: "*", schema: "public", table: "help_requests" }, () => debouncedExtras())
        .on("postgres_changes", { event: "*", schema: "public", table: "assignment_submissions" }, () => debouncedExtras())
        .on("postgres_changes", { event: "*", schema: "public", table: "exam_results" }, () => {
          debouncedFullSync("Yeni deneme kaydı algılandı.");
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "student_coaching" }, () => {
          debouncedFullSync("Koçluk notu / geri bildirimi güncellendi.");
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "password_requests" }, () => {
          if (currentUser?.superAdmin) {
            loadPasswordRequests();
            showNotice("Yeni bir şifre talebi geldi.");
          }
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => debouncedComm())
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => debouncedChat())
        .on("postgres_changes", { event: "*", schema: "public", table: "curriculum_progress" }, () => debouncedP4())
        .on("postgres_changes", { event: "*", schema: "public", table: "attendance_sessions" }, () => debouncedAtt())
        .on("postgres_changes", { event: "*", schema: "public", table: "target_programs" }, () => debouncedTgt())
        .on("postgres_changes", { event: "*", schema: "public", table: "student_goals" }, () => { clearTimeout(window.__goalT); window.__goalT = setTimeout(() => loadGoalSettings().then(renderDashboard), 900); })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "telegram_settings" }, () => { clearTimeout(window.__goalT); window.__goalT = setTimeout(() => loadGoalSettings().then(renderDashboard), 900); })
        .on("postgres_changes", { event: "*", schema: "public", table: "student_targets" }, () => debouncedTgt())
        .on("postgres_changes", { event: "*", schema: "public", table: "attendance_marks" }, () => debouncedAtt())
        .on("postgres_changes", { event: "*", schema: "public", table: "practice_items" }, () => debouncedP4())
        .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, () => debouncedComm())
        .on("postgres_changes", { event: "*", schema: "public", table: "meeting_slots" }, () => debouncedComm())
        .subscribe();
    }

    function initSupabaseClient() {
      applyThemeMode(state.theme || "light");
      updateLastSyncClock("Hazır");
      const url = (state.supabase?.url || DEFAULT_SUPABASE_URL).trim();
      const key = (state.supabase?.anonKey || DEFAULT_SUPABASE_KEY).trim();
      if (url && key && window.supabase?.createClient) {
        supaClient = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
        updateDbBadge(true, "☁️ Canlı");
        setupRealtimeSubscription();
        return true;
      }
      supaClient = null;
      updateDbBadge(false, "Yerel mod");
      return false;
    }

    async function activateSupabaseConnection() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) {
        return alert("Supabase ve Telegram ayarları yalnızca Süper Admin ayarlar sekmesinden değiştirilebilir.");
      }
      state.supabase.url = (document.getElementById("cfgSupaUrl").value || DEFAULT_SUPABASE_URL).trim();
      state.supabase.anonKey = (document.getElementById("cfgSupaKey").value || DEFAULT_SUPABASE_KEY).trim();
      state.telegram.teacherChatId = document.getElementById("cfgChatId").value.trim();
      saveState();

      if (!initSupabaseClient()) {
        return showNotice("Ayarlar yerel olarak kaydedildi.");
      }
      await syncFromSupabase(true, "Sınav tarihleri ve Supabase bağlantısı kaydedildi.");
    }

    function downloadFullSystemBackupJson() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) {
        return alert("Tam sistem yedeği alma yetkisi Süper Admin'e aittir.");
      }
      const backupPayload = {
        exportedAt: new Date().toISOString(),
        todayTr: todayStr(0),
        state
      };
      const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `LGS_YKS_Sistem_Yedegi_${todayStr(0)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice("Tam sistem yedeği (.json) indirildi.");
    }

    // =========================================================
    // ÇEVRİMDIŞI ÇALIŞMA: GÖNDERİM KUYRUĞU (OUTBOX)
    // İnternet yokken buluta yazılamayan kayıtlar bu cihazda sıraya alınır,
    // bağlantı gelince otomatik gönderilir. Aynı kayıt için yalnızca son hâl tutulur.
    // =========================================================
    const OUTBOX_KEY = STORAGE_KEY + "_outbox";
    let outboxFlushing = false;

    function loadOutbox() {
      try { const v = JSON.parse(localStorage.getItem(OUTBOX_KEY) || "[]"); return Array.isArray(v) ? v : []; }
      catch (_) { return []; }
    }
    function saveOutbox(list) {
      try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list)); } catch (err) { console.error("outbox save", err); }
      renderNetStatus();
    }

    function isNetworkError(err) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
      const msg = String(err?.message || err || "");
      return /failed to fetch|networkerror|load failed|fetch failed|network request failed|internet/i.test(msg);
    }

    /** item: { k: benzersiz anahtar, type, ... } — aynı anahtar varsa birleştirir. */
    function queueCloudWrite(item) {
      const list = loadOutbox();
      const i = list.findIndex(x => x.k === item.k);
      if (i >= 0) {
        if (item.type === "coach") {
          item.groups = Array.from(new Set([...(list[i].groups || []), ...(item.groups || [])]));
        }
        if (item.type === "examDel" && list[i].type === "exam") { list.splice(i, 1); saveOutbox(list); return; }
        list[i] = { ...item, at: Date.now() };
      } else {
        list.push({ ...item, at: Date.now() });
      }
      saveOutbox(list);
    }

    async function flushOutbox() {
      if (outboxFlushing || !supaClient || navigator.onLine === false) return;
      let list = loadOutbox();
      if (!list.length) return;
      outboxFlushing = true;
      let sent = 0;
      try {
        for (const item of list.slice()) {
          let ok = false;
          try {
            if (item.type === "log") ok = await upsertLogToCloud(item.student, item.date, item.counts, item.bookTitle, item.bookPages, true);
            else if (item.type === "exam") ok = await upsertExamToCloud(item.exam, true);
            else if (item.type === "examDel") ok = await deleteExamFromCloud(item.id, true);
            else if (item.type === "photos") ok = await uploadPendingPhotos(item.studentId);
            else if (item.type === "coach") {
              const stu = state.students.find(s => s.id === item.studentId || s.username === item.username);
              ok = stu ? await upsertCoachingToCloud(stu, item.groups || ["studentGrowth"], true) : true;
            } else ok = true;
          } catch (err) {
            ok = false;
            if (isNetworkError(err)) break;
          }
          if (ok) {
            sent++;
            list = loadOutbox().filter(x => !(x.k === item.k && x.at === item.at));
            saveOutbox(list);
          } else if (navigator.onLine === false) {
            break;
          }
        }
      } finally {
        outboxFlushing = false;
        renderNetStatus();
      }
      if (sent) {
        updateLastSyncClock("Bekleyenler Gönderildi");
        showNotice(`İnternet geldi: bekleyen ${sent} kayıt buluta gönderildi.`);
      }
    }

    function renderNetStatus() {
      const badge = document.getElementById("netStatusBadge");
      const bar = document.getElementById("offlineBar");
      const pending = loadOutbox().length;
      const offline = navigator.onLine === false;
      if (badge) {
        badge.classList.toggle("hidden", !offline && !pending);
        badge.classList.toggle("net-badge-off", offline);
        badge.classList.toggle("net-badge-pending", !offline && pending > 0);
        badge.textContent = offline
          ? `📴 Çevrimdışı${pending ? ` • ${pending} bekleyen` : ""}`
          : `⏳ ${pending} kayıt gönderiliyor`;
      }
      const sn = document.getElementById("saveBarNet");
      if (sn) {
        sn.classList.toggle("hidden", !offline && !pending);
        sn.textContent = offline ? `📶 İnternet yok — kaydın bu cihazda saklanır${pending ? ` (${pending} bekleyen)` : ""}, bağlantı gelince gönderilir.` : `⏳ ${pending} kayıt gönderiliyor…`;
      }
      if (bar) {
        bar.classList.toggle("hidden", !offline || !currentUser);
        bar.textContent = pending
          ? `📴 İnternet yok. ${pending} kayıt bu cihazda güvende; bağlantı gelince otomatik gönderilecek.`
          : "📴 İnternet yok. Girişlerin bu cihazda saklanır, bağlantı gelince otomatik gönderilir.";
      }
    }

    window.addEventListener("online", () => {
      if (supaClient) updateDbBadge(true);
      renderNetStatus();
      flushOutbox();
    });
    window.addEventListener("offline", () => {
      if (supaClient) updateDbBadge(false, "Supabase: Çevrimdışı");
      renderNetStatus();
    });
    setInterval(() => { if (loadOutbox().length) flushOutbox(); }, 60000);

    // Çevrimdışıyken çekilen yanlış fotoğraflarını bağlantı gelince depoya yükler.
    async function uploadPendingPhotos(studentId) {
      const stu = state.students.find(s => s.id === studentId);
      if (!stu || !useCloudPhotos()) return true;
      let changed = false;
      for (const m of (stu.mistakeReviews || [])) {
        if (!m.photoData) continue;
        const blob = await (await fetch(m.photoData)).blob();
        const path = `${stu.username || stu.studentNo}/${m.id}_${Date.now()}.jpg`;
        const { error } = await supaClient.storage.from(MISTAKE_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) { if (isNetworkError(error)) return false; console.error("photo upload", error); continue; }
        m.photoPath = path;
        delete m.photoData;
        changed = true;
      }
      if (changed) {
        saveState();
        await upsertCoachingToCloud(stu, ["studentGrowth"]);
      }
      return true;
    }

    // =========================================================
    // OTURUMU HATIRLAMA (uygulama her açılışta şifre istemez)
    // =========================================================
    function hasStoredSupabaseSession() {
      try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (_) { return false; }
    }

    const REMEMBER_KEY = "lgs_yks_last_login_v1";
    function readRememberedLogin() {
      try { const v = JSON.parse(localStorage.getItem(REMEMBER_KEY) || "null"); return v && v.username ? v : null; } catch (_) { return null; }
    }
    function rememberLogin() {
      if (!currentUser) return;
      const linked = currentUser.role === "parent" ? state.students.find(s => s.id === currentUser.linkedStudentId) : null;
      const rec = { role: currentUser.role, username: linked ? linked.username : currentUser.username, mode: authState.active ? "cloud" : "local", at: Date.now() };
      if (!rec.username) return;
      try { localStorage.setItem(REMEMBER_KEY, JSON.stringify(rec)); } catch (_) { /* depolama kapalı olabilir */ }
      if (rec.mode === "cloud") { state.lastSecureLogin = { role: rec.role, username: rec.username }; saveState(); }
    }
    function forgetLogin() {
      try { localStorage.removeItem(REMEMBER_KEY); } catch (_) { /* yoksay */ }
      state.lastSecureLogin = null;
      saveState();
    }

    /** Hatırlanan kullanıcıdan oturum nesnesini kurar (öğretmen / öğrenci / veli). */
    function userFromRemembered(last) {
      if (last.role === "teacher") {
        const tch = state.teachers.find(t => t.username === last.username);
        return tch ? { role: "teacher", ...tch } : null;
      }
      const stu = state.students.find(s => s.username === last.username);
      if (!stu) return null;
      if (last.role === "parent") {
        return {
          role: "parent", linkedStudentId: stu.id, linkedStudentNo: stu.studentNo,
          name: `${stu.name} Velisi`, branch: stu.branch,
          track: inferStudentTrack(stu), fieldType: inferStudentFieldType(stu)
        };
      }
      state.activeStudentTab = state.activeStudentTab || "stu_entry";
      return { role: "student", ...stu, track: inferStudentTrack(stu), fieldType: inferStudentFieldType(stu) };
    }

    async function resumeSecureSession() {
      if (currentUser) return false;
      const last = readRememberedLogin() || (state.lastSecureLogin ? { ...state.lastSecureLogin, mode: "cloud" } : null);
      if (!last || !last.username) return false;

      // Yerel (bulutsuz) mod: yalnızca bu cihazdaki kayıtla devam et
      if (last.mode === "local" || !supaClient?.auth) {
        const u = userFromRemembered(last);
        if (!u) { forgetLogin(); return false; }
        currentUser = u;
        await afterLogin(true);
        showNotice("Tekrar hoş geldiniz! Oturumunuz hatırlandı.");
        return true;
      }

      // Bulut: Supabase oturumu cihazda saklanır ve süresi dolunca kendiliğinden yenilenir
      let session = null;
      try { ({ data: { session } } = await supaClient.auth.getSession()); } catch (_) { /* ağ sorunu olabilir */ }
      if (!session && hasStoredSupabaseSession() && navigator.onLine !== false) {
        try { const r = await supaClient.auth.refreshSession(); session = r?.data?.session || null; } catch (_) { /* ağ sorunu */ }
      }
      if (!session && !hasStoredSupabaseSession()) {
        // Oturum gerçekten sona ermiş (ör. şifre değişti ya da başka yerden çıkış yapıldı)
        forgetLogin();
        return false;
      }
      const offlineLike = !session; // jeton duruyor ama şu an doğrulanamadı → son eşitlenen verilerle aç
      authState.active = true;
      authState.available = true;
      authState.checked = true;
      if (!offlineLike && navigator.onLine !== false) {
        try { await syncFromSupabase(false); } catch (err) { console.error(err); }
      }
      if (currentUser) return true;
      const u = userFromRemembered(last);
      if (!u) return false;
      currentUser = u;
      await afterLogin(true);
      renderNetStatus();
      showNotice(offlineLike || navigator.onLine === false
        ? "Bağlantı yok: son eşitlenen veriler gösteriliyor. İnternet gelince kendiliğinden güncellenir."
        : "Tekrar hoş geldiniz! Oturumunuz hatırlandı.");
      return true;
    }

    // Uygulama arka plandan dönünce oturumu tazele (telefon / tablet)
    document.addEventListener("visibilitychange", async () => {
      if (document.visibilityState !== "visible" || !currentUser || !authState.active || !supaClient?.auth) return;
      try {
        const { data } = await supaClient.auth.getSession();
        if (data?.session?.access_token) supaClient.realtime?.setAuth?.(data.session.access_token);
      } catch (_) { /* yoksay */ }
    });

    // =========================================================
    // TELEFONA KURULUM (PWA)
    // =========================================================
    let deferredInstallPrompt = null;
    function isStandaloneApp() {
      return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    }
    function isIosSafari() {
      const ua = navigator.userAgent || "";
      return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    }
    function renderInstallHint() {
      const hint = document.getElementById("installHint");
      const btn = document.getElementById("installAppBtn");
      if (isStandaloneApp()) { hint?.classList.add("hidden"); btn?.classList.add("hidden"); return; }
      btn?.classList.toggle("hidden", !deferredInstallPrompt);
      if (!hint) return;
      if (deferredInstallPrompt) {
        hint.innerHTML = `<div class="install-hint"><img src="icons/icon-192.png" alt="" onerror="this.remove()" /><div><strong>📲 Telefonuna uygulama olarak ekle</strong><div style="font-size:0.82rem; margin-top:2px;">Ana ekrandan tek dokunuşla açılır, internet yokken de kayıt girebilirsin.</div><button type="button" class="primary" style="margin-top:8px;" onclick="installApp()">Uygulamayı Yükle</button></div></div>`;
        hint.classList.remove("hidden");
      } else if (isIosSafari()) {
        hint.innerHTML = `<div class="install-hint"><img src="icons/apple-touch-icon.png" alt="" onerror="this.remove()" /><div><strong>📲 iPhone / iPad'e uygulama olarak ekle</strong><div style="font-size:0.82rem; margin-top:2px;">Safari'de alttaki <strong>Paylaş</strong> (kare ve yukarı ok) düğmesine dokun › <strong>Ana Ekrana Ekle</strong> › <strong>Ekle</strong>.</div></div></div>`;
        hint.classList.remove("hidden");
      } else {
        hint.classList.add("hidden");
      }
    }
    async function installApp() {
      if (!deferredInstallPrompt) return renderInstallHint();
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (_) { /* yoksay */ }
      deferredInstallPrompt = null;
      renderInstallHint();
    }
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      renderInstallHint();
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      renderInstallHint();
      showNotice("Uygulama ana ekrana eklendi.");
    });
    function registerServiceWorker() {
      if (!("serviceWorker" in navigator)) return;
      if (!/^https:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
      if (window.self !== window.top) return; // gömülü önizlemelerde kurma
      navigator.serviceWorker.register("sw.js").catch(err => console.warn("Service worker kurulamadı:", err?.message || err));
    }

    async function syncFromSupabase(showAlert = false, customNotice = "") {
      document.body.classList.add("syncing");
      try { return await syncFromSupabaseInner(showAlert, customNotice); }
      finally { document.body.classList.remove("syncing"); document.body.classList.add("synced-once"); }
    }
    async function syncFromSupabaseInner(showAlert = false, customNotice = "") {
      if (!supaClient) {
        if (showAlert) alert("Bulut bağlantısı kurulamadı; yerel veriler gösteriliyor.");
        renderDashboard();
        return;
      }
      document.getElementById("syncProgressBar")?.classList.remove("hidden");
      if (navigator.onLine !== false && loadOutbox().length) {
        try { await flushOutbox(); } catch (err) { console.error(err); }
      }
      try {
        const [brRes, profRes, coachRes, logRes, exRes] = await Promise.all([
          supaClient.from("branches").select("name").order("name"),
          supaClient.from("profiles").select("*"),
          supaClient.from("student_coaching").select("*"),
          supaClient.from("daily_logs").select("*").order("log_date", { ascending: false }),
          supaClient.from("exam_results").select("*").order("exam_date", { ascending: false })
        ]);

        if (brRes.error || profRes.error || logRes.error || exRes.error) {
          throw new Error((brRes.error || profRes.error || logRes.error || exRes.error).message);
        }

        updateDbBadge(true, "☁️ Canlı");
        updateLastSyncClock("Bulut Eşitlendi");
        await loadExamDatesFromCloud();
        await loadExtrasFromCloud();
        await loadHomeworkFromCloud();

        if (brRes.data?.length) {
          state.branches = Array.from(new Set([...state.branches, ...brRes.data.map(b => b.name)]));
        }

        if (profRes.data?.length && authState.active) {
          // Güvenli modda kişi listesi tamamen buluttaki (yetkili olunan) profillerden gelir.
          const cloudNames = new Set(profRes.data.map(p => p.username));
          state.students = state.students.filter(s => cloudNames.has(s.username));
          state.teachers = state.teachers.filter(t => cloudNames.has(t.username));
        }

        if (profRes.data?.length) {
          profRes.data.forEach(p => {
            if (p.role === "teacher") {
              const existingT = state.teachers.find(t => t.username === p.username);
              if (existingT) {
                existingT.name = p.full_name || existingT.name;
                existingT.superAdmin = authState.active ? Boolean(p.is_super_admin) : Boolean(p.is_super_admin || existingT.superAdmin);
                existingT.hasAuth = Boolean(p.auth_id);
                existingT.subjects = Array.isArray(p.subjects) ? p.subjects : (existingT.subjects || []);
                existingT.teachBranches = Array.isArray(p.teach_branches) ? p.teach_branches : (existingT.teachBranches || []);
                if (authState.active) existingT.password = null;
              } else {
                state.teachers.push({
                  id: p.id || ("t_" + p.username),
                  username: p.username,
                  password: authState.active ? null : "123",
                  name: p.full_name || p.username,
                  superAdmin: Boolean(p.is_super_admin),
                  hasAuth: Boolean(p.auth_id),
                  subjects: Array.isArray(p.subjects) ? p.subjects : [],
                  teachBranches: Array.isArray(p.teach_branches) ? p.teach_branches : []
                });
              }
            } else if (p.role === "student") {
              const existingS = state.students.find(s => s.username === p.username);
              const inferredTrack = p.track || inferStudentTrack({ branch: p.branch, grade: p.grade });
              const inferredField = p.field_type || inferStudentFieldType({ track: inferredTrack, branch: p.branch });
              if (existingS) {
                existingS.studentNo = p.student_no || existingS.studentNo;
                existingS.name = p.full_name || existingS.name;
                existingS.branch = p.branch || existingS.branch;
                existingS.track = inferredTrack;
                existingS.grade = p.grade || existingS.grade || null;
                existingS.fieldType = inferredField;
                existingS.mentorUsername = p.mentor_username || existingS.mentorUsername;
                existingS.hasAuth = Boolean(p.auth_id);
                if (authState.active) existingS.password = null;
              } else {
                state.students.push({
                  id: p.id || ("s_" + p.username),
                  track: inferredTrack,
                  grade: p.grade || null,
                  fieldType: inferredField,
                  studentNo: p.student_no || "",
                  username: p.username,
                  password: authState.active ? null : "123",
                  hasAuth: Boolean(p.auth_id),
                  name: p.full_name || p.username,
                  branch: p.branch || "8-A",
                  mentorUsername: p.mentor_username || "yakup",
                  specialNote: "",
                  actionTask: "",
                  actionDueDate: "",
                  actionCompleted: false,
                  actionCompletedAt: "",
                  noteReadAt: "",
                  studentFeedback: "",
                  parentNoteToStudent: "",
                  parentNoteToStudentAt: "",
                  parentNoteToTeacher: "",
                  parentNoteToTeacherAt: "",
                  parentNotesHistory: [],
                  targetGoalLabel: "",
                  targetNet: 0,
                  habitContract: "Günlük düzenli tekrar",
                  habitDays: [false, false, false, false, false, false, false],
                  focusMinutesToday: 0,
                  weeklyCheckin: { best: "", hard: "", updatedAt: "" },
                  mistakeReviews: [],
                  coachingMeetings: [],
                  noteUpdatedAt: "",
                  noteAuthor: ""
                });
              }
            }
          });
        }

        if (coachRes.data?.length) {
          coachRes.data.forEach(c => {
            const stu = state.students.find(s => s.username === c.student_username);
            if (stu) {
              stu.specialNote = c.special_note || "";
              stu.actionTask = c.action_task || "";
              stu.actionDueDate = c.action_due_date || "";
              stu.actionCompleted = Boolean(c.action_completed);
              stu.noteUpdatedAt = c.note_updated_at || "";
              stu.noteAuthor = c.note_author || "";

              // Yeni sütunlar: yalnızca bulutta değer varsa (null değilse) yereli günceller.
              // Böylece SQL eklenmeden önce bu tarayıcıda yazılmış notlar silinmez.
              const take = (col, setter) => {
                if (Object.prototype.hasOwnProperty.call(c, col) && c[col] !== null && c[col] !== undefined) setter(c[col]);
              };
              take("action_completed_at", v => { stu.actionCompletedAt = v; });
              take("note_read_at", v => { stu.noteReadAt = v; });
              take("student_feedback", v => { stu.studentFeedback = v; });
              take("parent_note_to_student", v => { stu.parentNoteToStudent = v; });
              take("parent_note_to_student_at", v => { stu.parentNoteToStudentAt = v; });
              take("parent_note_to_teacher", v => { stu.parentNoteToTeacher = v; });
              take("parent_note_to_teacher_at", v => { stu.parentNoteToTeacherAt = v; });
              take("parent_notes_history", v => { if (Array.isArray(v)) stu.parentNotesHistory = v; });
              take("parent_note_read_at", v => { stu.parentNoteReadAt = v; });
              take("parent_note_reaction", v => { stu.parentNoteReaction = v; });
              take("parent_note_reaction_at", v => { stu.parentNoteReactionAt = v; });
              take("target_goal_label", v => { stu.targetGoalLabel = v; });
              take("target_net", v => { stu.targetNet = Number(v) || 0; });
              take("habit_contract", v => { stu.habitContract = v; });
              take("habit_days", v => { if (Array.isArray(v) && v.length === 7) stu.habitDays = v.map(Boolean); });
              take("weekly_checkin", v => { if (v && typeof v === "object") stu.weeklyCheckin = { best: "", hard: "", updatedAt: "", ...v }; });
              take("mistake_reviews", v => { if (Array.isArray(v)) stu.mistakeReviews = v.map(m => ({ reason: "Konu Eksikliği", ...m })); });
              take("focus_minutes_today", v => { stu.focusMinutesToday = Number(v) || 0; });
              take("focus_date", v => { stu.focusDate = v; });
              take("coaching_meetings", v => { if (Array.isArray(v)) stu.coachingMeetings = v; });
              take("weekly_plan", v => { if (v && Array.isArray(v.items)) stu.weeklyPlan = v; });
              take("exam_reflections", v => { if (v && typeof v === "object" && !Array.isArray(v)) stu.examReflections = v; });
            }
          });
          if (coachRes.data[0]) {
            knownCoachingColumns = Object.keys(coachRes.data[0]);
            coachingExtraColumnsMissing = ALL_EXTRA_COACHING_COLUMNS.some(c => !knownCoachingColumns.includes(c));
          }
          renderCoachingSyncStatus();
        }

        if (logRes.data) {
          state.logs = logRes.data.map(r => {
            const stu = state.students.find(s => s.username === r.student_username);
            return {
              studentId: stu ? stu.id : r.student_username,
              track: stu ? inferStudentTrack(stu) : inferStudentTrack({ branch: r.branch }),
              studentNo: stu?.studentNo || "",
              username: r.student_username,
              studentName: r.student_name,
              branch: r.branch,
              date: r.log_date,
              bookTitle: r.book_title || "",
              bookPages: r.book_pages || 0,
              counts: r.counts || {}
            };
          });
        }
        if (exRes.data) {
          state.exams = exRes.data.map(e => {
            const stu = state.students.find(s => s.username === e.student_username);
            const track = stu ? inferStudentTrack(stu) : inferStudentTrack({ branch: e.branch });
            return {
              id: e.id,
              studentId: stu ? stu.id : e.student_username,
              track,
              fieldType: stu ? inferStudentFieldType(stu) : (track === "YKS" ? "SAY" : "LGS"),
              examType: e.exam_type || (isYksFam(track) ? "TYT" : "LGS"),
              studentNo: stu?.studentNo || "",
              username: e.student_username,
              studentName: e.student_name || stu?.name || e.student_username,
              branch: e.branch || stu?.branch || "8-A",
              name: e.exam_name,
              date: e.exam_date,
              errorTag: e.error_tag || "Genel Değerlendirme",
              topicNote: e.topic_note || "",
              subjects: e.subject_details || {},
              correct: e.correct_count,
              wrong: e.wrong_count,
              net: Number(e.net_total),
              score: Number(e.estimated_score)
            };
          });
        }

        saveState();
        populateTeacherSelectors();
        if (currentUser?.role === "student") {
          loadStudentTodayForm();
          loadStudentCoachTab();
        } else if (currentUser?.role === "teacher") {
          loadTeacherDateEditor();
        }
        renderDashboard();
        if (customNotice) showNotice(customNotice);
        else if (showAlert) showNotice("Veriler güncellendi.");
      } catch (err) {
        console.error(err);
        updateDbBadge(false, "Bağlantı hatası");
        if (showAlert) alert("Veriler yenilenemedi: " + (err.message || ""));
      } finally {
        document.getElementById("syncProgressBar")?.classList.add("hidden");
      }
    }

    async function upsertLogToCloud(student, dateStr, counts, bookTitle, bookPages, fromOutbox = false) {
      if (!supaClient) return true;
      const queue = () => {
        if (!fromOutbox) queueCloudWrite({
          k: `log:${student.username}:${dateStr}`, type: "log", date: dateStr, counts, bookTitle, bookPages,
          student: { username: student.username, name: student.name, branch: student.branch }
        });
        return false;
      };
      if (navigator.onLine === false) return queue();
      let error;
      try {
       ({ error } = await supaClient.from("daily_logs").upsert({
        student_username: student.username,
        student_name: student.name,
        branch: student.branch,
        log_date: dateStr,
        book_title: bookTitle,
        book_pages: bookPages,
        counts,
        updated_at: new Date().toISOString()
      }, { onConflict: "student_username,log_date" }));
      } catch (err) { error = err; }
      if (error) {
        console.error("daily_logs upsert error:", error);
        if (isNetworkError(error)) return queue();
        return fromOutbox; // kalıcı hata: kuyrukta sonsuza dek bekletme
      }
      updateLastSyncClock("Buluta Yazıldı");
      return true;
    }

    async function upsertExamToCloud(examObj, fromOutbox = false) {
      if (!supaClient) return true;
      const queue = () => { if (!fromOutbox) queueCloudWrite({ k: `exam:${examObj.id}`, type: "exam", exam: examObj }); return false; };
      if (navigator.onLine === false) return queue();
      let error;
      try {
       ({ error } = await supaClient.from("exam_results").upsert({
        id: examObj.id,
        student_username: examObj.username,
        student_name: examObj.studentName,
        branch: examObj.branch,
        exam_name: examObj.name,
        exam_date: examObj.date,
        error_tag: examObj.errorTag || "Genel Değerlendirme",
        topic_note: examObj.topicNote || "",
        subject_details: examObj.subjects || {},
        correct_count: examObj.correct,
        wrong_count: examObj.wrong,
        net_total: examObj.net,
        estimated_score: examObj.score
      }, { onConflict: "student_username,exam_name,exam_date" }));
      } catch (err) { error = err; }
      if (error) {
        console.error("exam_results upsert error:", error);
        if (isNetworkError(error)) return queue();
        return fromOutbox;
      }
      updateLastSyncClock("Buluta Yazıldı");
      return true;
    }

    async function deleteExamFromCloud(examId, fromOutbox = false) {
      if (!supaClient) return true;
      const queue = () => { if (!fromOutbox) queueCloudWrite({ k: `exam:${examId}`, type: "examDel", id: examId }); return false; };
      if (navigator.onLine === false) return queue();
      let error;
      try { ({ error } = await supaClient.from("exam_results").delete().eq("id", examId)); } catch (err) { error = err; }
      if (error) {
        console.error("exam_results delete error:", error);
        if (isNetworkError(error)) return queue();
        return fromOutbox;
      }
      return true;
    }

    /*
     * student_coaching tablosu alan grupları.
     * Her işlem yalnızca KENDİ alanlarını buluta yazar; böylece örneğin öğrencinin
     * "okudum" işareti, velinin az önce gönderdiği notun üzerine eski veri yazmaz.
     *   teacher       → öğretmen notu & haftalık görev
     *   studentAction → öğrencinin görev tamamlama, okundu, geri bildirim
     *   parentNotes   → velinin öğrenciye / öğretmene notları + geçmiş
     *   parentReaction→ öğrencinin veli notunu okuması & tepkisi
     *   studentGrowth → hedef net, alışkanlık sözü, öz-değerlendirme, yanlış tekrar listesi, odak süresi
     *   meetings      → öğretmenin görüşme & aksiyon defteri
     */
    const LEGACY_COACHING_COLUMNS = ["student_username", "special_note", "action_task", "action_due_date", "action_completed", "note_updated_at", "note_author", "updated_at"];
    let coachingExtraColumnsMissing = false;
    let knownCoachingColumns = null; // Buluttan okunan satırdaki gerçek sütunlar (eksik sütun durumunda yedek)
    const ALL_EXTRA_COACHING_COLUMNS = [
      "action_completed_at", "note_read_at", "student_feedback",
      "parent_note_to_student", "parent_note_to_student_at", "parent_note_to_teacher", "parent_note_to_teacher_at",
      "parent_notes_history", "parent_note_read_at", "parent_note_reaction", "parent_note_reaction_at",
      "target_goal_label", "target_net", "habit_contract", "habit_days", "weekly_checkin",
      "mistake_reviews", "focus_minutes_today", "focus_date", "coaching_meetings",
      "weekly_plan", "exam_reflections"
    ];

    function buildCoachingPayload(stu, groups) {
      const p = { student_username: stu.username, updated_at: new Date().toISOString() };
      if (groups.includes("teacher")) {
        Object.assign(p, {
          special_note: stu.specialNote || "",
          action_task: stu.actionTask || "",
          action_due_date: stu.actionDueDate || "",
          action_completed: Boolean(stu.actionCompleted),
          action_completed_at: stu.actionCompletedAt || "",
          note_updated_at: stu.noteUpdatedAt || "",
          note_author: stu.noteAuthor || ""
        });
      }
      if (groups.includes("studentAction")) {
        Object.assign(p, {
          action_completed: Boolean(stu.actionCompleted),
          action_completed_at: stu.actionCompletedAt || "",
          note_read_at: stu.noteReadAt || "",
          student_feedback: stu.studentFeedback || ""
        });
      }
      if (groups.includes("parentNotes")) {
        Object.assign(p, {
          parent_note_to_student: stu.parentNoteToStudent || "",
          parent_note_to_student_at: stu.parentNoteToStudentAt || "",
          parent_note_to_teacher: stu.parentNoteToTeacher || "",
          parent_note_to_teacher_at: stu.parentNoteToTeacherAt || "",
          parent_notes_history: Array.isArray(stu.parentNotesHistory) ? stu.parentNotesHistory.slice(0, 20) : [],
          parent_note_read_at: stu.parentNoteReadAt || "",
          parent_note_reaction: stu.parentNoteReaction || "",
          parent_note_reaction_at: stu.parentNoteReactionAt || ""
        });
      }
      if (groups.includes("studentGrowth")) {
        Object.assign(p, {
          target_goal_label: stu.targetGoalLabel || "",
          target_net: Number(stu.targetNet) || 0,
          habit_contract: stu.habitContract || "",
          habit_days: Array.isArray(stu.habitDays) ? stu.habitDays.map(Boolean) : [false, false, false, false, false, false, false],
          weekly_checkin: stu.weeklyCheckin || { best: "", hard: "", updatedAt: "" },
          mistake_reviews: Array.isArray(stu.mistakeReviews) ? stu.mistakeReviews.map(({ photoData, ...rest }) => rest) : [],
          focus_minutes_today: getFocusMinutesToday(stu),
          focus_date: stu.focusDate || ""
        });
      }
      if (groups.includes("reflections")) {
        Object.assign(p, { exam_reflections: stu.examReflections && typeof stu.examReflections === "object" ? stu.examReflections : {} });
      }
      if (groups.includes("plan")) {
        Object.assign(p, { weekly_plan: stu.weeklyPlan && Array.isArray(stu.weeklyPlan.items) ? stu.weeklyPlan : { items: [] } });
      }
      if (groups.includes("meetings")) {
        Object.assign(p, {
          coaching_meetings: Array.isArray(stu.coachingMeetings) ? stu.coachingMeetings.slice(0, 50) : []
        });
      }
      if (groups.includes("parentReaction")) {
        Object.assign(p, {
          parent_note_read_at: stu.parentNoteReadAt || "",
          parent_note_reaction: stu.parentNoteReaction || "",
          parent_note_reaction_at: stu.parentNoteReactionAt || ""
        });
      }
      return p;
    }

    async function upsertCoachingToCloud(stu, groups = ["teacher"], fromOutbox = false) {
      if (!supaClient || !stu) return true;
      const queue = () => {
        if (!fromOutbox) queueCloudWrite({ k: `coach:${stu.username}`, type: "coach", studentId: stu.id, username: stu.username, groups });
        renderCoachingSyncStatus();
        return false;
      };
      if (navigator.onLine === false) return queue();
      const payload = buildCoachingPayload(stu, groups);
      let error;
      try {
        ({ error } = await supaClient.from("student_coaching").upsert(payload, { onConflict: "student_username" }));
      } catch (err) { error = err; }
      if (error && isNetworkError(error)) return queue();

      // Yeni sütunlar henüz eklenmediyse: eski sütunlarla tekrar dene ve yöneticiyi uyar.
      const isMissingColumn = error && (error.code === "PGRST204" || error.code === "42703" || /column/i.test(error.message || ""));
      if (isMissingColumn) {
        coachingExtraColumnsMissing = true;
        const allowed = new Set([...LEGACY_COACHING_COLUMNS, ...(knownCoachingColumns || [])]);
        const legacy = {};
        Object.keys(payload).forEach(k => { if (allowed.has(k)) legacy[k] = payload[k]; });
        if (Object.keys(legacy).length > 2) {
          ({ error } = await supaClient.from("student_coaching").upsert(legacy, { onConflict: "student_username" }));
        } else {
          error = null;
        }
        if (currentUser?.role === "teacher" && currentUser.superAdmin) {
          showNotice("Supabase'deki student_coaching tablosunda bazı yeni sütunlar eksik. Ayarlar › Süper Admin bölümündeki güncel SQL'i çalıştırın.");
        }
      }
      // Satır ilk kez oluşturuluyorsa ve tabloda zorunlu (NOT NULL) öğretmen alanları varsa: onlarla birlikte tekrar dene.
      if (error && error.code === "23502") {
        const full = { ...buildCoachingPayload(stu, ["teacher"]), ...payload };
        if (coachingExtraColumnsMissing) Object.keys(full).forEach(k => { if (!LEGACY_COACHING_COLUMNS.includes(k) && !(knownCoachingColumns || []).includes(k)) delete full[k]; });
        ({ error } = await supaClient.from("student_coaching").upsert(full, { onConflict: "student_username" }));
      }
      if (error) console.error("student_coaching upsert error:", error);
      else updateLastSyncClock("Buluta Yazıldı");
      renderCoachingSyncStatus();
      return error ? fromOutbox : true;
    }

    function renderCoachingSyncStatus() {
      const el = document.getElementById("coachingSyncStatus");
      if (!el) return;
      if (!supaClient) {
        el.innerHTML = `<span class="pill pill-amber">Yerel mod</span> Supabase bağlı değil; notlar yalnızca bu tarayıcıda tutuluyor.`;
      } else if (coachingExtraColumnsMissing) {
        const missing = knownCoachingColumns ? ALL_EXTRA_COACHING_COLUMNS.filter(c => !knownCoachingColumns.includes(c)) : [];
        el.innerHTML = `<span class="pill pill-red">Sütunlar eksik</span> Bazı veriler buluta yazılamıyor${missing.length ? ` (${missing.length} sütun eksik: ${escapeHtml(missing.slice(0, 4).join(", "))}${missing.length > 4 ? "…" : ""})` : ""}. Aşağıdaki güncel SQL'i Supabase'de bir kez çalıştırın.`;
      } else {
        el.innerHTML = `<span class="pill pill-green">Hazır</span> Öğretmen notları, veli notları, okundu bilgisi, tepkiler, hedef net, tekrar listesi, alışkanlık sözü, odak süresi ve görüşme defteri Supabase ile eşitleniyor.`;
      }
    }

    const COACHING_MIGRATION_SQL = `-- LGS & YKS Takip: veli notları, öğrenci etkileşimleri, hedef/tekrar/alışkanlık verileri
-- ve öğretmen görüşme defterini buluta taşır.
-- Supabase > SQL Editor'de bir kez çalıştırın. Tekrar çalıştırmak zararsızdır.
alter table public.student_coaching
  add column if not exists action_completed_at      text,
  add column if not exists note_read_at             text,
  add column if not exists student_feedback         text,
  add column if not exists parent_note_to_student    text,
  add column if not exists parent_note_to_student_at text,
  add column if not exists parent_note_to_teacher    text,
  add column if not exists parent_note_to_teacher_at text,
  add column if not exists parent_notes_history      jsonb,
  add column if not exists parent_note_read_at       text,
  add column if not exists parent_note_reaction      text,
  add column if not exists parent_note_reaction_at   text,
  -- Öğrencinin hedef, alışkanlık, tekrar ve odak verileri
  add column if not exists target_goal_label        text,
  add column if not exists target_net               numeric,
  add column if not exists habit_contract           text,
  add column if not exists habit_days               jsonb,
  add column if not exists weekly_checkin           jsonb,
  add column if not exists mistake_reviews          jsonb,
  add column if not exists focus_minutes_today      integer,
  add column if not exists focus_date               text,
  -- Öğretmenin görüşme & aksiyon defteri
  add column if not exists coaching_meetings        jsonb,
  -- Haftalık plan & deneme sonrası öz-analiz
  add column if not exists weekly_plan              jsonb,
  add column if not exists exam_reflections         jsonb;

-- Sütun listesini PostgREST önbelleğine hemen tanıt:
notify pgrst, 'reload schema';`;

    function copyCoachingMigrationSql() {
      copyTextWithFeedback(COACHING_MIGRATION_SQL, "Supabase SQL komutu panoya kopyalandı");
    }

    /** Bu tarayıcıdaki tüm koçluk / veli notu verilerini tek seferde buluta yazar */
    async function pushAllCoachingToCloud() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) {
        return alert("Bu işlem yalnızca Süper Admin tarafından yapılabilir.");
      }
      if (!supaClient) return alert("Supabase bağlantısı yok.");
      if (!await uiConfirm(`Bu tarayıcıdaki ${state.students.length} öğrencinin koçluk notları, veli notları, öğrenci geri bildirimleri, hedef/tekrar/alışkanlık verileri ve görüşme defteri buluta yazılacak. Buluttaki aynı alanların üzerine yazılır. Devam edilsin mi?`)) return;
      document.getElementById("syncProgressBar")?.classList.remove("hidden");
      for (const stu of state.students) {
        await upsertCoachingToCloud(stu, ["teacher", "studentAction", "parentNotes", "studentGrowth", "meetings", "plan", "reflections"]);
      }
      document.getElementById("syncProgressBar")?.classList.add("hidden");
      showNotice(coachingExtraColumnsMissing
        ? "Yalnızca tabloda bulunan sütunlar aktarıldı; tamamı için önce güncel SQL'i çalıştırın."
        : `${state.students.length} öğrencinin tüm koçluk, veli ve gelişim verileri buluta aktarıldı.`);
    }
