    // =========================================================
    // 🗂️ PANO: FOTOĞRAFLI ÖDEV KONTROLÜ & ÖĞRETMENE SORULANLAR (Kanban + işaretleme)
    // =========================================================
    const kb = { kind: "hw", q: "", subj: "", cls: "", sel: "", tool: "red", strokes: [], zoom: 1, img: null };
    const KB_HELP_PRESETS = ["Çözümü fotoğrafta işaretledim, adımları takip et.", "Konu anlatımını tekrar izle, sonra benzer 5 soru çöz.", "İşlem hatası var; kırmızıyla işaretlediğim yere bak.", "Yarın derste birlikte bakalım."];
    const KB_HW_PRESETS = ["Harika gayret, hatalı soruları telafi olarak tekrar çöz.", "Çok özenli, tebrikler!", ...HW_NOTE_PRESETS];
    function kbInit(name) { return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toLocaleUpperCase("tr-TR"); }
    function kbHue(name) { let h = 0; for (const c of String(name || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
    function kbAv(s) { return `<span class="kb-av" style="--h:${kbHue(s?.name)}">${escapeHtml(kbInit(s?.name || s?.username))}</span>`; }
    function kbAgo(iso) { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return ""; const day = d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" }), now = new Date().toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" }); const t = d.toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }); return day === now ? `Bugün ${t}` : fmtDateTimeTr(iso); }
    async function kbTPhotoUrl(p) { if (!p) return ""; if (p.startsWith("data:")) return p; return getMistakePhotoUrl({ photoPath: p }); }

    function kbHwItems() {
      const out = { pend: [], fix: [], ok: [] };
      const lim = todayStr(-21);
      myCheckableHws().forEach(h => hwAudience(h).forEach(s => {
        if (!(saFull() || canTeachIn(h.subject, s.branch))) return;
        const r = hwStatusRow(h, s.username); if (!r) return;
        const it = { key: h.id + "|" + s.username, h, s, r };
        if (r.photo_path && !r.teacher_status) out.pend.push(it);
        else if ((r.teacher_status === "partial" || r.teacher_status === "missing") && String(r.checked_at || "").slice(0, 10) >= lim) out.fix.push(it);
        else if (r.teacher_status === "complete" && (r.photo_path || r.teacher_photo_path) && String(r.checked_at || "").slice(0, 10) >= lim) out.ok.push(it);
      }));
      const by = k => (a, b) => String(b.r[k] || "").localeCompare(String(a.r[k] || ""));
      out.pend.sort(by("done_at")); out.fix.sort(by("checked_at")); out.ok.sort(by("checked_at"));
      return out;
    }
    function kbHelpItems() {
      const mine = new Map(state.students.map(s => [s.username, s]));
      const out = { pend: [], fix: [], ok: [] };
      (state.helpRequests || []).filter(h => mine.has(h.student_username)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).forEach(h => {
        const it = { key: h.id, h, s: mine.get(h.student_username) };
        (h.status === "open" ? out.pend : h.status === "answered" ? out.fix : out.ok).push(it);
      });
      out.ok = out.ok.slice(0, 20);
      return out;
    }
    function kbFilter(list) {
      const q = trLow(kb.q);
      return list.filter(it => (!kb.cls || it.s?.branch === kb.cls) && (!kb.subj || it.h.subject === kb.subj)
        && (!q || trLow(`${it.s?.name} ${it.h.subject} ${it.h.title || ""} ${it.h.topic || ""} ${it.h.note || ""}`).includes(q)));
    }
    function kbItems() { const all = kb.kind === "hw" ? kbHwItems() : kbHelpItems(); return { all, f: { pend: kbFilter(all.pend), fix: kbFilter(all.fix), ok: kbFilter(all.ok) } }; }
    function kbFind(key) { const { all } = kbItems(); return [...all.pend, ...all.fix, ...all.ok].find(i => i.key === key) || null; }

    function kbOpen(kind = "hw", key = "") {
      kb.kind = kind; kb.sel = key; kb.q = ""; kb.cls = ""; kb.subj = "";
      document.getElementById("kbOv")?.remove();
      const ov = document.createElement("div"); ov.id = "kbOv"; ov.className = "kb-ov"; ov.setAttribute("role", "dialog");
      document.body.appendChild(ov); document.body.classList.add("kb-open");
      if (kind === "help" && usingCloudData()) loadExtrasFromCloud().then(() => kbRender(true));
      kbRender();
    }
    function kbClose() { document.getElementById("kbOv")?.remove(); document.body.classList.remove("kb-open"); try { renderHwHub(mySubjectsList().length > 0); renderTeacherHelp(); if (konuVisible()) renderKonuCheck(); } catch (_) {} }
    document.addEventListener("keydown", e => { if (e.key === "Escape" && document.getElementById("kbOv") && !document.getElementById("hwDialog")) kbClose(); });

    function kbRender(keepSide = false) {
      const ov = document.getElementById("kbOv"); if (!ov) return;
      const isHw = kb.kind === "hw";
      const { all, f } = kbItems();
      const pool = [...all.pend, ...all.fix, ...all.ok];
      if (!kb.sel || !pool.some(i => i.key === kb.sel)) { kb.sel = (f.pend[0] || f.fix[0] || f.ok[0])?.key || ""; keepSide = false; }
      const subs = Array.from(new Set(pool.map(i => i.h.subject).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr"));
      const brs = Array.from(new Set(pool.map(i => i.s?.branch).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      const cols = isHw ? [["pend", "Bekleyen foto", "k-blue"], ["fix", "Telafi / tekrar", "k-orange"], ["ok", "Onaylandı", "k-green"]] : [["pend", "Yeni soru", "k-blue"], ["fix", "Cevaplandı", "k-green"], ["ok", "Kapandı", "k-gray"]];
      const total = all.pend.length + all.fix.length + all.ok.length;
      const head = `<header class="kb-head">
          <div class="kb-brand"><img src="img/emblem-128.webp" alt="" width="44" height="44" /><div><b>${isHw ? "Ödev Takip Panosu" : "Öğretmene Sorulanlar"}</b><small>${escapeHtml(currentUser?.name || "")} • ${total} kayıt</small></div></div>
          <div class="kb-switch"><button type="button" class="${isHw ? "on" : ""}" onclick="kbOpen('hw')">${si("goster")} Fotoğraflı ödev</button><button type="button" class="${!isHw ? "on" : ""}" onclick="kbOpen('help')">${si("mesaj")} Öğrenci soruları</button></div>
          <button type="button" class="kb-x" onclick="kbClose()" aria-label="Kapat">✕</button>
        </header>
        <div class="kb-filters">
          <label class="kb-search">${si("ara")}<input id="kbQ" placeholder="Öğrenci, ders ya da konu ara" value="${escapeHtml(kb.q)}" oninput="kb.q=this.value; kbRenderCols()" /></label>
          <select onchange="kb.subj=this.value; kbRenderCols()"><option value="">Ders: tümü</option>${subs.map(s => `<option ${s === kb.subj ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}</select>
          <select onchange="kb.cls=this.value; kbRenderCols()"><option value="">Sınıf: tümü</option>${brs.map(s => `<option ${s === kb.cls ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}</select>
          <span class="kb-live">${authState.active ? `<i></i> Canlı` : "Yerel mod"}</span>
        </div>`;
      if (!keepSide || !ov.querySelector(".kb-body")) {
        ov.innerHTML = `<div class="kb-shell">${head}<div class="kb-body"><div class="kb-board" id="kbBoard"></div><aside class="kb-side" id="kbSide"></aside></div></div>`;
        kbRenderCols(); kbRenderSide();
      } else { ov.querySelector(".kb-head").outerHTML; kbRenderCols(); }
      ov.dataset.cols = JSON.stringify(cols);
    }
    function kbRenderCols() {
      const ov = document.getElementById("kbOv"), board = document.getElementById("kbBoard"); if (!board) return;
      const isHw = kb.kind === "hw";
      const cols = isHw ? [["pend", "Bekleyen foto", "k-blue"], ["fix", "Telafi / tekrar", "k-orange"], ["ok", "Onaylandı", "k-green"]] : [["pend", "Yeni soru", "k-blue"], ["fix", "Cevaplandı", "k-green"], ["ok", "Kapandı", "k-gray"]];
      const { f } = kbItems();
      const card = it => {
        const h = it.h, s = it.s, r = it.r;
        let meta, thumb = "", badge = "", time;
        if (isHw) {
          meta = `${escapeHtml(h.subject)} • ${escapeHtml(kcClean ? kcClean(h.title) : h.title)}`;
          thumb = r.photo_path ? `<img class="kb-thumb" alt="" data-hw-photo="${escapeHtml(r.photo_path)}" src="${BLANK_GIF}" />` : "";
          time = kbAgo(r.teacher_status ? r.checked_at : r.done_at);
          badge = !r.teacher_status ? `<span class="kb-badge b-wait">${si("bekliyor")} Bekliyor</span>` : (r.teacher_status === "complete" ? `<span class="kb-badge b-ok">${si("onay")} Onaylandı</span>` : `<span class="kb-badge b-fix">${si(r.teacher_status === "missing" ? "red" : "dikkat")} ${TSTAT[r.teacher_status].label}</span>`);
          const sc = hwScoreText(r);
          meta += `<div class="kb-sub">${r.photo_path ? `${si("goster")} Fotoğraf yüklendi` : "Fotoğraf yok"}${sc ? " • " + sc : ""}${r.teacher_note ? `<br>“${escapeHtml(r.teacher_note)}”` : ""}</div>`;
        } else {
          meta = `${escapeHtml(h.subject)}${h.topic ? " • " + escapeHtml(h.topic) : ""}<div class="kb-sub">${escapeHtml(String(h.note || "").slice(0, 90))}${h.answer_text ? `<br>↳ “${escapeHtml(String(h.answer_text).slice(0, 70))}”` : ""}</div>`;
          thumb = appThumbHtml(h.photo_path, h.photo_data, "", "kb-thumb");
          time = kbAgo(h.answered_at || h.created_at);
          badge = h.status === "open" ? `<span class="kb-badge b-wait">${si("bekliyor")} Cevap bekliyor</span>` : (h.status === "answered" ? `<span class="kb-badge b-ok">${si("onay")} Cevaplandı</span>` : `<span class="kb-badge">Kapandı</span>`);
        }
        return `<button type="button" class="kb-card ${it.key === kb.sel ? "on" : ""}" onclick="kbSelect('${escapeHtml(it.key)}')">
          <div class="kb-card-h">${kbAv(s)}<b>${escapeHtml(s?.name || "")}</b><small>${escapeHtml(s?.branch || "")}</small></div>
          <div class="kb-meta">${meta}</div>${thumb}
          <div class="kb-card-f"><span>${si("takvim")} ${escapeHtml(time || "")}</span>${badge}</div></button>`;
      };
      board.innerHTML = cols.map(([k, t, c]) => `<section class="kb-col ${c}"><div class="kb-col-h"><b>${t}</b><em>${f[k].length}</em></div>
        <div class="kb-col-b">${f[k].length ? f[k].map(card).join("") : `<div class="kb-empty">${k === "pend" ? (isHw ? "Bekleyen fotoğraf yok 👏" : "Yeni soru yok 👏") : "Kayıt yok"}</div>`}</div></section>`).join("");
      hydrateHwThumbs(board); hydratePathThumbs(board);
    }
    function kbSelect(key) {
      kb.sel = key; kb.strokes = []; kb.zoom = 1;
      document.querySelectorAll("#kbBoard .kb-card").forEach(c => c.classList.toggle("on", c.getAttribute("onclick").includes(`'${key}'`)));
      kbRenderSide();
      if (window.innerWidth <= 900) document.getElementById("kbSide")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    async function kbRenderSide() {
      const side = document.getElementById("kbSide"); if (!side) return;
      const it = kb.sel ? kbFind(kb.sel) : null;
      kb.strokes = []; kb.img = null;
      if (!it) { side.innerHTML = `<div class="kb-side-empty"><img src="img/owl-motivasyon.webp?v=5" alt="" width="90" /><b>Bir kart seçin</b><small>Fotoğrafı büyütüp üzerine işaretleyebilir, not yazıp öğrenciye gönderebilirsiniz.</small></div>`; return; }
      const isHw = kb.kind === "hw", h = it.h, s = it.s, r = it.r;
      const title = isHw ? `${escapeHtml(s.name)} • ${escapeHtml(h.title)}` : `${escapeHtml(s.name)} • ${escapeHtml(h.subject)}${h.topic ? " – " + escapeHtml(h.topic) : ""}`;
      const photoKind = isHw ? (r.photo_path ? "hw" : "") : (h.photo_path || h.photo_data ? "help" : "");
      const presets = isHw ? KB_HW_PRESETS : KB_HELP_PRESETS;
      const curNote = isHw ? (r.teacher_note || "") : (h.answer_text || "");
      const acts = isHw
        ? `<button type="button" class="kb-btn ok" onclick="kbHwAct('complete')">${si("onay")} Onayla</button><button type="button" class="kb-btn fix" onclick="kbHwAct('makeup')">${si("yenile")} Telafi iste</button><button type="button" class="kb-btn ghost" onclick="kbHwAct('note')">${si("mesaj")} Not kaydet</button>`
        : (h.status !== "closed" ? `<button type="button" class="kb-btn ghost" onclick="kbHelpClose()">${si("onay")} Kapat</button>` : "");
      side.innerHTML = `
        <div class="kb-side-h"><div><b>${isHw ? "Ödev inceleme" : "Soru inceleme"}</b><small>${title}</small></div><div class="kb-acts">${acts}</div></div>
        ${isHw ? `<div class="kb-info">${escapeHtml(h.subject)} • ${escapeHtml(bookOf(h)?.title || "")}${h.due_date ? " • son gün " + ddmm(h.due_date) : ""}${hwScoreText(r) ? " • " + hwScoreText(r) : ""}${r.done ? " • öğrenci “yaptım” dedi" : ""}${r.parent_checked ? " • veli onayladı" : ""}</div>`
          : `<div class="kb-info kb-q">“${escapeHtml(h.note || "(yalnızca fotoğraf)")}”<small>${escapeHtml(fmtDateTimeTr(h.created_at))}</small></div>`}
        ${photoKind ? `<div class="kb-tools" role="toolbar" aria-label="İşaretleme araçları">
            ${[["red", "✏️", "Kırmızı kalem"], ["green", "✔", "Yeşil kalem"], ["hl", "🖍", "Fosforlu"], ["text", "T", "Yazı ekle"], ["move", "✋", "Kaydır"]].map(([k, ic, t]) => `<button type="button" class="kb-tool t-${k} ${kb.tool === k ? "on" : ""}" title="${t}" onclick="kbTool('${k}')">${ic}</button>`).join("")}
            <span class="kb-sep"></span>
            <button type="button" class="kb-tool" title="Geri al" onclick="kb.strokes.pop(); kbDraw()">↶</button>
            <button type="button" class="kb-tool" title="Temizle" onclick="kb.strokes=[]; kbDraw()">⌫</button>
            <button type="button" class="kb-tool" title="Yakınlaştır" onclick="kbZoom()">🔍<small id="kbZl">1×</small></button>
          </div>
          <div class="kb-stage" id="kbStage"><div class="kb-loading">Fotoğraf yükleniyor…</div><canvas id="kbCanvas"></canvas></div>
          ${isHw && r.teacher_photo_path ? `<small class="kb-hint">${si("onay")} Daha önce işaretlenmiş fotoğraf öğrenciye gönderildi. Yeniden işaretlerseniz güncellenir.</small>` : ""}
          ${!isHw && (h.answer_photo_path || h.answer_photo_data) ? `<div class="kb-prev">${appThumbHtml(h.answer_photo_path, h.answer_photo_data, "Gönderilen cevap", "kb-thumb")}<small>Gönderilen cevap fotoğrafı</small></div>` : ""}`
          : `<div class="kb-nophoto">${si("goster", "si-lg")} ${isHw ? "Bu ödeve fotoğraf eklenmemiş." : "Bu soruda fotoğraf yok."}</div>`}
        <label class="kb-lbl" for="kbNote">${isHw ? "Öğrenciye not" : "Cevabınız"} <small>(öğrenci uygulamada görür${isHw ? "; Eksik/Yapmadı veliye Telegram'dan gider" : ", bağlıysa Telegram'dan bildirim alır"})</small></label>
        <textarea id="kbNote" rows="3" maxlength="${isHw ? 200 : 1500}" placeholder="${isHw ? "Örn: Harika gayret, hatalı 2 soruyu telafi olarak tekrar çöz" : "Kısa açıklama ya da ipucu…"}">${escapeHtml(curNote)}</textarea>
        <div class="kb-presets">${presets.map(p => `<button type="button" onclick="document.getElementById('kbNote').value=this.textContent">${escapeHtml(p)}</button>`).join("")}</div>
        <div class="kb-big">${isHw
          ? `<button type="button" class="kb-btn ok big" onclick="kbHwAct('complete')">${si("onay")} Ödevi onayla &amp; bildir</button><button type="button" class="kb-btn warn big" onclick="kbHwAct('makeup')">${si("yenile")} Telafi talebi gönder</button>`
          : `<button type="button" class="kb-btn ok big" onclick="kbHelpAnswer()">${si("paylas")} ${h.status === "open" ? "Cevapla &amp; bildir" : "Cevabı güncelle"}</button>`}</div>`;
      if (photoKind) {
        const url = isHw ? await getHwPhotoUrl(r.photo_path) : (h.photo_data || await getMistakePhotoUrl({ photoPath: h.photo_path }));
        if (kb.sel !== it.key) return;
        if (!url) { const st = document.getElementById("kbStage"); if (st) st.innerHTML = `<div class="kb-loading">Fotoğraf açılamadı.</div>`; return; }
        kbLoadImage(url);
      }
      hydratePathThumbs(side);
    }
    function kbTool(t) { kb.tool = t; document.querySelectorAll("#kbSide .kb-tool[class*='t-']").forEach(b => b.classList.toggle("on", b.classList.contains("t-" + t))); const c = document.getElementById("kbCanvas"); if (c) c.style.touchAction = t === "move" ? "auto" : "none"; }
    function kbZoom() { kb.zoom = kb.zoom >= 2.5 ? 1 : kb.zoom + 0.75; const z = document.getElementById("kbZl"); if (z) z.textContent = (kb.zoom % 1 ? kb.zoom.toFixed(2).replace(/0$/, "") : kb.zoom) + "×"; kbSize(); }
    function kbLoadImage(url) {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => { kb.img = img; kb.tainted = false; document.querySelector("#kbStage .kb-loading")?.remove(); kbSize(); kbBind(); };
      img.onerror = () => { if (img.crossOrigin) { const i2 = new Image(); i2.onload = () => { kb.img = i2; kb.tainted = true; document.querySelector("#kbStage .kb-loading")?.remove(); kbSize(); kbBind(); }; i2.src = url; } };
      img.src = url;
    }
    function kbSize() {
      const st = document.getElementById("kbStage"), c = document.getElementById("kbCanvas"); if (!st || !c || !kb.img) return;
      const w = Math.max(200, (st.clientWidth - 2) * kb.zoom), h = w * kb.img.naturalHeight / kb.img.naturalWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = w * dpr; c.height = h * dpr; c.style.width = w + "px"; c.style.height = h + "px";
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); c._w = w; c._h = h;
      kbDraw();
    }
    function kbStroke(ctx, s, w, h) {
      ctx.save();
      if (s.t === "text") { ctx.fillStyle = "#dc2626"; ctx.font = `700 ${Math.round(w * 0.04)}px "Segoe Print","Comic Sans MS",cursive`; ctx.fillText(s.text, s.p[0] * w, s.p[1] * h); ctx.restore(); return; }
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (s.t === "hl") { ctx.globalAlpha = 0.35; ctx.strokeStyle = "#facc15"; ctx.lineWidth = w * 0.03; }
      else { ctx.strokeStyle = s.t === "green" ? "#16a34a" : "#dc2626"; ctx.lineWidth = Math.max(2, w * 0.006); }
      ctx.beginPath(); s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * w + 0.5, s.pts[0][1] * h + 0.5);
      ctx.stroke(); ctx.restore();
    }
    function kbDraw() {
      const c = document.getElementById("kbCanvas"); if (!c || !kb.img) return;
      const ctx = c.getContext("2d"); ctx.clearRect(0, 0, c._w, c._h); ctx.drawImage(kb.img, 0, 0, c._w, c._h);
      kb.strokes.forEach(s => kbStroke(ctx, s, c._w, c._h));
    }
    function kbBind() {
      const c = document.getElementById("kbCanvas"); if (!c || c._bound) return; c._bound = true;
      c.style.touchAction = kb.tool === "move" ? "auto" : "none";
      const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
      let cur = null;
      c.addEventListener("pointerdown", async e => {
        if (kb.tool === "move") return;
        if (kb.tool === "text") { const p = pos(e); const t = await uiPrompt("Fotoğrafa yazılacak not:"); if (t) { kb.strokes.push({ t: "text", text: t.slice(0, 60), p }); kbDraw(); } return; }
        cur = { t: kb.tool, pts: [pos(e)] }; kb.strokes.push(cur); c.setPointerCapture(e.pointerId); kbDraw();
      });
      c.addEventListener("pointermove", e => { if (!cur) return; cur.pts.push(pos(e)); kbDraw(); });
      const end = () => { cur = null; };
      c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
      window.addEventListener("resize", () => { if (document.getElementById("kbCanvas") === c) kbSize(); });
    }
    async function kbExport() {
      if (!kb.img || !kb.strokes.length) return null;
      if (kb.tainted) { showNotice("Fotoğraf güvenlik nedeniyle işaretli olarak kaydedilemedi; not gönderildi."); return null; }
      const sc = Math.min(1, 1600 / Math.max(kb.img.naturalWidth, kb.img.naturalHeight));
      const w = Math.round(kb.img.naturalWidth * sc), h = Math.round(kb.img.naturalHeight * sc);
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d"); ctx.drawImage(kb.img, 0, 0, w, h); kb.strokes.forEach(s => kbStroke(ctx, s, w, h));
      try { return await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("boş")), "image/jpeg", 0.85)); }
      catch (_) { showNotice("İşaretli fotoğraf oluşturulamadı; yalnızca not gönderildi."); return null; }
    }
    function kbNext(prevKey) {
      const { f } = kbItems();
      const list = f.pend; const n = list.find(i => i.key !== prevKey);
      kb.sel = n ? n.key : prevKey;
      kbRenderCols(); kbRenderSide();
    }

    async function kbHwAct(mode) {
      const it = kbFind(kb.sel); if (!it) return;
      const { h, s } = it;
      const note = (document.getElementById("kbNote")?.value || "").trim();
      const btns = document.querySelectorAll("#kbSide .kb-btn"); btns.forEach(b => b.disabled = true);
      try {
        const blob = await kbExport();
        if (mode === "complete") await setHomeworkCheck(h.id, [s.username], "complete", note);
        else if (mode === "makeup") await setHomeworkCheck(h.id, [s.username], "partial", note || "Telafi istendi");
        else await setHomeworkCheck(h.id, [s.username], null, note);
        if (blob) {
          const ph = await uploadAppPhoto(s.username, "odevkontrol", blob);
          const path = ph.path || ph.data;
          if (usingCloudData()) {
            const { error } = await supaClient.from("homework_status").update({ teacher_photo_path: path }).eq("homework_id", h.id).eq("student_username", s.username);
            if (error) throw new Error(error.message);
          }
          const st = hwStatusRow(h, s.username); if (st) st.teacher_photo_path = path;
          saveState();
        }
        if (mode === "makeup") await kbMakeup(h, s, note);
        showNotice(mode === "complete" ? `${s.name}: ödev onaylandı${blob ? ", işaretli fotoğraf gönderildi" : ""}.` : mode === "makeup" ? `${s.name}: telafi ödevi verildi (2 gün).` : `${s.name}: not kaydedildi.`);
        kbNext(it.key);
      } catch (err) { alert("Kaydedilemedi: " + (err.message || "")); }
      finally { btns.forEach(b => b.disabled = false); }
    }
    async function kbMakeup(h, s, note) {
      if (!canTeachSubject(h.subject)) return;
      const base = String(h.title).replace(/^Telafi:\s*/, "");
      const row = { id: newUuid(), book_id: h.book_id, subject: h.subject, title: `Telafi: ${base}`, unit: h.unit || "", track: h.track, branch: s.branch || "", student_username: s.username, due_date: todayStr(2), note: ("Telafi ödevi" + (note ? " • " + note : "")).slice(0, 300), assignment_id: null, created_by: currentUser.username || "" };
      if (usingCloudData()) { const { error } = await supaClient.from("book_homeworks").insert(row); if (error) throw new Error(error.message); }
      state.bookHomeworks = [{ ...row, created_at: new Date().toISOString() }, ...(state.bookHomeworks || [])];
      saveState();
    }
    async function kbHelpAnswer() {
      const it = kbFind(kb.sel); if (!it) return;
      const h = it.h;
      const text = (document.getElementById("kbNote")?.value || "").trim();
      const blob = await kbExport();
      if (!text && !blob) return alert("Lütfen bir açıklama yazın ya da fotoğrafın üzerine işaretleyin.");
      const btns = document.querySelectorAll("#kbSide .kb-btn"); btns.forEach(b => b.disabled = true);
      try {
        let photo = { path: h.answer_photo_path || null, data: null };
        if (blob) photo = await uploadAppPhoto(h.student_username, "cevap", blob);
        const patch = { status: "answered", answer_text: text, answer_photo_path: photo.path, answered_by: currentUser.name || currentUser.username, answered_at: new Date().toISOString() };
        if (usingCloudData()) { const { error } = await supaClient.from("help_requests").update(patch).eq("id", h.id); if (error) throw new Error(error.message); }
        Object.assign(h, patch, photo.data ? { answer_photo_data: photo.data } : {});
        saveState();
        showNotice(`${it.s?.name || "Öğrenci"}: cevap gönderildi; Telegram'a bağlıysa bildirim aldı.`);
        kbNext(it.key);
      } catch (err) { alert("Cevap gönderilemedi: " + (err.message || "")); }
      finally { btns.forEach(b => b.disabled = false); }
    }
    async function kbHelpClose() { const it = kbFind(kb.sel); if (!it) return; await closeHelpRequest(it.h.id); kbNext(it.key); }

    async function kbHydrateTP(root) {
      for (const img of (root || document).querySelectorAll("img[data-tp]")) {
        if (img.dataset.done) continue; img.dataset.done = "1";
        const u = await kbTPhotoUrl(img.dataset.tp); if (u) img.src = u;
      }
    }
    function kbTPhotoHtml(st) { return st?.teacher_photo_path ? `<div class="kb-tp"><img alt="Öğretmenin işaretlediği fotoğraf" data-tp="${escapeHtml(st.teacher_photo_path)}" src="${BLANK_GIF}" onclick="openImageLightbox(this.src, 'Öğretmenin işaretlediği fotoğraf')" /><small>${si("duzenle")} Öğretmenin işaretlediği fotoğraf — büyütmek için dokun</small></div>` : ""; }

    // =========================================================
    // ♿ ORTAK MODAL: uiAlert / uiConfirm / uiPrompt (erişilebilir, asenkron)
    // =========================================================
    const _uiFocusable = 'button:not([disabled]),[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    function uiTrapFocus(root, onEsc) {
      const prev = document.activeElement;
      const key = e => {
        if (e.key === "Escape" && onEsc) { e.preventDefault(); e.stopPropagation(); onEsc(); return; }
        if (e.key !== "Tab") return;
        const f = [...root.querySelectorAll(_uiFocusable)].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      root.addEventListener("keydown", key);
      return () => { root.removeEventListener("keydown", key); try { prev?.focus?.({ preventScroll: true }); } catch (_) {} };
    }
    function uiModal({ title, msg, kind = "info", ok = "Tamam", cancel = null, input = null, danger = false }) {
      return new Promise(resolve => {
        const ov = document.createElement("div");
        ov.className = "ui-modal-ov";
        const id = "uim" + Date.now();
        ov.innerHTML = `<div class="ui-modal ui-${kind}" role="${cancel ? "alertdialog" : "dialog"}" aria-modal="true" aria-labelledby="${id}t" aria-describedby="${id}m" tabindex="-1">
          <div class="ui-modal-h"><span class="ui-modal-ic">${si(kind === "error" ? "uyari" : (kind === "ask" ? "bilgi" : "onay"), "si-lg")}</span><b id="${id}t">${escapeHtml(title)}</b></div>
          <div class="ui-modal-m" id="${id}m">${escapeHtml(String(msg ?? "")).replace(/\n/g, "<br>")}</div>
          ${input !== null ? `<input class="ui-modal-in" type="text" value="${escapeHtml(input)}" aria-label="${escapeHtml(title)}" />` : ""}
          <div class="ui-modal-f">${cancel ? `<button type="button" class="ui-no">${escapeHtml(cancel)}</button>` : ""}<button type="button" class="${danger ? "danger" : "primary"} ui-yes">${escapeHtml(ok)}</button></div>
        </div>`;
        document.body.appendChild(ov);
        const box = ov.querySelector(".ui-modal"), inp = ov.querySelector(".ui-modal-in");
        let release;
        const done = v => { release?.(); ov.remove(); resolve(v); };
        const yes = () => done(input !== null ? inp.value : true);
        const no = () => done(input !== null ? null : false);
        release = uiTrapFocus(box, cancel ? no : yes);
        ov.querySelector(".ui-yes").onclick = yes;
        ov.querySelector(".ui-no")?.addEventListener("click", no);
        ov.addEventListener("click", e => { if (e.target === ov) (cancel ? no : yes)(); });
        if (inp) inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); yes(); } });
        setTimeout(() => (inp ? (inp.focus(), inp.select()) : ov.querySelector(cancel && danger ? ".ui-no" : ".ui-yes").focus()), 20);
      });
    }
    function uiConfirm(msg, opts = {}) {
      const danger = opts.danger ?? /sil|kald[ıi]r|kal[ıi]c[ıi]|geri al[ıi]namaz|iptal|reddet|ç[ıi]k[ıi]l|temizle/i.test(String(msg));
      return uiModal({ title: opts.title || (danger ? "Emin misiniz?" : "Onay"), msg, kind: "ask", ok: opts.ok || (danger ? "Evet, devam et" : "Onayla"), cancel: "Vazgeç", danger });
    }
    function uiPrompt(msg, def = "") { return uiModal({ title: "Bilgi girin", msg, kind: "ask", ok: "Tamam", cancel: "Vazgeç", input: String(def ?? "") }); }
    function uiAlert(msg, kind) {
      const t = String(msg ?? "");
      const k = kind || (/hata|başarısız|yapılamadı|kaydedilemedi|yüklenemedi|gönderilemedi|silinemedi|okunamadı|eşleşmiyor|yetki|geçersiz|olamaz|bulunamadı|doldu|lütfen/i.test(t) ? "error" : "info");
      return uiModal({ title: k === "error" ? "Dikkat" : "Bilgi", msg: t, kind: k });
    }
    window.alert = msg => { try { if (document.body) { uiAlert(msg); return; } } catch (_) {} };
    // Sekme çubukları: role=tablist + yön tuşlarıyla gezinme
    function uiEnhanceTablists() {
      document.querySelectorAll("#teacherSectionTabs, #studentSectionTabs, .parent-tabs, .bcx-segs, .kb-switch, .dg-tabs").forEach(nav => {
        if (nav.dataset.a11y) return; nav.dataset.a11y = "1"; nav.setAttribute("role", "tablist");
        nav.addEventListener("keydown", e => {
          if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
          const tabs = [...nav.querySelectorAll("button")].filter(b => b.offsetParent !== null);
          const i = tabs.indexOf(document.activeElement); if (i < 0) return;
          e.preventDefault();
          const n = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          tabs[n].focus();
        });
      });
      document.querySelectorAll("#teacherSectionTabs button, #studentSectionTabs button").forEach(b => { b.setAttribute("role", "tab"); b.setAttribute("aria-selected", b.classList.contains("active") ? "true" : "false"); });
    }

    //@@demo
    function demoLogin(r) {
      if (r === "student") { switchLoginTab("student"); stuUsername.value = "101"; stuPassword.value = "123"; loginStudent(); }
      else if (r === "parent") { switchLoginTab("parent"); parStudentNo.value = "101"; parPassword.value = "123"; loginParent(); }
      else { switchLoginTab("teacher"); tchUsername.value = r === "admin" ? "yakup" : "ayse"; tchPassword.value = r === "admin" ? "1q2w3e" : "123"; loginTeacher(); }
    }
    async function demoReset() {
      if (!(await uiConfirm("Bu tarayıcıdaki demo değişiklikleri silinip örnek veriler geri yüklensin mi?", { danger: true }))) return;
      try { Object.keys(localStorage).filter(k => k.startsWith("lgs_yks")).forEach(k => localStorage.removeItem(k)); } catch (_) {}
      location.reload();
    }
    //@@end
    // =========================================================
    // v87 • HATA KAYDI • AKTİF ÖZELLİKLER • DÖNEM SONU RAPORU • HIZLI ARAMA (tüm roller)
    // =========================================================
    const APP_BUILD = { version: 96, date: "2026-12-24", minified: true };
    const errLog = { sent: 0, seen: new Set(), local: [] };
    try { errLog.local = JSON.parse(localStorage.getItem("ykp_err_log") || "[]"); } catch (_) { errLog.local = []; }
    function reportClientError(message, source, stack) {
      try {
        const msg = String(message || "Bilinmeyen hata").slice(0, 900);
        if (/ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:/i.test(msg + " " + (source || ""))) return;
        const key = msg + "|" + String(source || "").slice(0, 120);
        if (errLog.seen.has(key) || errLog.sent >= 15) return;
        errLog.seen.add(key); errLog.sent++;
        const row = {
          message: msg, source: String(source || "").slice(0, 450), stack: String(stack || "").slice(0, 3800),
          url: (location.pathname + location.hash).slice(0, 450), user_agent: navigator.userAgent.slice(0, 280),
          username: currentUser?.username ? String(currentUser.username).slice(0, 60) : null, role: currentUser?.role || null,
          app_version: "v" + APP_BUILD.version
        };
        errLog.local.unshift({ ...row, created_at: new Date().toISOString() });
        errLog.local = errLog.local.slice(0, 30);
        try { localStorage.setItem("ykp_err_log", JSON.stringify(errLog.local)); } catch (_) {}
        if (typeof supaClient !== "undefined" && supaClient) supaClient.from("client_errors").insert(row).then(() => {}, () => {});
      } catch (_) {}
    }
    window.addEventListener("error", e => reportClientError(e.message, (e.filename || "") + ":" + (e.lineno || 0) + ":" + (e.colno || 0), e.error?.stack));
    window.addEventListener("unhandledrejection", e => { const r = e.reason; reportClientError("İşlenmemiş hata: " + (r?.message || r), "promise", r?.stack); });

    async function renderClientErrors() {
      const box = document.getElementById("clientErrorsBox");
      if (!box) return;
      let rows = [], cloud = false, err = null;
      if (usingCloudData() && currentUser?.superAdmin) {
        const { data, error } = await supaClient.from("client_errors").select("created_at,username,role,app_version,message,source,url").order("created_at", { ascending: false }).limit(25);
        if (error) err = error.message; else { rows = data || []; cloud = true; }
      }
      if (!cloud) rows = errLog.local;
      const last24 = rows.filter(r => Date.now() - new Date(r.created_at).getTime() < 864e5).length;
      box.innerHTML = `
        <div class="ls-kpis"><span class="pill ${last24 ? "pill-amber" : "pill-green"}">Son 24 saat: ${last24} hata</span><span class="pill">${cloud ? "Tüm kullanıcılar (bulut)" : "Bu cihaz"}</span>${err ? `<span class="pill pill-amber" title="${escapeHtml(err)}">Bulut tablosu okunamadı</span>` : ""}</div>
        ${rows.length ? `<div class="table-wrap"><table class="ls-table"><thead><tr><th>Zaman</th><th>Kullanıcı</th><th>Hata</th><th>Ekran</th></tr></thead><tbody>${rows.slice(0, 25).map(r => `<tr><td style="white-space:nowrap;">${escapeHtml(fmtDateTimeTr(r.created_at))}</td><td>${escapeHtml(r.username || "—")}<br><small style="color:var(--muted);">${escapeHtml(r.role || "")} ${escapeHtml(r.app_version || "")}</small></td><td><b>${escapeHtml(r.message)}</b><br><small style="color:var(--muted);">${escapeHtml(r.source || "")}</small></td><td><small>${escapeHtml(r.url || "")}</small></td></tr>`).join("")}</tbody></table></div>` : `<div style="color:var(--muted);">Kayıtlı hata yok 👏</div>`}
        <div class="row-actions"><button type="button" class="chip-btn" onclick="renderClientErrors()">${si("yenile")} Yenile</button>${!cloud && errLog.local.length ? `<button type="button" class="chip-btn" onclick="errLog.local=[]; try{localStorage.removeItem('ykp_err_log')}catch(_){}; renderClientErrors()">${si("sil")} Bu cihazın kaydını temizle</button>` : ""}</div>`;
    }

    // ---------- Aktif özellikler ----------
    function featureList() {
      const fn = n => typeof window[n] === "function";
      const push = "PushManager" in window && "serviceWorker" in navigator;
      const perm = typeof Notification !== "undefined" ? Notification.permission : "unsupported";
      return [
        { g: "Güvenlik & sağlamlık", ic: "sy-saglik", t: "Uygulama hata kaydı", d: "Ekranlarda oluşan hatalar otomatik kaydedilir; Süper Admin listede görür.", ok: fn("reportClientError"), info: usingCloudData() ? "Bulut kaydı açık" : "Bu cihazda kayıt", go: "openErrorsPanel()" },
        { g: "Güvenlik & sağlamlık", ic: "sy-otomatik", t: "Otomatik test (GitHub)", d: "Her yüklemede uygulama açılışı, giriş ekranı ve temel işlevler GitHub'da otomatik denenir.", ok: true, info: "Her yüklemede çalışır", go: "window.open('https://github.com/yakupgurpinar/ykp-takip/actions','_blank','noopener')" },
        { g: "Güvenlik & sağlamlık", ic: "nv-yedek", t: "Haftalık otomatik yedek", d: "Her pazar 03:00'te tüm veriler yedeklenir; son 8 yedek saklanır, geri yükleme provası yapılabilir.", ok: fn("downloadBackup"), info: "Pazar 03:00", go: "switchSectionTab('admin')" },
        { g: "Güvenlik & sağlamlık", ic: "sy-sifrem", t: "Sızdırılmış şifre koruması", d: "Yeni şifre belirlenirken bilinen sızıntı listesinde (HaveIBeenPwned) aranır; sızmış şifre kabul edilmez. Şifrenin kendisi dışarı gönderilmez.", ok: fn("pwLeakBlock"), info: "Uygulama içi kontrol" },
        { g: "Güvenlik & sağlamlık", ic: "sy-okul", t: "Çok kurum altyapısı", d: "Her okul / kurs merkezinin verisi veritabanı düzeyinde ayrıdır; kullanıcı yalnızca kendi kurumunu görür. Kurum koduyla giriş: ?okul=kod", ok: fn("renderSchoolsPanel"), info: currentSchoolSlug() ? "Kurum: " + currentSchoolSlug() : "Varsayılan kurum", go: isPlatformAdmin() ? "openSchoolsPanel()" : "" },
        { g: "Kullanıcı deneyimi", ic: "nv-profil", t: "Yeni görünüm (rol ve branş temaları)", d: "Öğrenci, veli ve yönetici için ayrı; öğretmenler için branşa göre (Matematik, Fen, Türkçe, Sosyal, İngilizce, Rehberlik) tema. Profil menüsü › Görünüm.", ok: fn("applyRoleSkin"), info: skinLabel(), go: "openSkinPicker()" },
        { g: "Performans", ic: "nv-performans", t: "Küçültülmüş kod", d: "Uygulama kodu sıkıştırılarak yayınlanır; açılış daha hızlıdır.", ok: APP_BUILD.minified, info: "v" + APP_BUILD.version },
        { g: "Performans", ic: "si-cevrimdisi", t: "Çevrimdışı çalışma", d: "Uygulama telefona kurulabilir; internet yokken de açılır.", ok: "serviceWorker" in navigator, info: navigator.serviceWorker?.controller ? "Etkin" : "Sayfa yenilenince etkinleşir" },
        { g: "Kullanıcı deneyimi", ic: "sy-bildirim", t: "Telefon bildirimleri", d: "Ödev kontrolü, soru cevabı ve hatırlatmalar telefona bildirim olarak gelir.", ok: push && fn("enablePush"), info: perm === "granted" ? "Bu cihazda izin verildi" : (perm === "denied" ? "Bu cihazda engelli" : "Bu cihazda izin bekleniyor") },
        { g: "Kullanıcı deneyimi", ic: "nv-bugun", t: "Öğrenci: Bugün Ne Yapmalıyım?", d: "Hedefe kalan soru, ödevler, plan ve tekrar bekleyen yanlışlar tek kartta.", ok: fn("renderStudentTodayFocusStrip") },
        { g: "Kullanıcı deneyimi", ic: "nv-veli", t: "Veli haftalık özeti", d: "Veli ekranında haftalık çalışma, ödev ve deneme özeti.", ok: fn("renderParentWeeklySummary") },
        { g: "Kullanıcı deneyimi", ic: "si-ara", t: "Hızlı arama (Ctrl+K)", d: "Öğretmen: öğrenci, ödev ve bölüm; öğrenci/veli: kendi bölümleri. Üst çubuktaki büyüteçle de açılır.", ok: fn("openQuickSearch"), go: "openQuickSearch()" },
        { g: "Öğretmen verimliliği", ic: "nv-toplu", t: "Toplu ödev kontrolü ve şablonlar", d: "Birden çok ödeve aynı anda durum verme; \"her hafta tekrarla\" şablonları.", ok: fn("bulkHomeworkCheck") },
        { g: "Öğretmen verimliliği", ic: "nv-hedef", t: "Zayıf konudan ödev önerisi", d: "Sınıfın ve her öğrencinin zayıf konularından tek tıkla ödev.", ok: fn("openIndividualHw") && fn("computeTopicWeakness") },
        { g: "Öğretmen verimliliği", ic: "nv-rapor", t: "Dönem sonu raporu", d: "Öğrenci detayında yazdırılabilir / PDF dönem raporu.", ok: fn("openTermReport") },
        { g: "İletişim", ic: "nv-iletisim", t: "Grup sohbetleri", d: "Sınıf, mentör ve özel gruplar; öğrenci ve veli aynı grupta; duyuru modu.", ok: fn("renderGroupsPane"), go: "switchSectionTab('comm'); state.commTab='grp'; renderCommAll()" },
        { g: "İletişim", ic: "sy-ogr-takip", t: "Son görülme", d: "Öğrenci ve velinin son giriş zamanı mentöre ve yöneticiye görünür.", ok: fn("presenceTick") },
        { g: "Görünüm", ic: "owl-motivasyon", t: "Baykuş temalı ikonlar", d: "Tüm menü, kart ve buton simgeleri uygulamanın baykuş figürüyle.", ok: true, info: "Yeni set" },
        { g: "Görünüm", ic: "si-baglanti", t: "Adres çubuğuyla gezinme", d: "Geri/ileri tuşları ekranlar arasında çalışır, ekran yer imine eklenebilir.", ok: fn("routeHash") }
      ];
    }
    function renderFeatureStatus() {
      const box = document.getElementById("featureStatusBox");
      if (!box) return;
      const list = featureList();
      const on = list.filter(f => f.ok === true).length;
      const groups = [...new Set(list.map(f => f.g))];
      const ico = n => `img/${n}.webp?v=5`;
      box.innerHTML = `
        <div class="fs-head"><div class="fs-ring" style="--p:${Math.round(on / list.length * 100)}"><b>${on}/${list.length}</b></div><div><b>Sistemde aktif özellikler</b><div style="font-size:0.84rem; color:var(--muted);">Sürüm v${APP_BUILD.version} • ${escapeHtml(formatTurkishLongDate(APP_BUILD.date))}. Yeşil: çalışıyor ve kontrol edildi; sarı: elle yapılacak adım.</div></div></div>
        ${groups.map(g => `<div class="fs-g">${escapeHtml(g)}</div><div class="fs-grid">${list.filter(f => f.g === g).map(f => `
          <div class="fs-card ${f.ok === true ? "fs-on" : (f.ok === null ? "fs-man" : "fs-off")}">
            <img src="${ico(f.ic)}" alt="" width="44" height="44" />
            <div class="fs-txt"><b>${escapeHtml(f.t)}</b><small>${escapeHtml(f.d)}</small>
              <div class="fs-foot"><span class="pill ${f.ok === true ? "pill-green" : (f.ok === null ? "pill-amber" : "pill-red")}">${f.ok === true ? "✔ Aktif" : (f.ok === null ? "Elle yapılacak" : "Kapalı")}</span>${f.info ? `<small>${escapeHtml(f.info)}</small>` : ""}${f.go ? `<button type="button" class="link-btn" onclick="${f.go}">Aç →</button>` : ""}</div></div>
          </div>`).join("")}</div>`).join("")}`;
    }
    function openErrorsPanel() {
      const p = document.getElementById("clientErrorsPanel");
      if (p && !p.classList.contains("hidden")) { p.open = true; p.scrollIntoView({ behavior: "smooth", block: "start" }); renderClientErrors(); return; }
      hwDialog("🐞 Uygulama hata kaydı", `<div id="clientErrorsBox"></div>`); renderClientErrors();
    }

    // ---------- Hızlı arama: öğrenci ve veli de kullanabilsin ----------
    function roleTabsForSearch() {
      const seen = new Set(), out = [];
      document.querySelectorAll('[onclick*="switchSectionTab("], [onclick*="switchParentTab("]').forEach(b => {
        if (b.closest(".hw-dlg-ov, #qsList, .hidden, [hidden]")) return;
        if (typeof b.checkVisibility === "function" && !b.checkVisibility() && !b.closest("nav,aside,.drawer,.side-nav")) return;
        const m = (b.getAttribute("onclick") || "").match(/(switchSectionTab|switchParentTab)\('([^']+)'/);
        const label = (b.innerText || b.textContent || "").replace(/\s+/g, " ").trim();
        if (!m || !label || label.length > 60 || seen.has(m[2])) return;
        seen.add(m[2]); out.push({ fn: m[1], key: m[2], label, img: b.querySelector("img")?.getAttribute("src") || "" });
      });
      return out;
    }
    const _qsOpenOrig = typeof openQuickSearch === "function" ? openQuickSearch : null;
    openQuickSearch = function () {
      if (!currentUser) return;
      if (currentUser.role === "teacher" && _qsOpenOrig) return _qsOpenOrig();
      hwDialog("🔍 Hızlı arama", `<input id="qsInput" placeholder="Bölüm adı yazın: ödev, deneme, rapor…" autocomplete="off" oninput="renderQuickSearch()" onkeydown="if(event.key==='Enter'){document.querySelector('#qsList .qs-item')?.click();}" style="width:100%;" /><div id="qsList" class="qs-list"></div>`);
      renderQuickSearch();
      setTimeout(() => document.getElementById("qsInput")?.focus(), 30);
    };
    window.openQuickSearch = openQuickSearch;
    const _qsRenderOrig = typeof renderQuickSearch === "function" ? renderQuickSearch : null;
    renderQuickSearch = function () {
      const box = document.getElementById("qsList"); if (!box) return;
      const q = lowerU(document.getElementById("qsInput")?.value || "").trim();
      if (currentUser?.role === "teacher" && _qsRenderOrig) {
        _qsRenderOrig();
        if (q.length >= 2) {
          const hws = (state.bookHomeworks || []).filter(h => lowerU(`${h.title || ""} ${h.subject || ""} ${h.branch || ""}`).includes(q)).slice(0, 6);
          if (hws.length) box.insertAdjacentHTML("afterbegin", `<div class="qs-h">Ödevler</div>` + hws.map(h => `<button type="button" class="qs-item" onclick="closeHwDialog(); switchSectionTab('homework')">${si("odev-tamam", "si-lg")}<span><b>${escapeHtml(h.title || "Ödev")}</b><small>${escapeHtml([h.subject, h.branch, h.due_date ? "son gün " + ddmm(h.due_date) : ""].filter(Boolean).join(" • "))}</small></span></button>`).join(""));
        }
        return;
      }
      const tabs = roleTabsForSearch().filter(t => !q || lowerU(t.label).includes(q));
      box.innerHTML = tabs.length ? `<div class="qs-h">Bölümler</div>` + tabs.map(t => `<button type="button" class="qs-item" onclick="closeHwDialog(); ${t.fn}('${escapeHtml(t.key)}')">${t.img ? `<img src="${escapeHtml(t.img)}" alt="" width="28" height="28" />` : ""}<span><b>${escapeHtml(t.label)}</b></span></button>`).join("") : emptyStateHtml("🔎", "Sonuç yok", "Farklı bir kelime deneyin.");
    };
    window.renderQuickSearch = renderQuickSearch;
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && currentUser && currentUser.role !== "teacher") { e.preventDefault(); openQuickSearch(); }
    });
    function ensureQuickSearchButton() {
      document.getElementById("qsHeadBtn")?.remove();
      document.getElementById("quickSearchBtn")?.classList.toggle("hidden", !currentUser);
      if (true) return;
      const host = document.querySelector("header .header-actions, header .top-actions, header");
      if (!host) return;
      const b = document.createElement("button");
      b.type = "button"; b.id = "qsHeadBtn"; b.className = "qs-head-btn"; b.title = "Hızlı arama (Ctrl+K)"; b.setAttribute("aria-label", "Hızlı arama");
      b.innerHTML = `<img src="img/si-ara.webp?v=5" alt="" width="22" height="22" />`;
      b.onclick = () => openQuickSearch();
      host.appendChild(b);
    }

    // ---------- Öğrenci detayında: zayıf konudan kişiye özel ödev ----------
    function detailWeakHwSuggestHtml(stu) {
      const weak = computeTopicWeakness(stu).slice(0, 3);
      if (!weak.length) return "";
      return `<div class="weak-hw-sug"><b>${si("yildiz")} Önerilen kişiye özel ödevler</b>
        <div class="weak-hw-row">${weak.map(w => `<button type="button" class="chip-btn" onclick="openIndividualHw('${escapeHtml(stu.id)}', {subject: decodeURIComponent('${encodeURIComponent(w.subject)}'), topic: decodeURIComponent('${encodeURIComponent(w.topic)}'), note: 'Zayıf konu tekrarı (${w.wrong} yanlış)'})"><b>${escapeHtml(w.subject)}</b> • ${escapeHtml(w.topic)} <small>(${w.wrong} yanlış)</small></button>`).join("")}</div></div>`;
    }

    // ---------- Dönem sonu raporu ----------
    function termRange(ref = todayStr(0)) {
      const y = Number(ref.slice(0, 4)), m = Number(ref.slice(5, 7));
      if (m >= 9) return { start: `${y}-09-01`, end: `${y + 1}-01-31`, label: `${y}-${y + 1} 1. dönem` };
      if (m <= 1) return { start: `${y - 1}-09-01`, end: `${y}-01-31`, label: `${y - 1}-${y} 1. dönem` };
      return { start: `${y}-02-01`, end: `${y}-06-30`, label: `${y - 1}-${y} 2. dönem` };
    }
    function buildTermReportHtml(stu) {
      const tr = termRange();
      const today = todayStr(0);
      const end = today < tr.end ? today : tr.end;
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const mine = x => x.studentId === stu.id || x.username === stu.username;
      const logs = (state.logs || []).filter(l => mine(l) && l.date >= tr.start && l.date <= end);
      const totals = logs.map(l => sumCounts(l.counts));
      const total = totals.reduce((a, b) => a + b, 0);
      const days = Math.max(1, daysBetween(tr.start, end) + 1);
      const activeDays = totals.filter(x => x > 0).length;
      const goalDays = totals.filter(x => x >= goal).length;
      const bySubject = {};
      logs.forEach(l => Object.entries(l.counts || {}).forEach(([k, v]) => { bySubject[k] = (bySubject[k] || 0) + (Number(v) || 0); }));
      const subjRows = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
      const maxS = Math.max(1, ...subjRows.map(r => r[1]));
      const exams = (state.exams || []).filter(e => mine(e) && e.date >= tr.start && e.date <= end).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const nets = exams.map(e => Number(e.net) || 0);
      const maxN = Math.max(1, ...nets);
      const firstN = nets[0], lastN = nets[nets.length - 1];
      const hws = (typeof myHomeworks === "function" ? myHomeworks(stu) : []).filter(h => (h.due_date || h.created_at || "").slice(0, 10) >= tr.start && (h.due_date || "").slice(0, 10) <= end);
      const hwDoneN = hws.filter(h => { const r = hwStatusRow(h, stu.username); return r?.teacher_status ? r.teacher_status === "complete" : hwDone(h, stu.username); }).length;
      const hwPct = hws.length ? Math.round(hwDoneN / hws.length * 100) : null;
      const weak = computeTopicWeakness(stu).slice(0, 5);
      const mr = stu.mistakeReviews || [];
      const mrDone = mr.filter(m => m.d1 && m.d7 && m.d21).length;
      const kpi = (v, l) => `<div class="report-kpi"><b>${v}</b><span>${l}</span></div>`;
      const strengths = [], focus = [];
      if (activeDays / days >= 0.6) strengths.push(`Dönem boyunca düzenli çalıştı (${activeDays} gün kayıt).`); else focus.push(`Kayıt girilen gün oranı %${Math.round(activeDays / days * 100)}; düzen oturtulmalı.`);
      if (nets.length >= 2 && lastN > firstN) strengths.push(`Deneme netleri dönem içinde ${firstN.toFixed(1)} → ${lastN.toFixed(1)} yükseldi.`);
      if (nets.length >= 2 && lastN < firstN) focus.push(`Deneme netleri ${firstN.toFixed(1)} → ${lastN.toFixed(1)} geriledi.`);
      if (hwPct !== null) (hwPct >= 80 ? strengths : focus).push(`Ödev tamamlama oranı %${hwPct} (${hwDoneN}/${hws.length}).`);
      if (weak[0]) focus.push(`Öncelikli konu: ${weak[0].subject} – ${weak[0].topic}.`);
      if (subjRows[0]) strengths.push(`En çok çalışılan ders: ${subjRows[0][0]} (${subjRows[0][1]} soru).`);
      return `
        <div class="report-head">
          <img src="img/emblem-128.webp" width="56" height="56" alt="" style="border-radius:14px;" />
          <div style="flex:1;"><h1>Dönem Sonu Raporu</h1>
            <div style="color:#475569;">${escapeHtml(stu.name)} • No: ${escapeHtml(stu.studentNo || "-")} • ${escapeHtml(stu.branch || "-")} • ${escapeHtml(track)}</div>
            <div style="color:#64748b; font-size:12px;">${escapeHtml(tr.label)}: ${escapeHtml(formatTurkishLongDate(tr.start))} – ${escapeHtml(formatTurkishLongDate(end))}</div></div>
          <div style="text-align:right; font-size:11px; color:#64748b;">Hazırlayan<br><b style="color:#0f172a;">${escapeHtml(currentUser?.name || "Yakup Gürpınar")}</b><br>${escapeHtml(nowTrTimestamp())}</div>
        </div>
        <div class="report-kpis">${kpi(total.toLocaleString("tr-TR"), "çözülen soru")}${kpi(activeDays, "kayıt girilen gün")}${kpi(goalDays, `hedef (${goal}) tutan gün`)}${kpi(exams.length, "deneme")}${kpi(hwPct === null ? "—" : "%" + hwPct, "ödev tamamlama")}${kpi(`${mrDone}/${mr.length}`, "yanlış tekrarı")}</div>
        <h2>Deneme gelişimi</h2>
        ${exams.length ? `<div class="tr-bars">${exams.map(e => `<div class="tr-bar" title="${escapeHtml(e.name || "")}"><i style="height:${Math.round((Number(e.net) || 0) / maxN * 100)}%"></i><b>${(Number(e.net) || 0).toFixed(1)}</b><small>${escapeHtml(String(e.date || "").slice(8))}.${escapeHtml(String(e.date || "").slice(5, 7))}</small></div>`).join("")}</div>` : `<p style="color:#64748b;">Bu dönem deneme kaydı yok.</p>`}
        <h2>Derslere göre çalışma</h2>
        ${subjRows.length ? subjRows.map(([k, v]) => `<div class="tr-srow"><span>${escapeHtml(k)}</span><div><i style="width:${Math.round(v / maxS * 100)}%"></i></div><b>${v}</b></div>`).join("") : `<p style="color:#64748b;">Bu dönem soru kaydı yok.</p>`}
        <h2>Öne çıkan konu eksikleri</h2>
        ${weak.length ? `<ol>${weak.map(w => `<li><b>${escapeHtml(w.subject)}</b> – ${escapeHtml(w.topic)} <span style="color:#64748b;">(${w.wrong} yanlış)</span></li>`).join("")}</ol>` : `<p style="color:#64748b;">Yanlış defterinde konu kaydı yok.</p>`}
        <div class="tr-two"><div><h2>Güçlü yönler</h2><ul>${(strengths.length ? strengths : ["Veri arttıkça burada güçlü yönler listelenir."]).map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul></div>
        <div><h2>Gelecek dönem odak</h2><ul>${(focus.length ? focus : ["Mevcut düzeni sürdürmek yeterli."]).map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul></div></div>
        <h2>Öğretmen görüşü</h2>
        <div class="tr-note" contenteditable="true" spellcheck="true">Buraya yazdırmadan önce kısa görüşünüzü yazabilirsiniz.</div>`;
    }
    function openTermReport(studentId) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay"; ov.className = "report-overlay";
      ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Dönem sonu raporu");
      ov.innerHTML = `<div class="report-toolbar"><button type="button" class="primary" onclick="printParentMeetingReport()">${si("yazdir")} Yazdır / PDF olarak kaydet</button><button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button></div><div class="report-page">${buildTermReportHtml(stu)}</div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
    }

    // ---------- Sızdırılmış şifre kontrolü (HaveIBeenPwned, k-anonimlik: şifre dışarı gönderilmez) ----------
    async function pwnedCount(pw) {
      try {
        if (!pw || !window.crypto?.subtle) return -1;
        const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
        const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch("https://api.pwnedpasswords.com/range/" + hex.slice(0, 5), { headers: { "Add-Padding": "true" }, signal: ctrl.signal });
        clearTimeout(tm);
        if (!res.ok) return -1;
        const suffix = hex.slice(5);
        for (const line of (await res.text()).split("\n")) {
          const [h, c] = line.trim().split(":");
          if (h === suffix) return Number(c) || 0;
        }
        return 0;
      } catch (_) { return -1; }
    }
    async function pwLeakBlock(pw) {
      const n = await pwnedCount(pw);
      if (n > 0) { alert(`Bu şifre daha önce veri sızıntılarında ${n.toLocaleString("tr-TR")} kez görülmüş; kolayca tahmin edilebilir.\n\nLütfen başka bir şifre seçin (harf, rakam ve kelime karışımı daha güvenlidir).`); return true; }
      return false;
    }
