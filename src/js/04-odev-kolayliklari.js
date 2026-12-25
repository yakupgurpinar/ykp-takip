    // =========================================================
    // ÖDEV KOLAYLIKLARI
    // şablon • kopya • yük takvimi • konu önerisi • telafi • fotoğraf + veli onayı
    // D/Y • hazır not • kaydırarak kontrol • karne • üst üste yapmayan • şube • dışa aktar
    // =========================================================
    const HW_PHOTO_BUCKET = "homework-photos";
    const HW_NOTE_PRESETS = ["Çözümsüz soru bırakmış", "Yarım bırakmış", "Çözüm/işlem yazmamış", "Yanlışları düzeltmemiş", "Özenli, çok güzel 👏", "Kitabını getirmedi"];
    const WEEKDAYS_TR = ["", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
    const SHORT_DAYS_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
    const hwPhotoCache = {};
    let hwGridLast = null;
    let hwCopySel = new Set();

    function isoDow(d) { const x = new Date(d + "T12:00:00").getDay(); return x === 0 ? 7 : x; }
    function ddmm(d) { return d ? `${d.slice(8)}.${d.slice(5, 7)}` : "—"; }
    function clampInt(v, a, b, def) { const n = Math.round(Number(v)); return Number.isFinite(n) && String(v).trim() !== "" ? Math.max(a, Math.min(b, n)) : def; }

    async function loadHomeworkFromCloud() {
      if (!usingCloudData()) return;
      try {
        const isT = currentUser?.role === "teacher";
        const [b, h, s, t, ct] = await Promise.all([
          supaClient.from("books").select("*").order("created_at", { ascending: false }).limit(500),
          supaClient.from("book_homeworks").select("*").order("created_at", { ascending: false }).limit(1500),
          supaClient.from("homework_status").select("*").limit(20000),
          isT ? supaClient.from("hw_templates").select("*").order("created_at", { ascending: false }).limit(500) : Promise.resolve({ data: null, error: null }),
          supaClient.from("class_teachers").select("*").limit(3000)
        ]);
        cloudResultsFail("ödevler", b, h, s, ct);
        if (!b.error) state.books = b.data || [];
        if (!h.error) state.bookHomeworks = h.data || [];
        if (!s.error) state.homeworkStatus = s.data || [];
        if (isT && !t.error && t.data) state.hwTemplates = t.data;
        await loadTopicExtras();
        if (!ct.error && ct.data) { state.classTeachers = ct.data; syncLocalTeacherSummary(); if (currentUser?.superAdmin) renderBranchTeacherAdmin(); }
        saveState();
      } catch (err) { cloudLoadFail("ödevler", err); }
    }

    // ---------- 1) Haftalık şablon ----------
    function hwRangeFromInputs(book) {
      const from = Math.round(Number(document.getElementById("hwFrom")?.value) || 0);
      const to = Math.round(Number(document.getElementById("hwTo")?.value) || 0) || from;
      return from ? (from === to ? `${book.unit_label} ${from}` : `${book.unit_label} ${from}–${to}`) : "";
    }

    function hwTemplatePanelHtml() {
      const due = document.getElementById("hwDue")?.value || todayStr(2);
      const dd = clampInt((new Date(due + "T12:00:00") - new Date(todayStr(0) + "T12:00:00")) / 864e5, 1, 30, 7);
      const wd = isoDow(todayStr(0));
      return `<details class="hw-tpl" ${state.hwTplOpen ? "open" : ""} ontoggle="state.hwTplOpen=this.open">
        <summary>🔁 Her hafta otomatik tekrarla <small>(şablon)</small></summary>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end; margin-top:6px;">
          <div><label for="hwTplDay">Her hafta</label><select id="hwTplDay">${WEEKDAYS_TR.slice(1).map((n, i) => `<option value="${i + 1}" ${i + 1 === wd ? "selected" : ""}>${n}</option>`).join("")}</select></div>
          <div><label for="hwTplDue">Süre (gün)</label><input id="hwTplDue" type="number" min="1" max="30" value="${dd}" /></div>
          <div><label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="hwTplNow" checked style="width:auto; min-height:0;" /> Bu haftanınkini şimdi de ver</label></div>
          <div><button type="button" class="primary" onclick="saveHwTemplates()">🔁 Şablonu kaydet</button></div>
        </div>
        <small style="color:var(--muted); display:block; margin-top:4px;">Seçili her sınıf × ünite için bir şablon oluşur. Ödev her hafta seçtiğiniz gün sabah 06:05'te kendiliğinden verilir ve öğrencilere bildirim gider.</small>
      </details>`;
    }

    async function saveHwTemplates() {
      const book = (state.books || []).find(b => b.id === hwDraft.bookId);
      if (!book || !canTeachSubject(book.subject)) return alert("Bu kitaptan ödev verme yetkiniz yok.");
      if (book.student_username) return alert("Kişiye özel kitaplar için şablon kullanılamaz.");
      const classes = [...hwDraft.classes];
      if (!classes.length) return alert("En az bir sınıf seçin.");
      const notMine = classes.filter(c => !canTeachIn(book.subject, c));
      if (notMine.length) return alert(`${book.subject} dersine ${notMine.join(", ")} sınıfında atanmadınız.`);
      const units = [...hwDraft.units];
      const range = hwRangeFromInputs(book);
      if (!units.length && !range) return alert("En az bir ünite seçin ya da test/sayfa aralığı yazın.");
      const weekday = clampInt(document.getElementById("hwTplDay")?.value, 1, 7, isoDow(todayStr(0)));
      const due_days = clampInt(document.getElementById("hwTplDue")?.value, 1, 30, 7);
      const now = Boolean(document.getElementById("hwTplNow")?.checked);
      const note = (document.getElementById("hwNote")?.value || "").trim();
      const today = todayStr(0);
      const rows = [];
      (units.length ? units : [""]).forEach(u => classes.forEach(cl => rows.push({
        id: newUuid(), created_by: currentUser.username || "", subject: book.subject, book_id: book.id, unit: u,
        title: u ? (range ? `${u} • ${range}` : u) : range, track: book.track, branch: cl, weekday, due_days, note, active: true,
        last_run: now && weekday === isoDow(today) ? today : null
      })));
      if (!await uiConfirm(`${rows.length} şablon kaydedilecek.\nHer ${WEEKDAYS_TR[weekday]} verilecek, süre ${due_days} gün.${now ? "\nBu haftanın ödevi de şimdi verilecek." : ""}`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").insert(rows);
        if (error) return alert("Şablon kaydedilemedi: " + error.message);
      }
      state.hwTemplates = [...rows.map(r => ({ ...r, created_at: new Date().toISOString() })), ...(state.hwTemplates || [])];
      saveState();
      if (now) {
        const dueEl = document.getElementById("hwDue");
        if (dueEl && !dueEl.value) dueEl.value = todayStr(due_days);
        await createBookHomework();
      } else renderHomeworkForm();
      showNotice(`🔁 ${rows.length} şablon kaydedildi. Her ${WEEKDAYS_TR[weekday]} otomatik verilecek.`);
    }

    function hwTemplateListHtml() {
      const mine = (state.hwTemplates || []).filter(t => currentUser.superAdmin || t.created_by === currentUser.username)
        .sort((a, b) => a.weekday - b.weekday || String(a.branch).localeCompare(String(b.branch)));
      if (!mine.length) return "";
      return `<div class="hw-tpl-list">
        <div class="hw-step-t" style="margin-bottom:6px;">🔁 Tekrarlanan ödevlerim <small>(${mine.length})</small></div>
        ${mine.map(t => { const b = (state.books || []).find(x => x.id === t.book_id);
          return `<div class="hw-tpl-row ${t.active ? "" : "off"}">
            <span><b>${escapeHtml(WEEKDAYS_TR[t.weekday])}</b> • ${escapeHtml(t.branch || t.track)} • ${escapeHtml(t.subject)} • ${escapeHtml(b?.title || "")} • ${escapeHtml(t.title)} <small style="color:var(--muted);">(${t.due_days} gün süre${t.last_run ? ", son: " + ddmm(t.last_run) : ""})</small></span>
            <span style="display:flex; gap:6px;">
              <button type="button" class="chip-btn" onclick="toggleHwTemplate('${escapeHtml(t.id)}')">${t.active ? "⏸ Durdur" : "▶ Devam"}</button>
              <button type="button" class="chip-btn" onclick="deleteHwTemplate('${escapeHtml(t.id)}')">Sil</button>
            </span>
          </div>`; }).join("")}
      </div>`;
    }

    async function toggleHwTemplate(id) {
      const t = (state.hwTemplates || []).find(x => x.id === id);
      if (!t) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").update({ active: !t.active }).eq("id", id);
        if (error) return alert(error.message);
      }
      t.active = !t.active;
      saveState();
      renderHomeworkForm();
    }

    async function deleteHwTemplate(id) {
      if (!await uiConfirm("Bu tekrarlanan ödev şablonu silinsin mi? (Daha önce verilmiş ödevler silinmez.)")) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.hwTemplates = (state.hwTemplates || []).filter(x => x.id !== id);
      saveState();
      renderHomeworkForm();
    }

    // ---------- 2) Ödevi başka şubeye kopyala ----------
    function openHwCopy(hid) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h || !canTeachSubject(h.subject)) return;
      hwCopySel = new Set();
      const brs = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === h.track).map(s => s.branch).filter(Boolean)))
        .filter(b => b !== h.branch && canTeachIn(h.subject, b)).sort((a, b) => (myTeachBranches().includes(b) - myTeachBranches().includes(a)) || a.localeCompare(b, "tr"));
      hwDialog(`📄 Ödevi kopyala`, `
        <div style="font-size:0.88rem; margin-bottom:8px;"><b>${escapeHtml(h.subject)}</b> • ${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(h.title)} <small style="color:var(--muted);">(${escapeHtml(audienceLabel(h))})</small></div>
        <div class="hw-step-t">Hangi şubelere?</div>
        <div class="chip-row" id="hwCopyChips">${brs.map(b => `<button type="button" class="chip-btn" data-br="${escapeHtml(b)}" onclick="this.classList.toggle('hw-tab-on'); hwCopySel.has(this.dataset.br) ? hwCopySel.delete(this.dataset.br) : hwCopySel.add(this.dataset.br);">${escapeHtml(b)}</button>`).join("") || `<span style="color:var(--muted);">Aynı kademede başka şube yok.</span>`}</div>
        <div style="margin-top:10px; max-width:220px;"><label for="hwCopyDue">Son gün</label><input id="hwCopyDue" type="date" value="${escapeHtml(h.due_date && h.due_date >= todayStr(0) ? h.due_date : todayStr(2))}" /></div>
        <div class="row-actions"><button type="button" class="primary" onclick="doHwCopy('${escapeHtml(h.id)}')">📄 Kopyala</button><button type="button" onclick="closeHwDialog()">Vazgeç</button></div>`);
    }

    async function doHwCopy(hid) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      const brs = [...hwCopySel];
      if (!brs.length) return alert("En az bir şube seçin.");
      const due = document.getElementById("hwCopyDue")?.value || null;
      const rows = brs.map(br => ({ id: newUuid(), book_id: h.book_id, subject: h.subject, title: h.title, unit: h.unit || "", track: h.track, branch: br, student_username: "", due_date: due, note: h.note || "", assignment_id: h.assignment_id || null, created_by: currentUser.username || "" }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) return alert("Kopyalanamadı: " + error.message);
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
      saveState();
      closeHwDialog();
      renderTeacherHomework();
      showNotice(`📄 Ödev ${brs.join(", ")} şubelerine kopyalandı (son gün ${ddmm(due)}).`);
    }

    const SI_MAP = {"🖨️":"yazdir","🖨":"yazdir","🔍":"ara","🔎":"ara","💾":"kaydet","🗑️":"sil","🗑":"sil","🔄":"yenile","📥":"indir","⬇️":"indir","⬇":"indir","📤":"paylas","✏️":"duzenle","✏":"duzenle","➕":"ekle","✅":"onay","❌":"red","⚠️":"uyari","⚠":"uyari","🔔":"bildirim","💬":"mesaj","📎":"ek","🔗":"baglanti","⚙️":"ayar","⚙":"ayar","📅":"takvim","🗓️":"takvim","🗓":"takvim","⭐":"yildiz","🏆":"kupa","🔥":"seri","ℹ️":"bilgi","🔒":"kilit","🔓":"acik-kilit","🔐":"kilit","⏰":"bekliyor","⏳":"bekliyor","👁️":"goster","👁":"goster","📈":"yukselis","📉":"dusus","📦":"arsiv","📋":"kopyala","❗":"dikkat","❓":"bilgi","📍":"konum","🙈":"gizle","🟢":"cevrimici"};
    function si(name, cls = "") { return `<img class="si ${cls}" src="img/si-${name}.webp?v=8" alt="" />`; }
    function siFor(emoji) { const k = String(emoji || "").replace(/\uFE0F/g, ""); const n = SI_MAP[emoji] || SI_MAP[k]; return n ? si(n) : null; }
    const DLG_EMOJI_RE = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D(?:\p{Extended_Pictographic})|\p{Emoji_Modifier})*)\s*/u;
    function dlgIconize(title) {
      const t = String(title || "");
      const m = t.match(DLG_EMOJI_RE);
      return m ? `<span class="dlg-ico" aria-hidden="true">${siFor(m[1]) || m[1]}</span>${t.slice(m[0].length)}` : t;
    }
    const MODAL_ICONS = { studentDetailModal: "🎓", credentialsModal: "🔑", top3Modal: "🏆", studentLoginNoteModal: "📝", dailyEntryModal: "✍️" };
    function animateModalIcon(modal) {
      const h = modal.querySelector(".modal-card h2, .modal-card h3, .modal-card strong");
      if (!h) return;
      let ico = h.querySelector(".dlg-ico");
      if (!ico) {
        const fc = h.firstChild;
        const txt = fc && fc.nodeType === 3 ? fc.nodeValue : "";
        const m = txt.match(DLG_EMOJI_RE);
        ico = document.createElement("span"); ico.className = "dlg-ico"; ico.setAttribute("aria-hidden", "true");
        if (m) { ico.textContent = m[1]; fc.nodeValue = txt.slice(m[0].length); }
        else if (MODAL_ICONS[modal.id]) ico.textContent = MODAL_ICONS[modal.id];
        else return;
        h.insertBefore(ico, h.firstChild);
      }
      // zorunlu yerleşim hesabı (offsetWidth) yerine bir sonraki karede yeniden başlat
      ico.classList.remove("dlg-ico-in"); requestAnimationFrame(() => requestAnimationFrame(() => ico.classList.add("dlg-ico-in")));
    }
    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(list => list.forEach(m => { const el = m.target; if (el.classList?.contains("modal-backdrop") && !el.classList.contains("hidden") && String(m.oldValue || "").includes("hidden")) animateModalIcon(el); }))
        .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    }
    function hwDialog(title, inner, opts = {}) {
      closeHwDialog(true);
      const ov = document.createElement("div");
      ov.id = "hwDialog";
      ov.className = "hw-dlg-ov";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", title);
      ov.innerHTML = `<div class="hw-dlg"><div class="hw-dlg-head"><strong>${dlgIconize(title)}</strong><button type="button" class="chip-btn" onclick="closeHwDialog()" aria-label="Kapat">✕</button></div>${inner}</div>`;
      if (opts.locked) { ov.dataset.locked = "1"; ov.querySelector(".hw-dlg-head button")?.remove(); }
      else ov.addEventListener("click", e => { if (e.target === ov) closeHwDialog(); });
      document.body.appendChild(ov);
      const box = ov.querySelector(".hw-dlg"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title); box.tabIndex = -1;
      ov._release = uiTrapFocus(box, null);
      setTimeout(() => { const f = box.querySelector('input:not([type="hidden"]):not([disabled]),textarea,select,button.primary') || box; try { f.focus({ preventScroll: true }); } catch (_) {} }, 30);
      return ov;
    }
    function closeHwDialog(force = false) {
      const d = document.getElementById("hwDialog");
      if (!d) return;
      if (d.dataset.locked && !force) return;
      d._release?.(); d.remove();
    }
    document.addEventListener("keydown", e => { if (e.key === "Escape") { const d = document.getElementById("hwDialog"); if (d && !d.dataset.locked) closeHwDialog(); } });

    // ---------- 3) Teslim günü yük takvimi ----------
    function hwDayLoad(d, classes) {
      return (state.bookHomeworks || []).filter(h => h.due_date === d && !h.student_username
        && (h.branch ? classes.includes(h.branch) : state.students.some(s => classes.includes(s.branch) && inferStudentTrack(s) === h.track))).length;
    }

    function hwLoadStripHtml(due) {
      const cls = [...hwDraft.classes];
      if (!cls.length) return "";
      const days = [...Array(10)].map((_, i) => todayStr(i + 1));
      const n = hwDayLoad(due, cls);
      return `<div class="hw-load">
        <div class="hw-load-t">📅 Seçili sınıfların ödev yükü <small>(o gün teslim edilecek ödev sayısı, tüm dersler)</small></div>
        <div class="hw-load-days">${days.map(d => { const k = hwDayLoad(d, cls); const dw = new Date(d + "T12:00:00").getDay();
          return `<button type="button" class="hw-load-day lv${Math.min(3, k)} ${d === due ? "on" : ""} ${dw === 0 || dw === 6 ? "we" : ""}" onclick="document.getElementById('hwDue').value='${d}'; renderHomeworkForm();" title="${escapeHtml(formatTurkishLongDate(d))}: ${k} ödev"><span>${SHORT_DAYS_TR[dw]} ${d.slice(8)}</span><b>${k}</b></button>`; }).join("")}</div>
        ${due && n >= 3 ? `<div class="hw-load-warn">⚠️ ${escapeHtml(formatTurkishLongDate(due))} tarihinde seçili sınıflara zaten ${n} ödev var. Daha boş bir gün seçmeyi düşünebilirsiniz.</div>` : ""}
      </div>`;
    }

    // ---------- 4) Sınıfın zayıf konularına göre öneri ----------
    function hwClassWeakTopics(subject) {
      const studs = state.students.filter(s => hwDraft.classes.has(s.branch));
      const agg = {};
      studs.forEach(s => (computeTopicWeakness(s) || []).filter(w => w.subject === subject).forEach(w => {
        const o = (agg[w.topic] = agg[w.topic] || { topic: w.topic, students: 0, wrong: 0 });
        o.students++; o.wrong += Number(w.wrong) || 0;
      }));
      return Object.values(agg).sort((a, b) => b.students - a.students || b.wrong - a.wrong).slice(0, 6);
    }
    function trLow(x) { return String(x || "").toLocaleLowerCase("tr-TR").trim(); }

    function hwWeakSuggestHtml(book, units) {
      const weak = hwClassWeakTopics(book.subject);
      if (!weak.length) return "";
      return `<div class="hw-suggest">🎯 <b>Sınıfın zayıf konuları:</b> ${weak.map(w => {
        const u = units.find(x => trLow(x.name) === trLow(w.topic));
        const on = u && hwDraft.units.has(u.name);
        return `<button type="button" class="chip-btn ${on ? "hw-tab-on" : ""}" data-t="${escapeHtml(w.topic)}" onclick="pickWeakTopic(this.dataset.t)">${escapeHtml(w.topic)} <small>${w.students} öğr.</small></button>`;
      }).join("")}</div>`;
    }

    function pickWeakTopic(topic) {
      const b = (state.books || []).find(x => x.id === hwDraft.bookId);
      if (!b) return;
      const u = bookUnits(b).find(x => trLow(x.name) === trLow(topic));
      if (u) return toggleHwUnit(u.name);
      const inp = document.getElementById("hwNewUnit");
      if (inp) { inp.value = topic; addCustomUnitToBook(); }
    }

    // ---------- 5) Telafi ödevi ----------
    async function giveMakeupHomework(hid, onlyClass) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      if (!canTeachSubject(h.subject)) return alert("Telafi ödevini yalnızca dersin öğretmeni verebilir.");
      const studs = hwAudience(h).filter(s => (!onlyClass || s.branch === onlyClass) && canTeachIn(h.subject, s.branch) && ["partial", "missing"].includes(hwStatusRow(h, s.username)?.teacher_status));
      if (!studs.length) return showNotice("Telafi verilecek (Eksik / Yapmadı işaretli) öğrenci yok.");
      const ans = await uiPrompt(`${studs.length} öğrenciye "${h.title}" için kişiye özel telafi ödevi verilecek:\n${studs.map(s => "• " + s.name).join("\n")}\n\nKaç gün süre verilsin?`, "2");
      if (ans === null) return;
      const days = clampInt(ans, 1, 30, 2);
      const base = String(h.title).replace(/^Telafi:\s*/, "");
      const rows = studs.map(s => ({ id: newUuid(), book_id: h.book_id, subject: h.subject, title: `Telafi: ${base}`, unit: h.unit || "", track: h.track, branch: s.branch || "", student_username: s.username, due_date: todayStr(days), note: "Telafi ödevi" + (h.note ? " • " + h.note : ""), assignment_id: null, created_by: currentUser.username || "" }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) return alert("Telafi verilemedi: " + error.message);
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
      saveState();
      renderTeacherHomework();
      showNotice(`🔁 ${rows.length} öğrenciye telafi ödevi verildi (son gün ${ddmm(todayStr(days))}).`);
    }

    // ---------- 6) Ödev fotoğrafı ----------
    async function getHwPhotoUrl(path) {
      if (!path) return "";
      if (path.startsWith("data:")) return path;
      if (!useCloudPhotos()) return "";
      const c = hwPhotoCache[path];
      if (c && c.exp > Date.now()) return c.url;
      const { data, error } = await supaClient.storage.from(HW_PHOTO_BUCKET).createSignedUrl(path, 3600);
      if (error || !data?.signedUrl) return "";
      hwPhotoCache[path] = { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 }; capCache(hwPhotoCache);
      return data.signedUrl;
    }

    function hwPhotoThumb(st, cls = "") {
      if (!st?.photo_path) return "";
      return `<img class="hw-thumb ${cls}" alt="Ödev fotoğrafı" data-hw-photo="${escapeHtml(st.photo_path)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" onclick="event.stopPropagation(); openHwPhoto(this.dataset.hwPhoto)" />`;
    }

    async function hydrateHwThumbs(root) {
      try { kbHydrateTP(root); } catch (_) {}
      for (const img of (root || document).querySelectorAll("img[data-hw-photo]")) {
        if (img.dataset.done) continue;
        img.dataset.done = "1";
        const url = await getHwPhotoUrl(img.dataset.hwPhoto);
        if (url) img.src = url; else img.alt = "Fotoğraf açılamadı";
      }
    }

    async function openHwPhoto(path) {
      const url = await getHwPhotoUrl(path);
      if (!url) return showNotice("Fotoğraf açılamadı.");
      const ov = hwDialog("📷 Ödev fotoğrafı", `<img src="${escapeHtml(url)}" alt="Ödev fotoğrafı" style="width:100%; max-height:75vh; object-fit:contain; border-radius:10px; background:#000;" />`);
      ov.querySelector(".hw-dlg").style.maxWidth = "860px";
    }

    function pickHwPhoto(hid) {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.setAttribute("capture", "environment");
      inp.onchange = () => { if (inp.files && inp.files[0]) uploadHwPhoto(hid, inp.files[0]); };
      inp.click();
    }

    async function uploadHwPhoto(hid, file) {
      if (!currentUser || currentUser.role !== "student") return;
      { const hh = (state.bookHomeworks || []).find(x => x.id === hid); if (hh && hwLocked(hh)) return alert(`⏰ Bu ödevin son giriş süresi doldu (${hwDeadlineText(hh)}).`); }
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      state.homeworkStatus = state.homeworkStatus || [];
      const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === stu.username);
      if (!photoConsentOk(stu.username)) return maybeAskConsent(true);
      try {
        let path;
        if (usingCloudData() && useCloudPhotos()) {
          if (navigator.onLine === false) return alert("İnternet yokken fotoğraf yüklenemiyor.");
          showNotice("📷 Fotoğraf yükleniyor…");
          const { blob } = await compressImageFile(file, 1400, 0.72);
          path = `${stu.username}/${hid}_${Date.now()}.jpg`;
          const { error } = await supaClient.storage.from(HW_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
          if (error) throw new Error(error.message);
          if (st?.photo_path && !st.photo_path.startsWith("data:")) supaClient.storage.from(HW_PHOTO_BUCKET).remove([st.photo_path]).catch(() => {});
        } else {
          const { dataUrl } = await compressImageFile(file, 720, 0.6);
          path = dataUrl;
        }
        const row = { homework_id: hid, student_username: stu.username, done: true, done_at: st?.done ? (st.done_at || new Date().toISOString()) : new Date().toISOString(), photo_path: path };
        if (usingCloudData()) {
          const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
          if (error) throw new Error(error.message);
        }
        if (st) Object.assign(st, row); else state.homeworkStatus.push({ ...row, parent_checked: false });
        saveState();
        renderStudentHomework();
        showNotice("📷 Fotoğraf eklendi, ödev \"yaptım\" olarak işaretlendi. Velin ve öğretmenin görebilir.");
      } catch (err) {
        alert("Fotoğraf yüklenemedi: " + (err.message || ""));
      }
    }

    async function removeHwPhoto(hid) {
      const stu = state.students.find(s => s.id === currentUser?.id);
      const st = (state.homeworkStatus || []).find(x => x.homework_id === hid && x.student_username === stu?.username);
      if (!st?.photo_path || !await uiConfirm("Fotoğraf kaldırılsın mı?")) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("homework_status").update({ photo_path: null }).eq("homework_id", hid).eq("student_username", stu.username);
        if (error) return alert(error.message);
        if (!st.photo_path.startsWith("data:")) supaClient.storage.from(HW_PHOTO_BUCKET).remove([st.photo_path]).catch(() => {});
      }
      st.photo_path = null;
      saveState();
      renderStudentHomework();
    }

    // ---------- 7) Doğru / yanlış / boş ----------
    function hwScoreText(st) {
      if (!st || [st.correct_n, st.wrong_n, st.blank_n].every(v => v === null || v === undefined)) return "";
      return `${Number(st.correct_n) || 0}D ${Number(st.wrong_n) || 0}Y ${Number(st.blank_n) || 0}B`;
    }

    function hwScoreStats(h, studs) {
      let c = 0, all = 0, n = 0;
      studs.forEach(s => { const st = hwStatusRow(h, s.username); if (!hwScoreText(st)) return; n++; c += Number(st.correct_n) || 0; all += (Number(st.correct_n) || 0) + (Number(st.wrong_n) || 0) + (Number(st.blank_n) || 0); });
      return { n, pct: all ? Math.round(c / all * 100) : null, avgC: n ? (c / n) : 0 };
    }

    async function saveHwScore(hid) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const g = k => { const v = document.getElementById(`hw${k}_${hid}`)?.value; return v === "" || v === undefined ? null : clampInt(v, 0, 999, null); };
      const vals = { correct_n: g("C"), wrong_n: g("W"), blank_n: g("B") };
      if (Object.values(vals).every(v => v === null)) return alert("Doğru, yanlış ya da boş sayısından en az birini yazın.");
      state.homeworkStatus = state.homeworkStatus || [];
      const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === stu.username);
      const row = { homework_id: hid, student_username: stu.username, done: true, done_at: st?.done ? (st.done_at || new Date().toISOString()) : new Date().toISOString(), ...vals };
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken kaydedilemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) return alert(error.message);
      }
      if (st) Object.assign(st, row); else state.homeworkStatus.push({ ...row, parent_checked: false });
      saveState();
      renderStudentHomework();
      showNotice(`Sonuç kaydedildi: ${hwScoreText(row)} ✅`);
    }

    // ---------- 8) Hazır not ----------
    function hwPresetSelectHtml(hid, u) {
      return `<select class="hw-note-preset" aria-label="Hazır not" onchange="if(this.value){ setHomeworkCheck('${escapeHtml(hid)}', ['${escapeHtml(u)}'], null, this.value); }"><option value="">＋ Hazır not</option>${HW_NOTE_PRESETS.map(p => `<option>${escapeHtml(p)}</option>`).join("")}</select>`;
    }

    // ---------- 10) Telefonda kaydırarak kontrol ----------
    function bindHwSwipe(root, hid) {
      root.querySelectorAll(".hw-stu-row[data-u]").forEach(row => {
        let x0 = null, y0 = 0, dx = 0, horiz = false;
        row.addEventListener("touchstart", e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; horiz = false; row.style.transition = "none"; }, { passive: true });
        row.addEventListener("touchmove", e => {
          if (x0 === null) return;
          const t = e.touches[0];
          const mx = t.clientX - x0, my = t.clientY - y0;
          if (!horiz && Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.4) horiz = true;
          if (!horiz) return;
          dx = mx;
          row.style.transform = `translateX(${Math.max(-110, Math.min(110, dx))}px)`;
          row.classList.toggle("sw-r", dx > 60);
          row.classList.toggle("sw-l", dx < -60);
        }, { passive: true });
        const end = () => {
          row.style.transition = ""; row.style.transform = ""; row.classList.remove("sw-r", "sw-l");
          if (horiz && dx > 80) setHomeworkCheck(hid, [row.dataset.u], "complete");
          else if (horiz && dx < -80) setHomeworkCheck(hid, [row.dataset.u], "missing");
          x0 = null; dx = 0; horiz = false;
        };
        row.addEventListener("touchend", end);
        row.addEventListener("touchcancel", end);
      });
    }

    // ---------- 11) Ödev karnesi ----------
    function hwReportCard(stu) {
      const today = todayStr(0);
      const list = myHomeworks(stu).filter(h => !h.due_date || h.due_date <= today);
      const mk = () => ({ given: 0, complete: 0, partial: 0, missing: 0, declared: 0, open: 0 });
      const bySub = {}, total = mk();
      list.forEach(h => {
        const st = hwStatusRow(h, stu.username);
        const k = st?.teacher_status || (st?.done ? "declared" : "open");
        const o = (bySub[h.subject] = bySub[h.subject] || mk());
        o.given++; o[k]++; total.given++; total[k]++;
      });
      const weeks = [3, 2, 1, 0].map(w => {
        const end = todayStr(-7 * w), start = todayStr(-7 * w - 6);
        const ws = list.filter(h => h.due_date && h.due_date >= start && h.due_date <= end);
        const o = mk();
        ws.forEach(h => { const st = hwStatusRow(h, stu.username); o.given++; o[st?.teacher_status || (st?.done ? "declared" : "open")]++; });
        return { label: ddmm(start), ...o };
      });
      return { bySub, total, weeks };
    }
    function hwRate(o) { return o.given ? Math.round((o.complete + o.declared + o.partial * 0.5) / o.given * 100) : null; }

    function hwReportCardHtml(stu, opts = {}) {
      const r = hwReportCard(stu);
      if (!r.total.given) return opts.print ? `<div class="sr-sub">Son günü gelmiş ödev yok.</div>` : "";
      const bar = p => p === null ? "—" : `<div class="hw-rc-bar"><span style="width:${p}%; background:${p >= 80 ? "#16a34a" : (p >= 50 ? "#f59e0b" : "#dc2626")};"></span></div><b>%${p}</b>`;
      const row = (name, o, strong) => `<tr${strong ? ' class="hw-rc-tot"' : ""}><td>${strong ? "<b>" + name + "</b>" : escapeHtml(name)}</td><td>${o.given}</td><td>${o.complete}</td><td>${o.partial}</td><td>${o.missing}</td><td>${o.declared}</td><td>${o.open}</td><td class="hw-rc-rate">${bar(hwRate(o))}</td></tr>`;
      return `<div class="hw-rc ${opts.print ? "print" : ""}">
        ${opts.noTitle ? "" : `<div class="hw-rc-title">📒 Ödev Karnesi <small>(son günü gelmiş ${r.total.given} ödev)</small></div>`}
        <div class="table-wrap"><table class="hw-rc-table">
          <thead><tr><th>Ders</th><th>Verilen</th><th>✔ Tam</th><th>½ Eksik</th><th>✘ Yapmadı</th><th>Kontrol bekliyor</th><th>İşaretsiz</th><th>Yapma oranı</th></tr></thead>
          <tbody>${Object.entries(r.bySub).sort((a, b) => a[0].localeCompare(b[0], "tr")).map(([k, o]) => row(k, o)).join("")}${Object.keys(r.bySub).length > 1 ? row("Toplam", r.total, true) : ""}</tbody>
        </table></div>
        <div class="hw-rc-weeks">${r.weeks.map(w => { const p = hwRate(w); return `<span class="hw-rc-wk ${p === null ? "" : (p >= 80 ? "ok" : (p >= 50 ? "mid" : "bad"))}">${w.label} haftası: <b>${p === null ? "—" : "%" + p}</b></span>`; }).join("")}</div>
      </div>`;
    }

    // ---------- 12) Üst üste ödev yapmayanlar ----------
    function hwFailStreak(stu) {
      const today = todayStr(0);
      const due = myHomeworks(stu).filter(h => h.due_date && h.due_date < today)
        .sort((a, b) => String(b.due_date).localeCompare(String(a.due_date)) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
      const items = [];
      for (const h of due) {
        const st = hwStatusRow(h, stu.username);
        const failed = st?.teacher_status === "missing" || (!st?.teacher_status && !st?.done);
        if (!failed) break;
        items.push(h);
      }
      return { n: items.length, items };
    }

    function hwVisibleStudents() {
      if (currentUser?.superAdmin) return state.students.slice();
      const set = new Set();
      checkableHomeworks().forEach(h => hwAudience(h).forEach(s => set.add(s)));
      return [...set];
    }

    function hwStreakList() {
      return hwVisibleStudents().map(s => ({ s, ...hwFailStreak(s) })).filter(x => x.n >= 2).sort((a, b) => b.n - a.n || String(a.s.name).localeCompare(String(b.s.name), "tr"));
    }

    function hwHeaderStreakPill() {
      const n = hwStreakList().length;
      return n ? `<button type="button" class="pill pill-red" style="border:none; cursor:pointer;" onclick="switchSectionTab('konu')"><img class="si" src="img/si-uyari.webp?v=8" alt="" /> ${n} öğrenci üst üste ödev yapmadı</button>` : "";
    }

    function hwStreakBoxHtml() {
      const list = hwStreakList();
      if (!list.length) return `<div class="hw-streak ok">✔ Üst üste 2+ ödevini yapmayan öğrenci yok.</div>`;
      return `<div class="hw-streak">
        <div class="hw-streak-t">⚠️ Üst üste ödev yapmayanlar <small>(${list.length} öğrenci • mentörüne her yeni durumda Telegram uyarısı gider)</small></div>
        ${list.slice(0, 30).map(x => `<div class="hw-streak-row">
          <span><b>${escapeHtml(x.s.name)}</b> <small>${escapeHtml(x.s.branch || "")}</small> — <b style="color:var(--danger);">son ${x.n} ödev</b> <small style="color:var(--muted);">${x.items.slice(0, 3).map(h => escapeHtml(h.subject + ": " + h.title)).join(" • ")}</small></span>
          <button type="button" class="chip-btn" onclick="openStudentDetailModal('${escapeHtml(x.s.id)}')">Detay</button>
        </div>`).join("")}
      </div>`;
    }

    // ---------- 13) Şube karşılaştırması ----------
    function hwBranchCompareHtml() {
      const subs = Array.from(new Set(checkableHomeworks().map(h => h.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      const subj = subs.includes(state.hwCmpSubject) ? state.hwCmpSubject : "";
      const today = todayStr(0);
      const list = checkableHomeworks().filter(h => !h.student_username && (!subj || h.subject === subj) && h.due_date && h.due_date <= today && h.due_date >= todayStr(-30));
      const by = {};
      list.forEach(h => hwAudience(h).forEach(s => {
        const o = (by[s.branch] = by[s.branch] || { given: 0, complete: 0, partial: 0, missing: 0, declared: 0, open: 0, hw: new Set(), st: new Set() });
        const st = hwStatusRow(h, s.username);
        o.given++; o[st?.teacher_status || (st?.done ? "declared" : "open")]++; o.hw.add(h.id); o.st.add(s.username);
      }));
      const rows = Object.entries(by).map(([b, o]) => ({ b, o, p: hwRate(o) })).sort((a, b) => b.p - a.p);
      return `<div class="hw-cmp">
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
          <div class="hw-step-t" style="margin:0;">🏫 Şube karşılaştırması <small>(son 30 gün, son günü gelmiş ödevler)</small></div>
          <select style="max-width:200px;" onchange="state.hwCmpSubject=this.value; renderHomeworkTracking();"><option value="">Tüm derslerim</option>${subs.map(x => `<option ${x === subj ? "selected" : ""}>${escapeHtml(x)}</option>`).join("")}</select>
        </div>
        ${rows.length ? `<div class="table-wrap"><table class="hw-rc-table" style="margin-top:6px;">
          <thead><tr><th>Şube</th><th>Ödev</th><th>Öğrenci</th><th>✔ Tam</th><th>½ Eksik</th><th>✘ Yapmadı</th><th>Bekleyen</th><th>Yapma oranı</th></tr></thead>
          <tbody>${rows.map(({ b, o, p }, i) => `<tr><td><b>${escapeHtml(b)}</b>${i === 0 && rows.length > 1 ? " 🏆" : ""}</td><td>${o.hw.size}</td><td>${o.st.size}</td><td>${o.complete}</td><td>${o.partial}</td><td>${o.missing}</td><td>${o.declared + o.open}</td><td class="hw-rc-rate"><div class="hw-rc-bar"><span style="width:${p}%; background:${p >= 80 ? "#16a34a" : (p >= 50 ? "#f59e0b" : "#dc2626")};"></span></div><b>%${p}</b></td></tr>`).join("")}</tbody>
        </table></div>` : `<div style="color:var(--muted); font-size:0.86rem; margin-top:6px;">Son 30 günde son günü gelmiş sınıf ödevi yok.</div>`}
      </div>`;
    }

    // ---------- 14) Sınıf listesini Excel / yazdır ----------
    function hwGridExportRows() {
      const g = hwGridLast;
      if (!g || !g.cols.length) return null;
      const lab = { complete: "Tamamladı", partial: "Eksik", missing: "Yapmadı" };
      const head = ["Öğrenci", "No", ...g.cols.map(h => `${h.subject} • ${h.title} (${ddmm(h.due_date)})`), "Tam", "Eksik", "Yapmadı"];
      const body = g.students.map(s => {
        const k = { complete: 0, partial: 0, missing: 0 };
        const cells = g.cols.map(h => {
          if (!inAudience(s, h)) return "—";
          const st = hwStatusRow(h, s.username);
          const t = st?.teacher_status;
          if (t) k[t]++;
          return (t ? lab[t] : (st?.done ? "Yaptım dedi (kontrol edilmedi)" : "Kontrol edilmedi")) + (hwScoreText(st) ? ` ${hwScoreText(st)}` : "") + (st?.parent_checked ? " • veli✓" : "");
        });
        return [s.name, s.studentNo || "", ...cells, k.complete, k.partial, k.missing];
      });
      return { head, body, g };
    }

    function exportHwGridExcel(...a) { return withXLSX(() => exportHwGridExcel__x(...a)); }
    function exportHwGridExcel__x() {
      const d = hwGridExportRows();
      if (!d) return showNotice("Dışa aktarılacak ödev yok.");
      const name = `Odev_Kontrol_${d.g.cls}_${todayStr(0)}`.replace(/[^\wğüşıöçĞÜŞİÖÇ-]+/g, "_");
      if (window.XLSX) {
        const ws = XLSX.utils.aoa_to_sheet([d.head, ...d.body]);
        ws["!cols"] = d.head.map((_, i) => ({ wch: i === 0 ? 24 : (i === 1 ? 8 : 22) }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, String(d.g.cls).slice(0, 28) || "Sinif");
        XLSX.writeFile(wb, name + ".xlsx");
      } else {
        const esc = v => `"${String(v).replace(/"/g, '""')}"`;
        const csv = "﻿" + [d.head, ...d.body].map(r => r.map(esc).join(";")).join("\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = name + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
      }
    }

    function printHwGrid() {
      const d = hwGridExportRows();
      if (!d) return showNotice("Yazdırılacak ödev yok.");
      const sym = { complete: "✔", partial: "½", missing: "✘" };
      const g = d.g;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.innerHTML = `
        <div class="report-toolbar"><button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=8" alt="" /> Yazdır / PDF</button><button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button></div>
        <div class="report-page hw-print">
          <div class="sr-head"><div class="sr-head-l"><div><div class="sr-eyebrow">Ödev Kontrol Çizelgesi</div><h1>${escapeHtml(g.cls)}${g.subj ? " • " + escapeHtml(g.subj) : ""}</h1><div class="sr-meta">${g.students.length} öğrenci • ${g.cols.length} ödev</div></div></div>
          <div class="sr-head-r"><div>${escapeHtml(formatTurkishLongDate(todayStr(0)))}</div><small>${escapeHtml(currentUser?.name || "")}</small></div></div>
          <table class="hw-print-table"><thead><tr><th>Öğrenci</th>${g.cols.map(h => `<th><div>${escapeHtml(h.subject)}</div><div class="t">${escapeHtml(h.title)}</div><div class="d">${ddmm(h.due_date)}</div></th>`).join("")}<th>✔/½/✘</th></tr></thead>
          <tbody>${g.students.map(s => { const k = { complete: 0, partial: 0, missing: 0 };
            const tds = g.cols.map(h => { if (!inAudience(s, h)) return `<td class="na">—</td>`; const st = hwStatusRow(h, s.username); const t = st?.teacher_status; if (t) k[t]++; return `<td class="${t || "none"}">${t ? sym[t] : (st?.done ? "•" : "")}</td>`; }).join("");
            return `<tr><td class="nm">${escapeHtml(s.name)}</td>${tds}<td class="sum">${k.complete}/${k.partial}/${k.missing}</td></tr>`; }).join("")}</tbody></table>
          <div class="sr-foot">✔ Tamamladı • ½ Eksik • ✘ Yapmadı • • öğrenci "yaptım" dedi, kontrol edilmedi • boş: kontrol edilmedi</div>
        </div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
    }

    // ---------- Takip sekmesi (yeniden) ----------
    function renderHomeworkTracking() {
      const box = document.getElementById("hwTrackWrap");
      if (!box) return;
      const scope = document.getElementById("hwScope")?.value || "mine";
      const subs = mySubjectsList();
      const mentees = new Set(state.students.filter(s => (s.mentorUsername || "").toLowerCase() === String(currentUser.username || "").toLowerCase()).map(s => s.username));
      const today = todayStr(0);
      const list = (state.bookHomeworks || []).filter(h => scope === "mine"
          ? teachesHwAny(h)
          : (currentUser.superAdmin || hwAudience(h).some(s => mentees.has(s.username)) || teachesHwAny(h)))
        .sort((a, b) => String(b.due_date || "").localeCompare(String(a.due_date || "")))
        .slice(0, 60);
      box.innerHTML = `
        ${hwStreakBoxHtml()}
        ${hwBranchCompareHtml()}
        <div class="row-actions" style="margin-top:12px;">
          <select id="hwScope" onchange="renderHomeworkTracking()" style="max-width:280px;">
            <option value="mine" ${scope === "mine" ? "selected" : ""}>Derslerimdeki ödevler</option>
            <option value="all" ${scope === "all" ? "selected" : ""}>Mentörü olduğum öğrencilerin tüm ödevleri</option>
          </select>
        </div>
        ${list.length ? list.map(h => {
          const aud = hwAudience(h);
          const done = aud.filter(s => hwDone(h, s.username));
          const late = h.due_date && h.due_date < today;
          const missing = aud.filter(s => !hwDone(h, s.username));
          const b = bookOf(h);
          const sc = hwScoreStats(h, aud);
          const photos = aud.filter(s => hwStatusRow(h, s.username)?.photo_path).length;
          return `<div class="asg-card ${late && missing.length ? "due-soon" : (missing.length ? "" : "done")}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(h.subject)}: ${escapeHtml(h.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(b?.title || "")} • ${escapeHtml(audienceLabel(h))}${h.due_date ? " • son gün " + escapeHtml(ddmm(h.due_date)) : ""}${h.assignment_id ? " • 🔑 anahtarlı" : ""}</small></span>
              <span style="display:flex; gap:6px; flex-wrap:wrap;">${sc.pct !== null ? `<span class="pill pill-blue" title="${sc.n} öğrenci sonucunu girdi">Başarı %${sc.pct}</span>` : ""}${photos ? `<span class="pill" style="background:var(--surface-2); color:var(--text);">📷 ${photos}</span>` : ""}<span class="pill ${!missing.length ? "pill-green" : (late ? "pill-red" : "pill-amber")}">${done.length}/${aud.length} yaptı</span></span>
            </div>
            ${h.note ? `<div style="font-size:0.82rem; margin-top:2px;">📝 ${escapeHtml(h.note)}</div>` : ""}
            ${missing.length ? `<div style="font-size:0.8rem; margin-top:4px; color:${late ? "var(--danger)" : "var(--muted)"};">${late ? "Geciken" : "Henüz yapmayan"}: ${missing.map(s => escapeHtml(s.name)).join(", ")}</div>` : ""}
            ${teachesHwAny(h) ? `<div class="row-actions" style="margin-top:6px;">
              ${!h.student_username ? `<button type="button" class="chip-btn" onclick="openHwCopy('${escapeHtml(h.id)}')">📄 Başka şubeye kopyala</button>` : ""}
              <button type="button" class="chip-btn" onclick="giveMakeupHomework('${escapeHtml(h.id)}')">🔁 Telafi ver</button>
              <button type="button" class="chip-btn" onclick="deleteBookHomework('${escapeHtml(h.id)}')">Sil</button></div>` : ""}
          </div>`;
        }).join("") : `<div style="color:var(--muted); font-size:0.86rem; margin-top:6px;">Bu görünümde ödev yok.</div>`}`;
    }

    // ---------- Öğrenci ödev sekmesi (yeniden) ----------
    function renderStudentHomework() {
      const box = document.getElementById("stuHomeworkBox");
      if (!box || currentUser?.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const today = todayStr(0);
      const list = myHomeworks(stu);
      const open = list.filter(h => !hwDone(h, stu.username));
      const late = open.filter(h => h.due_date && h.due_date < today);
      const badge = document.getElementById("stuHwTabBadge");
      if (badge) { badge.textContent = open.length || ""; badge.classList.toggle("hidden", !open.length); }
      if (!list.length) {
        box.innerHTML = emptyStateHtml("📋", "Ödev yok", "Branş öğretmenlerin kitaplardan ödev verdiğinde burada ders ders listelenir.");
        return;
      }
      const bySub = {};
      list.forEach(h => { (bySub[h.subject] = bySub[h.subject] || []).push(h); });
      const doneN = list.length - open.length;
      const rate = hwRate(hwReportCard(stu).total);
      box.innerHTML = `
        <div class="info-box" style="margin-top:0;">
          <strong>${doneN}/${list.length} ödev tamam</strong>${late.length ? ` • <span style="color:var(--danger); font-weight:700;">${late.length} geciken</span>` : ""}${open.length - late.length ? ` • ${open.length - late.length} bekleyen` : ""}${rate !== null ? ` • ödev yapma oranın <b>%${rate}</b>` : ""}
          <div class="wp-progress"><span style="width:${Math.round(doneN / list.length * 100)}%"></span></div>
          <small style="color:var(--muted);">📷 Ödevini bitirince sayfanın fotoğrafını ekle; hem "yaptım" işaretlenir hem velin ve öğretmenin görür.</small>
        </div>
        ${(() => { const sp = open.filter(h => h.student_username); return sp.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=8" alt="" /> Sana özel ödevler (${sp.length})</b>${sp.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span><small>${h.due_date ? "⏰ " + ddmm(h.due_date) : ""}</small>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("")}</div>` : ""; })()}
        ${Object.entries(bySub).sort().map(([sub, hs]) => `
          <h4 style="margin:12px 0 4px;">${escapeHtml(sub)} <small style="color:var(--muted); font-weight:500;">${hs.filter(h => hwDone(h, stu.username)).length}/${hs.length}</small></h4>
          ${hs.sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"))).map(h => {
            const st = hwStatusRow(h, stu.username);
            const ok = hwDone(h, stu.username);
            const isLate = !ok && h.due_date && h.due_date < today;
            const isToday = !ok && h.due_date === today;
            const b = bookOf(h);
            const asg = h.assignment_id ? (state.assignments || []).find(a => a.id === h.assignment_id) : null;
            const asgDone = asg ? Boolean(submissionOf(asg, stu.username)) : false;
            const t = st?.teacher_status;
            const hid = escapeHtml(h.id);
            return `<div class="asg-card ${ok ? "done" : (isLate || isToday ? "due-soon" : "")}" style="display:flex; gap:10px; align-items:flex-start;">
              <input type="checkbox" ${ok ? "checked" : ""} ${hwLocked(h) ? "disabled title=\"Son giriş süresi doldu\"" : ""} onchange="toggleHomeworkDone('${hid}')" aria-label="Yaptım" style="margin-top:4px; width:20px; height:20px;" />
              <div style="flex:1; min-width:0;">
                <div><strong>${escapeHtml(b?.title || "")}</strong> • ${escapeHtml(h.title)}${String(h.title).startsWith("Telafi:") ? ` <span class="pill pill-amber">Telafi</span>` : ""}${h.student_username && !String(h.title).startsWith("Telafi:") ? ` <span class="pill ih-pill">${si("yildiz")} Sana özel</span>` : ""}</div>
                ${hwDeadline(h) ? `<div class="hw-cut ${hwLocked(h) ? "locked" : ""}">${hwLocked(h) ? "🔒 Son giriş süresi doldu" : "⏰ Son giriş"}: ${escapeHtml(hwDeadlineText(h))}${hwLate(h, stu.username) ? ` <span class="pill pill-amber">⏱️ Geç girildi</span>` : ""}</div>` : ""}
                <div style="font-size:0.78rem; color:${isLate ? "var(--danger)" : "var(--muted)"};">${h.due_date ? (isLate ? "⚠️ Gecikti — son gün " : (isToday ? "⏰ Bugün son gün — " : "Son gün ")) + escapeHtml(formatTurkishLongDate(h.due_date)) : "Süre yok"}${ok ? " • ✅ yapıldı" : ""}${st?.parent_checked ? " • 👪 veli kontrol etti" : ""}</div>
                ${t ? `<div style="margin-top:4px;"><span class="pill ${TSTAT[t].cls}">Öğretmen kontrolü: ${TSTAT[t].icon} ${TSTAT[t].label}</span>${st.teacher_note ? ` <small>“${escapeHtml(st.teacher_note)}”</small>` : ""}</div>` : ""}${kbTPhotoHtml(st)}
                ${h.note ? `<div style="font-size:0.82rem; margin-top:2px;">📝 ${escapeHtml(h.note)}</div>` : ""}
                <div class="hw-stu-tools">
                  ${st?.photo_path ? `${hwPhotoThumb(st)} <button type="button" class="chip-btn" onclick="pickHwPhoto('${hid}')">📷 Değiştir</button> <button type="button" class="chip-btn" onclick="removeHwPhoto('${hid}')">Kaldır</button>`
                    : (photoConsentOk(stu.username) ? `<button type="button" class="chip-btn hw-photo-btn" onclick="pickHwPhoto('${hid}')">📷 Fotoğrafını ekle</button>` : `<button type="button" class="chip-btn" onclick="maybeAskConsent(true)" title="Fotoğraf yüklemek için KVKK açık rızası gerekir">📷 Fotoğraf için izin ver</button>`)}
                  <details class="hw-score" ${hwScoreText(st) ? "" : ""}><summary>${hwScoreText(st) ? "📝 Sonucun: <b>" + hwScoreText(st) + "</b>" : "📝 Doğru/yanlış sayını yaz"}</summary>
                    <div class="hw-score-row">
                      <label>D <input id="hwC_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.correct_n ?? ""}" /></label>
                      <label>Y <input id="hwW_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.wrong_n ?? ""}" /></label>
                      <label>B <input id="hwB_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.blank_n ?? ""}" /></label>
                      <button type="button" class="success" onclick="saveHwScore('${hid}')">Kaydet</button>
                    </div>
                  </details>
                </div>
                ${asg ? `<div style="margin-top:4px;">${asgDone ? `<span class="pill pill-green">Cevaplar gönderildi</span>` : `<button type="button" class="chip-btn" onclick="switchSectionTab('stu_entry', 'stuAssignmentsBox')">🔑 Cevaplarını işaretle</button>`}</div>` : ""}
              </div>
            </div>`;
          }).join("")}`).join("")}
        <details class="panel" style="margin-top:12px;"><summary>📒 Ödev karnem</summary><div class="panel-body">${hwReportCardHtml(stu, { noTitle: true })}</div></details>`;
      hydrateHwThumbs(box); kbHydrateTP(box);
      try { renderCastleBoxes(); } catch (_) {}
    }

    // ---------- Veli: fotoğraflı kontrol + onay (yeniden) ----------
    function renderParentHomeworkCheck(stu) {
      const box = document.getElementById("parentHomeworkBox");
      if (!box || !stu) return;
      const today = todayStr(0);
      const list = myHomeworks(stu)
        .filter(h => !h.due_date || (h.due_date >= todayStr(-7) && h.due_date <= todayStr(7)) || (!hwParentChecked(h, stu.username) && h.due_date < today && h.due_date >= todayStr(-14)))
        .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));
      if (!list.length) { const sp = myHomeworks(stu).filter(h => h.student_username && !hwDone(h, stu.username)); box.innerHTML = (sp.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=8" alt="" /> Çocuğunuza özel ödevler</b>${sp.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("")}</div>` : "") + `<div style="color:var(--muted); font-size:0.86rem;">Bu hafta kontrol edilecek kitap ödevi yok.</div>` + hwReportCardHtml(stu); return; }
      const waiting = list.filter(h => !hwParentChecked(h, stu.username)).length;
      list.sort((a, b) => (b.student_username ? 1 : 0) - (a.student_username ? 1 : 0));
      const spAll = myHomeworks(stu).filter(h => h.student_username);
      const spOpen = spAll.filter(h => !hwDone(h, stu.username));
      const spBox = spAll.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=8" alt="" /> Öğretmenin çocuğunuza özel verdiği ödevler</b> <small class="muted">${spAll.length - spOpen.length}/${spAll.length} tamamlandı</small>${spOpen.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span><small>${h.due_date ? "⏰ " + ddmm(h.due_date) : ""}</small>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("") || `<div class="ih-stu-item"><span>Hepsi yapıldı 👏</span></div>`}</div>` : "";
      const withPhoto = list.filter(h => hwStatusRow(h, stu.username)?.photo_path && !hwParentChecked(h, stu.username)).length;
      box.innerHTML = spBox + `<small style="color:var(--muted); display:block; margin-bottom:6px;">Çocuğunuzun eklediği ödev fotoğrafına bakıp ya da defterini birlikte kontrol edip "Kontrol ettim"e basın; öğretmen de görür. Teslimden 2 gün önce ve bir önceki akşam 20:30'da Telegram'dan hatırlatma gelir.</small>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">${waiting ? `<span class="pill pill-amber">${waiting} ödev veli kontrolü bekliyor</span>` : `<span class="pill pill-green">Tüm ödevler kontrol edildi 👏</span>`}${withPhoto ? `<span class="pill pill-blue">📷 ${withPhoto} fotoğraf onayınızı bekliyor</span>` : ""}</div>
        ${list.map(h => {
          const st = hwStatusRow(h, stu.username);
          const done = hwDone(h, stu.username), pc = hwParentChecked(h, stu.username);
          const isLate = h.due_date && h.due_date < today;
          const isSoon = h.due_date === todayStr(1) || h.due_date === todayStr(2);
          const t = st?.teacher_status;
          return `<div class="asg-card ${h.student_username ? "ih-card" : ""} ${pc ? "done" : (isSoon || isLate ? "due-soon" : "")}">
            ${h.student_username && h.note ? `<div class="ih-note-p">💬 Öğretmen notu: ${escapeHtml(h.note)}</div>` : ""}
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(h.subject)}</strong> • ${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(h.title)}${h.student_username ? ` <span class="pill ih-pill">⭐ Kişiye özel</span>` : ""}</span>
              <span class="pill ${done ? "pill-green" : (isLate ? "pill-red" : "pill-amber")}">${done ? "Öğrenci: yaptım ✅" : (isLate ? "Öğrenci işaretlemedi ⚠️" : "Öğrenci henüz işaretlemedi")}</span>
            </div>
            <div style="font-size:0.78rem; color:var(--muted); margin-top:2px;">${h.due_date ? (h.due_date === todayStr(1) ? "⏰ Yarın kontrol günü — " : (h.due_date === todayStr(2) ? "📅 2 gün sonra teslim — " : "Kontrol/son gün: ")) + escapeHtml(formatTurkishLongDate(h.due_date)) : ""}${h.note ? " • 📝 " + escapeHtml(h.note) : ""}${hwScoreText(st) ? " • Sonuç: <b>" + hwScoreText(st) + "</b>" : ""}</div>
            ${st?.photo_path ? `<div class="hw-parent-photo">${hwPhotoThumb(st, "lg")}<small>Fotoğrafa dokunarak büyütebilirsiniz.</small></div>` : (done ? `<div style="font-size:0.78rem; color:var(--muted); margin-top:4px;">📷 Fotoğraf eklenmemiş; defterinden kontrol edebilirsiniz.</div>` : "")}
            ${t ? `<div style="margin-top:4px;"><span class="pill ${TSTAT[t].cls}">Öğretmen kontrolü: ${TSTAT[t].icon} ${TSTAT[t].label}</span>${st.teacher_note ? ` <small>“${escapeHtml(st.teacher_note)}”</small>` : ""}</div>` : ""}
            ${kbTPhotoHtml(st)}
            <div class="row-actions" style="margin-top:6px;">${pc
              ? `<span class="pill pill-green">👪 Veli onayladı • ${escapeHtml(fmtDateTimeTr(st?.parent_checked_at))}</span> <button type="button" class="chip-btn" onclick="toggleParentCheck('${escapeHtml(h.id)}')">Geri al</button>`
              : `<button type="button" class="success" onclick="toggleParentCheck('${escapeHtml(h.id)}')">${st?.photo_path ? "👪 Fotoğrafı gördüm, onaylıyorum" : "👪 Veli olarak kontrol ettim"}</button>`}</div>
          </div>`;
        }).join("")}
        <details class="panel" style="margin-top:10px;"><summary>📒 Ödev karnesi</summary><div class="panel-body">${hwReportCardHtml(stu, { noTitle: true })}</div></details>`;
      hydrateHwThumbs(box);
    }

    // ---------- Veli & mentör özeti (karneli) ----------
    function homeworkSummaryHtml(stu) {
      const list = myHomeworks(stu);
      if (!list.length) return "";
      const today = todayStr(0);
      const bySub = {};
      list.forEach(h => {
        const o = (bySub[h.subject] = bySub[h.subject] || { total: 0, done: 0, late: [] });
        o.total++;
        if (hwDone(h, stu.username)) o.done++;
        else if (h.due_date && h.due_date < today) o.late.push(`${bookOf(h)?.title || ""} ${h.title}`.trim());
      });
      const lateAll = Object.values(bySub).reduce((a, o) => a + o.late.length, 0);
      const streak = hwFailStreak(stu);
      return `<div class="info-box" style="margin-top:8px;">
        <strong><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Kitap Ödevleri:</strong> ${list.filter(h => hwDone(h, stu.username)).length}/${list.length} tamam${lateAll ? ` • <span style="color:var(--danger); font-weight:700;">${lateAll} geciken</span>` : ""}${streak.n >= 2 ? ` • <span class="pill pill-red">Son ${streak.n} ödevi üst üste yapmadı</span>` : ""}
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">${Object.entries(bySub).map(([k, o]) => `<span class="pill ${o.late.length ? "pill-red" : (o.done === o.total ? "pill-green" : "pill-amber")}" title="${escapeHtml(o.late.join(", "))}">${escapeHtml(k)} ${o.done}/${o.total}</span>`).join("")}</div>
        ${lateAll ? `<div style="font-size:0.8rem; margin-top:6px;">Geciken: ${Object.entries(bySub).filter(([, o]) => o.late.length).map(([k, o]) => `<b>${escapeHtml(k)}</b> – ${escapeHtml(o.late.join(", "))}`).join(" • ")}</div>` : ""}
        <div style="margin-top:8px;">${hwReportCardHtml(stu)}</div>
      </div>`;
    }
