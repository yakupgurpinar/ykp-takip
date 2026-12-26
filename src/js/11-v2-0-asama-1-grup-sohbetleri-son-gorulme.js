    // =========================================================
    // v2.0 · AŞAMA 1 — GRUP SOHBETLERİ • SON GÖRÜLME
    // =========================================================
    function chatState() { return (state.chat = state.chat || { groups: [], msgs: [], reads: [], presence: [], open: "", seeded: false }); }
    function fmtAgo(iso) {
      if (!iso) return "hiç girmedi";
      const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
      if (s < 120) return "şu an çevrimiçi";
      if (s < 3600) return `${Math.round(s / 60)} dk önce`;
      if (s < 86400) return `${Math.round(s / 3600)} saat önce`;
      if (s < 7 * 86400) return `${Math.round(s / 86400)} gün önce`;
      return fmtDT(iso);
    }
    function agoClass(iso) { if (!iso) return "pill"; const h = (Date.now() - new Date(iso).getTime()) / 36e5; return h < 0.05 ? "pill pill-green" : (h < 48 ? "pill pill-blue" : (h < 24 * 7 ? "pill pill-amber" : "pill pill-red")); }

    // ---------- Son görülme ----------
    let presenceLast = 0;
    async function presenceTick(force) {
      if (!currentUser || !usingCloudData() || document.hidden) return;
      if (!force && Date.now() - presenceLast < 110000) return;
      presenceLast = Date.now();
      try { await supaClient.rpc("touch_presence", { p_role: commRole() }); } catch (_) {}
    }
    setInterval(() => presenceTick(false), 120000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) presenceTick(false); });
    async function loadPresence() {
      const c = chatState();
      if (!currentUser || currentUser.role !== "teacher") return;
      if (usingCloudData()) {
        const { data, error } = await supaClient.from("user_presence").select("*").limit(5000);
        if (!error) c.presence = data || [];
      } else if (!c.presence.length) {
        const ago = m => new Date(Date.now() - m * 60000).toISOString();
        c.presence = (state.students || []).flatMap((s, i) => [{ username: s.username, role: "student", last_seen_at: ago([1, 35, 300, 4000, 15000][i % 5]) }, { username: s.username, role: "parent", last_seen_at: ago([90, 2000, 9000, 20000, 60][i % 5]) }]);
        c.presence.push({ username: "ayse", role: "teacher", last_seen_at: ago(12) });
      }
    }
    function presenceOf(username, role) { return chatState().presence.find(p => p.username === username && p.role === role)?.last_seen_at || null; }
    function canSeePresence(stu) { return currentUser?.role === "teacher" && (currentUser.superAdmin || lowerU(stu?.mentorUsername) === lowerU(currentUser.username)); }
    function presenceInlineHtml(stu) {
      if (!canSeePresence(stu)) return "";
      const a = presenceOf(stu.username, "student"), b = presenceOf(stu.username, "parent");
      return `<div class="pres-line"><span class="${agoClass(a)}">Öğrenci: ${escapeHtml(fmtAgo(a))}</span> <span class="${agoClass(b)}">Veli: ${escapeHtml(fmtAgo(b))}</span></div>`;
    }
    async function renderPresencePanel() {
      const box = document.getElementById("presenceBox"); if (!box) return;
      await loadPresence();
      const mine = (state.students || []).filter(canSeePresence).sort((x, y) => String(x.name).localeCompare(String(y.name), "tr"));
      const rows = mine.map(s => { const a = presenceOf(s.username, "student"), b = presenceOf(s.username, "parent"); return { s, a, b, t: Math.max(a ? new Date(a).getTime() : 0, b ? new Date(b).getTime() : 0) }; });
      const filt = state.presFilter || "all";
      const shown = rows.filter(r => filt === "all" || (filt === "48" && (!r.a || Date.now() - new Date(r.a).getTime() > 48 * 36e5)));
      const teachers = currentUser.superAdmin ? (state.teachers || []).map(t => ({ t, at: presenceOf(t.username, "teacher") })) : [];
      box.innerHTML = `<div class="chip-row" style="margin-bottom:8px;"><button type="button" class="chip-btn ${filt === "all" ? "hw-tab-on" : ""}" onclick="state.presFilter='all'; renderPresencePanel()">Tümü (${rows.length})</button><button type="button" class="chip-btn ${filt === "48" ? "hw-tab-on" : ""}" onclick="state.presFilter='48'; renderPresencePanel()">48 saattir girmeyen öğrenciler (${rows.filter(r => !r.a || Date.now() - new Date(r.a).getTime() > 48 * 36e5).length})</button></div>
        <div class="table-wrap"><table><thead><tr><th>Öğrenci</th><th>Şube</th><th>Öğrenci son görülme</th><th>Veli son görülme</th></tr></thead><tbody>${shown.map(r => `<tr><td><button type="button" class="link-btn" onclick="openStudentDetailModal('${escapeHtml(r.s.id)}')">${escapeHtml(r.s.name)}</button></td><td>${escapeHtml(r.s.branch || "")}</td><td><span class="${agoClass(r.a)}">${escapeHtml(fmtAgo(r.a))}</span></td><td><span class="${agoClass(r.b)}">${escapeHtml(fmtAgo(r.b))}</span></td></tr>`).join("") || `<tr><td colspan="4" style="color:var(--muted);">Mentörü olduğunuz öğrenci yok.</td></tr>`}</tbody></table></div>
        ${teachers.length ? `<h4 style="margin:14px 0 6px;">Öğretmenler</h4><div class="table-wrap"><table><thead><tr><th>Öğretmen</th><th>Son görülme</th></tr></thead><tbody>${teachers.map(x => `<tr><td>${escapeHtml(x.t.name || x.t.username)}</td><td><span class="${agoClass(x.at)}">${escapeHtml(fmtAgo(x.at))}</span></td></tr>`).join("")}</tbody></table></div>` : ""}
        <small style="color:var(--muted); display:block; margin-top:6px;">Son görülme yalnızca öğrencinin mentörüne ve Süper Admin'e görünür. Uygulama açıkken birkaç dakikada bir güncellenir.</small>`;
    }

    // ---------- Grup sohbetleri ----------
    let chatEnsured = false;
    async function loadChat() {
      const c = chatState();
      if (!currentUser) return;
      if (!usingCloudData()) { seedLocalChat(); return; }
      try {
        if (!chatEnsured) { chatEnsured = true; await supaClient.rpc("ensure_my_chat_groups"); }
        const since = new Date(Date.now() - 60 * 864e5).toISOString();
        const [g, m, r] = await Promise.all([
          supaClient.from("chat_groups").select("*").order("created_at"),
          supaClient.from("chat_messages").select("*").gte("created_at", since).order("created_at").limit(4000),
          supaClient.from("chat_reads").select("*")
        ]);
        if (!g.error) c.groups = g.data || [];
        if (!m.error) c.msgs = m.data || [];
        if (!r.error) c.reads = r.data || [];
      } catch (_) {}
    }
    function seedLocalChat() {
      const c = chatState();
      if (c.seeded || DEFAULT_SUPABASE_URL) return;
      c.seeded = true;
      const t = n => new Date(Date.now() - n * 60000).toISOString();
      const g1 = { id: newCommId(), kind: "class", title: "8-A sınıf grubu", branch: "8-A", mentor_username: "", members: [], teacher_only: false, created_by: "yakup", created_at: t(9000) };
      const g2 = { id: newCommId(), kind: "mentor", title: "Yakup Gürpınar mentör grubu", branch: "", mentor_username: "yakup", members: [], teacher_only: false, created_by: "yakup", created_at: t(9000) };
      const g3 = { id: newCommId(), kind: "custom", title: "Matematik olimpiyat ekibi", branch: "", mentor_username: "", members: ["101", "ayse"], teacher_only: true, created_by: "yakup", created_at: t(5000) };
      c.groups.push(g1, g2, g3);
      const stu = (state.students || [])[0];
      c.msgs.push(
        { id: newCommId(), group_id: g1.id, sender: "yakup", sender_role: "teacher", body: "Arkadaşlar yarınki Fen deneyi için eldiven getirmeyi unutmayın.", created_at: t(300) },
        { id: newCommId(), group_id: g1.id, sender: stu?.username || "101", sender_role: "student", body: "Hocam laboratuvar 2'de mi olacak?", created_at: t(280) },
        { id: newCommId(), group_id: g1.id, sender: "yakup", sender_role: "teacher", body: "Evet, 3. ders laboratuvar 2.", created_at: t(270) },
        { id: newCommId(), group_id: g2.id, sender: "yakup", sender_role: "teacher", body: "Bu hafta herkes en az 400 soru hedefliyor. Pazar akşamı kısa bir değerlendirme yapalım.", created_at: t(1500) },
        { id: newCommId(), group_id: g2.id, sender: stu?.username || "101", sender_role: "parent", body: "Teşekkürler hocam, Ahmet bu hafta daha düzenli.", created_at: t(1200) },
        { id: newCommId(), group_id: g3.id, sender: "yakup", sender_role: "teacher", body: "Cumartesi 10:00 olimpiyat çalışması okul kütüphanesinde.", created_at: t(60) });
    }
    function chatMe() { return commMe(); }
    function myChatGroups() {
      const c = chatState();
      if (usingCloudData()) return c.groups;
      if (currentUser?.role === "teacher") return c.groups;
      const stu = commStudent();
      return c.groups.filter(g => g.kind === "class" ? g.branch === stu?.branch : (g.kind === "mentor" ? lowerU(g.mentor_username) === lowerU(stu?.mentorUsername || "yakup") : (g.members || []).map(lowerU).includes(lowerU(stu?.username))));
    }
    function chatLastRead(gid) { const me = lowerU(chatMe()), role = commRole(); return chatState().reads.find(r => r.group_id === gid && lowerU(r.username) === me && r.role === role)?.last_read_at || ""; }
    function chatUnread(g) {
      const lr = chatLastRead(g.id), me = lowerU(chatMe()), role = commRole();
      return chatState().msgs.filter(m => m.group_id === g.id && m.created_at > lr && !(lowerU(m.sender) === me && m.sender_role === role)).length;
    }
    function chatUnreadTotal() { return myChatGroups().reduce((a, g) => a + chatUnread(g), 0); }
    function senderName(m) {
      if (m.sender_role === "teacher") return teacherName(m.sender);
      const s = (state.students || []).find(x => x.username === m.sender);
      return (s?.name || m.sender) + (m.sender_role === "parent" ? " (veli)" : "");
    }
    const KIND_LABEL = { class: "Sınıf", mentor: "Mentör", custom: "Özel" };
    function renderGroupsPane(isTeacher) {
      const c = chatState(); const groups = myChatGroups();
      const open = groups.find(g => g.id === c.open) || null;
      const list = groups.map(g => { const u = chatUnread(g); const last = c.msgs.filter(m => m.group_id === g.id).slice(-1)[0];
        return `<button type="button" class="grp-item ${open && open.id === g.id ? "on" : ""}" onclick="openChatGroup('${escapeHtml(g.id)}')"><span class="grp-kind grp-${g.kind}">${KIND_LABEL[g.kind]}</span><span class="grp-txt"><b>${escapeHtml(g.title)}</b><small>${last ? escapeHtml(senderName(last) + ": " + last.body.slice(0, 48)) : "Henüz mesaj yok"}</small></span>${u ? `<span class="pill pill-red">${u}</span>` : ""}</button>`; }).join("") || `<div style="color:var(--muted); padding:8px;">Henüz grubunuz yok.</div>`;
      const msgs = open ? c.msgs.filter(m => m.group_id === open.id) : [];
      const me = lowerU(chatMe()), role = commRole();
      const canWrite = open && (!open.teacher_only || isTeacher);
      const chat = open ? `<div class="grp-chat">
          <div class="grp-chat-head"><button type="button" class="chip-btn grp-back" onclick="chatState().open=''; renderCommAll()">← Gruplar</button><div><b>${escapeHtml(open.title)}</b><small>${KIND_LABEL[open.kind]} grubu${open.teacher_only ? " • yalnızca öğretmenler yazabilir" : ""}</small></div>${isTeacher && (currentUser.superAdmin || lowerU(open.created_by) === lowerU(currentUser.username)) ? `<button type="button" class="chip-btn" onclick="toggleTeacherOnly('${escapeHtml(open.id)}')">${open.teacher_only ? "Herkese aç" : "Duyuru modu"}</button>` : ""}</div>
          <div class="grp-msgs" id="grpMsgs">${msgs.map(m => { const mine = lowerU(m.sender) === me && m.sender_role === role; return `<div class="grp-msg ${mine ? "mine" : ""} ${m.sender_role === "teacher" ? "tch" : ""}">${mine ? "" : `<small class="grp-from">${escapeHtml(senderName(m))}${m.sender_role === "teacher" ? " · öğretmen" : ""}</small>`}<div class="grp-bubble">${escapeHtml(m.body).replace(/\n/g, "<br>")}</div><small class="grp-time">${escapeHtml(fmtDT(m.created_at))}</small></div>`; }).join("") || `<div style="color:var(--muted); text-align:center; padding:20px;">İlk mesajı siz yazın.</div>`}</div>
          ${canWrite ? `<div class="comm-send"><textarea id="grpBody" rows="2" maxlength="2000" placeholder="Gruba yazın…" onkeydown="if(event.key==='Enter' && (event.ctrlKey || event.metaKey)) sendChatMessage();"></textarea><button type="button" class="primary" onclick="sendChatMessage()">Gönder</button></div>` : `<div class="info-box" style="margin:8px 0 0;">Bu grupta yalnızca öğretmenler yazabilir.</div>`}
        </div>` : `<div class="grp-empty">${typeof emptyStateHtml === "function" ? emptyStateHtml("💬", "Bir grup seçin", "Sınıf, mentör ve özel gruplarınız solda.") : ""}</div>`;
      return `<div class="grp-wrap ${open ? "has-open" : ""}"><div class="grp-list">${isTeacher ? `<button type="button" class="chip-btn" style="margin-bottom:8px;" onclick="openNewGroupDialog()">+ Yeni özel grup</button>` : ""}${list}</div>${chat}</div>`;
    }
    async function openChatGroup(id) {
      chatState().open = id; renderCommAll();
      setTimeout(() => { const el = document.getElementById("grpMsgs"); if (el) el.scrollTop = el.scrollHeight; }, 30);
      markChatRead(id);
    }
    async function markChatRead(id) {
      const c = chatState(), me = chatMe(), role = commRole(), now = new Date().toISOString();
      const ex = c.reads.find(r => r.group_id === id && lowerU(r.username) === lowerU(me) && r.role === role);
      if (ex) ex.last_read_at = now; else c.reads.push({ group_id: id, username: me, role, last_read_at: now });
      if (usingCloudData()) { try { await supaClient.from("chat_reads").upsert({ group_id: id, username: me, role, last_read_at: now }, { onConflict: "group_id,username,role" }); } catch (_) {} }
      updateCommBadges();
    }
    async function sendChatMessage() {
      const c = chatState(); const g = myChatGroups().find(x => x.id === c.open); if (!g) return;
      const body = (document.getElementById("grpBody")?.value || "").trim(); if (!body) return;
      const row = { id: newCommId(), group_id: g.id, sender: chatMe(), sender_role: commRole(), body, created_at: new Date().toISOString() };
      if (usingCloudData()) { const { error } = await supaClient.from("chat_messages").insert(row); if (error) return alert("Mesaj gönderilemedi: " + error.message); }
      c.msgs.push(row); saveState(); renderCommAll();
      setTimeout(() => { const el = document.getElementById("grpMsgs"); if (el) el.scrollTop = el.scrollHeight; document.getElementById("grpBody")?.focus(); }, 30);
      markChatRead(g.id);
    }
    async function toggleTeacherOnly(id) {
      const g = chatState().groups.find(x => x.id === id); if (!g) return;
      if (usingCloudData()) { const { error } = await supaClient.from("chat_groups").update({ teacher_only: !g.teacher_only }).eq("id", id); if (error) return alert(error.message); }
      g.teacher_only = !g.teacher_only; saveState(); renderCommAll();
    }
    function openNewGroupDialog() {
      const studs = (state.students || []).slice().sort((a, b) => String(a.branch).localeCompare(String(b.branch)) || String(a.name).localeCompare(String(b.name), "tr"));
      const byB = {}; studs.forEach(s => (byB[s.branch || "—"] = byB[s.branch || "—"] || []).push(s));
      const tch = (state.teachers || []).filter(t => lowerU(t.username) !== lowerU(currentUser.username));
      hwDialog("💬 Yeni özel grup", `<label for="ngTitle">Grup adı</label><input id="ngTitle" maxlength="80" placeholder="Örn. Matematik olimpiyat ekibi" />
        <div style="max-height:300px; overflow:auto; margin:10px 0; border:1px solid var(--border, #e5e7eb); border-radius:10px; padding:8px;">
        ${Object.entries(byB).map(([b, ss]) => `<div style="margin-bottom:6px;"><b>${escapeHtml(b)}</b> <button type="button" class="link-btn" onclick="document.querySelectorAll('.ng-${escapeHtml(b).replace(/[^a-zA-Z0-9]/g, "_")}').forEach(x=>x.checked=true)">tümünü seç</button><div style="display:flex; flex-wrap:wrap; gap:4px 12px;">${ss.map(s => `<label style="display:flex; gap:6px; align-items:center; font-weight:500; margin:0;"><input type="checkbox" class="ng-mem ng-${escapeHtml(b).replace(/[^a-zA-Z0-9]/g, "_")}" value="${escapeHtml(s.username)}" style="width:auto; min-height:0;" /> ${escapeHtml(s.name)}</label>`).join("")}</div></div>`).join("")}
        ${tch.length ? `<div><b>Öğretmenler</b><div style="display:flex; flex-wrap:wrap; gap:4px 12px;">${tch.map(t => `<label style="display:flex; gap:6px; align-items:center; font-weight:500; margin:0;"><input type="checkbox" class="ng-mem" value="${escapeHtml(t.username)}" style="width:auto; min-height:0;" /> ${escapeHtml(t.name || t.username)}</label>`).join("")}</div></div>` : ""}
        </div>
        <label style="display:flex; gap:6px; align-items:center; font-weight:600;"><input type="checkbox" id="ngTeacherOnly" style="width:auto; min-height:0;" /> Duyuru modu (yalnızca öğretmenler yazabilir)</label>
        <small style="color:var(--muted); display:block;">Öğrenci seçildiğinde velisi de aynı hesapla grubu görür.</small>
        <div class="row-actions"><button type="button" class="primary" onclick="createCustomGroup()">Grubu oluştur</button></div>`);
    }
    async function createCustomGroup() {
      const title = (document.getElementById("ngTitle")?.value || "").trim();
      const members = [...document.querySelectorAll(".ng-mem:checked")].map(x => x.value);
      if (!title) return alert("Grup adı yazın.");
      if (!members.length) return alert("En az bir üye seçin.");
      const row = { id: newCommId(), kind: "custom", title, branch: "", mentor_username: "", members, teacher_only: Boolean(document.getElementById("ngTeacherOnly")?.checked), created_by: currentUser.username, created_at: new Date().toISOString() };
      if (usingCloudData()) { const { error } = await supaClient.from("chat_groups").insert(row); if (error) return alert("Grup oluşturulamadı: " + error.message); }
      chatState().groups.push(row); chatState().open = row.id; saveState(); closeHwDialog(); renderCommAll();
      showNotice(`💬 "${title}" grubu oluşturuldu (${members.length} üye).`);
    }
    let chatTimer = null;
    function debouncedChat() {
      clearTimeout(chatTimer);
      chatTimer = setTimeout(async () => {
        const typing = document.activeElement && document.activeElement.id === "grpBody";
        await loadChat();
        if (state.commTab === "grp" && !typing) { renderCommAll(); const el = document.getElementById("grpMsgs"); if (el) el.scrollTop = el.scrollHeight; if (chatState().open) markChatRead(chatState().open); }
        else updateCommBadges();
      }, 700);
    }

    /* ===== v2.0 · Çok kurum ===== */
    function currentSchoolSlug() {
      try {
        const q = new URLSearchParams(location.search).get("okul");
        if (q !== null) {
          const v = q.trim().toLowerCase();
          if (/^[a-z0-9-]{2,40}$/.test(v)) localStorage.setItem("ykp_okul", v); else localStorage.removeItem("ykp_okul");
          return /^[a-z0-9-]{2,40}$/.test(v) ? v : "";
        }
        return localStorage.getItem("ykp_okul") || "";
      } catch (_) { return ""; }
    }
    function isPlatformAdmin() {
      if (!usingCloudData()) return !!(currentUser && currentUser.role === "teacher" && currentUser.superAdmin);
      if (authState && typeof authState.platformAdmin === "boolean") return authState.platformAdmin;
      try { return localStorage.getItem("ykp_platform_admin") === "1"; } catch (_) { return false; }
    }
    function openSchoolsPanel() {
      if (!isPlatformAdmin()) return;
      switchSectionTab("admin");
      const p = document.getElementById("schoolsPanel");
      if (p) { p.classList.remove("hidden"); p.open = true; p.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }
    function schoolSlugify(v) {
      const map = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u" };
      return String(v || "").toLocaleLowerCase("tr-TR").replace(/[çğıöşü]/g, c => map[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
    }
    async function createSchool() {
      if (!isPlatformAdmin()) return;
      const name = document.getElementById("newSchoolName").value.trim();
      const slug = schoolSlugify(document.getElementById("newSchoolSlug").value);
      const adminUser = document.getElementById("newSchoolAdmin").value.trim();
      const adminName = document.getElementById("newSchoolAdminName").value.trim() || adminUser;
      if (name.length < 2) return alert("Kurum adını yazın.");
      if (slug.length < 2) return alert("Kurum kodu en az 2 karakter olmalı.");
      if (!/^[A-Za-z0-9._-]{3,40}$/.test(adminUser)) return alert("Yönetici kullanıcı adı 3–40 karakter; harf, rakam, . _ - olmalı.");
      if (!usingCloudData()) return alert("Demo modunda kurum eklenemez. Canlı sistemde platform yöneticisi olarak deneyin.");
      if (!(await uiConfirm(`"${name}" kurumu (${slug}) ve yöneticisi "${adminUser}" oluşturulsun mu?`))) return;
      const btn = document.getElementById("newSchoolBtn"); btn.disabled = true; btn.textContent = "Oluşturuluyor…";
      try {
        const res = await callAdminUsers("create_school", { name, slug, admin_username: adminUser, admin_full_name: adminName });
        showCredentialsModal(res.credentials || [], `🏫 ${name} yöneticisi — giriş: ${location.origin + location.pathname}?okul=${slug}`);
        renderSchoolsPanel();
      } catch (err) {
        alert(err.message || "Kurum oluşturulamadı.");
        btn.disabled = false; btn.textContent = "Kurumu oluştur";
      }
    }
    async function renderSchoolsPanel() {
      const box = document.getElementById("schoolsBox");
      if (!box) return;
      let rows = [];
      if (usingCloudData()) {
        box.innerHTML = '<div class="skel-lines" aria-label="Yükleniyor"><i></i><i></i><i></i></div>';
        const { data, error } = await supaClient.rpc("platform_school_stats");
        if (error) { box.innerHTML = '<p class="muted">Kurum listesi alınamadı: ' + escapeHtml(error.message) + '</p>'; return; }
        rows = data || [];
      } else {
        rows = [{ id: "demo", name: "Ykp Kurs Merkezi", slug: "ykp", active: true, created_at: new Date().toISOString(), is_current: true, i_am_member: true,
          students: state.students.length, teachers: state.teachers.filter(t => !t.superAdmin).length, admins: 0, admin_names: "" }];
      }
      platformState.rows = rows;
      const cur = rows.find(r => r.is_current);
      if (cur) authState.schoolName = cur.name;
      const base = location.origin + location.pathname;
      const btn = (label, fn, cls = "chip-btn") => `<button type="button" class="${cls}" onclick="${fn}">${label}</button>`;
      box.innerHTML = `
      <div class="info-box" style="margin-bottom:12px;">
        <strong>🛰️ Aktif kurum: ${escapeHtml(cur?.name || "—")}</strong><br/>
        <small>Platform yöneticisi olarak her an yalnızca aktif kurumun verilerini görürsünüz (kurumlar birbirine karışmaz). Başka bir kurumu denetlemek ya da orada ders vermek için o kuruma geçin; orada tüm yönetici yetkileriniz geçerlidir.</small>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Kurum</th><th>Öğrenci</th><th>Öğretmen</th><th>Kurum yöneticisi</th><th>Siz</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>${
        rows.map(r => `<tr${r.is_current ? ' style="background:var(--primary-soft)"' : ""}>
          <td><strong>${escapeHtml(r.name)}</strong><br/><code>${escapeHtml(r.slug)}</code></td>
          <td>${r.students}</td><td>${r.teachers}</td>
          <td>${r.admins ? escapeHtml(r.admin_names || String(r.admins)) : '<span class="pill pill-amber">Atanmamış</span>'}</td>
          <td>${r.is_current ? '<span class="pill pill-blue">Aktif</span> ' : ""}${r.i_am_member ? '<span class="pill pill-green">Öğretmen</span>' : '<span class="muted">—</span>'}</td>
          <td>${r.active ? "✅ Açık" : "⛔ Kapalı"}</td>
          <td><div class="chip-row" style="gap:4px;flex-wrap:wrap;">
            ${r.is_current ? "" : btn("🔍 Geç / denetle", `platformSwitch('${r.id}')`)}
            ${btn("🛡️ Yöneticiler", `platformAdmins('${r.id}')`)}
            ${r.is_current ? "" : (r.i_am_member ? btn("Öğretmenlikten çık", `platformMember('${r.id}', false)`) : btn("👤 Öğretmen ol", `platformMember('${r.id}', true)`))}
            ${r.is_current ? "" : (r.active ? btn("Kapat", `platformActive('${r.id}', false)`) : btn("Aç", `platformActive('${r.id}', true)`))}
            ${btn("🔗 Bağlantı", `navigator.clipboard?.writeText('${base}?okul=${escapeHtml(r.slug)}'); this.textContent='Kopyalandı ✓'`)}
          </div></td></tr>`).join("")
      }</tbody></table></div>
      <details class="panel" style="margin-top:10px;"><summary><span class="sum-t">+ Yeni kurum ekle</span> <small>Kurum ve ilk kurum yöneticisi (Süper Admin) birlikte açılır</small></summary>
        <div class="panel-body"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">
          <div><label for="newSchoolName">Kurum adı</label><input id="newSchoolName" maxlength="120" placeholder="Örn. Başarı Kurs Merkezi" oninput="const k=document.getElementById('newSchoolSlug'); if(!k.dataset.edited) k.value=schoolSlugify(this.value)" /></div>
          <div><label for="newSchoolSlug">Kurum kodu (giriş bağlantısı)</label><input id="newSchoolSlug" maxlength="40" placeholder="basari" oninput="this.dataset.edited='1'; this.value=schoolSlugify(this.value)" /></div>
          <div><label for="newSchoolAdmin">Yönetici kullanıcı adı</label><input id="newSchoolAdmin" maxlength="40" placeholder="basari.admin" autocomplete="off" /></div>
          <div><label for="newSchoolAdminName">Yönetici adı soyadı</label><input id="newSchoolAdminName" maxlength="80" /></div>
        </div>
        <button type="button" class="btn" id="newSchoolBtn" onclick="createSchool()">Kurumu oluştur</button>
        <small class="muted"> Yöneticinin geçici şifresi bir kez gösterilir; ilk girişte değiştirmesini isteyin.</small></div>
      </details>`;
    }
    const platformState = { rows: [] };
    function platformDemoBlock() { if (usingCloudData()) return false; showNotice("ℹ️ Platform işlemleri demo sürümünde çalışmaz."); return true; }
    async function platformRpc(fn, args, okMsg) {
      const { data, error } = await supaClient.rpc(fn, args);
      if (error) { alert(error.message); return null; }
      if (okMsg) showNotice(okMsg);
      return data ?? true;
    }
    async function platformSwitch(id) {
      if (platformDemoBlock()) return;
      const r = platformState.rows.find(x => x.id === id);
      if (!(await uiConfirm(`"${r?.name || "Kurum"}" kurumuna geçilsin mi?\n\nUygulama yeniden yüklenecek ve yalnızca bu kurumun verileri görünecek. Geri dönmek için Platform Yönetimi'nden tekrar geçebilirsiniz.`))) return;
      const n = await platformRpc("platform_switch_school", { p_school: id });
      if (!n) return;
      try { localStorage.setItem("ykp_okul", r?.slug || ""); } catch (_) {}
      showNotice("🏫 " + n + " kurumuna geçildi, yükleniyor…");
      setTimeout(() => location.reload(), 600);
    }
    async function platformMember(id, on) {
      if (platformDemoBlock()) return;
      if (await platformRpc("platform_set_membership", { p_school: id, p_on: on }, on ? "👤 Bu kurumda öğretmen olarak tanımlandınız. Kurum yöneticisi size ders/şube atayabilir." : "Kurum öğretmenliğinden çıkarıldınız.")) renderSchoolsPanel();
    }
    async function platformActive(id, on) {
      if (platformDemoBlock()) return;
      const r = platformState.rows.find(x => x.id === id);
      if (!on && !(await uiConfirm(`"${r?.name}" kapatılsın mı? Kurum kullanıcıları kurum bağlantısıyla giriş yapamaz.`, { danger: true }))) return;
      if (await platformRpc("platform_set_school_active", { p_school: id, p_active: on }, on ? "Kurum açıldı." : "Kurum kapatıldı.")) renderSchoolsPanel();
    }
    async function platformAdmins(id) {
      if (platformDemoBlock()) return;
      const r = platformState.rows.find(x => x.id === id);
      const { data, error } = await supaClient.rpc("platform_school_teachers", { p_school: id });
      if (error) return alert(error.message);
      const list = data || [];
      hwDialog(`🛡️ ${r?.name || "Kurum"} — kurum yöneticileri`, `
        <p class="muted" style="margin-top:0;">Kurum yöneticisi (Süper Admin) yalnızca kendi kurumunu yönetir: öğretmen/öğrenci ekler, şube ve ders atar, raporları görür.</p>
        ${list.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Öğretmen</th><th>Kullanıcı adı</th><th>Yetki</th><th></th></tr></thead><tbody>${list.map(t => `<tr>
          <td>${escapeHtml(t.full_name || t.username)}${t.has_login ? "" : ' <small class="muted">(hesabı yok)</small>'}</td><td><code>${escapeHtml(t.username)}</code></td>
          <td>${t.is_super_admin ? '<span class="pill pill-purple">Kurum yöneticisi</span>' : '<span class="muted">Öğretmen</span>'}</td>
          <td><button type="button" class="chip-btn" onclick="platformSetAdmin('${id}', '${escapeHtml(t.username)}', ${!t.is_super_admin})">${t.is_super_admin ? "Yetkiyi kaldır" : "Yönetici yap"}</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">Bu kurumda henüz öğretmen yok.</p>'}
        <h4 style="margin:14px 0 6px;">Yeni yönetici hesabı aç</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
          <div><label for="paUser">Kullanıcı adı</label><input id="paUser" maxlength="40" autocomplete="off" /></div>
          <div><label for="paName">Adı soyadı</label><input id="paName" maxlength="80" /></div>
        </div>
        <div class="row-actions"><button type="button" class="primary" onclick="platformCreateAdmin('${id}')">Hesabı aç ve yönetici yap</button></div>`);
    }
    async function platformSetAdmin(id, username, on) {
      if (await platformRpc("platform_set_school_admin", { p_school: id, p_username: username, p_on: on }, on ? `🛡️ ${username} kurum yöneticisi yapıldı.` : `${username} artık öğretmen.`)) { closeHwDialog(); platformAdmins(id); renderSchoolsPanel(); }
    }
    async function platformCreateAdmin(id) {
      const u = document.getElementById("paUser").value.trim(), n = document.getElementById("paName").value.trim() || u;
      if (!/^[A-Za-z0-9._-]{3,40}$/.test(u)) return alert("Kullanıcı adı 3–40 karakter; harf, rakam, . _ - olmalı.");
      try {
        const res = await callAdminUsers("create_user", { role: "teacher", username: u, full_name: n, school_id: id });
        await platformRpc("platform_set_school_admin", { p_school: id, p_username: u, p_on: true });
        closeHwDialog();
        showCredentialsModal(res.credentials || [], `🛡️ ${n} — kurum yöneticisi`);
        renderSchoolsPanel();
      } catch (err) { alert(err.message || "Hesap açılamadı."); }
    }

    /* ===== v2.0 · Yeni görünüm ===== */
    const SKINS = {
      ogrenci: { t: "Öğrenci", d: "Sıcak ve neşeli", font: "Fredoka", sw: ["#FFB547", "#FF8A5B", "#1C2541"] },
      veli:    { t: "Veli", d: "Sakin ve net", font: "DM Sans", sw: ["#E7F0FF", "#2563EB", "#1F2A37"] },
      admin:   { t: "Yönetici", d: "Koyu kontrol paneli", font: "Inter", sw: ["#0B0E14", "#232A3A", "#93C5FD"] },
      mat:     { t: "Matematik", d: "Lacivert ve amber", font: "Space Grotesk", sw: ["#14213D", "#FCA311", "#F6F8FC"] },
      fen:     { t: "Fen Bilimleri", d: "Laboratuvar yeşili", font: "Sora", sw: ["#0E3B37", "#5EEAD4", "#F2F9F7"] },
      tr:      { t: "Türkçe / Edebiyat", d: "Kâğıt ve mürekkep", font: "Lora", sw: ["#7A2E1F", "#F0CDBF", "#FBF6EE"] },
      sos:     { t: "Sosyal Bilgiler", d: "Harita ve arşiv", font: "Merriweather", sw: ["#3B2F1E", "#E9C46A", "#FAF6EC"] },
      ing:     { t: "İngilizce", d: "Canlı mor", font: "Poppins", sw: ["#312E81", "#FDE047", "#6366F1"] },
      reh:     { t: "Rehberlik", d: "Yumuşak lila", font: "Nunito", sw: ["#DCD2F5", "#9D174D", "#FAF8FE"] },
      baykus:  { t: "Baykuş (Lacivert & Camgöbeği)", d: "Uygulamanın ortak teması", font: "Nunito", sw: ["#16263F", "#14B8A6", "#F1F5F9"] }
    };
    function skinPref() { try { return localStorage.getItem("ykp_skin") || "auto"; } catch (_) { return "auto"; } }
    function autoSkin() {
      if (!currentUser) return "";
      if (currentUser.role === "student") return "ogrenci";
      if (currentUser.role === "parent") return "veli";
      if (currentUser.role !== "teacher") return "";
      if (currentUser.superAdmin && state.adminMode !== "teacher") return "admin";
      const subs = (currentUser.subjects || []).join(" ").toLocaleLowerCase("tr-TR");
      if (/rehber/.test(subs)) return "reh";
      if (/matemat|geometri/.test(subs)) return "mat";
      if (/fen|fizik|kimya|biyoloji/.test(subs)) return "fen";
      if (/türkçe|edebiyat/.test(subs)) return "tr";
      if (/sosyal|tarih|coğrafya|inkılap|din|felsefe/.test(subs)) return "sos";
      if (/ingilizce|english|yabancı dil|almanca/.test(subs)) return "ing";
      return currentUser.superAdmin ? "admin" : "baykus";
    }
    function currentSkinKey() { const p = skinPref(); return p === "classic" ? "" : (p === "auto" ? autoSkin() : (SKINS[p] ? p : autoSkin())); }
    function skinLabel() { const p = skinPref(); if (p === "classic") return "Klasik"; const k = currentSkinKey(); return (p === "auto" ? "Otomatik · " : "") + (SKINS[k]?.t || "Klasik"); }
    function loadSkinFont(font) {
      if (!font) return;
      const id = "skinfont-" + font.replace(/\s+/g, "-");
      if (document.getElementById(id)) return;
      const l = document.createElement("link");
      l.id = id; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=" + font.replace(/\s+/g, "+") + ":wght@400;500;700&display=swap";
      document.head.appendChild(l);
    }
    function sidebarRoleLabel() {
      if (!currentUser) return "Panel";
      if (currentUser.role === "student") return "Öğrenci Paneli";
      if (currentUser.role === "parent") return "Veli Paneli";
      if (currentUser.superAdmin && state.adminMode !== "teacher") return (typeof isPlatformAdmin === "function" && isPlatformAdmin()) ? "Platform Yöneticisi" : "Yönetici Paneli";
      const sub = (currentUser.subjects || [])[0];
      const mentor = (state.students || []).some(s => lowerU(s.mentorUsername) === lowerU(currentUser.username));
      return sub ? sub + " Öğretmeni" : (mentor ? "Mentor Paneli" : "Öğretmen Paneli");
    }
    const SB_TIPS = {
      student: [["Bugünün hedefi", "Her gün hedef soru sayına ulaş; seri sayın artsın."], ["Tekrar zamanı", "1-7-21 gün tekrarındaki yanlışlarını çözmeyi unutma."], ["Ödev ipucu", "Ödevi bitirince fotoğrafını yükle; öğretmenin hemen görür."]],
      parent: [["Haftalık bakış", "Çocuğunun seri ve ödev durumunu her akşam kontrol et."], ["Destek", "Hedefe yaklaşınca küçük bir tebrik motivasyonu artırır."]],
      teacher: [["Haftalık Öneri", "Soru hedeflerini güncelleyin; düşük serideki öğrencilerle görüşün."], ["Ödev kontrolü", "Kontrol bekleyen ödevleri Ödev Merkezi'nden tek tıkla işaretleyin."], ["Rehberlik", "Risk listesindeki öğrencilere bu hafta kısa bir not bırakın."]]
    };
    function renderSidebarBrand() {
      const l = document.getElementById("sbRoleLabel"); if (l) l.textContent = sidebarRoleLabel();
      const role = currentUser?.role === "student" ? "student" : currentUser?.role === "parent" ? "parent" : "teacher";
      const list = SB_TIPS[role]; const tip = list[(new Date().getDate()) % list.length];
      const t = document.getElementById("sbTipTitle"), x = document.getElementById("sbTipText");
      if (t) t.textContent = tip[0]; if (x) x.textContent = tip[1];
      const img = document.querySelector(".sb-tip img"); if (img) img.src = role === "student" ? "img/owl-ogrenci.webp" : role === "parent" ? "img/owl-veli.webp" : "img/owl-ogretmen.webp";
    }
    function applyRoleSkin() {
      try { renderSidebarBrand(); } catch (_) {}
      let k = currentSkinKey();
      const dark = state.theme === "dark" || (k === "admin" && !(state.themeSet && state.theme === "light"));
      if (k === "admin" && !dark) k = "";   // yönetici teması koyu; açık temada varsayılan açık görünüm
      if (k) { document.body.setAttribute("data-skin", k); loadSkinFont(SKINS[k].font); }
      else document.body.removeAttribute("data-skin");
      document.body.classList.toggle("dark-theme", dark);
      const tb = document.getElementById("themeToggleBtn"); if (tb) tb.textContent = dark ? "☀️ Açık Tema" : "🌙 Koyu Tema";
      // tema rengi (stil yeniden hesaplatmadan): temanın ilk rengi
      const HDR = { ogrenci: "#FF8A5B", veli: "#1E3A8A", admin: "#0F1218", mat: "#14213D", fen: "#0E3B37", tr: "#7A2E1F", sos: "#3B2F1E", ing: "#312E81", reh: "#5B4B8A", baykus: "#16263F" };
      const tc = k ? (HDR[k] || SKINS[k].sw[0]) : (document.body.classList.contains("dark-theme") ? "#0b1220" : "#1e3a8a");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tc);
    }
    function setSkinPref(v) {
      try { localStorage.setItem("ykp_skin", v); } catch (_) {}
      applyRoleSkin();
      openSkinPicker();
    }
    function openSkinPicker() {
      document.getElementById("skinPickerModal")?.remove();
      const p = skinPref(), auto = autoSkin();
      const opt = (key, t, d, sw) => `<button type="button" class="skin-opt ${p === key ? "on" : ""}" onclick="setSkinPref('${key}')"><span class="sw">${sw.map(c => `<i style="background:${c}"></i>`).join("")}</span><b>${t}</b><small>${d}</small></button>`;
      const box = document.createElement("div");
      box.id = "skinPickerModal"; box.className = "modal-backdrop"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.innerHTML = `<div class="modal-card" style="max-width:720px;"><h3 style="margin-bottom:4px;">🎨 Görünüm</h3>
        <p class="muted" style="margin-top:0;">Otomatik seçimde öğrenci, veli, yönetici ve öğretmenin branşına göre tema uygulanır. Seçim yalnızca bu cihazda saklanır.</p>
        <div class="skin-grid">
          ${opt("auto", "Otomatik", auto ? "Şu an: " + SKINS[auto].t : "Klasik", auto ? SKINS[auto].sw : ["#1e3a8a", "#2563eb", "#f3f5fa"])}
          ${opt("classic", "Klasik", "Önceki görünüm", ["#1e3a8a", "#2563eb", "#f3f5fa"])}
          ${Object.entries(SKINS).map(([k, v]) => opt(k, v.t, v.d, v.sw)).join("")}
        </div>
        <div style="text-align:right;margin-top:12px;"><button type="button" class="btn" onclick="document.getElementById('skinPickerModal').remove()">Tamam</button></div></div>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
    }

    function renderStudentTopicWeakness(stu) {
      const box = document.getElementById("stuTopicWeaknessBox");
      if (!box) return;
      const list = computeTopicWeakness(stu);
      if (!list.length) {
        box.innerHTML = `<strong>🎯 En Çok Kaybettiğin Konular:</strong> <span style="color:var(--muted);">Yanlış yaptığın konuları ekledikçe burada öncelik listen oluşur.</span>`;
        return;
      }
      box.innerHTML = `<strong>🎯 En Çok Kaybettiğin ${Math.min(5, list.length)} Konu</strong>
        <div style="font-size:0.8rem; color:var(--muted); margin-top:2px;">Bu hafta önce 1 numaradan başla. Tekrarlarını işaretledikçe konu listede aşağı iner.</div>
        ${topicWeaknessListHtml(list)}`;
    }

    function getDailyTargetForTrack(track) {
      if (track === "YKS") return Math.max(1, Number(state.yksDailyTarget) || 150);
      if (track === "LISE") return Math.max(1, Number(state.liseDailyTarget) || 100);
      if (track === "ORTA") return Math.max(1, Number(state.ortaDailyTarget) || 50);
      return Math.max(1, Number(state.dailyTarget) || 80);
    }

    function getExamSubjectsForConfig(track, examType = "LGS", fieldType = "SAY") {
      if (track === "ORTA") return ORTA_EXAM_SUBJECTS;
      if (isYksFam(track)) {
        if (examType === "AYT") {
          const filtered = AYT_EXAM_SUBJECTS.filter(s => !s.fields || s.fields.includes(fieldType));
          return filtered.length ? filtered : AYT_EXAM_SUBJECTS;
        }
        return TYT_EXAM_SUBJECTS;
      }
      return LGS_EXAM_SUBJECTS;
    }

    function toggleNewStudentFieldSelector() {
      const trk = document.getElementById("newStuTrack")?.value || "LGS";
      document.getElementById("newStuFieldWrap")?.classList.toggle("hidden", trk !== "YKS");
    }

    // =========================================================
    // YARDIMCI FONKSİYONLAR
    // =========================================================

    /** Bir günlük kaydın ders ders soru sayılarının toplamı */
    function sumCounts(counts) {
      return Object.values(counts || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    }

    /** Öğrencinin BUGÜNKÜ odak dakikası (gün değişince otomatik sıfırlanır) */
    function getFocusMinutesToday(stu) {
      if (!stu) return 0;
      return stu.focusDate === todayStr(0) ? (Number(stu.focusMinutesToday) || 0) : 0;
    }

    /** Metni panoya kopyalar; başarılıysa bildirim, değilse metni pencerede gösterir */
    function copyTextWithFeedback(text, successMsg) {
      const fallback = () => alert("Otomatik kopyalanamadı; aşağıdaki metni seçip elle kopyalayabilirsiniz:\n\n" + text);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showNotice(successMsg), fallback);
      } else {
        fallback();
      }
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    // =========================================================
    // TARİH & SAAT (Türkiye Saati)
    // =========================================================
    /* Türkiye tarihi (YYYY-MM-DD). Çok sık çağrıldığı için biçimlendirici tek kez kurulur, sonuç dakika başına önbelleklenir. */
    function todayStr(offsetDays = 0) {
      const c = todayStr._c || (todayStr._c = { fmt: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }), min: -1, base: null, memo: new Map() });
      const min = Math.floor(Date.now() / 60000);
      if (min !== c.min) {
        c.min = min; c.memo.clear();
        const parts = {}; c.fmt.formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
        c.base = [Number(parts.year), Number(parts.month), Number(parts.day)];
      }
      const off = Number(offsetDays) || 0;
      let v = c.memo.get(off);
      if (v) return v;
      const dt = new Date(Date.UTC(c.base[0], c.base[1] - 1, c.base[2] + off));
      v = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
      c.memo.set(off, v);
      return v;
    }

    function diffDaysFromTodayTr(targetIsoDate) {
      if (!targetIsoDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetIsoDate)) return null;
      const [ty, tm, td] = targetIsoDate.split("-").map(Number);
      const [oy, om, od] = todayStr(0).split("-").map(Number);
      const tUtc = Date.UTC(ty, tm - 1, td);
      const oUtc = Date.UTC(oy, om - 1, od);
      return Math.round((tUtc - oUtc) / (1000 * 60 * 60 * 24));
    }

    function getLiveCountdownPartsTr(targetIsoDate) {
      if (!targetIsoDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetIsoDate)) return null;
      const [ty, tm, td] = targetIsoDate.split("-").map(Number);
      const targetUtcMs = Date.UTC(ty, tm - 1, td, 9, 30, 0) - 3 * 60 * 60 * 1000;
      const diffMs = targetUtcMs - Date.now();
      const isPast = diffMs < 0;
      const absSec = Math.floor(Math.abs(diffMs) / 1000);
      const days = Math.floor(absSec / 86400);
      const hours = String(Math.floor((absSec % 86400) / 3600)).padStart(2, "0");
      const minutes = String(Math.floor((absSec % 3600) / 60)).padStart(2, "0");
      const seconds = String(absSec % 60).padStart(2, "0");
      return { days, hours, minutes, seconds, isPast };
    }

    function formatTurkishLongDate(isoStr) {
      if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return "";
      const memo = formatTurkishLongDate._m || (formatTurkishLongDate._m = new Map());
      if (memo.has(isoStr)) return memo.get(isoStr);
      const out = formatTurkishLongDateRaw(isoStr);
      if (memo.size > 800) memo.clear();
      memo.set(isoStr, out);
      return out;
    }
    function formatTurkishLongDateRaw(isoStr) {
      const [y, m, d] = isoStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      const f = formatTurkishLongDateRaw._f || (formatTurkishLongDateRaw._f = new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric", weekday: "long" }));
      return f.format(dt);
    }

    async function updateExamDatesFromAdmin() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) return alert("Sınav tarihlerini yalnızca Süper Admin değiştirebilir.");
      const lgs = document.getElementById("cfgLgsExamDate")?.value || "";
      const yks = document.getElementById("cfgYksExamDate")?.value || "";
      const today = todayStr(0);
      if ((lgs && lgs < today) || (yks && yks < today)) {
        if (!await uiConfirm("Seçtiğiniz tarihlerden biri geçmişte kalıyor. Yine de kaydedilsin mi?")) return;
      }
      state.examDates = { LGS: lgs, YKS: yks, updatedBy: currentUser.name || currentUser.username || "", updatedAt: nowTrTimestamp() };
      saveState();
      renderExamDatesStatus();
      renderStudentExamCountdownBanner();
      if (supaClient && authState.active) {
        try {
          const { error } = await supaClient.from("app_settings").upsert({
            key: "exam_dates",
            value: { LGS: lgs, YKS: yks, updatedBy: state.examDates.updatedBy, updatedAt: state.examDates.updatedAt },
            updated_by: currentUser.username || "",
            updated_at: new Date().toISOString()
          }, { onConflict: "key" });
          if (error) throw error;
          showNotice("Sınav tarihleri kaydedildi; tüm öğrenci ve velilerin sayacı bu tarihe göre işleyecek.");
        } catch (err) {
          console.error(err);
          showNotice("Tarihler bu cihazda kaydedildi ama buluta yazılamadı: " + (err.message || "bağlantı hatası"));
        }
      } else {
        showNotice("Sınav tarihleri güncellendi.");
      }
    }

    function renderExamDatesStatus() {
      const el = document.getElementById("examDatesStatus");
      if (!el) return;
      const row = (label, date) => {
        if (!date) return `<div><strong>${label}:</strong> <span style="color:var(--muted);">Tarih girilmedi — sayaç gösterilmez.</span></div>`;
        const diff = diffDaysFromTodayTr(date);
        const txt = diff > 0 ? `<strong>${diff} gün</strong> kaldı` : (diff === 0 ? "<strong>bugün!</strong>" : `${Math.abs(diff)} gün önceydi`);
        return `<div><strong>${label}:</strong> ${escapeHtml(formatTurkishLongDate(date))} — ${txt}</div>`;
      };
      el.innerHTML = row("LGS", state.examDates?.LGS) + row("YKS", state.examDates?.YKS) +
        (state.examDates?.updatedBy ? `<div style="font-size:0.78rem; color:var(--muted); margin-top:4px;">Son güncelleyen: ${escapeHtml(state.examDates.updatedBy)} • ${escapeHtml(state.examDates.updatedAt || "")}</div>` : "");
    }

    async function loadExamDatesFromCloud() {
      if (!supaClient) return;
      try {
        const { data, error } = await supaClient.from("app_settings").select("key, value").in("key", ["exam_dates", "next_exams", "hw_cutoff", "log_cutoff"]);
        if (error || !data) return;
        data.forEach(row => {
          const v = row.value || {};
          if (row.key === "exam_dates") {
            state.examDates = { LGS: v.LGS || "", YKS: v.YKS || "", updatedBy: v.updatedBy || "", updatedAt: v.updatedAt || "" };
          } else if (row.key === "next_exams") {
            state.nextExams = normalizeNextExams(v);
          } else if (row.key === "hw_cutoff") {
            state.hwCutoff = { time: v.time || "", mode: v.mode || "off" };
          } else if (row.key === "log_cutoff") {
            state.logCutoff = { time: v.time || "", mode: v.mode || "off" };
          }
        });
        saveState();
      } catch (err) { console.error("app_settings", err); }
    }

    // ---------------------------------------------------------
    // SIRADAKİ DENEME SAYACI (isteğe bağlı, kademe bazında)
    // ---------------------------------------------------------
    function normalizeNextExams(v) {
      const one = x => ({ enabled: Boolean(x?.enabled), name: String(x?.name || ""), date: String(x?.date || ""), time: String(x?.time || "10:00") });
      return { LGS: one(v?.LGS), YKS: one(v?.YKS), updatedBy: v?.updatedBy || "", updatedAt: v?.updatedAt || "" };
    }

    function nextExamTargetMs(ne) {
      if (!ne?.date || !/^\d{4}-\d{2}-\d{2}$/.test(ne.date)) return null;
      const [y, m, d] = ne.date.split("-").map(Number);
      const [hh, mm] = (ne.time && /^\d{1,2}:\d{2}$/.test(ne.time) ? ne.time : "10:00").split(":").map(Number);
      return Date.UTC(y, m - 1, d, hh, mm, 0) - 3 * 60 * 60 * 1000; // TSİ
    }

    function renderNextExamEditor() {
      const box = document.getElementById("nextExamEditor");
      if (!box) return;
      const ne = normalizeNextExams(state.nextExams);
      box.innerHTML = ["LGS", "YKS"].map(tr => `
        <div class="ne-editor-row">
          <label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="ne${tr}On" ${ne[tr].enabled ? "checked" : ""} /> <strong>${tr}</strong></label>
          <div><label for="ne${tr}Name">Deneme adı</label><input id="ne${tr}Name" value="${escapeHtml(ne[tr].name)}" placeholder="${tr === "LGS" ? "Örn: Özdebir LGS-4" : "Örn: 3D TYT-5"}" /></div>
          <div><label for="ne${tr}Date">Tarih</label><input id="ne${tr}Date" type="date" value="${escapeHtml(ne[tr].date)}" /></div>
          <div><label for="ne${tr}Time">Saat</label><input id="ne${tr}Time" type="time" value="${escapeHtml(ne[tr].time)}" /></div>
          <button type="button" class="chip-btn" onclick="clearNextExam('${tr}')">Temizle</button>
        </div>`).join("") +
        (ne.updatedBy ? `<div style="font-size:0.78rem; color:var(--muted);">Son güncelleyen: ${escapeHtml(ne.updatedBy)} • ${escapeHtml(ne.updatedAt)}</div>` : "");
    }

    function clearNextExam(tr) {
      ["On", "Name", "Date"].forEach(k => {
        const el = document.getElementById(`ne${tr}${k}`);
        if (!el) return;
        if (k === "On") el.checked = false; else el.value = "";
      });
    }

    async function saveNextExams() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) return alert("Deneme sayaçlarını yalnızca Süper Admin değiştirebilir.");
      const read = tr => ({
        enabled: Boolean(document.getElementById(`ne${tr}On`)?.checked),
        name: (document.getElementById(`ne${tr}Name`)?.value || "").trim(),
        date: document.getElementById(`ne${tr}Date`)?.value || "",
        time: document.getElementById(`ne${tr}Time`)?.value || "10:00"
      });
      const val = { LGS: read("LGS"), YKS: read("YKS"), updatedBy: currentUser.name || currentUser.username || "", updatedAt: nowTrTimestamp() };
      for (const tr of ["LGS", "YKS"]) {
        if (val[tr].enabled && (!val[tr].name || !val[tr].date)) {
          return alert(`${tr} deneme sayacını açmak için deneme adı ve tarihi girin.`);
        }
      }
      state.nextExams = normalizeNextExams(val);
      saveState();
      renderNextExamEditor();
      renderNextExamStrips();
      if (supaClient && authState.active) {
        try {
          const { error } = await supaClient.from("app_settings").upsert({ key: "next_exams", value: val, updated_by: currentUser.username || "", updated_at: new Date().toISOString() }, { onConflict: "key" });
          if (error) throw error;
          showNotice("Deneme sayaçları kaydedildi; öğrenci ve veliler bir sonraki açılışta görecek.");
        } catch (err) {
          showNotice("Bu cihazda kaydedildi ama buluta yazılamadı: " + (err.message || "bağlantı hatası"));
        }
      } else {
        showNotice("Deneme sayaçları kaydedildi.");
      }
    }

    function nextExamStripHtml(track) {
      const ne = normalizeNextExams(state.nextExams)[track];
      if (!ne || !ne.enabled || !ne.name) return "";
      const target = nextExamTargetMs(ne);
      if (!target) return "";
      const diff = target - Date.now();
      if (diff < -3 * 3600 * 1000) return ""; // denemeden 3 saat sonra gizle
      const s = Math.max(0, Math.floor(diff / 1000));
      const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
      const started = diff <= 0;
      return `
        <div>
          <div class="ne-title">📝 Sıradaki deneme: ${escapeHtml(ne.name)}</div>
          <div class="ne-sub">${escapeHtml(formatTurkishLongDate(ne.date))} • saat ${escapeHtml(ne.time || "10:00")}${started ? " • <strong>Deneme başladı, başarılar!</strong>" : ""}</div>
        </div>
        ${started ? "" : `<div class="ne-clock" aria-label="Denemeye kalan süre">
          <div class="ne-box"><div class="ne-num">${d}</div><div class="ne-lbl">Gün</div></div>
          <div class="ne-box"><div class="ne-num">${String(h).padStart(2, "0")}</div><div class="ne-lbl">Saat</div></div>
          <div class="ne-box"><div class="ne-num">${String(m).padStart(2, "0")}</div><div class="ne-lbl">Dakika</div></div>
        </div>`}`;
    }

    function renderNextExamStrips() {
      const put = (id, track) => {
        const el = document.getElementById(id);
        if (!el) return;
        const html = track ? nextExamStripHtml(track) : "";
        el.innerHTML = html;
        el.classList.toggle("hidden", !html);
      };
      if (currentUser?.role === "student") put("studentNextExamStrip", inferStudentTrack(currentUser));
      else put("studentNextExamStrip", null);
      if (currentUser?.role === "parent") {
        const stu = getLinkedStudentForParent();
        put("parentNextExamStrip", stu ? inferStudentTrack(stu) : null);
      } else put("parentNextExamStrip", null);
    }
    setInterval(renderNextExamStrips, 30000);

    function renderStudentExamCountdownBanner() {
      const banner = document.getElementById("studentExamCountdownBanner");
      if (!banner) return;
      if (!currentUser || currentUser.role !== "student") {
        banner.classList.add("hidden");
        banner.innerHTML = "";
        return;
      }

      const track = inferStudentTrack(currentUser);
      if (track !== "LGS" && track !== "YKS") { banner.classList.add("hidden"); banner.innerHTML = ""; return; } // 5–7 ve 9–11: merkezi sınav sayacı yok
      const targetDate = state.examDates?.[track] || "";
      const examTitle = track === "YKS" ? "YKS Sınav Tarihi (TYT & AYT)" : "LGS Sınav Tarihi";

      banner.classList.remove("hidden");
      if (!targetDate) {
        banner.innerHTML = `
          <div>
            <div class="exam-countdown-title">🗓️ ${escapeHtml(track)} Sınav Takvimi</div>
            <div class="exam-countdown-main">${escapeHtml(examTitle)}</div>
            <div class="exam-countdown-sub">Öğretmeniniz henüz ${escapeHtml(track)} sınav tarihini girmedi.</div>
          </div>
          <div class="exam-countdown-pill">
            <div class="exam-countdown-days">—</div>
            <div class="exam-countdown-days-lbl">BEKLENİYOR</div>
          </div>
        `;
        return;
      }

      const diff = diffDaysFromTodayTr(targetDate);
      const parts = getLiveCountdownPartsTr(targetDate);
      const formattedDate = formatTurkishLongDate(targetDate);

      let bigNumberText = "";
      let bigLabelText = "";
      let motivateText = "";

      if (diff > 0) {
        bigNumberText = `${diff}`;
        bigLabelText = "GÜN KALDI";
        motivateText = `Hedefin için her gün attığın düzenli adım seni ${escapeHtml(track)} gününe daha güçlü taşıyor.`;
      } else if (diff === 0) {
        bigNumberText = "BUGÜN";
        bigLabelText = "SINAV GÜNÜ";
        motivateText = `Bugün ${escapeHtml(track)} günü! Sakin ol, nefes al ve emeğinin karşılığını ortaya koy.`;
      } else {
        bigNumberText = `${Math.abs(diff)}`;
        bigLabelText = "GÜN GEÇTİ";
        motivateText = `${escapeHtml(track)} sınav tarihi geride kaldı (${escapeHtml(formattedDate)}).`;
      }

      const liveClockHtml = parts && !parts.isPast ? `
        <div class="exam-countdown-clock-row" aria-label="Canlı kalan süre">
          <div class="exam-clock-box"><div class="exam-clock-num">${parts.days}</div><div class="exam-clock-lbl">Gün</div></div>
          <div class="exam-clock-box"><div class="exam-clock-num">${parts.hours}</div><div class="exam-clock-lbl">Saat</div></div>
          <div class="exam-clock-box"><div class="exam-clock-num">${parts.minutes}</div><div class="exam-clock-lbl">Dakika</div></div>
          <div class="exam-clock-box"><div class="exam-clock-num">${parts.seconds}</div><div class="exam-clock-lbl">Saniye</div></div>
        </div>
      ` : "";

      banner.innerHTML = `
        <div>
          <div class="exam-countdown-title">⏳ SINAVA KALAN SÜRE • ${escapeHtml(track)} GERİ SAYIM</div>
          <div class="exam-countdown-main">${escapeHtml(examTitle)} • ${escapeHtml(formattedDate)} (${escapeHtml(targetDate)})</div>
          <div class="exam-countdown-sub">${motivateText}</div>
        </div>
        ${liveClockHtml}
        <div class="exam-countdown-pill">
          <div class="exam-countdown-days">${escapeHtml(bigNumberText)}</div>
          <div class="exam-countdown-days-lbl">${escapeHtml(bigLabelText)}</div>
        </div>
      `;
    }

    function formatShortDate(isoStr) {
      if (!isoStr || isoStr.length < 10) return isoStr || "";
      return `${isoStr.slice(8, 10)}.${isoStr.slice(5, 7)}`;
    }

    function getWeekdayShortTr(isoStr) {
      if (!isoStr || isoStr.length < 10) return "";
      const [y, m, d] = isoStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
      const names = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
      return names[dt.getUTCDay()] || "";
    }

    function isWeekendIsoDate(isoStr) {
      if (!isoStr || isoStr.length < 10) return false;
      const [y, m, d] = isoStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
      const day = dt.getUTCDay();
      return day === 0 || day === 6;
    }

    function nowTrTimestamp() {
      return new Date().toLocaleString("tr-TR", {
        timeZone: "Europe/Istanbul",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    function nowTrClockOnly() {
      return new Date().toLocaleTimeString("tr-TR", {
        timeZone: "Europe/Istanbul",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    }

    function updateLastSyncClock(labelPrefix = "Son Eşitleme") {
      const el = document.getElementById("lastSyncBadge");
      if (el) el.textContent = `${labelPrefix}: ${nowTrClockOnly()}`;
    }
