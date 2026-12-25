    // =========================================================
    // GÜVENLİ GİRİŞ (Supabase Auth) & HESAP YÖNETİMİ
    // ---------------------------------------------------------
    // Supabase'de "supabase_guvenlik_kurulum.sql" çalıştırıldıysa giriş
    // Supabase Auth ile yapılır; şifreler tarayıcıda değil sunucuda doğrulanır
    // ve her kullanıcı yalnızca yetkili olduğu verileri görür (RLS).
    // Kurulum yapılmadıysa eski yerel giriş çalışmaya devam eder.
    // =========================================================
    const authState = { checked: false, available: false, active: false, lastError: "" };

    /** Sunucuda resolve_login() kurulu mu? (kurulum yapıldı mı) */
    async function detectAuthAvailability() {
      authState.checked = true;
      if (!supaClient?.rpc) {
        authState.available = false;
        return false;
      }
      try {
        const { error } = await supaClient.rpc("resolve_login", { p_key: "__kontrol__", p_role: "student" });
        authState.available = !error;
        authState.lastError = error ? (error.message || "") : "";
        if (!error && !state.authEnforced) {
          state.authEnforced = true;
          saveState();
        }
      } catch (err) {
        authState.available = false;
        authState.lastError = err?.message || "";
      }
      renderSecurityStatus();
      return authState.available;
    }

    /** Bu girişte güvenli (Auth) mod mu kullanılacak? */
    async function useSecureAuth() {
      if (!authState.available) await detectAuthAvailability();
      if (authState.available) return true;
      if (state.authEnforced) {
        throw new Error("Güvenli giriş sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.");
      }
      return false;
    }

    function setLoginBusy(busy) {
      document.querySelectorAll("#loginSection button").forEach(b => { b.disabled = busy; });
      document.getElementById("loginSection")?.classList.toggle("is-busy", busy);
    }

    /**
     * Supabase Auth ile giriş. roleKey: "student" (öğrenci & veli) | "teacher".
     * Başarılıysa buluttaki verileri çeker ve kullanıcının profilini döndürür.
     */
    async function authLogin(roleKey, key, password) {
      const genericErr = roleKey === "teacher"
        ? "Kullanıcı adı veya şifre hatalı."
        : "Öğrenci numarası veya şifre hatalı.";
      const okul = currentSchoolSlug();
      const { data: email, error } = await supaClient.rpc("resolve_login", okul ? { p_key: key, p_role: roleKey, p_school: okul } : { p_key: key, p_role: roleKey });
      if (error) throw new Error("Giriş servisine ulaşılamadı. Lütfen tekrar deneyin.");
      if (!email) throw new Error(genericErr);

      const { data, error: signErr } = await supaClient.auth.signInWithPassword({ email, password });
      if (signErr || !data?.user) throw new Error(genericErr);

      const { data: prof } = await supaClient.from("profiles").select("*").eq("auth_id", data.user.id).maybeSingle();
      if (!prof || prof.role !== roleKey) {
        await supaClient.auth.signOut();
        throw new Error("Bu hesap bu giriş türü için yetkili değil.");
      }
      authState.active = true;
      authState.schoolId = prof.school_id || null;
      authState.platformAdmin = Boolean(prof.is_platform_admin);
      try { localStorage.setItem("ykp_platform_admin", authState.platformAdmin ? "1" : ""); } catch (_) {}
      if (prof.school_id) { try { const { data: sc } = await supaClient.from("schools").select("name").eq("id", prof.school_id).maybeSingle(); authState.schoolName = sc?.name || ""; } catch (_) {} }
      if (prof.role === "teacher" && prof.is_super_admin) {
        await offerLocalDataMigration(prof.username);
      }
      await syncFromSupabase(false);
      return prof;
    }

    /**
     * İlk güvenli Süper Admin girişinde: bu cihazda olup bulutta olmayan öğrenci, öğretmen,
     * günlük kayıt, deneme ve koçluk verilerini buluta aktarmayı teklif eder.
     * (Güvenli moddan önce bulut erişimi kapalıydı; tüm veriler tarayıcıda tutuluyordu.)
     */
    async function offerLocalDataMigration(myUsername) {
      if (state.localMigrationDone) return;
      const { data: cloudProfiles, error } = await supaClient.from("profiles").select("username");
      if (error) return;
      const cloudSet = new Set((cloudProfiles || []).map(p => p.username));
      const stuOnly = state.students.filter(s => s.username && !cloudSet.has(s.username));
      const tchOnly = state.teachers.filter(t => t.username && t.username !== myUsername && !cloudSet.has(t.username));
      const names = new Set(stuOnly.map(s => s.username));
      const logs = state.logs.filter(l => names.has(l.username));
      const exams = state.exams.filter(e => names.has(e.username));
      if (!stuOnly.length && !tchOnly.length) {
        state.localMigrationDone = true;
        saveState();
        return;
      }

      // Her durumda önce bu cihaza otomatik yedek
      try { localStorage.setItem(`${STORAGE_KEY}_yedek_${todayStr(0)}`, JSON.stringify(state)); } catch (_) { /* yoksay */ }

      const sample = stuOnly.slice(0, 5).map(s => s.name).join(", ");
      const ok = await uiConfirm(
        `Bu cihazda bulutta olmayan veriler bulundu:\n\n` +
        `• ${stuOnly.length} öğrenci (${sample}${stuOnly.length > 5 ? "…" : ""})\n` +
        `• ${tchOnly.length} öğretmen\n• ${logs.length} günlük soru kaydı\n• ${exams.length} deneme\n\n` +
        `Bunlar buluta aktarılsın mı?\n\n` +
        `Not: Bunlar uygulamanın örnek/deneme verileriyse "İptal"e basın. Her iki durumda da bu cihaza otomatik yedek alındı.`
      );
      if (!ok) {
        state.localMigrationDone = true;
        saveState();
        return;
      }

      document.getElementById("syncProgressBar")?.classList.remove("hidden");
      const fail = [];
      const run = async (label, promise) => {
        const { error: e } = await promise;
        if (e) fail.push(`${label}: ${e.message}`);
      };
      try {
        await run("Şubeler", supaClient.from("branches").upsert(state.branches.map(name => ({ name })), { onConflict: "school_id,name" }));
        if (tchOnly.length) {
          await run("Öğretmenler", supaClient.from("profiles").upsert(tchOnly.map(t => ({
            username: t.username, role: "teacher", full_name: t.name, is_super_admin: false
          })), { onConflict: "username" }));
        }
        await run("Öğrenciler", supaClient.from("profiles").upsert(stuOnly.map(s => ({
          username: s.username,
          role: "student",
          full_name: s.name,
          student_no: s.studentNo || "",
          branch: s.branch || "8-A",
          track: inferStudentTrack(s),
          field_type: inferStudentFieldType(s),
          mentor_username: s.mentorUsername || myUsername,
          is_super_admin: false
        })), { onConflict: "username" }));
        for (let i = 0; i < logs.length; i += 200) {
          await run("Günlük kayıtlar", supaClient.from("daily_logs").upsert(logs.slice(i, i + 200).map(l => ({
            student_username: l.username, student_name: l.studentName, branch: l.branch, log_date: l.date,
            book_title: l.bookTitle || "", book_pages: Number(l.bookPages) || 0, counts: l.counts || {},
            updated_at: new Date().toISOString()
          })), { onConflict: "student_username,log_date" }));
        }
        for (let i = 0; i < exams.length; i += 200) {
          await run("Denemeler", supaClient.from("exam_results").upsert(exams.slice(i, i + 200).map(e => ({
            id: String(e.id), student_username: e.username, student_name: e.studentName, branch: e.branch,
            exam_name: e.name, exam_date: e.date, error_tag: e.errorTag || "Genel Değerlendirme",
            topic_note: e.topicNote || "", subject_details: e.subjects || {}, correct_count: e.correct,
            wrong_count: e.wrong, net_total: e.net, estimated_score: e.score
          })), { onConflict: "student_username,exam_name,exam_date" }));
        }
        await run("Koçluk notları", supaClient.from("student_coaching").upsert(
          stuOnly.map(s => buildCoachingPayload(s, ["teacher", "studentAction", "parentNotes", "studentGrowth", "meetings", "plan", "reflections"])),
          { onConflict: "student_username" }
        ));
      } finally {
        document.getElementById("syncProgressBar")?.classList.add("hidden");
      }
      if (fail.length) {
        alert("Aktarımın bir kısmı tamamlanamadı (yerel yedek duruyor):\n\n" + fail.join("\n"));
      } else {
        state.localMigrationDone = true;
        saveState();
        showNotice(`${stuOnly.length} öğrenci, ${logs.length} günlük kayıt ve ${exams.length} deneme buluta aktarıldı. Şimdi Ayarlar › Süper Admin › "Hesabı Olmayanlara Hesap Aç" ile giriş bilgilerini oluşturun.`);
      }
    }

    /** Çıkışta: oturumu kapat ve bu cihazdaki bulut verisi önbelleğini temizle */
    async function endSecureSession() {
      if (!authState.active) return;
      authState.active = false;
      state.students = [];
      state.teachers = [];
      state.logs = [];
      state.exams = [];
      if (state.telegram) state.telegram.history = [];
      saveState();
      try { await supaClient?.auth?.signOut(); } catch (_) { /* yoksay */ }
    }

    /** admin-users Edge Function çağrısı (öğretmen / Süper Admin) */
    async function callAdminUsers(action, payload = {}) {
      if (!supaClient?.functions) throw new Error("Supabase bağlantısı yok.");
      const { data, error } = await supaClient.functions.invoke("admin-users", { body: { action, ...payload } });
      if (error) {
        let msg = error.message || "İşlem başarısız.";
        try {
          const ctx = await error.context?.json?.();
          if (ctx?.error) msg = ctx.error;
        } catch (_) { /* yoksay */ }
        if (/Failed to send|not found|404/i.test(msg)) msg = "admin-users Edge Function bulunamadı. Kurulum adımlarını kontrol edin.";
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);
      return data || {};
    }

    // ----- Giriş bilgileri penceresi (şifreler yalnızca bir kez gösterilir) -----
    let lastCredentials = [];

    function showCredentialsModal(list, title = "🔑 Giriş Bilgileri") {
      lastCredentials = Array.isArray(list) ? list : [];
      if (!lastCredentials.length) return;
      document.getElementById("credentialsTitle").textContent = title;
      document.getElementById("credentialsTableBox").innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ad Soyad</th><th>Rol</th><th>Kullanıcı Adı (Öğretmen)</th><th>Öğrenci No (Giriş)</th><th>Geçici Şifre</th></tr></thead>
            <tbody>
              ${lastCredentials.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.full_name || c.username)}</strong></td>
                  <td>${c.role === "teacher" ? "Öğretmen" : "Öğrenci / Veli"}</td>
                  <td>${c.role === "teacher" ? `<code>${escapeHtml(c.username)}</code>` : '<span class="muted">—</span>'}</td>
                  <td>${c.role === "teacher" ? "-" : `<code>${escapeHtml(c.student_no || c.username)}</code>`}</td>
                  <td><code style="font-size:0.95rem;">${escapeHtml(c.password)}</code></td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      document.getElementById("credentialsModal").classList.remove("hidden");
    }

    function closeCredentialsModal() {
      document.getElementById("credentialsModal")?.classList.add("hidden");
    }

    function credentialsAsText() {
      return lastCredentials.map(c =>
        c.role === "teacher"
          ? `${c.full_name || c.username} — Öğretmen girişi — Kullanıcı adı: ${c.username} — Şifre: ${c.password}`
          : `${c.full_name || c.username} — Öğrenci/Veli girişi — Öğrenci No: ${c.student_no || c.username} — Şifre: ${c.password}`
      ).join("\n");
    }

    function copyCredentials() {
      copyTextWithFeedback(credentialsAsText(), "Giriş bilgileri panoya kopyalandı");
    }

    function downloadCredentialsExcel(...a) { return withXLSX(() => downloadCredentialsExcel__x(...a)); }
    function downloadCredentialsExcel__x() {
      if (!window.XLSX) return alert("Excel kütüphanesi yüklenemedi; 'Kopyala' düğmesini kullanın.");
      const rows = lastCredentials.map(c => ({
        "Ad Soyad": c.full_name || c.username,
        "Rol": c.role === "teacher" ? "Öğretmen" : "Öğrenci / Veli",
        "Giriş Bilgisi": c.role === "teacher" ? `Kullanıcı adı: ${c.username}` : `Öğrenci No: ${c.student_no || c.username}`,
        "Geçici Şifre": c.password,
        "Not": c.role === "teacher" ? "Öğretmen girişi" : "Öğrenci ve veli aynı bilgilerle girer"
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      applyAutoColumnWidths(ws, rows);
      XLSX.utils.book_append_sheet(wb, ws, "Giris_Bilgileri");
      XLSX.writeFile(wb, `Giris_Bilgileri_${todayStr(0)}.xlsx`);
    }

    /** Toplu/tekli öğrenci kaydından sonra: yeni öğrencilere hesap aç, diğerlerini buluta yaz */
    async function finalizeStudentAccounts(processed, newOnes) {
      if (!authState.active) {
        await persistStudentsToCloud(processed);
        return;
      }
      const newSet = new Set(newOnes.map(s => s.username));
      await persistStudentsToCloud(processed.filter(s => !newSet.has(s.username)));
      const creds = [];
      const failed = [];
      document.getElementById("syncProgressBar")?.classList.remove("hidden");
      for (const s of newOnes) {
        try {
          const res = await callAdminUsers("create_user", {
            role: "student",
            username: s.username,
            full_name: s.name,
            student_no: s.studentNo,
            branch: s.branch,
            track: s.track,
            field_type: s.fieldType,
            grade: Number(s.grade) || gradeFromBranch(s.branch) || null,
            mentor_username: s.mentorUsername
          });
          (res.credentials || []).forEach(c => creds.push(c));
          s.hasAuth = true;
        } catch (err) {
          failed.push(`${s.name}: ${err.message}`);
        }
      }
      document.getElementById("syncProgressBar")?.classList.add("hidden");
      saveState();
      if (creds.length) showCredentialsModal(creds, `🔑 ${creds.length} yeni hesap oluşturuldu`);
      if (failed.length) alert("Bazı hesaplar oluşturulamadı:\n\n" + failed.join("\n"));
    }

    /** Süper Admin: hesabı olmayan tüm profillere hesap aç */
    async function provisionMissingAccounts() {
      if (!authState.active || !currentUser?.superAdmin) {
        return alert("Bu işlem için Süper Admin olarak güvenli girişle oturum açmalısınız.");
      }
      if (!await uiConfirm("Hesabı olmayan tüm öğrenci ve öğretmenler için geçici şifreli hesap oluşturulacak. Devam edilsin mi?")) return;
      try {
        document.getElementById("syncProgressBar")?.classList.remove("hidden");
        const res = await callAdminUsers("provision_missing");
        await syncFromSupabase(false);
        if (res.credentials?.length) showCredentialsModal(res.credentials, `🔑 ${res.credentials.length} hesap oluşturuldu`);
        else showNotice("Hesabı eksik kullanıcı yok; herkesin hesabı hazır.");
        if (res.failures?.length) alert("Oluşturulamayanlar:\n\n" + res.failures.map(f => `${f.username}: ${f.error}`).join("\n"));
      } catch (err) {
        alert(err.message);
      } finally {
        document.getElementById("syncProgressBar")?.classList.add("hidden");
      }
    }

    function renderSecurityStatus() {
      const el = document.getElementById("securityStatusBox");
      if (!el) return;
      const missing = state.students.filter(s => !s.hasAuth).length + state.teachers.filter(t => !t.hasAuth).length;
      if (authState.active) {
        el.innerHTML = `<span class="pill pill-green">Güvenli giriş aktif</span> Şifreler Supabase Auth ile doğrulanıyor; veriler satır düzeyi güvenlikle (RLS) korunuyor.` +
          (missing ? ` <span class="pill pill-amber">${missing} kullanıcının hesabı yok</span>` : "");
      } else if (authState.available) {
        el.innerHTML = `<span class="pill pill-blue">Kurulum tamam</span> Güvenli giriş hazır. Hesapları yönetmek için çıkış yapıp yeniden giriş yapın.`;
      } else {
        el.innerHTML = `<span class="pill pill-amber">Kurulum bekleniyor</span> Şu an eski yerel şifre kontrolü kullanılıyor; şifreler ve veriler korunmuyor. Aşağıdaki adımları tamamlayın.`;
      }
    }

    // =========================================================
    // ŞİFRE TALEBİ: öğrenci / veli → Süper Admin
    // =========================================================
    let passwordRequests = [];

    function openPasswordRequest(requester) {
      const no = requester === "Veli"
        ? document.getElementById("parStudentNo")?.value.trim()
        : document.getElementById("stuUsername")?.value.trim();
      document.getElementById("pwReqStudentNo").value = /^\d+$/.test(no || "") ? no : "";
      document.getElementById("pwReqRequester").value = requester === "Veli" ? "Veli" : "Öğrenci";
      document.getElementById("pwReqNote").value = "";
      ["studentLoginForm", "parentLoginForm", "teacherLoginForm"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
      document.querySelector("#loginSection .login-tabs")?.classList.add("hidden");
      document.getElementById("lgFormBox")?.classList.add("hidden");
      document.getElementById("passwordRequestForm").classList.remove("hidden");
      document.getElementById("pwReqStudentNo").focus();
    }

    function closePasswordRequest() {
      document.getElementById("passwordRequestForm").classList.add("hidden");
      document.querySelector("#loginSection .login-tabs")?.classList.remove("hidden");
      const requester = document.getElementById("pwReqRequester").value;
      switchLoginTab(requester === "Veli" ? "parent" : "student");
    }

    async function submitPasswordRequest() {
      const no = document.getElementById("pwReqStudentNo").value.trim();
      const requester = document.getElementById("pwReqRequester").value;
      const note = document.getElementById("pwReqNote").value.trim();
      if (!/^\d+$/.test(no)) return alert("Lütfen yalnızca rakamlardan oluşan öğrenci numarasını girin.");
      if (!supaClient?.rpc) {
        return alert("Şu an sunucuya bağlanılamıyor. Lütfen öğretmeninizden veya Süper Admin'den yüz yüze yeni şifre isteyin.");
      }
      try {
        setLoginBusy(true);
        const { error } = await supaClient.rpc("request_password_reset", { p_student_no: no, p_requester: requester, p_note: note });
        if (error) throw error;
        closePasswordRequest();
        showNotice("Talebiniz Süper Admin'e iletildi. Yeni şifreniz okulda size veya velinize iletilecek.");
      } catch (_) {
        alert("Talep gönderilemedi. Lütfen öğretmeninizden veya Süper Admin'den yüz yüze yeni şifre isteyin.");
      } finally {
        setLoginBusy(false);
      }
    }

    async function loadPasswordRequests() {
      if (!authState.active || !currentUser?.superAdmin || !supaClient) return;
      const { data, error } = await supaClient
        .from("password_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) { console.error("password_requests:", error); return; }
      passwordRequests = data || [];
      renderPasswordRequests();
    }

    function renderPasswordRequests() {
      const pending = passwordRequests.filter(r => r.status === "pending");
      const badge = document.getElementById("pwReqBadge");
      if (badge) {
        badge.textContent = pending.length;
        badge.classList.toggle("hidden", !pending.length);
      }
      const alertBox = document.getElementById("passwordRequestsAlert");
      if (alertBox) {
        alertBox.classList.toggle("hidden", !pending.length);
        alertBox.innerHTML = pending.length
          ? `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
               <span><strong>🔑 ${pending.length} bekleyen şifre talebi var:</strong> ${pending.slice(0, 4).map(r => `${escapeHtml(r.student_name || r.student_no)} (${escapeHtml(r.requester)})`).join(", ")}${pending.length > 4 ? "…" : ""}</span>
               <button type="button" class="primary" onclick="goToPasswordRequests()">Talepleri Gör</button>
             </div>`
          : "";
      }
      const list = document.getElementById("passwordRequestsList");
      if (!list) return;
      if (!passwordRequests.length) {
        list.innerHTML = emptyStateHtml("🔑", "Şifre talebi yok", "Öğrenci veya veli giriş ekranındaki \"Şifremi unuttum\" bağlantısıyla talep gönderdiğinde burada görünür.");
        return;
      }
      const fmt = iso => iso ? new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-";
      const statusPill = st => st === "pending" ? '<span class="pill pill-amber">Bekliyor</span>'
        : (st === "done" ? '<span class="pill pill-green">Şifre verildi</span>' : '<span class="pill pill-red">Reddedildi</span>');
      list.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tarih</th><th>Öğrenci</th><th>No</th><th>Talep Eden</th><th>Not</th><th>Durum</th><th>İşlem</th></tr></thead>
            <tbody>
              ${passwordRequests.map(r => `
                <tr>
                  <td>${escapeHtml(fmt(r.created_at))}</td>
                  <td><strong>${escapeHtml(r.student_name || "-")}</strong></td>
                  <td>${escapeHtml(r.student_no)}</td>
                  <td>${escapeHtml(r.requester)}</td>
                  <td>${escapeHtml(r.note || "-")}</td>
                  <td>${statusPill(r.status)}${r.handled_by ? `<div style="font-size:0.75rem; color:var(--muted);">${escapeHtml(r.handled_by)} • ${escapeHtml(fmt(r.handled_at))}</div>` : ""}</td>
                  <td style="white-space:nowrap;">${r.status === "pending" ? `
                    <button type="button" class="success" style="padding:5px 10px; min-height:30px;" onclick="handlePasswordRequest(${Number(r.id)}, true)">Yeni Şifre Oluştur</button>
                    <button type="button" style="padding:5px 10px; min-height:30px;" onclick="handlePasswordRequest(${Number(r.id)}, false)">Reddet</button>` : "-"}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    }

    function goToPasswordRequests() {
      switchSectionTab("admin", "passwordRequestsPanel");
    }

    async function handlePasswordRequest(id, approve) {
      const req = passwordRequests.find(r => Number(r.id) === Number(id));
      if (!req) return;
      const stu = state.students.find(s => s.username === req.student_username);
      try {
        if (approve) {
          if (!stu) return alert("Bu talebe ait öğrenci kaydı bulunamadı.");
          if (!await uiConfirm(`${stu.name} (No: ${stu.studentNo}) için yeni geçici şifre oluşturulsun mu? Eski şifre geçersiz olur.`)) return;
          const res = await callAdminUsers("reset_password", { username: stu.username });
          stu.hasAuth = true;
          saveState();
          showCredentialsModal(res.credentials, `🔑 ${stu.name} için yeni şifre (${req.requester} talebi)`);
        } else if (!await uiConfirm("Bu talep reddedilsin mi?")) {
          return;
        }
        const { error } = await supaClient.from("password_requests").update({
          status: approve ? "done" : "rejected",
          handled_at: new Date().toISOString(),
          handled_by: currentUser.name
        }).eq("id", id);
        if (error) throw error;
        await loadPasswordRequests();
        renderSuperAdminLists();
      } catch (err) {
        alert(err.message || "İşlem tamamlanamadı.");
      }
    }

    // =========================================================
    // TELEGRAM OTOMATİK BİLDİRİMLERİ
    // ---------------------------------------------------------
    // Veli / öğrenci / öğretmen "Telegram'a bağlan" ile katılır;
    // her akşam sunucu (Supabase) kendisi mesaj gönderir.
    // =========================================================
    const tgState = { settings: null, links: [], pendingLink: {} };

    async function loadTelegramState() {
      if (!authState.active || !supaClient) { renderTelegramBoxes(); return; }
      try {
        const [{ data: s }, { data: links }] = await Promise.all([
          supaClient.from("telegram_settings").select("*").eq("id", 1).maybeSingle(),
          supaClient.from("telegram_links").select("*").eq("active", true)
        ]);
        tgState.settings = s || null;
        tgState.links = links || [];
      } catch (err) {
        console.error("telegram state:", err);
      }
      renderTelegramBoxes();
    }

    /** Bu oturumun Telegram bağlantıları (veli/öğrenci: öğrenci hesabı; öğretmen: kendisi) */
    function myTelegramLinks(role) {
      const me = currentUser?.role === "teacher" ? currentUser.username
        : (currentUser?.role === "parent" ? getLinkedStudentForParent()?.username : currentUser?.username);
      return tgState.links.filter(l => l.username === me && l.role === role && l.active && !isPushChatId(l.chat_id));
    }

    async function connectTelegram(role) {
      if (!authState.active) return alert("Telegram bildirimleri güvenli girişte çalışır.");
      if (!tgState.settings?.bot_username) {
        return alert("Telegram botu henüz kurulmadı. Süper Admin'in Rapor & Telegram sekmesinden botu kurması gerekiyor.");
      }
      const { data: code, error } = await supaClient.rpc("create_telegram_link_code", { p_role: role });
      if (error || !code) return alert("Bağlantı kodu oluşturulamadı: " + (error?.message || ""));
      tgState.pendingLink[role] = `https://t.me/${tgState.settings.bot_username}?start=${code}`;
      renderTelegramBoxes();
    }

    async function disconnectTelegram(role) {
      const links = myTelegramLinks(role);
      if (!links.length) return;
      if (!await uiConfirm("Bu hesabın Telegram bildirimleri kapatılsın mı?")) return;
      for (const l of links) {
        await supaClient.from("telegram_links").update({ active: false })
          .eq("chat_id", l.chat_id).eq("username", l.username).eq("role", l.role);
      }
      await loadTelegramState();
      showNotice("Telegram bildirimleri kapatıldı.");
    }

    function telegramConnectBoxHtml(role, labels) {
      if (!authState.active) {
        return `<small class="muted">Telegram bildirimleri güvenli girişte kullanılabilir.</small>`;
      }
      const links = myTelegramLinks(role);
      const lastH = Number(tgState.settings?.send_hour ?? 22);
      const hour = role === "student"
        ? `${String((lastH + 23) % 24).padStart(2, "0")}:00 ve ${String(lastH).padStart(2, "0")}`
        : String(lastH).padStart(2, "0");
      const pending = tgState.pendingLink[role];
      if (links.length) {
        return `
          <div class="ws-line good"><span class="ws-ico">✅</span><span>${escapeHtml(labels.connected)} <strong>Her akşam ${hour}:00</strong> kontrol edilir.
            <br/><small class="muted">Bağlı sohbet: ${links.map(l => escapeHtml(l.chat_name || "Telegram")).join(", ")} • Telegram'da <code>/durum</code> yazarak anlık durumu görebilirsiniz.</small></span></div>
          <div class="row-actions">
            <button type="button" class="link-btn" onclick="connectTelegram('${role}')">+ Başka bir telefon ekle</button>
            <button type="button" onclick="disconnectTelegram('${role}')">🔕 Bildirimleri kapat</button>
          </div>
          ${pending ? telegramPendingHtml(pending, role) : ""}`;
      }
      return `
        <p style="margin:0 0 10px; font-size:0.9rem;">${escapeHtml(labels.pitch)} <strong>Her akşam ${hour}:00</strong>.</p>
        ${pending ? telegramPendingHtml(pending, role) : `<button type="button" class="primary" onclick="connectTelegram('${role}')">📲 Telegram'a Bağlan</button>`}`;
    }

    function telegramPendingHtml(url, role) {
      return `
        <div class="sub-panel">
          <strong>Son adım:</strong> Aşağıdaki düğmeyle Telegram'ı açın ve botta <strong>BAŞLAT / START</strong>'a basın.
          <div class="row-actions">
            <a class="tg-open-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener">✈️ Telegram'da Aç</a>
            <button type="button" onclick="loadTelegramState()">Bağladım, kontrol et</button>
          </div>
          <small class="muted" style="display:block; margin-top:6px;">Bilgisayardaysanız bağlantıyı telefonunuza gönderebilirsiniz: <code style="word-break:break-all;">${escapeHtml(url)}</code> • Bağlantı 24 saat geçerlidir.</small>
        </div>`;
    }

    function renderTelegramBoxes() {
      try { renderHeaderTg(); } catch (_) {}
      const p = document.getElementById("parentTelegramBox");
      if (p && currentUser?.role === "parent") {
        const stuName = getLinkedStudentForParent()?.name || "Öğrenciniz";
        p.innerHTML = telegramConnectBoxHtml("parent", {
          connected: `Telegram bildirimleri açık: ${stuName} kayıt girmediğinde ya da hedefin yarısının altında kaldığında size mesaj gelir.`,
          pitch: `${stuName} o gün soru kaydı girmezse ya da hedefin yarısının altında kalırsa Telegram'dan size kısa bir mesaj gelsin.`
        });
      }
      const s = document.getElementById("studentTelegramBox");
      if (s && currentUser?.role === "student") {
        s.innerHTML = telegramConnectBoxHtml("student", {
          connected: "Hatırlatmalar açık: kaydını girmeyi unuttuğun günlerde Telegram'dan hatırlatma gelir.",
          pitch: "Kaydını girmeyi unuttuğun günlerde Telegram'dan sana kısa bir hatırlatma gelsin. Bağlandıktan sonra sorularını bota yazarak da kaydedebilirsin."
        }) + `<div class="info-box" style="margin-top:10px; margin-bottom:0;">
            <strong>✍️ Telegram'dan hızlı kayıt</strong>
            <div style="font-size:0.84rem; margin-top:4px;">Bota şöyle yaz: <code>${({ YKS: "tr 20 par 30 mat 40 aytmat 25 fiz 10", LISE: "mat 40 fiz 20 kim 15 edb 20 kitap 15", ORTA: "mat 30 fen 20 tr 20 sos 10 kitap 15" })[inferStudentTrack(currentUser)] || "mat 40 fen 30 tr 20 par 25 kitap 15"}</code> — bugünkü kaydına eklenir, bot hedefe ne kadar kaldığını söyler.</div>
            <div style="font-size:0.8rem; color:var(--muted); margin-top:4px;">Kısaltmalar: ${({ YKS: "tr, par, mat (TYT), fen (TYT), sos (TYT), aytmat, fiz, kim, biy, edb", LISE: "mat, fiz, kim, biy, edb, par, tar, cog, fel, ing, din", ORTA: "mat, fen, tr, par, sos, din, ing" })[inferStudentTrack(currentUser)] || "mat, fen, tr, par, ink, din, ing"}, kitap • Yanlış girdiysen: <code>/duzelt mat 35</code> • Ödevlerin: <code>/odev</code>, bitirdiğini işaretle: <code>/bitti 1</code> • Uygulamadaki sayılar bir sonraki eşitlemede güncellenir.</div>
          </div>`;
      }
      const t = document.getElementById("teacherTelegramAutoBox");
      if (t && currentUser?.role === "teacher") {
        t.innerHTML = renderTeacherTelegramPanel();
      }
      try { renderPushBoxes(); } catch (e) { console.error("push", e); }
    }

    function renderTeacherTelegramPanel() {
      if (!authState.active) {
        return `<small class="muted">Otomatik bildirimler güvenli girişte çalışır.</small>`;
      }
      const s = tgState.settings || {};
      const isSuper = Boolean(currentUser?.superAdmin);
      const botReady = Boolean(s.bot_username);
      const parents = new Set(tgState.links.filter(l => l.role === "parent").map(l => l.username)).size;
      const studentsLinked = new Set(tgState.links.filter(l => l.role === "student").map(l => l.username)).size;
      const teachers = tgState.links.filter(l => l.role === "teacher").length;
      const hours = Array.from({ length: 24 }, (_, h) => h);
      return `
        <div class="ws-line ${botReady ? "good" : "warn"}"><span class="ws-ico">${botReady ? "🤖" : "⚙️"}</span><span>
          ${botReady ? `Bot hazır: <strong>@${escapeHtml(s.bot_username)}</strong> • Öğrenciye ilk hatırlatma <strong>${String((Number(s.send_hour ?? 22) + 23) % 24).padStart(2, "0")}:00</strong>, son hatırlatma ve veli uyarısı <strong>${String(s.send_hour ?? 22).padStart(2, "0")}:00</strong> • Öğretmen raporu <strong>${String((Number(s.send_hour ?? 22) + 23) % 24).padStart(2, "0")}:15</strong> ve <strong>${String(s.send_hour ?? 22).padStart(2, "0")}:15</strong>` : "Bot henüz kurulmadı."}
          <br/><small class="muted">Bağlı: ${parents} öğrencinin velisi • ${studentsLinked} öğrenci • ${teachers} öğretmen sohbeti</small></span></div>

        ${isSuper ? `
        <div class="grid" style="margin-top:10px;">
          <div>
            <label for="tgSendHour">Son hatırlatma &amp; özet saati (TSİ) <small class="muted">— ilk hatırlatma 1 saat önce</small></label>
            <select id="tgSendHour">${hours.map(h => `<option value="${h}" ${h === Number(s.send_hour ?? 22) ? "selected" : ""}>${String(h).padStart(2, "0")}:00</option>`).join("")}</select>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px; justify-content:flex-end;">
            <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="tgParentAlerts" ${s.parent_alerts !== false ? "checked" : ""}/> Velilere kişisel uyarı</label>
            <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="tgStudentAlerts" ${s.student_alerts !== false ? "checked" : ""}/> Öğrencilere hatırlatma</label>
            <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="tgReviewAlerts" ${s.review_alerts !== false ? "checked" : ""}/> Yanlış tekrar günü gelen sorular (öğrenciye)</label>
            <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="tgRiskAlerts" ${s.risk_alerts !== false ? "checked" : ""}/> Anlık risk uyarıları (mentöre: 2 denemede düşüş, 3/7 gün kayıtsızlık)</label>
            <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="tgTeacherSummary" ${s.teacher_summary !== false ? "checked" : ""}/> Öğretmenlere akşam özeti</label>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveTelegramSettings()"><img class="si" src="img/si-kaydet.webp?v=5" alt="" /> Ayarları Kaydet</button>
          <button type="button" onclick="telegramSetupBot()">${botReady ? "🔄 Botu Yeniden Kur" : "🤖 Botu Kur"}</button>
          <button type="button" class="link-btn" onclick="telegramSendTest()">📨 Şimdi test özeti gönder</button>
        </div>` : ""}

        ${isSuper && !botReady ? `
        <div class="info-box help-box" style="margin-top:10px; margin-bottom:0;">
          <strong>Botu kurmak için (bir kez, ~3 dakika):</strong>
          <ol style="margin:6px 0 0; padding-left:20px;">
            <li>Telegram'da <strong>@BotFather</strong>'a <code>/newbot</code> yazın, botunuza ad verin; size bir anahtar (token) verir.</li>
            <li>Supabase › <strong>Integrations › Vault</strong> › <em>Add new secret</em>: ad <code>telegram_bot_token</code>, değer: bu token.</li>
            <li>Buradaki <strong>"🤖 Botu Kur"</strong> düğmesine basın.</li>
          </ol>
        </div>` : ""}`;
    }

    async function saveTelegramSettings() {
      if (!currentUser?.superAdmin) return;
      const payload = {
        send_hour: Number(document.getElementById("tgSendHour")?.value ?? 22),
        parent_alerts: Boolean(document.getElementById("tgParentAlerts")?.checked),
        student_alerts: Boolean(document.getElementById("tgStudentAlerts")?.checked),
        review_alerts: Boolean(document.getElementById("tgReviewAlerts")?.checked),
        risk_alerts: Boolean(document.getElementById("tgRiskAlerts")?.checked),
        teacher_summary: Boolean(document.getElementById("tgTeacherSummary")?.checked),
        lgs_goal: Math.max(1, Number(state.dailyTarget) || 80),
        yks_goal: Math.max(1, Number(state.yksDailyTarget) || 150),
        orta_goal: Math.max(1, Number(state.ortaDailyTarget) || 50),
        lise_goal: Math.max(1, Number(state.liseDailyTarget) || 100)
      };
      const { error } = await supaClient.from("telegram_settings").update(payload).eq("id", 1);
      if (error) return alert("Kaydedilemedi: " + error.message);
      await loadTelegramState();
      showNotice(`Telegram ayarları kaydedildi. İlk hatırlatma ${String((payload.send_hour + 23) % 24).padStart(2, "0")}:00'te, son hatırlatma ve özetler ${String(payload.send_hour).padStart(2, "0")}:00'te gönderilecek.`);
    }

    async function telegramSetupBot() {
      try {
        const { data, error } = await supaClient.functions.invoke("telegram-webhook", { body: { action: "setup" } });
        let msg = error?.message;
        if (error) {
          try { const ctx = await error.context?.json?.(); if (ctx?.error) msg = ctx.error; } catch (_) { /* yoksay */ }
          throw new Error(msg || "Bot kurulamadı.");
        }
        if (data?.error) throw new Error(data.error);
        await loadTelegramState();
        showNotice(`Bot kuruldu: @${data.bot_username}. Şimdi "Telegram'a Bağlan" ile kendi sohbetinizi ekleyin.`);
      } catch (err) {
        alert(err.message);
      }
    }

    async function telegramSendTest() {
      const { data, error } = await supaClient.rpc("telegram_send_test_summary");
      if (error) return alert("Test gönderilemedi: " + error.message);
      showNotice(`Test: ${data}`);
    }

    /** Günlük hedefler değişince sunucudaki uyarı eşiklerini de güncelle */
    async function syncTelegramGoals() {
      if (!authState.active || !currentUser?.superAdmin || !supaClient) return;
      await supaClient.from("telegram_settings").update({
        lgs_goal: Math.max(1, Number(state.dailyTarget) || 80),
        yks_goal: Math.max(1, Number(state.yksDailyTarget) || 150),
        orta_goal: Math.max(1, Number(state.ortaDailyTarget) || 50),
        lise_goal: Math.max(1, Number(state.liseDailyTarget) || 100)
      }).eq("id", 1);
    }
