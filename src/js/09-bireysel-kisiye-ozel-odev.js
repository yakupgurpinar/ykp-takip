    // =========================================================
    // ⭐ BİREYSEL (KİŞİYE ÖZEL) ÖDEV
    // =========================================================
    const ihState = { students: new Set(), subject: "", bookId: "", topic: "", range: "", due: "", note: "", branch: "" };
    function ihSubjectsFor(stu) {
      const subs = getDailySubjectsForTrack(inferStudentTrack(stu));
      return subs.filter(s => currentUser?.superAdmin || canTeachIn(s, stu.branch));
    }
    function ihOpenLoad(stu) {
      const t = todayStr(0), t7 = todayStr(7);
      return myHomeworks(stu).filter(h => !hwDone(h, stu.username) && !hwStatusRow(h, stu.username)?.teacher_status && (!h.due_date || (h.due_date >= todayStr(-2) && h.due_date <= t7))).length;
    }
    function ihTemplates() { return Array.isArray(state.indivTemplates) ? state.indivTemplates : []; }

    function openIndividualHw(stuIds, preset = {}) {
      if (currentUser?.role !== "teacher") return;
      const list = (Array.isArray(stuIds) ? stuIds : [stuIds]).map(id => state.students.find(s => s.id === id || s.username === id)).filter(Boolean);
      const first = list[0];
      ihState.branch = preset.branch || first?.branch || "";
      ihState.students = new Set(list.map(s => s.username));
      const subs = first ? ihSubjectsFor(first) : mySubjectsList();
      ihState.subject = preset.subject && subs.includes(preset.subject) ? preset.subject : (subs[0] || "");
      ihState.bookId = preset.bookId || "";
      ihState.topic = preset.topic || "";
      ihState.range = preset.range || "";
      ihState.note = preset.note || "";
      ihState.due = preset.due || todayStr(3);
      const dlg = hwDialog("⭐ Kişiye özel ödev", `<div id="ihBody"></div>`);
      dlg.querySelector(".hw-dlg").style.maxWidth = "640px";
      renderIndividualHw();
    }
    function ihReadForm() {
      const v = id => document.getElementById(id)?.value;
      if (document.getElementById("ihSubject")) {
        ihState.subject = v("ihSubject") || ihState.subject; ihState.bookId = v("ihBook") || ""; ihState.topic = v("ihTopic") || "";
        ihState.range = (v("ihRange") || "").trim(); ihState.due = v("ihDue") || ihState.due; ihState.note = (v("ihNote") || "").trim();
      }
    }
    function renderIndividualHw() {
      const box = document.getElementById("ihBody"); if (!box) return;
      const branches = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).filter(b => currentUser.superAdmin || myTeachBranches().includes(b) || state.students.some(s => s.branch === b && lowerU(s.mentorUsername) === lowerU(currentUser.username))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      if (!ihState.branch) ihState.branch = branches[0] || "";
      const classStuds = state.students.filter(s => s.branch === ihState.branch).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const sel = classStuds.filter(s => ihState.students.has(s.username));
      const ref = sel[0] || classStuds[0];
      const subs = ref ? ihSubjectsFor(ref) : [];
      if (!subs.includes(ihState.subject)) ihState.subject = subs[0] || "";
      const books = ref ? kcBooksFor(ref, ihState.subject).filter(b => !b.student_username || ihState.students.has(b.student_username)) : [];
      if (!books.some(b => b.id === ihState.bookId)) ihState.bookId = books[0]?.id || "";
      const g = ref ? studentGrade(ref) : 0;
      const book = books.find(b => b.id === ihState.bookId);
      const topics = Array.from(new Set([...(typeof kcYearTopics === "function" ? kcYearTopics(ihState.subject, g) : getTopicsForSubject(ihState.subject, g)), ...bookUnits(book).map(u => u.name)])).filter(Boolean);
      const sugg = ref && sel.length === 1 ? ihSuggestions(ref) : [];
      const tpls = ihTemplates().filter(t => !t.subject || t.subject === ihState.subject);
      const opt = (v, l, cur) => `<option value="${escapeHtml(v)}" ${v === cur ? "selected" : ""}>${escapeHtml(l)}</option>`;
      box.innerHTML = `
        <div class="ih-grid">
          <div><label>Sınıf</label><select onchange="ihReadForm(); ihState.branch=this.value; ihState.students=new Set(); renderIndividualHw()">${branches.map(b => opt(b, b, ihState.branch)).join("")}</select></div>
          <div><label>Ders</label><select id="ihSubject" onchange="ihReadForm(); ihState.bookId=''; renderIndividualHw()">${subs.map(s => opt(s, s, ihState.subject)).join("") || `<option value="">Bu sınıfta dersiniz yok</option>`}</select></div>
        </div>
        <label style="margin-top:8px;">Öğrenciler <small class="muted">(birden fazla seçebilirsiniz)</small></label>
        <div class="ih-studs">${classStuds.map(s => { const on = ihState.students.has(s.username); const load = ihOpenLoad(s); return `<button type="button" class="ih-stu ${on ? "on" : ""}" onclick="ihReadForm(); ihToggleStu('${escapeHtml(s.username)}')">${on ? "✓ " : ""}${escapeHtml(s.name)}${load ? ` <small class="${load >= 5 ? "ih-heavy" : ""}">${load} açık</small>` : ""}</button>`; }).join("") || `<small class="muted">Bu sınıfta öğrenci yok.</small>`}</div>
        ${sel.some(s => ihOpenLoad(s) >= 5) ? `<div class="ih-warn">⚠️ ${sel.filter(s => ihOpenLoad(s) >= 5).map(s => escapeHtml(s.name)).join(", ")} — önümüzdeki 7 günde zaten 5+ açık ödevi var. Süreyi uzatmayı ya da ödevi küçültmeyi düşünün.</div>` : ""}
        ${sugg.length ? `<div class="ih-sugg"><b>💡 Önerilen konular</b>${sugg.map(x => `<button type="button" class="chip-btn" onclick="ihReadForm(); ihState.subject='${escapeHtml(x.subject)}'; ihState.topic='${escapeHtml(x.topic).replace(/'/g, "\\'")}'; ihState.note='${escapeHtml(x.note).replace(/'/g, "\\'")}'; renderIndividualHw()">${escapeHtml(x.label)}</button>`).join("")}</div>` : ""}
        ${tpls.length ? `<div class="ih-sugg"><b>📌 Şablonlarım</b>${tpls.map((t, i) => `<span class="ih-tpl"><button type="button" class="chip-btn" onclick="ihApplyTpl(${ihTemplates().indexOf(t)})">${escapeHtml(t.name)}</button><button type="button" class="ih-x" title="Şablonu sil" onclick="ihDelTpl(${ihTemplates().indexOf(t)})">✕</button></span>`).join("")}</div>` : ""}
        <div class="ih-grid" style="margin-top:8px;">
          <div><label>Kitap</label><select id="ihBook" onchange="ihReadForm(); renderIndividualHw()">${books.map(b => opt(b.id, b.title + (b.student_username ? " (kişiye özel)" : ""), ihState.bookId)).join("") || `<option value="">Bu derste kitap yok</option>`}</select></div>
          <div><label>Konu</label><select id="ihTopic"><option value="">— Konu seçin (isteğe bağlı) —</option>${topics.map(t => opt(t, t, ihState.topic)).join("")}</select></div>
          <div><label>Test / sayfa</label><input id="ihRange" placeholder="Örn: Test 3–4 veya s. 40–45" value="${escapeHtml(ihState.range)}" /></div>
          <div><label>Son gün</label><input id="ihDue" type="date" value="${escapeHtml(ihState.due)}" min="${todayStr(0)}" /></div>
        </div>
        <label style="margin-top:8px;">Öğrenciye not <small class="muted">(öğrenci ve veli görür)</small></label>
        <textarea id="ihNote" rows="2" maxlength="300" placeholder="Örn: Bu konuda zorlandığını gördüm, şu 2 testi çöz.">${escapeHtml(ihState.note)}</textarea>
        <div class="row-actions">
          <button type="button" class="primary" ${!books.length || !sel.length ? "disabled" : ""} onclick="saveIndividualHw()"><img class="si" src="img/si-yildiz.webp?v=8" alt="" /> ${sel.length > 1 ? sel.length + " öğrenciye" : "Öğrenciye"} ödev ver</button>
          <button type="button" onclick="ihSaveTpl()">📌 Şablon olarak kaydet</button>
        </div>
        ${!books.length ? `<small class="muted">Bu derste bu sınıfa tanımlı kitap yok. Önce Ödev Planı › Kitaplar'dan kitap ekleyin.</small>` : ""}`;
    }
    function ihToggleStu(u) { ihState.students.has(u) ? ihState.students.delete(u) : ihState.students.add(u); renderIndividualHw(); }
    function ihSuggestions(stu) {
      const out = [], seen = new Set();
      (state.bookHomeworks || []).filter(h => inAudience(stu, h) && ["partial", "missing"].includes(hwStatusRow(h, stu.username)?.teacher_status))
        .sort((a, b) => String(b.due_date || "").localeCompare(String(a.due_date || ""))).forEach(h => {
          const k = h.subject + "|" + (h.unit || h.title); if (seen.has(k) || out.length >= 4) return; seen.add(k);
          out.push({ subject: h.subject, topic: h.unit || "", label: `🔁 ${h.subject} • ${h.unit || h.title}`, note: "Önceki ödevde eksik kaldı; bu konuyu tekrar çalışalım." });
        });
      try {
        computeTopicWeakness(stu).slice(0, 3).forEach(w => {
          const k = w.subject + "|" + w.topic; if (seen.has(k)) return; seen.add(k);
          out.push({ subject: w.subject, topic: w.topic, label: `🎯 ${w.subject} • ${w.topic} (${w.wrong} yanlış)`, note: "Denemelerde bu konuda yanlışların var; konu tekrarı + test." });
        });
      } catch (_) {}
      return out.filter(x => ihSubjectsFor(stu).includes(x.subject)).slice(0, 6);
    }
    async function ihSaveTpl() {
      ihReadForm();
      const name = await uiPrompt("Şablon adı:", ihState.topic ? `${ihState.topic} tekrarı` : "Telafi ödevi");
      if (!name) return;
      state.indivTemplates = [...ihTemplates(), { name: name.slice(0, 40), subject: ihState.subject, topic: ihState.topic, range: ihState.range, note: ihState.note, days: Math.max(1, Math.round((new Date(ihState.due) - new Date(todayStr(0))) / 864e5) || 3) }];
      saveState(); renderIndividualHw(); showNotice("📌 Şablon kaydedildi (bu cihazda).");
    }
    function ihApplyTpl(i) {
      const t = ihTemplates()[i]; if (!t) return;
      ihReadForm();
      Object.assign(ihState, { subject: t.subject || ihState.subject, topic: t.topic || "", range: t.range || "", note: t.note || "", due: todayStr(t.days || 3) });
      renderIndividualHw();
    }
    async function ihDelTpl(i) { if (!await uiConfirm("Şablon silinsin mi?")) return; state.indivTemplates = ihTemplates().filter((_, j) => j !== i); saveState(); renderIndividualHw(); }
    async function saveIndividualHw() {
      ihReadForm();
      const studs = state.students.filter(s => ihState.students.has(s.username));
      const book = (state.books || []).find(b => b.id === ihState.bookId);
      if (!studs.length) return alert("En az bir öğrenci seçin.");
      if (!book) return alert("Kitap seçin.");
      if (!ihState.topic && !ihState.range) return alert("Konu seçin ya da test/sayfa aralığı yazın.");
      const notMine = studs.filter(s => !currentUser.superAdmin && !canTeachIn(ihState.subject, s.branch));
      if (notMine.length) return alert(`${ihState.subject} dersine ${notMine[0].branch} sınıfında atanmadınız.`);
      const title = ihState.topic ? (ihState.range ? `${ihState.topic} • ${ihState.range}` : ihState.topic) : ihState.range;
      const rows = studs.map(s => ({ id: newUuid(), book_id: book.id, subject: ihState.subject, title, unit: ihState.topic || "", track: book.track || inferStudentTrack(s), branch: s.branch || "", student_username: s.username, due_date: ihState.due || null, note: ihState.note, assignment_id: null, created_by: currentUser.username || "" }));
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken ödev verilemiyor.");
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) return alert("Ödev verilemedi: " + error.message);
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
      saveState(); closeHwDialog();
      try { renderTeacherHomework(); } catch (_) {}
      if (konuVisible()) renderKonuCheck();
      if (typeof detailTargetStudentId !== "undefined" && detailTargetStudentId) renderDetailIndivBox();
      showNotice(`⭐ ${rows.length} öğrenciye kişiye özel ödev verildi${usingCloudData() ? "; öğrenciye ve veliye bildirim gidiyor" : ""}.`);
    }
    // Öğrenci detay penceresi: özel ödev + öneriler
    function renderDetailIndivBox() {
      const box = document.getElementById("detailIndivBox"); if (!box) return;
      const stu = currentUser?.role === "teacher" && typeof detailTargetStudentId !== "undefined" ? state.students.find(s => s.id === detailTargetStudentId) : null;
      if (!stu || !ihSubjectsFor(stu).length) { box.innerHTML = ""; return; }
      const mine = myHomeworks(stu).filter(h => h.student_username === stu.username);
      const done = mine.filter(h => hwStatusRow(h, stu.username)?.teacher_status === "complete" || (!hwStatusRow(h, stu.username)?.teacher_status && hwDone(h, stu.username))).length;
      const sugg = ihSuggestions(stu);
      box.innerHTML = `<div class="ih-detail">
        <div class="ih-detail-head"><b><img class="si" src="img/si-yildiz.webp?v=8" alt="" /> Kişiye özel ödev</b>${mine.length ? `<small>Tamamlama: ${done}/${mine.length}</small>` : ""}<button type="button" class="primary" onclick="openIndividualHw('${escapeHtml(stu.id)}')"><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Bu öğrenciye ödev ver</button></div>
        ${sugg.length ? `<div class="ih-sugg"><b>💡 Önerilen</b>${sugg.map(x => `<button type="button" class="chip-btn" onclick="openIndividualHw('${escapeHtml(stu.id)}', { subject: '${escapeHtml(x.subject)}', topic: '${escapeHtml(x.topic).replace(/'/g, "\\'")}', note: '${escapeHtml(x.note).replace(/'/g, "\\'")}' })">${escapeHtml(x.label)}</button>`).join("")}</div>` : `<small class="muted">Eksik/yapılmadı işaretli ödev ya da deneme yanlışı olmadığı için öneri yok.</small>`}
      </div>`;
    }

    // =========================================================
    // 📗 KOLAY KİTAP KONTROLÜ (öğrenci × kitap•konu ızgarası)
    // =========================================================
    function saFull() { return Boolean(currentUser?.superAdmin) && state.adminMode !== "teacher"; }
    function realSA() { return Boolean(currentUser?._realSA || currentUser?.superAdmin); }
    function applyAdminModeFlag() {
      if (currentUser?.role !== "teacher" || !realSA()) return;
      if (!currentUser._realSA) currentUser = { ...currentUser, _realSA: true };
      currentUser.superAdmin = state.adminMode !== "teacher";
      document.body.classList.toggle("as-teacher", !currentUser.superAdmin);
      let bar = document.getElementById("asTeacherBar");
      if (!currentUser.superAdmin) {
        if (!bar) {
          bar = document.createElement("button"); bar.type = "button"; bar.id = "asTeacherBar"; bar.className = "as-teacher-btn";
          bar.title = "Öğretmen görünümündesiniz — Yönetici görünümüne dön"; bar.setAttribute("aria-label", bar.title);
          bar.onclick = () => setAdminMode("admin");
          bar.innerHTML = `<img src="img/nv-rol.webp?v=8" alt="" /><i>👤</i><span class="atb-tip">Yöneticiye dön</span>`;
          const anchor = document.getElementById("quickSearchBtn") || document.getElementById("profileBtn");
          if (anchor?.parentNode) anchor.parentNode.insertBefore(bar, anchor); else document.body.appendChild(bar);
        }
      } else bar?.remove();
    }
    async function setAdminMode(m) {
      if (!realSA()) return;
      state.adminMode = m; saveState();
      applyAdminModeFlag();
      if (m === "teacher" && !myClassPairs().length) showNotice("ℹ️ Size atanmış ders/şube yok. Öğretmen görünümünde ders görmek için Ayarlar › Branş Öğretmeni'nden kendinize ders atayın.");
      try { await afterLogin(true); } catch (e) { console.error("mode", e); }
      if (m === "teacher" && ["admin"].includes(state.activeTeacherTab) && document.getElementById("superAdminSettingsTab")?.classList.contains("hidden")) { try { switchSectionTab("dagilim"); } catch (_) {} }
      try { syncProfileHeader(); } catch (_) {}
      showNotice(m === "teacher" ? "👤 Öğretmen görünümü: bir branş öğretmeninin gördüğü özellikler açık; yönetim alanları gizlendi." : "🛡️ Yönetici görünümü: tüm alanlara erişim tekrar açıldı.");
    }
    function adminModeSeg() {
      if (!realSA()) return "";
      const t = state.adminMode === "teacher";
      return `<div class="kc-seg bc-mode" title="Süper admin görünümü"><button type="button" class="${t ? "on" : ""}" onclick="setAdminMode('teacher')">👤 Derslerim</button><button type="button" class="${!t ? "on" : ""}" onclick="setAdminMode('admin')">🛡️ Yönetici</button></div>`;
    }
    const bcState = { subject: "", branch: "", range: "14", pending: [], undo: [] };
    const BC_LBL = { none: ["Boş", "bc-none"], assigned: ["Atandı", "bc-at"], complete: ["✓ Yaptı", "bc-ok"], partial: ["E Eksik", "bc-eks"], missing: ["X Yok", "bc-yok"] };
    function bcStudents(subject) {
      const brs = new Set(kcBranches(subject));
      return state.students.filter(s => brs.has(s.branch) && getDailySubjectsForTrack(inferStudentTrack(s)).includes(subject))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
    }
    function bcColKey(h) { return h.book_id + "||" + kcTopicKey(h.unit || h.title); }
    function bcColumns(subject, studs) {
      const since = bcState.range === "all" ? "" : todayStr(-Number(bcState.range));
      const map = new Map();
      (state.bookHomeworks || []).filter(h => h.subject === subject && studs.some(s => inAudience(s, h))).forEach(h => {
        const k = bcColKey(h);
        const c = map.get(k) || { k, book_id: h.book_id, unit: h.unit || "", title: h.unit || h.title, hws: [], last: "", due: "" };
        c.hws.push(h);
        const d = String(h.created_at || h.due_date || "");
        if (d > c.last) c.last = d;
        if (h.due_date && h.due_date > c.due) c.due = h.due_date;
        map.set(k, c);
      });
      let cols = [...map.values()].filter(c => !since || (c.last || "9999").slice(0, 10) >= since || (c.due && c.due >= since));
      bcState.pending.filter(p => p.subject === subject && !map.has(p.k)).forEach(p => cols.push({ ...p, hws: [], last: "9999", pending: true }));
      cols.sort((a, b) => String(b.last).localeCompare(String(a.last)));
      return cols;
    }
    const BC_IC = {
      sil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5l4 4L10 18H6l-2-2 11.5-11.5z"/><path d="M9.5 10.5l4 4"/><path d="M13 19.5h7"/></svg>',
      iptal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9.5 12.5l5 5M14.5 12.5l-5 5"/></svg>',
      ver: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M19 8v6M16 11h6"/></svg>'
    };
    function bcHeadHtml(c, ci, studs, bookTitle) {
      const hws = c.hws || [], cls = hws.filter(h => !h.student_username), per = hws.filter(h => h.student_username);
      const brs = [...new Set(cls.map(h => h.branch).filter(Boolean))];
      const sekil = c.pending ? "Yeni sütun" : cls.length && per.length ? `Sınıf ödevi + ${per.length} kişiye özel` : cls.length ? `Sınıf ödevi${brs.length ? " • " + brs.join(", ") : ""}` : `Kişiye özel • ${per.length} öğrenci`;
      const lacking = studs.filter(s => !bcHwFor(s, c)).length;
      const bt = bookTitle(c.book_id), tt = kcClean(c.title);
      return `<div class="bcK"><div class="bcK-ib"><button type="button" class="bcK-cl" onclick="bcColStatus(${ci}, '')" title="İşaretleri sil (Atandı'ya döner)" aria-label="İşaretleri sil">${BC_IC.sil}</button><button type="button" class="bcK-ca" onclick="bcCancelCol(${ci})" title="Ödevi iptal et (Geri al ile geri getirilebilir)" aria-label="Ödevi iptal et">${BC_IC.iptal}</button><button type="button" class="bcK-gv" onclick="bcGiveAll(${ci})" ${lacking ? "" : "disabled"} title="${lacking ? `Ödevi olmayan ${lacking} öğrenciye ver` : "Herkeste var"}" aria-label="Tümüne ver">${BC_IC.ver}</button></div>
        <div class="bcK-r" title="${escapeHtml(bt + " • " + c.title + " • " + sekil)}"><span class="bcK-tp">${escapeHtml(tt)}</span><span class="bcK-dt">${c.due ? ddmm(c.due) : ""}</span></div><small class="bcK-bk">${escapeHtml(bt)}</small></div>`;
    }
    function bcHwFor(stu, col) {
      const list = col.hws.filter(h => inAudience(stu, h));
      list.sort((a, b) => (b.student_username ? 1 : 0) - (a.student_username ? 1 : 0) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
      return list[0] || null;
    }
    function bcState_of(stu, h) { return h ? (hwStatusRow(h, stu.username)?.teacher_status || "assigned") : "none"; }

    function stuOrderCmp(a, b) {
      const n = (a.name || "").localeCompare(b.name || "", "tr", { sensitivity: "base" });
      return state.stuOrder === "branch" ? ((a.branch || "").localeCompare(b.branch || "", "tr", { numeric: true }) || n) : n;
    }
    function stuOrderChips(rerender) {
      const cur = state.stuOrder === "branch" ? "branch" : "name";
      return `<div class="bc-chips"><span class="bc-lbl">Sıra:</span>${[["name", "Ada göre (A→Z)"], ["branch", "Şube + ad"]].map(([k, l]) => `<button type="button" class="bc-chip ${cur === k ? "on" : ""}" onclick="state.stuOrder='${k}'; saveState(); ${rerender}()">${l}</button>`).join("")}</div>`;
    }
    function renderBookCheck(wrap) {
      const subs = kcSubjects();
      if (!subs.length) { wrap.innerHTML = adminModeSeg() + `<div class="info-box">Size atanmış bir ders yok.${currentUser?.superAdmin ? " Yönetici görünümüne geçerek tüm dersleri görebilirsiniz." : ""}</div>`; return; }
      if (!subs.includes(bcState.subject)) bcState.subject = subs.includes(kcState.subject) ? kcState.subject : (subs.find(x => (state.bookHomeworks || []).some(h => h.subject === x)) || subs.find(x => (state.books || []).some(b => b.subject === x)) || subs[0]);
      const subject = bcState.subject;
      const allStuds = bcStudents(subject);
      const brs = Array.from(new Set(allStuds.map(s => s.branch)));
      if (bcState.branch && !brs.includes(bcState.branch)) bcState.branch = "";
      const studs = allStuds.filter(s => !bcState.branch || s.branch === bcState.branch).slice().sort(stuOrderCmp);
      const cols = bcColumns(subject, studs);
      const sum = { assigned: 0, complete: 0, partial: 0, missing: 0 };
      const grid = studs.map(s => cols.map(c => { const h = bcHwFor(s, c); const st = bcState_of(s, h); if (sum[st] !== undefined) sum[st]++; return { h, st }; }));
      window._bcLast = { studs, cols, grid, subject };
      const opt = (v, l, sel) => `<option value="${escapeHtml(v)}" ${v === sel ? "selected" : ""}>${escapeHtml(l)}</option>`;
      const tot = sum.assigned + sum.complete + sum.partial + sum.missing;
      const pc = k => tot ? (sum[k] / tot * 100) : 0;
      const seg = (v, l, n, on, fn) => `<button type="button" class="bcx-seg ${on ? "on" : ""}" onclick="${fn}">${l}${n !== null ? `<em>${n}</em>` : ""}</button>`;
      const pn = pendingPhotoChecks().length;
      const toolbar = `<div class="bcx">
        <div class="bcx-top">
          <div class="bcx-subj">${subjOwl(subject, 54)}<div><small>Ders</small><select class="bcx-sel" aria-label="Ders" onchange="bcState.subject=this.value; kcState.subject=this.value; bcState.branch=''; renderKonuCheck()">${subs.map(s => opt(s, s, subject)).join("")}</select></div></div>
          <div class="bcx-acts">
            ${pn ? `<button type="button" class="bcx-photo" onclick="openPhotoCheck()">${si("goster")} Foto kontrol <b>${pn}</b></button>` : ""}
            <button type="button" class="primary bcx-add" onclick="bcAddColumn()"><img class="si" src="img/si-ekle.webp?v=8" alt="" /> Ödev sütunu</button>
          </div>
        </div>
        <div class="bcx-filters">
          <div class="bcx-group"><span class="bcx-lbl">${si("ogrenci-k")} Şube</span><div class="bcx-segs bcx-scroll">${seg("", "Tümü", allStuds.length, !bcState.branch, "bcState.branch=''; renderKonuCheck()")}${brs.slice().sort((a, b) => a.localeCompare(b, "tr", { numeric: true })).map(b => seg(b, escapeHtml(b), allStuds.filter(s => s.branch === b).length, bcState.branch === b, `bcState.branch='${escapeHtml(b)}'; renderKonuCheck()`)).join("")}</div></div>
          <div class="bcx-group"><span class="bcx-lbl">${si("takvim")} Dönem</span><div class="bcx-segs">${[["14", "2 hafta"], ["30", "1 ay"], ["all", "Tümü"]].map(([k, l]) => seg(k, l, null, bcState.range === k, `bcState.range='${k}'; renderKonuCheck()`)).join("")}</div></div>
        </div>
        <div class="bcx-stats">
          <div class="bcx-tiles">
            <div class="bcx-tile t-at">${si("bekliyor", "si-lg")}<span><b>${sum.assigned}</b><small>Atandı</small></span></div>
            <div class="bcx-tile t-ok">${si("onay", "si-lg")}<span><b>${sum.complete}</b><small>Yaptı</small></span></div>
            <div class="bcx-tile t-eks">${si("dikkat", "si-lg")}<span><b>${sum.partial}</b><small>Eksik</small></span></div>
            <div class="bcx-tile t-yok">${si("red", "si-lg")}<span><b>${sum.missing}</b><small>Yok</small></span></div>
          </div>
          <div class="bcx-bar" title="Ödev durumlarının dağılımı">${tot ? `<i class="t-ok" style="width:${pc("complete")}%"></i><i class="t-eks" style="width:${pc("partial")}%"></i><i class="t-yok" style="width:${pc("missing")}%"></i><i class="t-at" style="width:${pc("assigned")}%"></i>` : ""}</div>
          <div class="bcx-meta"><span>${tot ? `%${Math.round(pc("complete"))} tamamlandı • ${tot} ödev` : "Bu dönemde ödev yok"}</span><button type="button" class="link-btn bc-undo" ${bcState.undo.length ? "" : "disabled"} onclick="bcUndo()">↩ Geri al</button></div>
        </div>
      </div>`;
      if (!studs.length) { wrap.innerHTML = toolbar + emptyStateHtml("👥", "Bu derste öğrenciniz yok", "Ders/şube ataması Ayarlar › Branş Öğretmeni'nden yapılır."); return; }
      if (!cols.length) { wrap.innerHTML = toolbar + emptyStateHtml("📗", "Bu dönemde ödev yok", "➕ Ödev sütunu ile kitap ve konu seçip öğrencilere tek tıkla ödev verebilirsiniz.", `<button type="button" class="primary" onclick="bcAddColumn()"><img class="si" src="img/si-ekle.webp?v=8" alt="" /> Ödev sütunu ekle</button>`); return; }
      const bookTitle = id => (state.books || []).find(b => b.id === id)?.title || "Kitap";
      const head = `<tr><th class="bc-stu bc-sorth" onclick="state.stuOrder = state.stuOrder === 'branch' ? 'name' : 'branch'; saveState(); renderKonuCheck()" title="Sıralamayı değiştir">Öğrenci / Şube <span class="bc-sortpill">${state.stuOrder === "branch" ? "Şube + ad" : "A→Z"} ⇅</span></th>${cols.map((c, ci) => `<th class="bc-col" data-ci="${ci}">
          ${bcHeadHtml(c, ci, studs, bookTitle)}
        </th>`).join("")}</tr>`;
      const body = studs.map((s, ri) => `<tr><td class="bc-stu"><b>${escapeHtml(s.name || s.username)}</b><span class="bc-br">${escapeHtml(s.branch || "")}</span></td>${grid[ri].map(({ h, st }, ci) => {
          const [l, cls] = BC_LBL[st]; const row = h ? hwStatusRow(h, s.username) : null;
          return `<td class="bc-c" data-ci="${ci}"><button type="button" class="bc-cell ${cls}" data-ri="${ri}" data-ci="${ci}" onclick="bcCycle(${ri}, ${ci})" title="${h ? (h.student_username ? "Kişiye özel ödev" : "Sınıf ödevi") + (h.due_date ? " • son gün " + ddmm(h.due_date) : "") : "Tıkla: bu öğrenciye ödev ver"}">${l}${h?.student_username ? `<i class="bc-star">${si("yildiz")}</i>` : ""}${row?.photo_path ? `<i class="bc-ico">${si("goster")}</i>` : ""}${h && hwLate(h, s.username) ? `<i class="bc-late" title="Öğrenci son giriş saatinden sonra işaretledi">${si("odev-gec")}</i>` : ""}${h && st === "assigned" && hwDone(h, s.username) ? `<i class="bc-sdot" title="Öğrenci yaptım dedi"></i>` : ""}</button></td>`;
        }).join("")}</tr>`).join("");
      wrap.innerHTML = toolbar + classPulseHtml(studs, cols) + `<div class="bc-scroll"><table class="bc-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>
        <div class="bc-legend"><b>Hücre tıklama döngüsü:</b> Boş → <span class="bc-t-at">Atandı</span> → <span class="bc-t-ok">✓ Yaptı</span> → <span class="bc-t-eks">E Eksik</span> → <span class="bc-t-yok">X Yok</span> → Boş (kişiye özel ödev iptal) • Sınıf ödevinde Yok → Atandı. <b>↕️ İpucu:</b> ödevi olan bir hücreyi aşağı/yukarı sürükleyerek aynı ödevi o öğrencilere verin. <span class="muted">⭐ kişiye özel • 📷 fotoğraf var • <i class="bc-sdot" style="position:static; display:inline-block;"></i> öğrenci "yaptım" dedi</span></div>`;
    }

    function bcPushUndo(fn, label) { bcState.undo.push({ fn, label }); if (bcState.undo.length > 30) bcState.undo.shift(); }
    async function bcUndo() {
      const u = bcState.undo.pop(); if (!u) return;
      await u.fn(); renderKonuCheck(); showNotice("↩ Geri alındı: " + u.label);
    }
    async function bcSetStatus(hid, users, status) {
      const prev = users.map(u => ({ u, st: state.homeworkStatus?.find(x => x.homework_id === hid && x.student_username === u)?.teacher_status || "" }));
      await setHomeworkCheck(hid, users, status);
      return async () => { const groups = {}; prev.forEach(p => (groups[p.st] = groups[p.st] || []).push(p.u)); for (const [st, us] of Object.entries(groups)) await setHomeworkCheck(hid, us, st); };
    }
    async function bcInsertHws(rows) {
      if (!rows.length) return true;
      if (usingCloudData()) {
        if (navigator.onLine === false) { alert("İnternet yokken ödev verilemiyor."); return false; }
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) { alert("Ödev verilemedi: " + error.message); return false; }
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ created_at: now, ...r })), ...(state.bookHomeworks || [])];
      saveState(); return true;
    }
    async function bcDeleteHws(ids) {
      if (!ids.length) return true;
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").delete().in("id", ids);
        if (error) { alert("Silinemedi: " + error.message); return false; }
      }
      const set = new Set(ids);
      state.bookHomeworks = (state.bookHomeworks || []).filter(h => !set.has(h.id));
      saveState(); return true;
    }
    function bcNewRow(col, stu, branchOnly) {
      const book = (state.books || []).find(b => b.id === col.book_id);
      const sib = col.hws[0];
      return { id: newUuid(), book_id: col.book_id, subject: bcState.subject, title: sib?.title || col.title, unit: col.unit || "", track: book?.track || inferStudentTrack(stu), branch: stu.branch || "", student_username: branchOnly ? "" : stu.username, due_date: col.due || sib?.due_date || todayStr(3), note: "", assignment_id: null, created_by: currentUser.username || "" };
    }
    async function bcCycle(ri, ci) {
      if (window._bcSkipClick && Date.now() - window._bcSkipClick < 400) return;
      if (window._bcBusy) return; window._bcBusy = true; setTimeout(() => { window._bcBusy = false; }, 350);
      const d = window._bcLast; const s = d?.studs[ri]; const col = d?.cols[ci]; if (!s || !col) return;
      if (!saFull() && !canTeachIn(bcState.subject, s.branch)) return alert("Bu şubede bu dersi vermiyorsunuz.");
      const h = bcHwFor(s, col); const st = bcState_of(s, h);
      if (st === "none") {
        const row = bcNewRow(col, s, false);
        if (!(await bcInsertHws([row]))) return;
        bcPushUndo(() => bcDeleteHws([row.id]), `${s.name} ödevi`);
      } else if (st === "assigned" || st === "complete" || st === "partial") {
        const next = { assigned: "complete", complete: "partial", partial: "missing" }[st];
        bcPushUndo(await bcSetStatus(h.id, [s.username], next), `${s.name} işareti`);
      } else if (st === "missing") {
        if (h.student_username) {
          const keep = { ...h }; const sts = (state.homeworkStatus || []).filter(x => x.homework_id === h.id);
          if (!(await bcDeleteHws([h.id]))) return;
          state.homeworkStatus = (state.homeworkStatus || []).filter(x => x.homework_id !== h.id);
          bcPushUndo(async () => { const { created_at, ...r } = keep; if (await bcInsertHws([r])) { for (const x of sts) if (x.teacher_status) await setHomeworkCheck(r.id, [x.student_username], x.teacher_status); } }, `${s.name} ödev iptali`);
        } else {
          bcPushUndo(await bcSetStatus(h.id, [s.username], ""), `${s.name} işareti`);
        }
      }
      renderKonuCheck();
    }
    async function bcGiveAll(ci) {
      const d = window._bcLast; const col = d?.cols[ci]; if (!col) return;
      const lacking = d.studs.filter(s => !bcHwFor(s, col) && (saFull() || canTeachIn(bcState.subject, s.branch)));
      if (!lacking.length) return showNotice("Bu sütunda herkesin ödevi zaten var.");
      const rows = [];
      const byBr = {};
      lacking.forEach(s => (byBr[s.branch] = byBr[s.branch] || []).push(s));
      Object.entries(byBr).forEach(([br, list]) => {
        const all = state.students.filter(x => x.branch === br && getDailySubjectsForTrack(inferStudentTrack(x)).includes(bcState.subject));
        if (list.length === all.length && all.length > 1) rows.push(bcNewRow(col, list[0], true));
        else list.forEach(s => rows.push(bcNewRow(col, s, false)));
      });
      if (!(await bcInsertHws(rows))) return;
      bcPushUndo(() => bcDeleteHws(rows.map(r => r.id)), "Tümüne ver");
      bcState.pending = bcState.pending.filter(p => p.k !== col.k);
      renderKonuCheck();
      showNotice(`📗 ${lacking.length} öğrenciye ödev verildi (${rows.length} kayıt).`);
    }
    // Ödev sütununu iptal et: sütundaki (yetkili olduğum şubelerdeki) ödevler ve işaretleri kaldırılır; Geri al ile geri gelir.
    async function bcCancelCol(ci) {
      const d = window._bcLast; const col = d?.cols[ci]; if (!col) return;
      if (col.pending && !col.hws.length) { bcState.pending = bcState.pending.filter(p => p.k !== col.k); renderKonuCheck(); return showNotice("Yeni sütun kaldırıldı."); }
      const brOf = h => h.branch || (state.students || []).find(x => x.username === h.student_username)?.branch || "";
      const hws = col.hws.filter(h => saFull() || (brOf(h) ? canTeachIn(bcState.subject, brOf(h)) : canTeachSubject(h.subject)));
      if (!hws.length) return alert("Bu ödevi iptal etme yetkiniz yok (başka öğretmenin şubesi).");
      const ids = new Set(hws.map(h => h.id));
      const sts = (state.homeworkStatus || []).filter(x => ids.has(x.homework_id));
      const done = sts.filter(x => x.teacher_status || x.done).length;
      const bookTitle = (state.books || []).find(b => b.id === col.book_id)?.title || "Kitap";
      if (!await uiConfirm(`"${bookTitle} • ${kcClean(col.title)}" ödevi iptal edilsin mi?\n\n${hws.length} ödev kaydı${done ? ` ve ${done} öğrenci işareti (yaptım/kontrol)` : ""} kaldırılacak; öğrenci ve velilerin listesinden çıkar. Yanlışlıkla yaparsanız "↩ Geri al" ile geri getirebilirsiniz.`)) return;
      const keep = hws.map(h => ({ ...h }));
      if (!(await bcDeleteHws([...ids]))) return;
      state.homeworkStatus = (state.homeworkStatus || []).filter(x => !ids.has(x.homework_id));
      saveState();
      bcPushUndo(async () => {
        const rows = keep.map(({ created_at, ...r }) => r);
        if (!(await bcInsertHws(rows))) return;
        const by = {}; sts.forEach(x => { if (x.teacher_status) (by[x.teacher_status] = by[x.teacher_status] || []).push([x.homework_id, x.student_username]); });
        for (const [st, pairs] of Object.entries(by)) await setHomeworkChecksBulk(pairs, st);
      }, "ödev iptali");
      renderKonuCheck();
      showNotice(`✕ Ödev iptal edildi (${hws.length} kayıt). Geri almak için "↩ Geri al".`);
    }
    async function bcColStatus(ci, status) {
      const d = window._bcLast; const col = d?.cols[ci]; if (!col) return;
      const groups = {};
      d.studs.forEach(s => { const h = bcHwFor(s, col); if (!h) return; const st = bcState_of(s, h); if (status === "complete" ? st === "assigned" : st !== "assigned") (groups[h.id] = groups[h.id] || []).push(s.username); });
      const ids = Object.keys(groups);
      if (!ids.length) return showNotice(status === "complete" ? "İşaretlenecek (Atandı durumunda) öğrenci yok." : "Temizlenecek işaret yok.");
      if (status === "" && !await uiConfirm("Bu sütundaki ✓/Eksik/Yok işaretleri temizlensin mi? (Ödevler silinmez, Atandı'ya döner.)")) return;
      const prev = []; ids.forEach(hid => groups[hid].forEach(u => prev.push([hid, u, state.homeworkStatus?.find(x => x.homework_id === hid && x.student_username === u)?.teacher_status || ""])));
      if (!(await setHomeworkChecksBulk(prev.map(([h, u]) => [h, u]), status))) return;
      bcPushUndo(async () => { const by = {}; prev.forEach(([h, u, st]) => (by[st] = by[st] || []).push([h, u])); for (const [st, pairs] of Object.entries(by)) await setHomeworkChecksBulk(pairs, st); }, status ? "Hepsi yaptı" : "Temizle");
      renderKonuCheck();
    }
    function bcAddColumn() {
      const subject = bcState.subject;
      const studs = bcStudents(subject).filter(s => !bcState.branch || s.branch === bcState.branch);
      const books = myBooks().filter(b => b.subject === subject && studs.some(s => inAudience(s, b)));
      if (!books.length) return alert(`${subject} dersinde kitap yok. Önce Ödev Planı › Kitaplar'dan kitap ekleyin.`);
      const g = studs[0] ? studentGrade(studs[0]) : 0;
      hwDialog("➕ Ödev sütunu ekle", `<label>Kitap</label><select id="bcBook" onchange="bcFillTopics()">${books.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.title)} • ${escapeHtml(audienceLabel(b))}</option>`).join("")}</select>
        <label style="margin-top:8px;">Konu / ünite</label><select id="bcTopic"></select>
        <label style="margin-top:8px;">Ya da serbest başlık</label><input id="bcFree" placeholder="Örn: Test 5–6" />
        <div class="row-actions"><button type="button" class="primary" onclick="bcAddColumnSave(true)">Sütunu ekle ve tümüne ver</button><button type="button" onclick="bcAddColumnSave(false)">Yalnız sütunu ekle</button></div>
        <small class="muted">Yalnız sütun eklerseniz hücrelere tıklayarak seçtiğiniz öğrencilere tek tek verebilirsiniz.</small>`);
      window._bcGrade = g; bcFillTopics();
    }
    function bcFillTopics() {
      const b = (state.books || []).find(x => x.id === document.getElementById("bcBook")?.value);
      const t = Array.from(new Set([...kcYearTopics(b?.subject || bcState.subject, window._bcGrade || 0), ...bookUnits(b).map(u => u.name)])).filter(Boolean);
      const sel = document.getElementById("bcTopic"); if (sel) sel.innerHTML = t.map(x => `<option>${escapeHtml(x)}</option>`).join("");
    }
    async function bcAddColumnSave(give) {
      const bookId = document.getElementById("bcBook")?.value;
      const free = (document.getElementById("bcFree")?.value || "").trim();
      const topic = free || document.getElementById("bcTopic")?.value || "";
      if (!bookId || !topic) return alert("Kitap ve konu seçin.");
      const col = { subject: bcState.subject, k: bookId + "||" + kcTopicKey(topic), book_id: bookId, unit: free ? "" : topic, title: topic, due: todayStr(3) };
      if (!bcState.pending.some(p => p.k === col.k)) bcState.pending.push(col);
      closeHwDialog(); bcState.range = bcState.range || "14"; renderKonuCheck();
      if (give) { const i = window._bcLast.cols.findIndex(c => c.k === col.k); if (i >= 0) await bcGiveAll(i); }
    }
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && kcState.view !== "topic" && konuVisible() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && bcState.undo.length) { e.preventDefault(); bcUndo(); }
    });

    // ---------- Kitap listesi (kompakt, tıkla aç) ----------
    const bkState = { subject: "", q: "" };
    function bookVisibleToMe(b) {
      if (!canTeachSubject(b.subject)) return false;
      if (saFull()) return true;
      if (b.student_username) { const sb = state.students.find(s => s.username === b.student_username)?.branch; return canTeachIn(b.subject, sb); }
      if (b.branch) return canTeachIn(b.subject, b.branch);
      return myClassPairs().some(r => r.subject === b.subject && inferStudentTrack(state.students.find(s => s.branch === r.branch) || { branch: r.branch }) === b.track);
    }
    const BK_HUE = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
    const SUBJ_OWL = [[/fen|fizik/i, "fen"], [/kimya/i, "kimya"], [/biyoloji/i, "biyoloji"], [/geometri/i, "geometri"], [/mat/i, "matematik"], [/türkçe|paragraf|edebiyat/i, "turkce"], [/bilişim|kodlama|yazılım/i, "kodlama"], [/astronomi/i, "astronomi"]];
    function subjOwl(sub, size = 22) { const m = SUBJ_OWL.find(([re]) => re.test(String(sub || ""))); return `<img class="sub-owl" src="img/sub-${m ? m[1] : "genel"}.webp?v=8" alt="" width="${size}" height="${size}" />`; }
    function renderBookList() {
      const box = document.getElementById("bookListWrap");
      if (!box) return;
      const all = myBooks().filter(bookVisibleToMe);
      const subs = Array.from(new Set(all.map(b => b.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      if (bkState.subject && !subs.includes(bkState.subject)) bkState.subject = "";
      const q = bkState.q.toLocaleLowerCase("tr-TR");
      const list = all.filter(b => (!bkState.subject || b.subject === bkState.subject) && (!q || `${b.title} ${b.publisher || ""} ${audienceLabel(b)}`.toLocaleLowerCase("tr-TR").includes(q)))
        .sort((a, b) => a.subject.localeCompare(b.subject, "tr") || String(a.title).localeCompare(String(b.title), "tr"));
      const filt = all.length ? `<div class="bk-filter">${adminModeSeg()}<button type="button" class="bc-chip ${!bkState.subject ? "on" : ""}" onclick="bkState.subject=''; renderBookList()">Tümü (${all.length})</button>${subs.map(s => `<button type="button" class="bc-chip" style="--h:${BK_HUE(s)}" data-on="${bkState.subject === s}" onclick="bkState.subject='${escapeHtml(s)}'; renderBookList()">${escapeHtml(s)} (${all.filter(b => b.subject === s).length})</button>`).join("")}<input class="bk-q" placeholder="🔍 Kitap ara" value="${escapeHtml(bkState.q)}" oninput="bkState.q=this.value; clearTimeout(window._bkT); window._bkT=setTimeout(()=>{renderBookList(); const i=document.querySelector('.bk-q'); if(i){i.focus(); i.setSelectionRange(i.value.length,i.value.length);}},250)" /></div>` : (currentUser?.superAdmin ? adminModeSeg() : "");
      box.innerHTML = filt + (list.length ? `<div class="bk-list">${list.map(b => {
          const hws = (state.bookHomeworks || []).filter(h => h.book_id === b.id);
          const units = bookUnits(b);
          const used = new Set(hws.map(h => h.unit).filter(Boolean));
          const pct = units.length ? Math.round(used.size / units.length * 100) : 0;
          const id = escapeHtml(b.id);
          return `<details class="bk-row" style="--h:${BK_HUE(b.subject)}">
            <summary>
              <span class="bk-sub">${subjOwl(b.subject)}${escapeHtml(b.subject)}</span>
              <span class="bk-title"><b>${escapeHtml(b.title)}</b><small>${b.publisher ? escapeHtml(b.publisher) + " • " : ""}${b.student_username ? "👤 " : "👥 "}${escapeHtml(audienceLabel(b))}${b.total_units ? ` • ${b.total_units} ${escapeHtml(b.unit_label || "Test")}` : ""}</small></span>
              <span class="bk-prog" title="${used.size}/${units.length} ünite ödevlendirildi • ${hws.length} ödev"><i style="width:${pct}%"></i></span>
              <span class="bk-cnt">${hws.length} ödev</span>
            </summary>
            <div class="bk-body">
              <div class="bk-meta">${used.size}/${units.length} ünite ödevlendirildi • ${hws.length} ödev${b.created_by ? " • ekleyen: " + escapeHtml(teacherName(b.created_by)) : ""}</div>
              <div class="bk-units">${units.map(u => `<span class="pill ${used.has(u.name) ? "pill-green" : "bk-u"}">${escapeHtml(u.name)}</span>`).join("") || `<small class="muted">Ünite yok.</small>`}</div>
              <div class="row-actions">
                <button type="button" class="primary" onclick="bkGiveFrom('${id}')"><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Bu kitaptan ödev ver</button>
                <button type="button" onclick="bkCheckFrom('${id}')"><img class="si" src="img/si-onay.webp?v=8" alt="" /> Kontrol et</button>
                <button type="button" class="chip-btn" onclick="this.closest('.bk-body').querySelector('.bk-edit').classList.toggle('hidden')"><img class="si" src="img/si-duzenle.webp?v=8" alt="" /> Üniteleri düzenle</button>
                <button type="button" class="chip-btn bk-del" onclick="deleteBook('${id}')"><img class="si" src="img/si-sil.webp?v=8" alt="" /> Kitabı sil</button>
              </div>
              <div class="bk-edit hidden">
                <textarea id="bkUnits_${id}" rows="5">${escapeHtml(units.map(u => u.name).join("\n"))}</textarea>
                <div class="row-actions"><button type="button" class="success" onclick="saveBookUnits('${id}')">Üniteleri kaydet</button><small class="muted">Her satıra bir ünite.</small></div>
              </div>
            </div>
          </details>`;
        }).join("")}</div>` : `<div style="color:var(--muted); font-size:0.86rem; margin-top:8px;">${all.length ? "Bu filtreye uyan kitap yok." : "Henüz kitap eklenmedi. Yukarıdaki formdan sınıfa (toplu) ya da öğrenciye (kişisel) kitap ekleyin."}</div>`);
    }
    function bkGiveFrom(id) {
      const b = (state.books || []).find(x => x.id === id); if (!b) return;
      if (b.student_username) { const s = state.students.find(x => x.username === b.student_username); return openIndividualHw(s ? [s.id] : [], { subject: b.subject, bookId: b.id }); }
      switchHwSubTab("give");
      const cls = b.branch ? [b.branch] : myClassPairs().filter(r => r.subject === b.subject).map(r => r.branch).filter(br => inferStudentTrack(state.students.find(s => s.branch === br) || { branch: br }) === b.track);
      try { hwDraft.classes = new Set(cls.length ? cls : (b.branch ? [b.branch] : [])); hwDraft.bookId = b.id; hwDraft.units = new Set(); renderHomeworkForm(); } catch (_) {}
    }
    function bkCheckFrom(id) {
      const b = (state.books || []).find(x => x.id === id); if (!b) return;
      bcState.subject = b.subject; kcState.subject = b.subject; kcState.view = "book"; bcState.range = "all";
      bcState.branch = b.branch || (b.student_username ? state.students.find(s => s.username === b.student_username)?.branch || "" : "");
      switchSectionTab("konu");
    }
    // Kitap formu: toplu / kişisel
    function bkAudienceUI(track) {
      const subj = document.getElementById("bkSubject")?.value || "";
      const studs = state.students.filter(s => inferStudentTrack(s) === track && (saFull() || canTeachIn(subj, s.branch)))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const mode = window._bkMode || "class";
      const selS = window._bkSel = window._bkSel || new Set();
      const selB = window._bkSelBr = window._bkSelBr || new Set();
      const grades = Array.from(new Set(studs.map(studentGrade).filter(Boolean))).sort((a, b) => a - b);
      if (window._bkGrade && !grades.includes(Number(window._bkGrade))) window._bkGrade = "";
      if (!window._bkGrade && grades.length === 1) window._bkGrade = grades[0];
      const inGrade = studs.filter(s => !window._bkGrade || studentGrade(s) === Number(window._bkGrade));
      const brs = Array.from(new Set(inGrade.map(s => s.branch).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      if (window._bkBranch && !brs.includes(window._bkBranch)) window._bkBranch = "";
      const inBr = inGrade.filter(s => !window._bkBranch || s.branch === window._bkBranch);
      const opt = (v, l, cur) => `<option value="${escapeHtml(String(v))}" ${String(v) === String(cur ?? "") ? "selected" : ""}>${escapeHtml(l)}</option>`;
      const gradeSel = `<select id="bkGradeSel" onchange="window._bkGrade=this.value; window._bkBranch=''; bkRefreshAud()"><option value="">Tüm kademeler</option>${grades.map(g => opt(g, gradeLabel(g), window._bkGrade)).join("")}</select>`;
      const chips = (set, label) => set.size ? `<div class="bk-picked">${[...set].map(v => `<span class="bk-pick">${escapeHtml(label(v))}<button type="button" aria-label="Kaldır" onclick="window._bk${mode === "person" ? "Sel" : "SelBr"}.delete('${escapeHtml(v)}'); bkRefreshAud()">✕</button></span>`).join("")}<button type="button" class="link-btn" onclick="window._bk${mode === "person" ? "Sel" : "SelBr"}.clear(); bkRefreshAud()">Temizle</button></div>` : "";
      const seg = `<div class="kc-seg"><button type="button" class="${mode === "class" ? "on" : ""}" onclick="window._bkMode='class'; bkRefreshAud()">👥 Toplu (sınıfa)</button><button type="button" class="${mode === "person" ? "on" : ""}" onclick="window._bkMode='person'; bkRefreshAud()">👤 Kişisel (öğrenciye)</button></div>`;
      let picker, picked, hint;
      if (mode === "class") {
        picker = `${gradeSel}
          <select id="bkBrSel"><option value="">— Sınıf seçin —</option>${brs.length > 1 ? `<option value="*">Bu kademedeki tüm sınıflar (${brs.length})</option>` : ""}${brs.map(b => opt(b, b + (selB.has(b) ? " ✓" : ""), "")).join("")}</select>
          <button type="button" class="primary bk-add" onclick="bkAddBranch()">➕ Ekle</button>
          ${saFull() ? `<label class="bk-all"><input type="checkbox" ${window._bkAll ? "checked" : ""} onchange="window._bkAll=this.checked; bkRefreshAud()" /> Tüm ${trackShort(track)}</label>` : ""}`;
        picked = window._bkAll ? `<div class="bk-picked"><span class="bk-pick">Tüm ${escapeHtml(trackShort(track))}</span></div>` : chips(selB, v => v);
        hint = window._bkAll ? "Kitap kademedeki herkese tek kayıt olarak eklenir." : (selB.size ? `${selB.size} sınıf seçildi; her sınıfa kitap ayrı eklenir.` : "Kademe ve sınıf seçip ➕ Ekle'ye basın.");
      } else {
        picker = `${gradeSel}
          <select id="bkBrSel2" onchange="window._bkBranch=this.value; bkRefreshAud()"><option value="">Tüm sınıflar</option>${brs.map(b => opt(b, b, window._bkBranch)).join("")}</select>
          <select id="bkStuSel"><option value="">— Öğrenci seçin (${inBr.length}) —</option>${inBr.length > 1 && window._bkBranch ? `<option value="*">${escapeHtml(window._bkBranch)} sınıfının tamamı</option>` : ""}${inBr.map(s => opt(s.username, s.name + (window._bkBranch ? "" : " • " + s.branch) + (selS.has(s.username) ? " ✓" : ""), "")).join("")}</select>
          <button type="button" class="primary bk-add" onclick="bkAddStudent()">➕ Ekle</button>`;
        const nameOf = u => { const s = state.students.find(x => x.username === u); return s ? `${s.name} (${s.branch})` : u; };
        picked = chips(selS, nameOf);
        hint = selS.size ? `${selS.size} öğrenci seçildi; her birine kişisel kitap olarak eklenir.` : "Kademe ve sınıf seçip listeden öğrenciyi ➕ Ekle ile ekleyin.";
      }
      return `<div class="bk-aud"><div class="bk-aud-row">${seg}<div class="bk-pickers">${picker}</div></div>${picked}<small class="muted">${hint}</small></div>`;
    }
    function bkAddBranch() {
      const v = document.getElementById("bkBrSel")?.value; if (!v) return;
      window._bkSelBr = window._bkSelBr || new Set();
      if (v === "*") [...document.querySelectorAll("#bkBrSel option")].map(o => o.value).filter(x => x && x !== "*").forEach(b => window._bkSelBr.add(b));
      else window._bkSelBr.add(v);
      window._bkAll = false; bkRefreshAud();
    }
    function bkAddStudent() {
      const v = document.getElementById("bkStuSel")?.value; if (!v) return;
      window._bkSel = window._bkSel || new Set();
      if (v === "*") [...document.querySelectorAll("#bkStuSel option")].map(o => o.value).filter(x => x && x !== "*").forEach(u => window._bkSel.add(u));
      else window._bkSel.add(v);
      bkRefreshAud();
    }
    function bkRefreshAud() { const w = document.getElementById("bkAudWrap"); if (w) w.innerHTML = bkAudienceUI(document.getElementById("bkTrack")?.value || "LGS"); }
    function bkToggleStu(u) { window._bkSel = window._bkSel || new Set(); window._bkSel.has(u) ? window._bkSel.delete(u) : window._bkSel.add(u); bkRefreshAud(); }
    // =========================================================
    // ☀️ SABAH ÖZETİ • 📷 HIZLI FOTO KONTROL • 💓 SINIF NABZI
    // 🗓️ ISI HARİTASI • 🏰 KONU KALESİ • 🤝 AKRAN KURTARICI • 🔊 SESLİ ÖZET
    // =========================================================
    function myCheckableHws() {
      return (state.bookHomeworks || []).filter(h => mySubjectsList().includes(h.subject));
    }
    function pendingChecks() {
      const today = todayStr(0), out = [];
      myCheckableHws().filter(h => h.due_date && h.due_date <= today && h.due_date >= todayStr(-14)).forEach(h => {
        hwAudience(h).forEach(s => { if ((saFull() || canTeachIn(h.subject, s.branch)) && !hwStatusRow(h, s.username)?.teacher_status) out.push({ h, s }); });
      });
      return out;
    }
    function pendingPhotoChecks() {
      const out = [];
      myCheckableHws().forEach(h => hwAudience(h).forEach(s => {
        const r = hwStatusRow(h, s.username);
        if (r?.photo_path && !r.teacher_status && (saFull() || canTeachIn(h.subject, s.branch))) out.push({ h, s, r });
      }));
      return out.sort((a, b) => String(a.h.due_date || "").localeCompare(String(b.h.due_date || "")));
    }
    function renderMorningBrief() {
      const el = document.getElementById("morningBrief");
      if (!el) return;
      el.classList.add("hidden");
      let btn = document.getElementById("briefBtn");
      if (currentUser?.role !== "teacher") { el.innerHTML = ""; btn?.remove(); document.getElementById("briefPop")?.remove(); return; }
      if (!btn) {
        btn = document.createElement("button"); btn.type = "button"; btn.id = "briefBtn"; btn.className = "hdr-icon-btn brief-btn";
        btn.title = "Bugün yapılacaklar"; btn.setAttribute("aria-label", "Bugün yapılacaklar"); btn.setAttribute("aria-haspopup", "dialog");
        btn.onclick = ev => { ev.stopPropagation(); toggleBriefPop(); };
        const anchor = document.getElementById("quickSearchBtn") || document.getElementById("profileBtn");
        if (anchor?.parentNode) anchor.parentNode.insertBefore(btn, anchor);
      }
      const tomorrow = todayStr(1);
      const pend = pendingChecks();
      const photos = pendingPhotoChecks();
      const due = myCheckableHws().filter(h => h.due_date === tomorrow);
      const unread = typeof msgUnreadCount === "function" ? msgUnreadCount() : 0;
      let risky = [];
      try { risky = state.students.filter(s => typeof computeStudentRiskProfile === "function" && (saFull() || lowerU(s.mentorUsername) === lowerU(currentUser.username) || myTeachBranches().includes(s.branch))).map(s => ({ s, r: computeStudentRiskProfile(s) })).filter(x => x.r.score >= 25).sort((a, b) => b.r.score - a.r.score); } catch (_) {}
      const item = (ic, n, t, fn, cls) => `<button type="button" class="mb-item ${n ? cls : "mb-ok"}" onclick="${fn}"><span class="mb-ic">${ic}</span><b>${n}</b><span>${t}</span></button>`;
      const badgeN = pend.length + photos.length + due.length + unread + risky.length;
      btn.innerHTML = `<img src="img/nv-bugun.webp?v=8" alt="" />${badgeN ? `<i class="brief-badge">${badgeN > 99 ? "99+" : badgeN}</i>` : ""}`;
      btn.classList.toggle("has", badgeN > 0);
      el.innerHTML = `<div class="mb-head"><b>☀️ Bugün</b><small>${new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</small></div>
        <div class="mb-grid">
          ${item(si("onay", "si-lg"), pend.length, "kontrol bekleyen ödev kaydı", "kcState.view='book'; bcState.range='14'; switchSectionTab('konu')", "mb-blue")}
          ${item(si("goster", "si-lg"), photos.length, "fotoğraflı ödev onay bekliyor", "openPhotoCheck()", "mb-violet")}
          ${item(si("bekliyor", "si-lg"), due.length, "ödevin son günü yarın", "kcState.view='book'; switchSectionTab('konu')", "mb-amber")}
          ${item(si("mesaj", "si-lg"), unread, "okunmamış mesaj", "switchSectionTab('comm')", "mb-green")}
          ${item(si("uyari", "si-lg"), risky.length, "riskli öğrenci", "switchSectionTab('guidance')", "mb-red")}
        </div>`;
      const pop = document.getElementById("briefPop"); if (pop) pop.innerHTML = el.innerHTML;
    }
    function toggleBriefPop() {
      const old = document.getElementById("briefPop"); if (old) return old.remove();
      closeProfileMenu?.();
      renderMorningBrief();
      const btn = document.getElementById("briefBtn"); if (!btn) return;
      const pop = document.createElement("div"); pop.id = "briefPop"; pop.className = "brief-pop morning-brief"; pop.setAttribute("role", "dialog");
      pop.innerHTML = document.getElementById("morningBrief").innerHTML;
      document.body.appendChild(pop);
      const r = btn.getBoundingClientRect();
      const vw = window.visualViewport?.width || window.innerWidth;
      pop.style.position = "fixed";
      pop.style.top = (r.bottom + 10) + "px";
      if (vw <= 640) { pop.style.left = "8px"; pop.style.right = "8px"; pop.style.width = "auto"; }
      else pop.style.right = Math.max(8, vw - r.right - 4) + "px";
      pop.addEventListener("click", e => { if (e.target.closest(".mb-item")) setTimeout(() => pop.remove(), 0); });
      setTimeout(() => document.addEventListener("click", function off(e) { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener("click", off); } }), 0);
    }

    // ---------- 📷 Hızlı fotoğraf kontrolü ----------
    const pcState = { list: [], i: 0, done: 0 };
    function openPhotoCheck() { return kbOpen("hw"); }
    function pcKey(e) {
      if (!document.getElementById("pcBody")) return document.removeEventListener("keydown", pcKey);
      const m = { "1": "complete", "2": "partial", "3": "missing" };
      if (m[e.key]) { e.preventDefault(); pcMark(m[e.key]); }
      else if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); pcNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); pcState.i = Math.max(0, pcState.i - 1); renderPhotoCheck(); }
    }
    async function renderPhotoCheck() {
      const box = document.getElementById("pcBody"); if (!box) return;
      const it = pcState.list[pcState.i];
      if (!it) { box.innerHTML = `<div class="pc-done">🎉 Bitti! ${pcState.done} ödev işaretlendi.<div class="row-actions" style="justify-content:center"><button type="button" class="primary" onclick="closeHwDialog()">Kapat</button></div></div>`; return; }
      const b = bookOf(it.h);
      const sc = typeof hwScoreText === "function" ? hwScoreText(it.r) : "";
      box.innerHTML = `<div class="pc-top"><span>${pcState.i + 1} / ${pcState.list.length}</span><div class="pc-prog"><i style="width:${Math.round(pcState.i / pcState.list.length * 100)}%"></i></div></div>
        <div class="pc-who"><b>${escapeHtml(it.s.name)}</b> <small>${escapeHtml(it.s.branch || "")}</small></div>
        <div class="pc-what">${escapeHtml(it.h.subject)} • ${escapeHtml(b?.title || "")} • ${escapeHtml(it.h.title)}${it.h.due_date ? ` <small>(son gün ${ddmm(it.h.due_date)})</small>` : ""}${sc ? ` <span class="pill pill-blue">D/Y: ${escapeHtml(sc)}</span>` : ""}</div>
        <div class="pc-img"><span class="muted">Fotoğraf yükleniyor…</span></div>
        <div class="pc-btns">
          <button type="button" class="pc-b bc-ok" onclick="pcMark('complete')">✓ Yaptı <kbd>1</kbd></button>
          <button type="button" class="pc-b bc-eks" onclick="pcMark('partial')">E Eksik <kbd>2</kbd></button>
          <button type="button" class="pc-b bc-yok" onclick="pcMark('missing')">X Yok <kbd>3</kbd></button>
          <button type="button" class="pc-b bc-none" onclick="pcNext()">Atla <kbd>→</kbd></button>
        </div>`;
      try {
        const url = await getHwPhotoUrl(it.r.photo_path);
        const im = box.querySelector(".pc-img");
        if (im && pcState.list[pcState.i] === it) im.innerHTML = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener"><img src="${escapeHtml(url)}" alt="Ödev fotoğrafı" /></a>` : `<span class="muted">Fotoğraf açılamadı.</span>`;
      } catch (_) {}
    }
    async function pcMark(st) {
      const it = pcState.list[pcState.i]; if (!it) return;
      await setHomeworkCheck(it.h.id, [it.s.username], st);
      pcState.done++; pcState.i++;
      renderPhotoCheck(); renderMorningBrief();
      if (konuVisible()) renderKonuCheck();
    }
    function pcNext() { pcState.i++; renderPhotoCheck(); }

    // ---------- 💓 Sınıf nabzı ----------
    function classPulseHtml(studs, cols) {
      const by = {};
      studs.forEach((s, ri) => cols.forEach(c => {
        const h = bcHwFor(s, c); if (!h) return;
        const st = bcState_of(s, h); const o = (by[s.branch] = by[s.branch] || { ok: 0, chk: 0, all: 0 });
        o.all++; if (st !== "assigned") o.chk++; if (st === "complete") o.ok++;
      }));
      const e = Object.entries(by).sort((a, b) => a[0].localeCompare(b[0], "tr", { numeric: true }));
      if (!e.length) return "";
      return `<div class="pulse-row">${e.map(([br, o]) => {
        const p = o.chk ? Math.round(o.ok / o.chk * 100) : 0; const col = !o.chk ? "#94a3b8" : p >= 85 ? "#16a34a" : p >= 60 ? "#f59e0b" : "#dc2626";
        const C = 2 * Math.PI * 22;
        return `<button type="button" class="pulse" onclick="bcState.branch='${escapeHtml(br)}'; renderKonuCheck()" title="${o.ok}/${o.chk} kontrol edilen ödev tamam • ${o.all - o.chk} kontrol bekliyor">
          <svg viewBox="0 0 56 56" width="56" height="56"><circle cx="28" cy="28" r="22" fill="none" stroke="var(--border,#e2e8f0)" stroke-width="6"/><circle cx="28" cy="28" r="22" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 28 28)" class="pulse-arc"/><text x="28" y="32" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${o.chk ? "%" + p : "–"}</text></svg>
          <span><b>${escapeHtml(br)}</b><small>${o.all - o.chk ? (o.all - o.chk) + " bekliyor" : "hepsi kontrol"}</small></span></button>`;
      }).join("")}</div>`;
    }

    // ---------- ↕️ Sürükleyerek ödev verme (Kitap Kontrolü) ----------
    const bcDrag = { on: false, ri: -1, ci: -1, to: -1, moved: false };
    function bcDragInit(wrap) {
      if (wrap.dataset.drag) return; wrap.dataset.drag = "1";
      wrap.addEventListener("pointerdown", e => {
        const b = e.target.closest(".bc-cell"); if (!b || e.button !== 0) return;
        const ri = Number(b.dataset.ri), ci = Number(b.dataset.ci); const d = window._bcLast;
        if (!d || !bcHwFor(d.studs[ri], d.cols[ci])) return;
        Object.assign(bcDrag, { on: true, ri, ci, to: ri, moved: false });
      });
      wrap.addEventListener("pointermove", e => {
        if (!bcDrag.on) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".bc-cell");
        if (!el || Number(el.dataset.ci) !== bcDrag.ci) return;
        const to = Number(el.dataset.ri); if (to === bcDrag.to) return;
        bcDrag.to = to; bcDrag.moved = to !== bcDrag.ri;
        const [a, z] = [Math.min(bcDrag.ri, to), Math.max(bcDrag.ri, to)];
        wrap.querySelectorAll(".bc-cell.bc-drag").forEach(x => x.classList.remove("bc-drag"));
        wrap.querySelectorAll(`.bc-cell[data-ci="${bcDrag.ci}"]`).forEach(x => { const r = Number(x.dataset.ri); if (r >= a && r <= z) x.classList.add("bc-drag"); });
      });
      const end = async () => {
        if (!bcDrag.on) return; bcDrag.on = false;
        wrap.querySelectorAll(".bc-cell.bc-drag").forEach(x => x.classList.remove("bc-drag"));
        if (!bcDrag.moved) return;
        window._bcSkipClick = Date.now();
        const d = window._bcLast; const col = d.cols[bcDrag.ci];
        const [a, z] = [Math.min(bcDrag.ri, bcDrag.to), Math.max(bcDrag.ri, bcDrag.to)];
        const rows = d.studs.slice(a, z + 1).filter(s => !bcHwFor(s, col) && (saFull() || canTeachIn(bcState.subject, s.branch))).map(s => bcNewRow(col, s, false));
        if (!rows.length) return showNotice("Seçilen öğrencilerin hepsinde bu ödev zaten var.");
        if (!(await bcInsertHws(rows))) return;
        bcPushUndo(() => bcDeleteHws(rows.map(r => r.id)), "Sürükle-ver");
        renderKonuCheck(); showNotice(`↕️ ${rows.length} öğrenciye ödev verildi.`);
      };
      wrap.addEventListener("pointerup", end); wrap.addEventListener("pointerleave", end);
    }

    // ---------- 🗓️ Haftalık ısı haritası ----------
    function weekHeatHtml(stu, days = 14) {
      if (!stu) return "";
      const goal = typeof getStudentDailyTarget === "function" ? getStudentDailyTarget(stu) : 50;
      const cells = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = todayStr(-i);
        const log = (state.logs || []).find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === d);
        const n = sumCounts(log?.counts);
        const lv = !n ? 0 : n < goal * 0.4 ? 1 : n < goal * 0.8 ? 2 : n < goal * 1.2 ? 3 : 4;
        const dt = new Date(d + "T12:00:00");
        cells.push(`<i class="hm-c hm-${lv}" title="${dt.toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" })}: ${n} soru"><em>${dt.toLocaleDateString("tr-TR", { weekday: "narrow" })}</em></i>`);
      }
      return `<div class="hm-wrap"><span class="hm-lbl">Son ${days} gün</span><div class="hm-row">${cells.join("")}</div><span class="hm-leg">az <i class="hm-c hm-1"></i><i class="hm-c hm-2"></i><i class="hm-c hm-3"></i><i class="hm-c hm-4"></i> çok</span></div>`;
    }
    function renderHeatBoxes() {
      const me = currentUser?.role === "student" ? state.students.find(s => s.username === currentUser.username) : null;
      const a = document.getElementById("stuHeatBox"); if (a) a.innerHTML = me ? weekHeatHtml(me) : "";
      const par = currentUser?.role === "parent" ? getLinkedStudentForParent() : null;
      const b = document.getElementById("parHeatBox"); if (b) b.innerHTML = par ? `<b class="hm-title"><img class="si" src="img/si-takvim.webp?v=8" alt="" /> Çalışma takvimi</b>${weekHeatHtml(par)}` : "";
    }

    // ---------- 🏰 Konu kalesi ----------
    function castleData(stu) {
      const g = studentGrade(stu);
      const subs = getDailySubjectsForTrack(inferStudentTrack(stu)).filter(s => !/paragraf|deneme/i.test(s));
      let weak = []; try { weak = computeTopicWeakness(stu); } catch (_) {}
      const out = subs.map(sub => {
        const topics = (typeof kcYearTopics === "function" ? kcYearTopics(sub, g) : getTopicsForSubject(sub, g)).filter(Boolean);
        const bricks = topics.map(t => {
          const k = kcTopicKey(t);
          const hws = (state.bookHomeworks || []).filter(h => h.subject === sub && inAudience(stu, h) && kcTopicKey(h.unit || h.title) === k);
          const done = hws.filter(h => { const ts = hwStatusRow(h, stu.username)?.teacher_status; return ts === "complete" || (!ts && hwDone(h, stu.username)); }).length;
          const w = weak.find(x => x.subject === sub && kcTopicKey(x.topic) === k);
          let lv = 0;
          if (hws.length) lv = 1;
          if (done) lv = 2;
          if (done && (!w || w.pending === 0)) lv = 3;
          if (done >= 2 && !w) lv = 4;
          return { t, lv, hws: hws.length, done, weak: w ? w.wrong : 0 };
        });
        const score = bricks.reduce((a, b) => a + b.lv, 0), max = bricks.length * 4;
        return { sub, bricks, pct: max ? Math.round(score / max * 100) : 0 };
      }).filter(x => x.bricks.length);
      const tot = out.reduce((a, x) => a + x.pct, 0);
      return { list: out, pct: out.length ? Math.round(tot / out.length) : 0 };
    }
    function castleHtml(stu, forParent = false) {
      if (!stu) return "";
      const d = castleData(stu);
      if (!d.list.length) return "";
      const LV = ["Henüz başlanmadı", "Ödev verildi", "Ödev yapıldı", "Sağlam (yanlış yok)", "Kale taşı (pekişti)"];
      return `<div class="castle">
        <div class="castle-head"><span class="castle-ic">🏰</span><div><b>${forParent ? escapeHtml(String(stu.name || "").split(" ")[0]) + "'in Konu Kalesi" : "Konu Kalen"}</b><small>Her konu bir tuğla: ödev yaptıkça ve denemede o konuda yanlışın azaldıkça tuğla dolar.</small></div><span class="castle-pct">%${d.pct}</span></div>
        ${d.list.map(x => `<details class="castle-sub"><summary><span class="cs-name">${escapeHtml(x.sub)}</span><span class="cs-wall">${x.bricks.map(b => `<i class="brick b${b.lv}" title="${escapeHtml(b.t)} — ${LV[b.lv]}${b.weak ? " • denemede " + b.weak + " yanlış" : ""}"></i>`).join("")}</span><span class="cs-pct">%${x.pct}</span></summary>
          <div class="cs-list">${x.bricks.map(b => `<span class="cs-t b${b.lv}">${escapeHtml(kcClean(b.t))}</span>`).join("")}</div></details>`).join("")}
        <div class="castle-leg">${LV.map((l, i) => `<span><i class="brick b${i}"></i>${l}</span>`).join("")}</div>
      </div>`;
    }
    function renderCastleBoxes() {
      const me = currentUser?.role === "student" ? state.students.find(s => s.username === currentUser.username) : null;
      const a = document.getElementById("stuCastleBox"); if (a) a.innerHTML = me ? castleHtml(me) : "";
      const par = currentUser?.role === "parent" ? getLinkedStudentForParent() : null;
      const b = document.getElementById("parCastleBox"); if (b) b.innerHTML = par ? castleHtml(par, true) : "";
    }

    // ---------- 🤝 Akran kurtarıcı ----------
    function peerSuggestions(stu) {
      const out = [];
      let weak = []; try { weak = computeTopicWeakness(stu).slice(0, 4); } catch (_) {}
      const missed = (state.bookHomeworks || []).filter(h => inAudience(stu, h) && ["partial", "missing"].includes(hwStatusRow(h, stu.username)?.teacher_status)).map(h => ({ subject: h.subject, topic: h.unit || h.title }));
      const needs = [...missed, ...weak.map(w => ({ subject: w.subject, topic: w.topic }))];
      const seen = new Set();
      needs.forEach(n => {
        const k = n.subject + "|" + kcTopicKey(n.topic); if (seen.has(k) || out.length >= 3) return; seen.add(k);
        const helpers = state.students.filter(x => x.id !== stu.id && x.branch === stu.branch).map(x => {
          const ok = (state.bookHomeworks || []).filter(h => h.subject === n.subject && inAudience(x, h) && kcTopicKey(h.unit || h.title) === kcTopicKey(n.topic) && hwStatusRow(h, x.username)?.teacher_status === "complete").length;
          let w = null; try { w = computeTopicWeakness(x).find(z => z.subject === n.subject && kcTopicKey(z.topic) === kcTopicKey(n.topic)); } catch (_) {}
          return { x, ok, w };
        }).filter(o => o.ok && !o.w).sort((a, b) => b.ok - a.ok);
        if (helpers[0]) out.push({ ...n, helper: helpers[0].x });
      });
      return out;
    }
    function peerBoxHtml(stu) {
      if (currentUser?.role !== "teacher" || !stu) return "";
      const list = peerSuggestions(stu);
      if (!list.length) return "";
      return `<div class="peer-box"><b>🤝 Akran kurtarıcı önerisi</b><small>Sınıfta bu konuyu iyi yapan bir arkadaşı ${escapeHtml(String(stu.name).split(" ")[0])}'e yardımcı olarak eşleştirin.</small>
        ${list.map(p => `<div class="peer-row"><span>${escapeHtml(p.subject)} • <b>${escapeHtml(kcClean(p.topic))}</b></span><span class="peer-h">🦸 ${escapeHtml(p.helper.name)}</span><button type="button" class="chip-btn" onclick="pairPeers('${escapeHtml(p.helper.username)}', '${escapeHtml(stu.username)}', '${escapeHtml(p.subject)}', '${escapeHtml(kcClean(p.topic)).replace(/'/g, "\\'")}')">Eşleştir</button></div>`).join("")}</div>`;
    }
    async function pairPeers(helperU, needU, subject, topic) {
      const h = state.students.find(s => s.username === helperU), n = state.students.find(s => s.username === needU);
      if (!h || !n) return;
      if (!await uiConfirm(`${h.name}, ${n.name}'e "${topic}" konusunda yardım etsin mi? İkisine de uygulama içi mesaj (ve Telegram bildirimi) gider.`)) return;
      const now = new Date().toISOString();
      const mk = (u, body) => ({ id: newCommId(), student_username: u, teacher_username: currentUser.username, sender_role: "teacher", body, created_at: now, read_at: null });
      const rows = [
        mk(h.username, `🤝 Akran Kurtarıcı görevi: ${n.name} arkadaşına ${subject} • ${topic} konusunda yardım etmeni istiyorum. Teneffüste ya da etütte 15 dakika birlikte birkaç soru çözün. Teşekkürler, kurtarıcı! 🦸`),
        mk(n.username, `🤝 ${h.name} bu hafta sana ${subject} • ${topic} konusunda yardım edecek. Takıldığın soruları yanına al; birlikte çözün. Başarılar!`)
      ];
      if (usingCloudData()) {
        const { error } = await supaClient.from("messages").insert(rows);
        if (error) return alert("Eşleştirme mesajı gönderilemedi: " + error.message);
      }
      commState().msgs.push(...rows); saveState();
      showNotice(`🤝 ${h.name} ↔ ${n.name} eşleştirildi.`);
      try { renderDetailIndivBox(); } catch (_) {}
    }
    function peerHelperCount(stu) {
      return (commState().msgs || []).filter(m => m.student_username === stu.username && String(m.body || "").startsWith("🤝 Akran Kurtarıcı görevi")).length;
    }

    // ---------- 🔊 Sesli haftalık özet (veli) ----------
    function weeklyVoiceText(stu) {
      let lines = [];
      try { const r = buildParentWeeklyLines(stu); lines = (Array.isArray(r) ? r : (r.lines || [])).map(l => String(l.text || l).replace(/<[^>]+>/g, '')); } catch (_) {}
      const open = myHomeworks(stu).filter(h => !hwDone(h, stu.username) && h.due_date && h.due_date >= todayStr(0)).length;
      let castle = 0; try { castle = castleData(stu).pct; } catch (_) {}
      return [`Merhaba. ${String(stu.name || "").split(" ")[0]} için haftalık özet.`, ...lines, open ? `Teslimi yaklaşan ${open} ödevi var.` : "Bekleyen ödevi yok.", `Konu kalesi yüzde ${castle} tamamlandı.`, "İyi haftalar dileriz."].join(" ").replace(/%(\d+)/g, "yüzde $1");
    }
    function playWeeklyVoice() {
      const stu = currentUser?.role === "parent" ? getLinkedStudentForParent() : null;
      if (!stu) return;
      if (!("speechSynthesis" in window)) return alert("Bu tarayıcı sesli okumayı desteklemiyor.");
      const syn = window.speechSynthesis;
      if (syn.speaking) { syn.cancel(); document.getElementById("voiceBtn")?.classList.remove("on"); return; }
      const u = new SpeechSynthesisUtterance(weeklyVoiceText(stu));
      u.lang = "tr-TR"; u.rate = 0.98;
      const v = syn.getVoices().find(x => /^tr/i.test(x.lang)); if (v) u.voice = v;
      u.onend = () => document.getElementById("voiceBtn")?.classList.remove("on");
      document.getElementById("voiceBtn")?.classList.add("on");
      syn.speak(u);
    }
    function renderVoiceBox() {
      const el = document.getElementById("parVoiceBox"); if (!el) return;
      el.innerHTML = currentUser?.role === "parent" ? `<button type="button" id="voiceBtn" class="voice-btn" onclick="playWeeklyVoice()"><span class="vb-ic">🔊</span><span><b>Haftalık özeti dinle</b><small>30 saniyelik sesli özet</small></span><span class="vb-wave"><i></i><i></i><i></i><i></i></span></button>` : "";
    }
    function renderEngagementBoxes() { try { renderHeatBoxes(); renderCastleBoxes(); renderVoiceBox(); } catch (e) { console.error("engage", e); } }

    // ---------- ⏰ Ödev son giriş saati ----------
    function hwCutoff() { const c = state.hwCutoff || {}; return { time: /^\d{2}:\d{2}$/.test(c.time || "") ? c.time : "", mode: c.mode || "off" }; }
    function hwDeadline(h) { const c = hwCutoff(); if (!h?.due_date || !c.time || c.mode === "off") return null; return new Date(`${String(h.due_date).slice(0, 10)}T${c.time}:00+03:00`); }
    function hwLocked(h) { const d = hwDeadline(h); return Boolean(d && hwCutoff().mode === "lock" && Date.now() > d.getTime()); }
    function hwLate(h, username) { const d = hwDeadline(h); if (!d) return false; const r = hwStatusRow(h, username); return Boolean(r?.done && r.done_at && new Date(r.done_at).getTime() > d.getTime()); }
    function hwDeadlineText(h) { const d = hwDeadline(h); if (!d) return ""; return `${ddmm(String(h.due_date).slice(0, 10))} ${hwCutoff().time}`; }
    // Varsayılan: günün kaydı ertesi gün 02:00'ye kadar girilebilir. 00:00–11:59 arası bir saat "ertesi gün" demektir.
    function logCutoff() { const c = state.logCutoff || { time: "02:00", mode: "lock" }; return { time: /^\d{2}:\d{2}$/.test(c.time || "") ? c.time : "", mode: c.mode || "off" }; }
    function logNextDay() { const c = logCutoff(); return c.mode !== "off" && c.time && c.time < "12:00"; }
    function trNowHM() {
      const f = trNowHM._f || (trNowHM._f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
      return f.format(new Date());
    }
    function logActiveDate() { return logNextDay() && trNowHM() < logCutoff().time ? todayStr(-1) : todayStr(0); }
    function logDeadline() {
      const c = logCutoff(); if (!c.time || c.mode === "off") return null;
      const day = logNextDay() ? todayStrFrom(logActiveDate(), 1) : todayStr(0);
      return new Date(`${day}T${c.time}:00+03:00`);
    }
    function logLocked() { if (logNextDay()) return false; const d = logDeadline(); return Boolean(d && Date.now() > d.getTime()); }
    function renderLogCutInfo() {
      const el = document.getElementById("logCutInfo");
      const btn = document.querySelector('button[onclick="saveStudentLogs()"]');
      const d = logDeadline();
      if (btn) { btn.disabled = logLocked(); btn.title = logLocked() ? "Bugünkü giriş süresi doldu" : ""; }
      if (!el) return;
      if (!d) { el.textContent = ""; el.className = "log-cut"; return; }
      if (logNextDay()) {
        const m0 = Math.max(0, Math.round((d.getTime() - Date.now()) / 60000));
        const grace = logActiveDate() !== todayStr(0);
        el.className = "log-cut" + (grace ? " soon" : "");
        el.textContent = grace ? `🌙 Dünün (${ddmm(logActiveDate())}) kaydını girebilirsin • son ${logCutoff().time} (${m0 >= 60 ? Math.floor(m0 / 60) + " sa " : ""}${m0 % 60} dk)` : `⏰ Bugünün kaydı yarın ${logCutoff().time}'ye kadar girilebilir`;
        return;
      }
      if (logLocked()) { el.className = "log-cut locked"; el.textContent = `🔒 Bugünkü giriş süresi doldu (son saat ${logCutoff().time})`; return; }
      const m = Math.max(0, Math.round((d.getTime() - Date.now()) / 60000));
      el.className = "log-cut" + (m <= 60 ? " soon" : "");
      el.textContent = `⏰ Son giriş ${logCutoff().time} • ${m >= 60 ? Math.floor(m / 60) + " sa " : ""}${m % 60} dk kaldı`;
    }
    async function saveLogCutoff() {
      if (!realSA()) return;
      const val = { time: document.getElementById("lcTime")?.value || "", mode: document.getElementById("lcMode")?.value || "off" };
      if (val.mode !== "off" && !val.time) return alert("Saat seçin.");
      if (usingCloudData()) {
        const { error } = await supaClient.from("app_settings").upsert({ key: "log_cutoff", value: val, updated_by: currentUser.username || "", updated_at: new Date().toISOString() }, { onConflict: "key" });
        if (error) return alert("Kaydedilemedi: " + error.message);
      }
      state.logCutoff = val; saveState();
      showNotice(val.mode === "off" ? "📝 Günlük soru kaydı yalnızca aynı gün girilebilir." : (val.time < "12:00" ? `📝 Günün soru kaydı ertesi gün ${val.time}'ye kadar girilebilir.` : `📝 Günlük soru kaydı her gün ${val.time}'de kapanır.`));
      renderHwCutoffAdmin();
    }
    function renderHwCutoffAdmin() {
      const w = document.getElementById("hwCutoffWrap"); if (!w) return;
      const c = hwCutoff(), lc = logCutoff();
      w.innerHTML = `<h4 class="cut-h">📝 Günlük soru kaydı</h4>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); align-items:end;">
          <div><label for="lcTime">Son giriş saati</label><input id="lcTime" type="time" value="${escapeHtml(lc.time || "02:00")}" /></div>
          <div><label for="lcMode">Durum</label><select id="lcMode">
            <option value="lock" ${lc.mode !== "off" ? "selected" : ""}>✅ Açık — saatte kayıt kapanır</option>
            <option value="off" ${lc.mode === "off" ? "selected" : ""}>Kapalı (yalnız aynı gün, gece 00:00'a kadar)</option></select></div>
          <div><button type="button" class="primary" onclick="saveLogCutoff()">Kaydet</button></div>
        </div>
        <small class="muted"><b>00:00–11:59</b> arası bir saat seçerseniz günün kaydı <b>ertesi gün o saate kadar</b> girilebilir (varsayılan: ertesi gün 02:00). Örn. 19.12'nin kaydı 20.12 saat 02:00'ye kadar girilir; 02:00'den sonra form 20.12'ye geçer. <b>12:00–23:59</b> arası seçerseniz kayıt aynı gün o saatte kapanır. Öğrenci kayıt ekranında kalan süreyi görür.</small>
        <h4 class="cut-h"><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Ödev "yaptım" işareti</h4>
        ` + `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); align-items:end;">
          <div><label for="hcTime">Son giriş saati (teslim günü)</label><input id="hcTime" type="time" value="${escapeHtml(c.time || "21:00")}" /></div>
          <div><label for="hcMode">Saat geçince</label><select id="hcMode">
            <option value="off" ${c.mode === "off" ? "selected" : ""}>Kapalı (sınır yok)</option>
            <option value="lock" ${c.mode === "lock" ? "selected" : ""}>🔒 Kilitle — öğrenci artık işaretleyemez</option>
            <option value="late" ${c.mode === "late" ? "selected" : ""}>⏱️ Geç teslim olarak işaretle</option></select></div>
          <div><button type="button" class="primary" onclick="saveHwCutoff()">Kaydet</button></div>
        </div>
        <small class="muted">Örn. 21:00 seçilirse, son günü 20.12 olan ödev en geç 20.12 saat 21:00'e kadar "yaptım" olarak işaretlenebilir. Öğrenci ödev kartında son giriş saatini görür; öğretmen geç girilenleri ⏱️ ile görür.</small>`;
    }
    async function saveHwCutoff() {
      if (!realSA()) return;
      const val = { time: document.getElementById("hcTime")?.value || "", mode: document.getElementById("hcMode")?.value || "off" };
      if (val.mode !== "off" && !val.time) return alert("Saat seçin.");
      if (usingCloudData()) {
        const { error } = await supaClient.from("app_settings").upsert({ key: "hw_cutoff", value: val, updated_by: currentUser.username || "", updated_at: new Date().toISOString() }, { onConflict: "key" });
        if (error) return alert("Kaydedilemedi: " + error.message);
      }
      state.hwCutoff = val; saveState();
      showNotice(val.mode === "off" ? "⏰ Ödev son giriş sınırı kapatıldı." : `⏰ Ödev son giriş saati ${val.time} (${val.mode === "lock" ? "kilitlenir" : "geç teslim işaretlenir"}).`);
      renderHwCutoffAdmin();
    }
    // Mobil alt menü: aşağı kaydırınca gizle, yukarı kaydırınca göster
    (function () {
      let lastY = window.scrollY, ticking = false;
      window.addEventListener("scroll", () => {
        if (ticking) return; ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY, dy = y - lastY;
          if (window.innerWidth <= 640) {
            if (dy > 8 && y > 120 && !document.activeElement?.matches?.("input,textarea,select")) document.body.classList.add("nav-hide");
            else if (dy < -6 || y < 80) document.body.classList.remove("nav-hide");
          } else document.body.classList.remove("nav-hide");
          lastY = y; ticking = false;
        });
      }, { passive: true });
    })();
    // =========================================================
    // 🦉 EMOJİ → BAYKUŞ İKON DÖNÜŞTÜRÜCÜ (tüm arayüz)
    // =========================================================
    const OWL_ICO = {"🎯":"nv-hedef","📷":"si-goster","📸":"si-goster","📝":"si-duzenle","🔑":"sy-sifre-tanim","📄":"nv-rapor","🧾":"nv-rapor","⚠":"si-uyari","🚨":"si-uyari","📊":"nv-grafik","⏰":"si-bekliyor","⏱":"si-bekliyor","⏳":"si-bekliyor","🕒":"si-bekliyor","📌":"si-konum","📍":"si-konum","🔁":"si-yenile","🔄":"si-yenile","♻":"si-yenile","📗":"nv-kutuphane","📚":"nv-kutuphane","📖":"nv-kutuphane","📘":"nv-kutuphane","👏":"nv-motivasyon","💪":"nv-motivasyon","🙏":"nv-motivasyon","🚀":"nv-motivasyon","🦸":"nv-motivasyon","💙":"nv-motivasyon","⭐":"si-yildiz","🌟":"si-yildiz","🫰":"si-yildiz","👪":"nv-veli","👨‍👩‍👧":"nv-veli","📅":"si-takvim","🗓":"si-takvim","🔒":"si-kilit","🔐":"si-kilit","🛡":"si-kilit","🔓":"si-acik-kilit","➕":"si-ekle","🤝":"nv-rol","📈":"si-yukselis","📉":"si-dusus","🔻":"si-dusus","📋":"nv-odev","💬":"si-mesaj","✉":"si-mesaj","📨":"si-mesaj","📱":"sy-bildirim","📲":"sy-bildirim","🔊":"sy-bildirim","🔍":"si-ara","🔎":"si-ara","🏫":"nv-sinif","🎓":"nv-sinif","🔔":"si-bildirim","🔕":"si-bildirim","🏆":"nv-kupa","🎉":"nv-kupa","🏅":"nv-madalya","🥇":"nv-madalya","🥈":"nv-madalya s2","🥉":"nv-madalya s3","💡":"si-bilgi","ℹ":"si-bilgi","❓":"si-bilgi","👤":"nv-profil","🎒":"sy-ogr-takip","☀":"nv-bugun","🧪":"sub-kimya","🔬":"sub-fen","⚛":"sub-fizik","🧮":"sub-matematik","🔥":"si-seri","🆘":"nv-soru","⚡":"sy-otomatik","🤖":"sy-otomatik","🧩":"nv-konu","🗺":"nv-konu","🏰":"ic-konu","☁":"si-cevrimici","🟢":"si-cevrimici","📶":"si-cevrimici","📴":"si-cevrimdisi","📵":"si-cevrimdisi","✏":"si-duzenle","📣":"nv-duyuru","👥":"nv-toplu","💓":"sy-saglik","🩺":"sy-saglik","🧠":"nv-psikolojik","🧑‍🏫":"sy-ogt-giris","👩‍🏫":"sy-ogt-giris","❌":"si-red","🧭":"nv-rehberlik","💾":"si-kaydet","📥":"si-indir","⬇":"si-indir","📤":"si-paylas","✍":"nv-gunluk","📒":"sy-karne","🧹":"si-sil","🗑":"si-sil","🦉":"owl","⚙":"si-ayar","🛠":"si-ayar","👁":"si-goster","👀":"si-goster","✈":"sy-telegram","👍":"si-onay","✅":"si-onay","🧗":"nv-hedef","🏁":"nv-hedef","🖨":"si-yazdir","📎":"si-ek","🔗":"si-baglanti","📦":"si-arsiv","❗":"si-dikkat","🙈":"si-gizle","📭":"nv-iletisim","🌱":"nv-gunluk"};
    const EMO_RE = /(?:\p{Extended_Pictographic}|[\u2139\u2B50])(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Modifier})*/gu;
    function owlIcoSrc(name) { return name === "owl" ? "img/owl-motivasyon.webp?v=8" : `img/${name}.webp?v=8`; }
    function owlIcoFor(emo) {
      const k = String(emo).replace(/\uFE0F/g, "");
      return OWL_ICO[emo] || OWL_ICO[k] || null;
    }
    const EMO_SKIP = "script,style,textarea,input,select,option,svg,code,pre,[contenteditable],.no-ico,.toast-close";
    function iconizeEmojis(root) {
      if (!root || document.body.classList.contains("no-owl-ico")) return;
      if (root.nodeType === 3) root = root.parentNode;
      if (!root || root.nodeType !== 1 || root.closest?.(EMO_SKIP)) return;
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (EMO_RE.lastIndex = 0, EMO_RE.test(n.nodeValue) && !n.parentNode.closest(EMO_SKIP)) ? 1 : 2 });
      const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
      nodes.forEach(n => {
        const t = n.nodeValue; let last = 0, hit = false; const frag = document.createDocumentFragment();
        t.replace(EMO_RE, (m, off) => {
          const ico = owlIcoFor(m); if (!ico) return m;
          hit = true;
          if (off > last) frag.appendChild(document.createTextNode(t.slice(last, off)));
          const [name, extra] = ico.split(" ");
          const img = document.createElement("img");
          img.className = "si eo" + (name.startsWith("si-") ? "" : " eo-owl") + (extra ? " eo-" + extra : ""); img.src = owlIcoSrc(name); img.alt = ""; img.setAttribute("aria-hidden", "true"); img.dataset.emo = m;
          frag.appendChild(img); last = off + m.length; return m;
        });
        if (!hit) return;
        if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
        n.parentNode.replaceChild(frag, n);
      });
    }
    let _eoQ = new Set(), _eoT = 0;
    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(list => {
        list.forEach(m => { if (m.type === "characterData") _eoQ.add(m.target); else m.addedNodes.forEach(n => _eoQ.add(n)); });
        if (!_eoT) _eoT = requestAnimationFrame(() => { _eoT = 0; const q = [..._eoQ]; _eoQ = new Set(); q.forEach(n => { if (n.isConnected) iconizeEmojis(n); }); });
      }).observe(document.body || document.documentElement, { childList: true, subtree: true });
      document.addEventListener("DOMContentLoaded", () => iconizeEmojis(document.body));
      setTimeout(() => iconizeEmojis(document.body), 0);
    }

