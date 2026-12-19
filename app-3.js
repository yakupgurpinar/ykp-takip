    // =========================================================
    // 📗 KOLAY KİTAP KONTROLÜ (öğrenci × kitap•konu ızgarası)
    // =========================================================
    function saFull() { return Boolean(currentUser?.superAdmin) && state.adminMode !== "teacher"; }
    function setAdminMode(m) {
      state.adminMode = m; saveState();
      showNotice(m === "teacher" ? "👤 Öğretmen görünümü: yalnızca kendi dersleriniz ve sınıflarınız." : "🛡️ Yönetici görünümü: tüm dersler ve sınıflar.");
      try { syncProfileHeader(); } catch (_) {}
      try { renderTeacherHomework(); } catch (_) {}
      try { renderKonuCheck(); } catch (_) {}
    }
    function adminModeSeg() {
      if (!currentUser?.superAdmin) return "";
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
    function bcHwFor(stu, col) {
      const list = col.hws.filter(h => inAudience(stu, h));
      list.sort((a, b) => (b.student_username ? 1 : 0) - (a.student_username ? 1 : 0) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
      return list[0] || null;
    }
    function bcState_of(stu, h) { return h ? (hwStatusRow(h, stu.username)?.teacher_status || "assigned") : "none"; }

    function renderBookCheck(wrap) {
      const subs = kcSubjects();
      if (!subs.length) { wrap.innerHTML = adminModeSeg() + `<div class="info-box">Size atanmış bir ders yok.${currentUser?.superAdmin ? " Yönetici görünümüne geçerek tüm dersleri görebilirsiniz." : ""}</div>`; return; }
      if (!subs.includes(bcState.subject)) bcState.subject = subs.includes(kcState.subject) ? kcState.subject : (subs.find(x => (state.bookHomeworks || []).some(h => h.subject === x)) || subs.find(x => (state.books || []).some(b => b.subject === x)) || subs[0]);
      const subject = bcState.subject;
      const allStuds = bcStudents(subject);
      const brs = Array.from(new Set(allStuds.map(s => s.branch)));
      if (bcState.branch && !brs.includes(bcState.branch)) bcState.branch = "";
      const studs = allStuds.filter(s => !bcState.branch || s.branch === bcState.branch);
      const cols = bcColumns(subject, studs);
      const sum = { assigned: 0, complete: 0, partial: 0, missing: 0 };
      const grid = studs.map(s => cols.map(c => { const h = bcHwFor(s, c); const st = bcState_of(s, h); if (sum[st] !== undefined) sum[st]++; return { h, st }; }));
      window._bcLast = { studs, cols, grid, subject };
      const opt = (v, l, sel) => `<option value="${escapeHtml(v)}" ${v === sel ? "selected" : ""}>${escapeHtml(l)}</option>`;
      const toolbar = `<div class="bc-toolbar">
          <select onchange="bcState.subject=this.value; kcState.subject=this.value; bcState.branch=''; renderKonuCheck()">${subs.map(s => opt(s, s, subject)).join("")}</select>
          <div class="bc-chips"><span class="bc-lbl">Şube:</span><button type="button" class="bc-chip ${!bcState.branch ? "on" : ""}" onclick="bcState.branch=''; renderKonuCheck()">Tümü (${allStuds.length})</button>${brs.map(b => `<button type="button" class="bc-chip ${bcState.branch === b ? "on" : ""}" onclick="bcState.branch='${escapeHtml(b)}'; renderKonuCheck()">${escapeHtml(b)} (${allStuds.filter(s => s.branch === b).length})</button>`).join("")}</div>
          <div class="bc-chips"><span class="bc-lbl">Dönem:</span>${[["14", "Son 2 hafta"], ["30", "Son 1 ay"], ["all", "Tümü"]].map(([k, l]) => `<button type="button" class="bc-chip ${bcState.range === k ? "on" : ""}" onclick="bcState.range='${k}'; renderKonuCheck()">${l}</button>`).join("")}</div>
          <button type="button" class="primary bc-add" onclick="bcAddColumn()">➕ Ödev sütunu</button>
        </div>
        <div class="bc-sumrow">
          <span class="bc-sum bc-at">⏳ Atanan: <b>${sum.assigned}</b></span><span class="bc-sum bc-ok">✓ Yaptı: <b>${sum.complete}</b></span><span class="bc-sum bc-eks">E Eksik: <b>${sum.partial}</b></span><span class="bc-sum bc-yok">X Yok: <b>${sum.missing}</b></span>
          <button type="button" class="link-btn bc-undo" ${bcState.undo.length ? "" : "disabled"} onclick="bcUndo()">↩ Geri al (Ctrl+Z)</button>
        </div>`;
      if (!studs.length) { wrap.innerHTML = toolbar + emptyStateHtml("👥", "Bu derste öğrenciniz yok", "Ders/şube ataması Ayarlar › Branş Öğretmeni'nden yapılır."); return; }
      if (!cols.length) { wrap.innerHTML = toolbar + emptyStateHtml("📗", "Bu dönemde ödev yok", "➕ Ödev sütunu ile kitap ve konu seçip öğrencilere tek tıkla ödev verebilirsiniz.", `<button type="button" class="primary" onclick="bcAddColumn()">➕ Ödev sütunu ekle</button>`); return; }
      const bookTitle = id => (state.books || []).find(b => b.id === id)?.title || "Kitap";
      const head = `<tr><th class="bc-stu">Öğrenci / Şube</th>${cols.map((c, ci) => `<th class="bc-col" data-ci="${ci}">
          <div class="bc-ct" title="${escapeHtml(bookTitle(c.book_id) + " • " + c.title)}"><b>${escapeHtml(bookTitle(c.book_id))}</b> • ${escapeHtml(kcClean(c.title))}</div>
          <small class="bc-due">${c.pending ? "yeni sütun" : (c.due ? "son gün " + ddmm(c.due) : "")}</small>
          <div class="bc-cbtns"><button type="button" class="bc-give" onclick="bcGiveAll(${ci})" title="Ödevi olmayan tüm öğrencilere ver">Tümüne Ver</button><button type="button" class="bc-allok" onclick="bcColStatus(${ci}, 'complete')" title="Ödevi olan herkesi Yaptı yap">✓ Hepsi</button><button type="button" class="bc-clear" onclick="bcColStatus(${ci}, '')" title="Bu sütundaki işaretleri temizle (Atandı'ya döner)">Temizle</button></div>
        </th>`).join("")}</tr>`;
      const body = studs.map((s, ri) => `<tr><td class="bc-stu"><b>${escapeHtml(s.name || s.username)}</b><span class="bc-br">${escapeHtml(s.branch || "")}</span></td>${grid[ri].map(({ h, st }, ci) => {
          const [l, cls] = BC_LBL[st]; const row = h ? hwStatusRow(h, s.username) : null;
          return `<td class="bc-c" data-ci="${ci}"><button type="button" class="bc-cell ${cls}" onclick="bcCycle(${ri}, ${ci})" title="${h ? (h.student_username ? "Kişiye özel ödev" : "Sınıf ödevi") + (h.due_date ? " • son gün " + ddmm(h.due_date) : "") : "Tıkla: bu öğrenciye ödev ver"}">${l}${h?.student_username ? `<i class="bc-star">⭐</i>` : ""}${row?.photo_path ? `<i class="bc-ico">📷</i>` : ""}${h && st === "assigned" && hwDone(h, s.username) ? `<i class="bc-sdot" title="Öğrenci yaptım dedi"></i>` : ""}</button></td>`;
        }).join("")}</tr>`).join("");
      wrap.innerHTML = toolbar + `<div class="bc-scroll"><table class="bc-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>
        <div class="bc-legend"><b>Hücre tıklama döngüsü:</b> Boş → <span class="bc-t-at">Atandı</span> → <span class="bc-t-ok">✓ Yaptı</span> → <span class="bc-t-eks">E Eksik</span> → <span class="bc-t-yok">X Yok</span> → Boş (kişiye özel ödev iptal) • Sınıf ödevinde Yok → Atandı. <span class="muted">⭐ kişiye özel • 📷 fotoğraf var • <i class="bc-sdot" style="position:static; display:inline-block;"></i> öğrenci "yaptım" dedi</span></div>`;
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
    async function bcColStatus(ci, status) {
      const d = window._bcLast; const col = d?.cols[ci]; if (!col) return;
      const groups = {};
      d.studs.forEach(s => { const h = bcHwFor(s, col); if (!h) return; const st = bcState_of(s, h); if (status === "complete" ? st === "assigned" : st !== "assigned") (groups[h.id] = groups[h.id] || []).push(s.username); });
      const ids = Object.keys(groups);
      if (!ids.length) return showNotice(status === "complete" ? "İşaretlenecek (Atandı durumunda) öğrenci yok." : "Temizlenecek işaret yok.");
      if (status === "" && !confirm("Bu sütundaki ✓/Eksik/Yok işaretleri temizlensin mi? (Ödevler silinmez, Atandı'ya döner.)")) return;
      const undos = [];
      for (const hid of ids) undos.push(await bcSetStatus(hid, groups[hid], status));
      bcPushUndo(async () => { for (const u of undos) await u(); }, status ? "Hepsi yaptı" : "Temizle");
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && kcState.view !== "topic" && state.activeTeacherTab === "konu" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && bcState.undo.length) { e.preventDefault(); bcUndo(); }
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
              <span class="bk-sub">${escapeHtml(b.subject)}</span>
              <span class="bk-title"><b>${escapeHtml(b.title)}</b><small>${b.publisher ? escapeHtml(b.publisher) + " • " : ""}${b.student_username ? "👤 " : "👥 "}${escapeHtml(audienceLabel(b))}${b.total_units ? ` • ${b.total_units} ${escapeHtml(b.unit_label || "Test")}` : ""}</small></span>
              <span class="bk-prog" title="${used.size}/${units.length} ünite ödevlendirildi • ${hws.length} ödev"><i style="width:${pct}%"></i></span>
              <span class="bk-cnt">${hws.length} ödev</span>
            </summary>
            <div class="bk-body">
              <div class="bk-meta">${used.size}/${units.length} ünite ödevlendirildi • ${hws.length} ödev${b.created_by ? " • ekleyen: " + escapeHtml(teacherName(b.created_by)) : ""}</div>
              <div class="bk-units">${units.map(u => `<span class="pill ${used.has(u.name) ? "pill-green" : "bk-u"}">${escapeHtml(u.name)}</span>`).join("") || `<small class="muted">Ünite yok.</small>`}</div>
              <div class="row-actions">
                <button type="button" class="primary" onclick="bkGiveFrom('${id}')">📋 Bu kitaptan ödev ver</button>
                <button type="button" onclick="bkCheckFrom('${id}')">✅ Kontrol et</button>
                <button type="button" class="chip-btn" onclick="this.closest('.bk-body').querySelector('.bk-edit').classList.toggle('hidden')">✏️ Üniteleri düzenle</button>
                <button type="button" class="chip-btn bk-del" onclick="deleteBook('${id}')">🗑️ Kitabı sil</button>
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
      const studs = state.students.filter(s => inferStudentTrack(s) === track && (saFull() || canTeachIn(subj, s.branch))).sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      const brs = Array.from(new Set(studs.map(s => s.branch).filter(Boolean)));
      const mode = window._bkMode || "class";
      const sel = window._bkSel || new Set();
      return `<div class="bk-aud">
        <div class="kc-seg"><button type="button" class="${mode === "class" ? "on" : ""}" onclick="window._bkMode='class'; bkRefreshAud()">👥 Toplu (sınıfa)</button><button type="button" class="${mode === "person" ? "on" : ""}" onclick="window._bkMode='person'; bkRefreshAud()">👤 Kişisel (öğrenciye)</button></div>
        ${mode === "class" ? `<div class="bk-brs">${saFull() ? `<label class="bk-br"><input type="checkbox" value="" data-all="1" ${window._bkAll ? "checked" : ""} onchange="window._bkAll=this.checked"> Tüm ${trackShort(track)}</label>` : ""}${brs.map(b => `<label class="bk-br"><input type="checkbox" class="bkBrChk" value="${escapeHtml(b)}" ${brs.length === 1 ? "checked" : ""}> ${escapeHtml(b)}</label>`).join("") || `<small class="muted">Bu derste şubeniz yok.</small>`}</div><small class="muted">Seçtiğiniz her şube için kitap ayrı eklenir.</small>`
          : `<div class="ih-studs">${studs.map(s => `<button type="button" class="ih-stu ${sel.has(s.username) ? "on" : ""}" onclick="bkToggleStu('${escapeHtml(s.username)}')">${sel.has(s.username) ? "✓ " : ""}${escapeHtml(s.name)} <small>${escapeHtml(s.branch)}</small></button>`).join("") || `<small class="muted">Öğrenci yok.</small>`}</div><small class="muted">Seçtiğiniz her öğrenciye kişisel kitap olarak eklenir.</small>`}
      </div>`;
    }
    function bkRefreshAud() { const w = document.getElementById("bkAudWrap"); if (w) w.innerHTML = bkAudienceUI(document.getElementById("bkTrack")?.value || "LGS"); }
    function bkToggleStu(u) { window._bkSel = window._bkSel || new Set(); window._bkSel.has(u) ? window._bkSel.delete(u) : window._bkSel.add(u); bkRefreshAud(); }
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
    function todayStr(offsetDays = 0) {
      const now = new Date();
      const trNow = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
      trNow.setDate(trNow.getDate() + offsetDays);
      const y = trNow.getFullYear();
      const m = String(trNow.getMonth() + 1).padStart(2, "0");
      const d = String(trNow.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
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
      const [y, m, d] = isoStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return dt.toLocaleDateString("tr-TR", {
        timeZone: "UTC",
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long"
      });
    }

    async function updateExamDatesFromAdmin() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) return alert("Sınav tarihlerini yalnızca Süper Admin değiştirebilir.");
      const lgs = document.getElementById("cfgLgsExamDate")?.value || "";
      const yks = document.getElementById("cfgYksExamDate")?.value || "";
      const today = todayStr(0);
      if ((lgs && lgs < today) || (yks && yks < today)) {
        if (!confirm("Seçtiğiniz tarihlerden biri geçmişte kalıyor. Yine de kaydedilsin mi?")) return;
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
        const { data, error } = await supaClient.from("app_settings").select("key, value").in("key", ["exam_dates", "next_exams"]);
        if (error || !data) return;
        data.forEach(row => {
          const v = row.value || {};
          if (row.key === "exam_dates") {
            state.examDates = { LGS: v.LGS || "", YKS: v.YKS || "", updatedBy: v.updatedBy || "", updatedAt: v.updatedAt || "" };
          } else if (row.key === "next_exams") {
            state.nextExams = normalizeNextExams(v);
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

    // =========================================================
    // NET / PUAN HESAPLAMA
    // =========================================================
    function calcNet(correct, wrong, track = "LGS") {
      const c = Math.max(0, Number(correct) || 0);
      const w = Math.max(0, Number(wrong) || 0);
      const divisor = isYksFam(track) ? 4 : 3;
      return Number(Math.max(0, c - w / divisor).toFixed(2));
    }

    function calcEstimatedScoreFromNet(totalNet, track = "LGS", examType = "LGS", maxQuestionsOverride = null) {
      const net = Math.max(0, Number(totalNet) || 0);
      if (isYksFam(track)) {
        const maxQ = maxQuestionsOverride || (examType === "AYT" ? 80 : 120);
        const clamped = Math.min(maxQ, net);
        return Number(Math.min(500, Math.max(100, 150 + (clamped / maxQ) * 350)).toFixed(2));
      }
      const clampedNet = Math.min(90, net);
      return Number(Math.min(500, Math.max(100, 200 + (clampedNet / 90) * 300)).toFixed(2));
    }

    function buildExamPayload(student, examName, examDate, subjectMap, explicitScore = null, errorTag = "Genel Değerlendirme", topicNote = "", examType = null, fieldType = null) {
      const track = inferStudentTrack(student);
      const resolvedField = track === "YKS" ? (fieldType || inferStudentFieldType(student)) : "LGS";
      const resolvedExamType = isYksFam(track) ? (examType === "AYT" ? "AYT" : "TYT") : "LGS";
      const subDefs = getExamSubjectsForConfig(track, resolvedExamType, resolvedField);

      const details = {};
      let totalCorrect = 0;
      let totalWrong = 0;
      let totalNet = 0;
      let maxQuestionsSum = 0;

      subDefs.forEach(s => {
        maxQuestionsSum += s.max;
        const raw = subjectMap[s.key] || { correct: 0, wrong: 0 };
        const correct = Math.max(0, Math.min(s.max, parseInt(raw.correct, 10) || 0));
        const wrong = Math.max(0, Math.min(s.max, parseInt(raw.wrong, 10) || 0));
        const net = calcNet(correct, wrong, track);
        details[s.key] = { correct, wrong, net };
        totalCorrect += correct;
        totalWrong += wrong;
        totalNet = Number((totalNet + net).toFixed(2));
      });

      const score = explicitScore !== null && !Number.isNaN(Number(explicitScore))
        ? Number(Number(explicitScore).toFixed(3))
        : calcEstimatedScoreFromNet(totalNet, track, resolvedExamType, maxQuestionsSum);

      return {
        studentId: student.id,
        studentNo: String(student.studentNo),
        username: student.username,
        studentName: student.name,
        branch: student.branch,
        track,
        fieldType: resolvedField,
        examType: resolvedExamType,
        name: examName,
        date: examDate,
        errorTag: errorTag || "Genel Değerlendirme",
        topicNote: topicNote || "",
        subjects: details,
        correct: totalCorrect,
        wrong: totalWrong,
        net: totalNet,
        score
      };
    }

    function recomputeInstitutionRanks() {
      const groups = new Map();
      state.exams.forEach(ex => {
        const stu = state.students.find(s => s.id === ex.studentId || s.username === ex.username);
        const track = ex.track || inferStudentTrack(stu);
        ex.track = track;
        ex.fieldType = ex.fieldType || inferStudentFieldType(stu);
        ex.examType = ex.examType || (isYksFam(track) ? "TYT" : "LGS");
        const groupScope = ex.examType === "AYT" ? `${track}__AYT__${ex.fieldType}` : `${track}__${ex.examType}`;
        const key = `${groupScope}__${ex.name}__${ex.date}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(ex);
      });

      groups.forEach(list => {
        const sorted = [...list].sort((a, b) => b.net - a.net || b.score - a.score);
        const totalInInstitution = sorted.length;
        sorted.forEach((item, idx) => {
          item.institutionRank = `${idx + 1} / ${totalInInstitution}`;
          item.rankNum = idx + 1;
          item.totalParticipants = totalInInstitution;
        });
      });
    }

    // =========================================================
    // VARSAYILAN (ÖRNEK) VERİ & YEREL DEPOLAMA
    // =========================================================
    function defaultState() {
      const d0 = todayStr(0);
      const d1 = todayStr(-1);
      const d2 = todayStr(-2);
      const d3 = todayStr(-3);
      const d4 = todayStr(-4);
      const d5 = todayStr(-5);
      const d6 = todayStr(-6);
      const d10 = todayStr(-10);

      const s1 = {
        id: "s1", track: "LGS", fieldType: "LGS", studentNo: "101", username: "ahmet", password: "123",
        name: "Ahmet Yılmaz", branch: "8-A", mentorUsername: "yakup",
        specialNote: "Matematik ve paragraf düzenin çok iyi gidiyor. Bugünkü hedefini tamamlayarak sıralamadaki yerini koruyabilirsin.",
        actionTask: "Her gün 25 paragraf + deneme yanlışlarının çözümü",
        actionDueDate: todayStr(4),
        actionCompleted: false,
        actionCompletedAt: "",
        noteReadAt: "",
        studentFeedback: "",
        parentNoteToStudent: "Bugünkü emeğin için gurur duyuyoruz, yanındayız! 💙",
        parentNoteToStudentAt: d1,
        parentNoteToTeacher: "Evdeki çalışma düzeni gayet iyi, yeni nesil sorularda süre takibi yapıyor.",
        parentNoteToTeacherAt: d1,
        parentNotesHistory: [
          { id: "pn1", date: d1, target: "student", text: "Bugünkü emeğin için gurur duyuyoruz, yanındayız! 💙" },
          { id: "pn2", date: d1, target: "teacher", text: "Evdeki çalışma düzeni gayet iyi, yeni nesil sorularda süre takibi yapıyor." }
        ],
        targetGoalLabel: "Ankara Fen Lisesi",
        targetNet: 83,
        habitContract: "Her sabah 20 paragraf + 15 dk kitap",
        habitDays: [true, true, true, true, false, false, false],
        focusMinutesToday: 25,
        focusDate: d0,
        weeklyCheckin: { best: "Paragraf rutinini hiç aksatmadım", hard: "Matematik çarpanlar yeni nesil", updatedAt: d1 },
        mistakeReviews: [
          { id: "mr1", subject: "Matematik", reason: "Konu Eksikliği", topic: "Üslü İfadeler", wrongCount: 4, source: "Özdebir LGS-3", addedAt: d3, d1: true, d7: false, d21: false },
          { id: "mr1b", subject: "Matematik", reason: "Dikkat / İşlem Hatası", topic: "Üslü İfadeler", wrongCount: 2, source: "Ödev testi", addedAt: d1, d1: false, d7: false, d21: false },
          { id: "mr1c", subject: "Fen Bilimleri", reason: "Yorum / Yeni Nesil", topic: "Basınç", wrongCount: 3, source: "Özdebir LGS-3", addedAt: d3, d1: true, d7: false, d21: false },
          { id: "mr1d", subject: "Paragraf", reason: "Süre Yetmedi", topic: "Ana Düşünce", wrongCount: 2, source: "Günlük paragraf", addedAt: d2, d1: false, d7: false, d21: false },
          { id: "mr1e", subject: "Türkçe", reason: "Konu Eksikliği", topic: "Fiilde Çatı", wrongCount: 2, source: "Özdebir LGS-3", addedAt: d3, d1: true, d7: true, d21: true }
        ],
        weeklyPlan: { items: (() => {
          const m = weekMonday(0);
          return [
            [0, "Matematik", "Üslü İfadeler", 30], [0, "Paragraf", "Ana Düşünce", 25],
            [1, "Fen Bilimleri", "Basınç", 25], [2, "Matematik", "Kareköklü İfadeler", 30],
            [3, "Türkçe", "Fiilimsiler", 20], [4, "Matematik", "Üslü İfadeler", 20], [5, "Fen Bilimleri", "Basınç", 20]
          ].map(([i, subject, topic, target], k) => ({ id: "wpseed" + k, date: todayStrFrom(m, i), subject, topic, target, done: false, by: k % 2 ? "teacher" : "student" }));
        })() },
        coachingMeetings: [
          { id: "cm1", date: d3, action: "Günlük 25 paragraf + yanlış analizi rutini", followup: d0, baselineAvg: 92, currentAvg: 108 }
        ],
        noteUpdatedAt: d0, noteAuthor: "Yakup Gürpınar"
      };
      const s2 = {
        id: "s2", track: "LGS", fieldType: "LGS", studentNo: "102", username: "zeynep", password: "123",
        name: "Zeynep Kaya", branch: "8-A", mentorUsername: "yakup",
        specialNote: "Fen bilimleri netlerin gayet istikrarlı. Deneme sonrası yanlışlarını analiz etmeyi unutma.",
        actionTask: "Matematik yeni nesil 20 soru/gün",
        actionDueDate: todayStr(5),
        actionCompleted: false,
        actionCompletedAt: "",
        noteReadAt: "",
        studentFeedback: "",
        parentNoteToStudent: "", parentNoteToStudentAt: "",
        parentNoteToTeacher: "", parentNoteToTeacherAt: "",
        parentNotesHistory: [],
        targetGoalLabel: "Atatürk Anadolu Lisesi",
        targetNet: 78,
        habitContract: "Her gün 15 dk kitap okuma",
        habitDays: [true, true, false, false, false, false, false],
        focusMinutesToday: 0,
        weeklyCheckin: { best: "", hard: "", updatedAt: "" },
        mistakeReviews: [
          { id: "mr3", subject: "Matematik", reason: "Konu Eksikliği", topic: "Üslü İfadeler", wrongCount: 3, source: "Özdebir LGS-3", addedAt: d2, d1: true, d7: false, d21: false },
          { id: "mr3b", subject: "Fen Bilimleri", reason: "Konu Eksikliği", topic: "Basınç", wrongCount: 2, source: "Özdebir LGS-3", addedAt: d2, d1: false, d7: false, d21: false }
        ],
        coachingMeetings: [],
        noteUpdatedAt: d0, noteAuthor: "Yakup Gürpınar"
      };
      const s3 = {
        id: "s3", track: "LGS", fieldType: "LGS", studentNo: "103", username: "kerem", password: "123",
        name: "Kerem Demir", branch: "8-B", mentorUsername: "ayse",
        specialNote: "", actionTask: "", actionDueDate: "", actionCompleted: false, actionCompletedAt: "",
        noteReadAt: "", studentFeedback: "",
        parentNoteToStudent: "", parentNoteToStudentAt: "",
        parentNoteToTeacher: "", parentNoteToTeacherAt: "",
        parentNotesHistory: [],
        targetGoalLabel: "", targetNet: 0,
        habitContract: "Günlük düzenli tekrar", habitDays: [false, false, false, false, false, false, false],
        focusMinutesToday: 0,
        weeklyCheckin: { best: "", hard: "", updatedAt: "" }, mistakeReviews: [], coachingMeetings: [],
        noteUpdatedAt: "", noteAuthor: ""
      };
      const s4 = {
        id: "s4", track: "LGS", fieldType: "LGS", studentNo: "104", username: "elif", password: "123",
        name: "Elif Şahin", branch: "8-B", mentorUsername: "ayse",
        specialNote: "", actionTask: "", actionDueDate: "", actionCompleted: false, actionCompletedAt: "",
        noteReadAt: "", studentFeedback: "",
        parentNoteToStudent: "", parentNoteToStudentAt: "",
        parentNoteToTeacher: "", parentNoteToTeacherAt: "",
        parentNotesHistory: [],
        targetGoalLabel: "", targetNet: 0,
        habitContract: "Günlük düzenli tekrar", habitDays: [false, false, false, false, false, false, false],
        focusMinutesToday: 0,
        weeklyCheckin: { best: "", hard: "", updatedAt: "" }, mistakeReviews: [], coachingMeetings: [],
        noteUpdatedAt: "", noteAuthor: ""
      };
      const y1 = {
        id: "y1", track: "YKS", fieldType: "SAY", studentNo: "201", username: "mert", password: "123",
        name: "Mert Arslan", branch: "YKS-12A", mentorUsername: "yakup",
        specialNote: "TYT Matematik problem hızın yükseliyor. AYT Fizik ve Kimya tekrarlarını aksatma.",
        actionTask: "Her gün 30 paragraf + 40 AYT Matematik",
        actionDueDate: todayStr(5),
        actionCompleted: false,
        actionCompletedAt: "",
        noteReadAt: "",
        studentFeedback: "",
        parentNoteToStudent: "", parentNoteToStudentAt: "",
        parentNoteToTeacher: "", parentNoteToTeacherAt: "",
        parentNotesHistory: [],
        targetGoalLabel: "ODTÜ Bilgisayar Mühendisliği",
        targetNet: 105,
        habitContract: "Her sabah 30 paragraf + AYT formül tekrarı",
        habitDays: [true, true, true, false, false, false, false],
        focusMinutesToday: 50,
        focusDate: d0,
        weeklyCheckin: { best: "AYT Matematik türev tekrarını bitirdim", hard: "TYT Geometri süre yönetimi", updatedAt: d1 },
        mistakeReviews: [
          { id: "mr2", subject: "TYT Matematik", reason: "Süre Yetmedi", topic: "Hareket Problemleri", wrongCount: 3, source: "3D TYT-4", addedAt: d2, d1: true, d7: false, d21: false },
          { id: "mr2b", subject: "AYT Fizik", reason: "Konu Eksikliği", topic: "Vektörler", wrongCount: 2, source: "3D AYT-2", addedAt: d2, d1: false, d7: false, d21: false },
          { id: "mr2c", subject: "AYT Matematik", reason: "Konu Eksikliği", topic: "Logaritma", wrongCount: 3, source: "3D AYT-2", addedAt: d1, d1: false, d7: false, d21: false }
        ],
        coachingMeetings: [],
        noteUpdatedAt: d0, noteAuthor: "Yakup Gürpınar"
      };
      const y2 = {
        id: "y2", track: "YKS", fieldType: "EA", studentNo: "202", username: "selin", password: "123",
        name: "Selin Yıldız", branch: "YKS-Mezun", mentorUsername: "yakup",
        specialNote: "TYT net istikrarın çok iyi; AYT Matematik ve Edebiyat-Sosyal denemelerine ağırlık verelim.",
        actionTask: "Haftada 2 TYT Türkçe + 2 AYT EA denemesi",
        actionDueDate: todayStr(6),
        actionCompleted: false,
        actionCompletedAt: "",
        noteReadAt: "",
        studentFeedback: "",
        parentNoteToStudent: "", parentNoteToStudentAt: "",
        parentNoteToTeacher: "", parentNoteToTeacherAt: "",
        parentNotesHistory: [],
        targetGoalLabel: "Ankara Hukuk Fakültesi",
        targetNet: 108,
        habitContract: "Haftada 4 branş denemesi analizi",
        habitDays: [true, false, true, false, false, false, false],
        focusMinutesToday: 0,
        weeklyCheckin: { best: "", hard: "", updatedAt: "" },
        mistakeReviews: [],
        coachingMeetings: [],
        noteUpdatedAt: d0, noteAuthor: "Yakup Gürpınar"
      };

      const sampleLogs = [
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d6, bookTitle: "Çalıkuşu", bookPages: 20, counts: { Matematik: 30, "Fen Bilimleri": 25, "Türkçe": 20, Paragraf: 20, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d5, bookTitle: "Çalıkuşu", bookPages: 22, counts: { Matematik: 35, "Fen Bilimleri": 30, "Türkçe": 20, Paragraf: 25, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d4, bookTitle: "Çalıkuşu", bookPages: 18, counts: { Matematik: 25, "Fen Bilimleri": 25, "Türkçe": 15, Paragraf: 20, "İnkılap Tarihi": 10, "Din Kültürü": 5, "İngilizce": 10 } },
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d3, bookTitle: "Çalıkuşu", bookPages: 25, counts: { Matematik: 40, "Fen Bilimleri": 30, "Türkçe": 20, Paragraf: 25, "İnkılap Tarihi": 15, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d2, bookTitle: "Çalıkuşu", bookPages: 20, counts: { Matematik: 35, "Fen Bilimleri": 30, "Türkçe": 20, Paragraf: 20, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s1", track: "LGS", studentNo: "101", username: "ahmet", studentName: "Ahmet Yılmaz", branch: "8-A", date: d1, bookTitle: "Çalıkuşu", bookPages: 25, counts: { Matematik: 45, "Fen Bilimleri": 35, "Türkçe": 25, Paragraf: 30, "İnkılap Tarihi": 15, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s2", track: "LGS", studentNo: "102", username: "zeynep", studentName: "Zeynep Kaya", branch: "8-A", date: d3, bookTitle: "Kürk Mantolu Madonna", bookPages: 18, counts: { Matematik: 30, "Fen Bilimleri": 25, "Türkçe": 20, Paragraf: 20, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s2", track: "LGS", studentNo: "102", username: "zeynep", studentName: "Zeynep Kaya", branch: "8-A", date: d2, bookTitle: "Kürk Mantolu Madonna", bookPages: 20, counts: { Matematik: 30, "Fen Bilimleri": 30, "Türkçe": 20, Paragraf: 25, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s2", track: "LGS", studentNo: "102", username: "zeynep", studentName: "Zeynep Kaya", branch: "8-A", date: d1, bookTitle: "Kürk Mantolu Madonna", bookPages: 20, counts: { Matematik: 35, "Fen Bilimleri": 30, "Türkçe": 25, Paragraf: 25, "İnkılap Tarihi": 10, "Din Kültürü": 10, "İngilizce": 10 } },
        { studentId: "s3", track: "LGS", studentNo: "103", username: "kerem", studentName: "Kerem Demir", branch: "8-B", date: d3, bookTitle: "Sefiller", bookPages: 12, counts: { Matematik: 15, "Fen Bilimleri": 15, "Türkçe": 10, Paragraf: 10, "İnkılap Tarihi": 5, "Din Kültürü": 5, "İngilizce": 5 } },
        { studentId: "s4", track: "LGS", studentNo: "104", username: "elif", studentName: "Elif Şahin", branch: "8-B", date: d4, bookTitle: "Beyaz Zambaklar Ülkesinde", bookPages: 10, counts: { Matematik: 10, "Fen Bilimleri": 10, "Türkçe": 10, Paragraf: 10, "İnkılap Tarihi": 5, "Din Kültürü": 5, "İngilizce": 0 } },
        { studentId: "y1", track: "YKS", studentNo: "201", username: "mert", studentName: "Mert Arslan", branch: "YKS-12A", date: d3, bookTitle: "Suç ve Ceza", bookPages: 20, counts: { "TYT Türkçe": 25, Paragraf: 30, "TYT Matematik": 40, "TYT Fen": 25, "TYT Sosyal": 15, "AYT Matematik": 35, "AYT Fizik": 20, "AYT Kimya": 15, "AYT Biyoloji": 15, "AYT Edebiyat-Sosyal": 0 } },
        { studentId: "y1", track: "YKS", studentNo: "201", username: "mert", studentName: "Mert Arslan", branch: "YKS-12A", date: d2, bookTitle: "Suç ve Ceza", bookPages: 25, counts: { "TYT Türkçe": 20, Paragraf: 30, "TYT Matematik": 45, "TYT Fen": 30, "TYT Sosyal": 15, "AYT Matematik": 40, "AYT Fizik": 25, "AYT Kimya": 20, "AYT Biyoloji": 15, "AYT Edebiyat-Sosyal": 0 } },
        { studentId: "y1", track: "YKS", studentNo: "201", username: "mert", studentName: "Mert Arslan", branch: "YKS-12A", date: d1, bookTitle: "Suç ve Ceza", bookPages: 20, counts: { "TYT Türkçe": 30, Paragraf: 35, "TYT Matematik": 50, "TYT Fen": 25, "TYT Sosyal": 20, "AYT Matematik": 45, "AYT Fizik": 20, "AYT Kimya": 20, "AYT Biyoloji": 20, "AYT Edebiyat-Sosyal": 0 } },
        { studentId: "y2", track: "YKS", studentNo: "202", username: "selin", studentName: "Selin Yıldız", branch: "YKS-Mezun", date: d2, bookTitle: "Simyacı", bookPages: 30, counts: { "TYT Türkçe": 35, Paragraf: 35, "TYT Matematik": 45, "TYT Fen": 30, "TYT Sosyal": 20, "AYT Matematik": 45, "AYT Fizik": 20, "AYT Kimya": 25, "AYT Biyoloji": 20, "AYT Edebiyat-Sosyal": 0 } },
        { studentId: "y2", track: "YKS", studentNo: "202", username: "selin", studentName: "Selin Yıldız", branch: "YKS-Mezun", date: d1, bookTitle: "Simyacı", bookPages: 25, counts: { "TYT Türkçe": 30, Paragraf: 40, "TYT Matematik": 50, "TYT Fen": 35, "TYT Sosyal": 20, "AYT Matematik": 50, "AYT Fizik": 25, "AYT Kimya": 25, "AYT Biyoloji": 20, "AYT Edebiyat-Sosyal": 0 } }
      ];

      const e0 = {
        id: "e0",
        ...buildExamPayload(s1, "TÖDER LGS PROVA DENEMESİ", d10, {
          "Türkçe": { correct: 16, wrong: 3 },
          "İnkılap Tarihi": { correct: 8, wrong: 2 },
          "Din Kültürü": { correct: 9, wrong: 1 },
          "İngilizce": { correct: 8, wrong: 2 },
          "Matematik": { correct: 14, wrong: 3 },
          "Fen Bilimleri": { correct: 17, wrong: 2 }
        }, null, "Dikkat / İşlem Hatası", "Çarpanlar ve katlar işlem kontrolü", "LGS", "LGS")
      };
      const e1 = {
        id: "e1",
        ...buildExamPayload(s1, "ÖZDEBİR LGS GENEL DENEME SINAVI 1", d3, {
          "Türkçe": { correct: 17, wrong: 2 },
          "İnkılap Tarihi": { correct: 9, wrong: 1 },
          "Din Kültürü": { correct: 9, wrong: 0 },
          "İngilizce": { correct: 8, wrong: 1 },
          "Matematik": { correct: 16, wrong: 2 },
          "Fen Bilimleri": { correct: 18, wrong: 1 }
        }, null, "Genel Değerlendirme", "İstikrarlı yükseliş", "LGS", "LGS")
      };
      const e2 = {
        id: "e2",
        ...buildExamPayload(s2, "ÖZDEBİR LGS GENEL DENEME SINAVI 1", d3, {
          "Türkçe": { correct: 16, wrong: 3 },
          "İnkılap Tarihi": { correct: 8, wrong: 1 },
          "Din Kültürü": { correct: 9, wrong: 1 },
          "İngilizce": { correct: 8, wrong: 2 },
          "Matematik": { correct: 14, wrong: 3 },
          "Fen Bilimleri": { correct: 16, wrong: 2 }
        }, null, "Süre Yetmedi", "Son 5 soruda zaman sıkışıklığı", "LGS", "LGS")
      };
      const ye1 = {
        id: "ye1",
        ...buildExamPayload(y1, "3D TYT TÜRKİYE GENELİ 1", d3, {
          "TYT Türkçe": { correct: 32, wrong: 6 },
          "TYT Sosyal": { correct: 15, wrong: 4 },
          "TYT Matematik": { correct: 30, wrong: 5 },
          "TYT Fen": { correct: 16, wrong: 3 }
        }, null, "Süre Yetmedi", "TYT Matematik son 6 geometri sorusu", "TYT", "SAY")
      };
      const ye2 = {
        id: "ye2",
        ...buildExamPayload(y2, "3D TYT TÜRKİYE GENELİ 1", d3, {
          "TYT Türkçe": { correct: 35, wrong: 4 },
          "TYT Sosyal": { correct: 17, wrong: 2 },
          "TYT Matematik": { correct: 33, wrong: 4 },
          "TYT Fen": { correct: 18, wrong: 2 }
        }, null, "Genel Değerlendirme", "Güçlü TYT başlangıcı", "TYT", "EA")
      };

      // Varsayılan sınav tarihleri: bu yılın tarihi geçtiyse bir sonraki yıl
      const curYear = Number(todayStr(0).slice(0, 4)) || 2026;
      const nextExamDate = (mmdd) => {
        const d = `${curYear}-${mmdd}`;
        return d < todayStr(0) ? `${curYear + 1}-${mmdd}` : d;
      };
      return {
        theme: "light",
        dailyTarget: 80,
        yksDailyTarget: 150,
        examDates: {
          LGS: nextExamDate("06-06"),
          YKS: nextExamDate("06-20")
        },
        assignments: !DEFAULT_SUPABASE_URL ? [
          { id: "asg_demo1", title: "Üslü İfadeler Tarama-1", track: "LGS", branch: "", subject: "Matematik", topic: "Üslü İfadeler", question_count: 10, answer_key: "ABCDABCDAB", due_date: todayStr(2), active: true, created_by: "yakup", created_at: new Date().toISOString() },
          { id: "asg_demo2", title: "TYT Paragraf Hız Testi", track: "YKS", branch: "", subject: "Paragraf", topic: "Ana Düşünce", question_count: 12, answer_key: "ABCDEABCDEAB", due_date: todayStr(3), active: true, created_by: "yakup", created_at: new Date().toISOString() }
        ] : [],
        submissions: !DEFAULT_SUPABASE_URL ? [
          { id: "sub_demo1", assignment_id: "asg_demo1", student_username: "zeynep", answers: "ABCDABCDBB", correct: 9, wrong: 1, blank: 0, net: 8.67, submitted_at: new Date().toISOString() }
        ] : [],
        books: !DEFAULT_SUPABASE_URL ? [
          { id: "bk_demo1", title: "Fen Bilimleri Soru Bankası", publisher: "Örnek Yayınları", subject: "Fen Bilimleri", track: "LGS", branch: "", student_username: "", total_units: 48, unit_label: "Test", units: ["Mevsimler ve İklim", "DNA ve Genetik Kod", "Basınç", "Madde ve Endüstri", "Basit Makineler", "Enerji Dönüşümleri ve Çevre Bilimi", "Elektrik Yükleri ve Elektrik Enerjisi"].map(name => ({ name })), created_by: "ayse", created_at: new Date().toISOString() },
          { id: "bk_demo2", title: "Matematik Yeni Nesil", publisher: "Örnek Yayınları", subject: "Matematik", track: "LGS", branch: "8-A", student_username: "", total_units: 60, unit_label: "Test", units: ["Çarpanlar ve Katlar", "Üslü İfadeler", "Kareköklü İfadeler", "Veri Analizi", "Basit Olayların Olma Olasılığı", "Cebirsel İfadeler ve Özdeşlikler", "Doğrusal Denklemler", "Eşitsizlikler", "Üçgenler", "Eşlik ve Benzerlik", "Dönüşüm Geometrisi", "Geometrik Cisimler"].map(name => ({ name })), created_by: "yakup", created_at: new Date().toISOString() }
        ] : [],
        bookHomeworks: !DEFAULT_SUPABASE_URL ? [
          { id: "hw_demo0", book_id: "bk_demo1", subject: "Fen Bilimleri", title: "DNA ve Genetik Kod • Test 1–4", unit: "DNA ve Genetik Kod", track: "LGS", branch: "", student_username: "", due_date: todayStr(-4), note: "", assignment_id: null, created_by: "ayse", created_at: new Date(Date.now() - 6 * 864e5).toISOString() },
          { id: "hw_demo1", book_id: "bk_demo1", subject: "Fen Bilimleri", title: "Basınç • Test 5–8", unit: "Basınç", track: "LGS", branch: "", student_username: "", due_date: todayStr(-1), note: "Basınç testleri", assignment_id: null, created_by: "ayse", created_at: new Date().toISOString() },
          { id: "hw_demo2", book_id: "bk_demo1", subject: "Fen Bilimleri", title: "Madde ve Endüstri • Test 9–10", unit: "Madde ve Endüstri", track: "LGS", branch: "", student_username: "", due_date: todayStr(1), note: "", assignment_id: null, created_by: "ayse", created_at: new Date().toISOString() },
          { id: "hw_demo3", book_id: "bk_demo2", subject: "Matematik", title: "Üslü İfadeler • Test 12–15", unit: "Üslü İfadeler", track: "LGS", branch: "8-A", student_username: "", due_date: todayStr(1), note: "Üslü ifadeler", assignment_id: "asg_demo1", created_by: "yakup", created_at: new Date().toISOString() }
        ] : [],
        homeworkStatus: !DEFAULT_SUPABASE_URL ? [
          { homework_id: "hw_demo0", student_username: "zeynep", done: true, done_at: new Date().toISOString(), teacher_status: "complete", checked_by: "Ayşe Demir", checked_at: new Date().toISOString(), correct_n: 14, wrong_n: 2, blank_n: 0, parent_checked: true, parent_checked_at: new Date().toISOString() },
          { homework_id: "hw_demo0", student_username: "kerem", done: false, teacher_status: "missing", checked_by: "Ayşe Demir", checked_at: new Date().toISOString() },
          { homework_id: "hw_demo1", student_username: "zeynep", done: true, done_at: new Date().toISOString(), teacher_status: "complete", checked_by: "Ayşe Demir", checked_at: new Date().toISOString(), correct_n: 13, wrong_n: 3, blank_n: 0 },
          { homework_id: "hw_demo1", student_username: "kerem", done: true, done_at: new Date().toISOString(), correct_n: 10, wrong_n: 4, blank_n: 2 }
        ] : [],
        helpRequests: !DEFAULT_SUPABASE_URL ? [
          { id: "h_demo1", student_username: "zeynep", subject: "Fen Bilimleri", topic: "Basınç", note: "Sıvı basıncında kabın şekli neden önemli değil, anlamadım.", photo_path: null, status: "open", created_at: new Date().toISOString() },
          { id: "h_demo2", student_username: "ahmet", subject: "Matematik", topic: "Üslü İfadeler", note: "Negatif üslü ifadeyi kesre çevirirken işaret karışıyor.", photo_path: null, status: "answered", answer_text: "a⁻ⁿ = 1/aⁿ — üssün işareti değişir, tabanın işareti değişmez. Örnek: (−2)⁻² = 1/4.", answered_by: "Yakup Gürpınar", answered_at: new Date().toISOString(), created_at: new Date(Date.now() - 86400000).toISOString() }
        ] : [],
        nextExams: !DEFAULT_SUPABASE_URL ? {
          LGS: { enabled: true, name: "Özdebir LGS Deneme-4", date: todayStr(3), time: "10:00" },
          YKS: { enabled: true, name: "3D TYT Deneme-5", date: todayStr(4), time: "10:15" },
          updatedBy: "", updatedAt: ""
        } : { LGS: { enabled: false, name: "", date: "", time: "10:00" }, YKS: { enabled: false, name: "", date: "", time: "10:00" } },
        activeTrackFilter: "ALL",
        guidanceQuickFilter: "ALL",
        studentSearchQuery: "",
        activeExamTab: 1,
        activeTeacherTab: "guidance",
        activeStudentTab: "stu_entry",
        branches: ["8-A", "8-B", "YKS-12A", "YKS-Mezun"],
        students: [s1, s2, s3, s4, y1, y2],
        teachers: [
          { id: "t1", username: "yakup", password: "1q2w3e", name: "Yakup Gürpınar", superAdmin: true },
          { id: "t2", username: "ayse", password: "123", name: "Ayşe Demir", superAdmin: false, subjects: ["Fen Bilimleri"], teachBranches: ["8-A", "8-B"] }
        ],
        supabase: { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_KEY },
        telegram: { teacherChatId: "", history: [] },
        logs: sampleLogs,
        exams: [e0, e1, e2, ye1, ye2]
      };
    }

    function loadInitialState() {
      const base = defaultState();
      try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("lgs_yks_yakup_live_v7");
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.teachers)) {
          return base;
        }
        const mergedStudents = parsed.students.map(s => ({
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
          ...s,
          parentNotesHistory: Array.isArray(s.parentNotesHistory) ? s.parentNotesHistory : [],
          habitDays: Array.isArray(s.habitDays) && s.habitDays.length === 7
            ? s.habitDays.map(Boolean)
            : [false, false, false, false, false, false, false],
          mistakeReviews: Array.isArray(s.mistakeReviews)
            ? s.mistakeReviews.map(m => ({ reason: "Konu Eksikliği", wrongCount: 1, ...m }))
            : [],
          coachingMeetings: Array.isArray(s.coachingMeetings) ? s.coachingMeetings : [],
          track: inferStudentTrack(s),
          fieldType: inferStudentFieldType(s)
        }));
        const mergedBranches = Array.from(new Set([...base.branches, ...(parsed.branches || [])]));
        return {
          ...base,
          ...parsed,
          theme: parsed.theme || "light",
          examDates: {
            ...(parsed.examDates || {}),
            LGS: parsed.examDates?.LGS || base.examDates.LGS,
            YKS: parsed.examDates?.YKS || base.examDates.YKS
          },
          branches: mergedBranches,
          students: mergedStudents,
          yksDailyTarget: parsed.yksDailyTarget || 150,
          activeTrackFilter: parsed.activeTrackFilter || "ALL",
          guidanceQuickFilter: parsed.guidanceQuickFilter || "ALL",
          studentSearchQuery: parsed.studentSearchQuery || "",
          activeTeacherTab: parsed.activeTeacherTab || "guidance",
          activeStudentTab: parsed.activeStudentTab || "stu_entry",
          supabase: {
            url: parsed.supabase?.url || DEFAULT_SUPABASE_URL,
            anonKey: parsed.supabase?.anonKey || DEFAULT_SUPABASE_KEY
          }
        };
      } catch (_) {
        return base;
      }
    }

    let state = loadInitialState();
    recomputeInstitutionRanks();
    let currentUser = null;
    let supaClient = null;
    let realtimeChannel = null;
    let detailTargetStudentId = null;

    let focusPresetMinutes = 25;
    let focusRemainingSeconds = 25 * 60;
    let focusTimerInterval = null;

    // =========================================================
    // TEMA, FİLTRELER & SEKME YÖNETİMİ
    // =========================================================
    function applyThemeMode(themeName) {
      const isDark = themeName === "dark";
      document.body.classList.toggle("dark-theme", isDark);
      const btn = document.getElementById("themeToggleBtn");
      if (btn) btn.textContent = isDark ? "☀️ Açık Tema" : "🌙 Koyu Tema";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#0b1220" : "#1e3a8a");
    }

    function toggleThemeMode() {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyThemeMode(state.theme);
      saveState();
    }

    function saveState() {
      recomputeInstitutionRanks();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        updateLastSyncClock("Son Kayıt");
      } catch (err) {
        console.error("localStorage save error:", err);
        if (err && (err.name === "QuotaExceededError" || /quota/i.test(String(err.message || "")))) {
          showNotice("Tarayıcı hafızası doldu; son değişiklik kaydedilemedi. Bazı yanlış fotoğraflarını silin.");
        }
      }
    }

    function syncStudentSearch(q) {
      state.studentSearchQuery = String(q || "");
      ["guidanceSearchInput", "analyticsSearchInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el && el.value !== state.studentSearchQuery) el.value = state.studentSearchQuery;
      });
      renderDashboard();
    }

    function setGuidanceQuickFilter(filterKey) {
      state.guidanceQuickFilter = filterKey || "ALL";
      ["ALL", "MISSING", "RISK", "PENDING_TASK", "HAS_FEEDBACK"].forEach(k => {
        document.getElementById(`qFilter_${k}`)?.classList.toggle("active", k === state.guidanceQuickFilter);
      });
      saveState();
      renderDashboard();
    }

    function syncTrackFilter(trackVal) {
      state.activeTrackFilter = trackVal || "ALL";
      ["guidanceTrackFilter", "trackFilterSelect", "analyticsTrackSelect", "telegramTrackSelect"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = state.activeTrackFilter;
      });
      saveState();
      populateTeacherSelectors();
      renderDashboard();
    }

    function applyActiveSectionTabs() {
      const isTeacher = currentUser?.role === "teacher";
      const isStudent = currentUser?.role === "student";
      const isParent = currentUser?.role === "parent";

      document.getElementById("parentDashboardSection")?.classList.toggle("hidden", !isParent);
      document.getElementById("roleSectionTabsCard")?.classList.toggle("hidden", isParent);
      document.getElementById("appLayout")?.classList.toggle("hidden", isParent);
      document.getElementById("teacherSectionTabs")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("studentSectionTabs")?.classList.toggle("hidden", !isStudent);

      if (isParent) {
        document.getElementById("studentControls")?.classList.add("hidden");
        document.getElementById("studentCoachCard")?.classList.add("hidden");
        document.getElementById("teacherGuidanceCard")?.classList.add("hidden");
        document.getElementById("teacherEntryCard")?.classList.add("hidden");
        document.getElementById("teacherReportsWrapper")?.classList.add("hidden");
        document.getElementById("teacherAdminCard")?.classList.add("hidden");
        document.getElementById("analyticsChartCard")?.classList.add("hidden");
        document.getElementById("analyticsRankingCard")?.classList.add("hidden");
        document.getElementById("analyticsExamsCard")?.classList.add("hidden");
        document.getElementById("teacherHomeworkCard")?.classList.add("hidden");
        document.getElementById("studentHomeworkCard")?.classList.add("hidden");
        document.getElementById("commCard")?.classList.add("hidden");
        document.getElementById("attCard")?.classList.add("hidden");
        document.getElementById("konuCheckCard")?.classList.add("hidden");
        document.getElementById("dagilimCard")?.classList.add("hidden");
        return;
      }

      if (isTeacher) {
        const tTab = state.activeTeacherTab || "guidance";
        const tMap = {
          guidance: "secTab_guidance",
          homework: "secTab_homework",
          entry: "secTab_entry",
          reports: "secTab_reports",
          analytics: "secTab_analytics",
          admin: "secTab_admin",
          comm: "secTab_comm",
          att: "secTab_att",
          konu: "secTab_konu",
          dagilim: "secTab_dagilim"
        };
        Object.entries(tMap).forEach(([key, btnId]) => {
          document.getElementById(btnId)?.classList.toggle("active", key === tTab);
        });
        document.getElementById("moreTabBtn")?.classList.toggle("active", Boolean(document.getElementById(tMap[tTab])?.classList.contains("more-item")));

        document.getElementById("studentControls")?.classList.add("hidden");
        document.getElementById("studentCoachCard")?.classList.add("hidden");
        document.getElementById("teacherGuidanceCard")?.classList.toggle("hidden", tTab !== "guidance");
        document.getElementById("teacherEntryCard")?.classList.toggle("hidden", tTab !== "entry");
        document.getElementById("teacherHomeworkCard")?.classList.toggle("hidden", tTab !== "homework");
        document.getElementById("studentHomeworkCard")?.classList.add("hidden");
        document.getElementById("teacherReportsWrapper")?.classList.toggle("hidden", tTab !== "reports");
        document.getElementById("teacherAdminCard")?.classList.toggle("hidden", tTab !== "admin");
        document.getElementById("commCard")?.classList.toggle("hidden", tTab !== "comm");
        document.getElementById("attCard")?.classList.toggle("hidden", tTab !== "att");
        document.getElementById("konuCheckCard")?.classList.toggle("hidden", tTab !== "konu");
        document.getElementById("dagilimCard")?.classList.toggle("hidden", tTab !== "dagilim");

        const showAnalytics = tTab === "analytics";
        document.getElementById("analyticsChartCard")?.classList.toggle("hidden", !showAnalytics);
        document.getElementById("analyticsRankingCard")?.classList.add("hidden");
        document.getElementById("dgLinkBox")?.classList.toggle("hidden", !showAnalytics);
        document.getElementById("analyticsExamsCard")?.classList.toggle("hidden", !showAnalytics);
      } else if (isStudent) {
        const sTab = state.activeStudentTab || "stu_entry";
        const sMap = {
          stu_entry: "stuTab_entry",
          stu_coach: "stuTab_coach",
          stu_homework: "stuTab_homework",
          stu_analytics: "stuTab_analytics",
          stu_exams: "stuTab_exams",
          stu_comm: "stuTab_comm"
        };
        Object.entries(sMap).forEach(([key, btnId]) => {
          document.getElementById(btnId)?.classList.toggle("active", key === sTab);
        });

        document.getElementById("teacherGuidanceCard")?.classList.add("hidden");
        document.getElementById("teacherEntryCard")?.classList.add("hidden");
        document.getElementById("teacherReportsWrapper")?.classList.add("hidden");
        document.getElementById("teacherAdminCard")?.classList.add("hidden");
        document.getElementById("attCard")?.classList.add("hidden");
        document.getElementById("konuCheckCard")?.classList.add("hidden");
        document.getElementById("dagilimCard")?.classList.add("hidden");

        document.getElementById("studentControls")?.classList.toggle("hidden", sTab !== "stu_entry");
        document.getElementById("studentCoachCard")?.classList.toggle("hidden", sTab !== "stu_coach");
        document.getElementById("studentHomeworkCard")?.classList.toggle("hidden", sTab !== "stu_homework");
        document.getElementById("commCard")?.classList.toggle("hidden", sTab !== "stu_comm");
        document.getElementById("teacherHomeworkCard")?.classList.add("hidden");
        document.getElementById("analyticsChartCard")?.classList.toggle("hidden", sTab !== "stu_analytics");
        document.getElementById("analyticsRankingCard")?.classList.toggle("hidden", sTab !== "stu_analytics");
        document.getElementById("analyticsExamsCard")?.classList.toggle("hidden", sTab !== "stu_exams");
      }
    }

    const tabScrollMem = {};
    function switchSectionTab(tabKey, target) {
      if (!currentUser) return;
      const prevKey = currentUser.role === "teacher" ? state.activeTeacherTab : state.activeStudentTab;
      if (prevKey) tabScrollMem[prevKey] = window.scrollY;
      if (currentUser.role === "teacher") {
        state.activeTeacherTab = tabKey;
      } else if (currentUser.role === "student") {
        state.activeStudentTab = tabKey;
        if (tabKey === "stu_coach") loadStudentCoachTab();
      }
      saveState();
      applyActiveSectionTabs();
      renderDashboard();
      if (tabKey === "homework") renderTeacherHomework();
      if (tabKey === "stu_homework") renderStudentHomework();
      if (tabKey === "comm" || tabKey === "stu_comm") renderCommAll();
      if (tabKey === "att") renderAttendance();
      if (tabKey === "konu") renderKonuCheck();
      if (tabKey === "dagilim") renderDagilim();
      if (target) return setTimeout(() => focusTarget(target), 60);
      if (tabScrollMem[tabKey] != null && prevKey !== tabKey) return setTimeout(() => window.scrollTo({ top: tabScrollMem[tabKey] }), 30);
      const layout = document.getElementById("appLayout");
      if (layout && layout.getBoundingClientRect().top < 0) {
        layout.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    function focusTarget(id) {
      const el = typeof id === "string" ? document.getElementById(id) : id;
      if (!el) return;
      let d = el.tagName === "DETAILS" ? el : el.closest("details");
      while (d) { d.open = true; d = d.parentElement?.closest("details"); }
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("flash-target"); setTimeout(() => el.classList.remove("flash-target"), 1600);
    }

    function isAnyModalOpen() {
      return !document.getElementById("studentDetailModal")?.classList.contains("hidden")
        || !document.getElementById("credentialsModal")?.classList.contains("hidden")
        || !document.getElementById("studentLoginNoteModal")?.classList.contains("hidden")
        || !document.getElementById("top3Modal")?.classList.contains("hidden")
        || (document.getElementById("dailyEntryModal") && !document.getElementById("dailyEntryModal").classList.contains("hidden"));
    }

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
        if (currentUser?.role === "teacher" && state.activeTeacherTab === "konu" && !kcPop) renderKonuCheck();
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
      if (!confirm(`Bu tarayıcıdaki ${state.students.length} öğrencinin koçluk notları, veli notları, öğrenci geri bildirimleri, hedef/tekrar/alışkanlık verileri ve görüşme defteri buluta yazılacak. Buluttaki aynı alanların üzerine yazılır. Devam edilsin mi?`)) return;
      document.getElementById("syncProgressBar")?.classList.remove("hidden");
      for (const stu of state.students) {
        await upsertCoachingToCloud(stu, ["teacher", "studentAction", "parentNotes", "studentGrowth", "meetings", "plan", "reflections"]);
      }
      document.getElementById("syncProgressBar")?.classList.add("hidden");
      showNotice(coachingExtraColumnsMissing
        ? "Yalnızca tabloda bulunan sütunlar aktarıldı; tamamı için önce güncel SQL'i çalıştırın."
        : `${state.students.length} öğrencinin tüm koçluk, veli ve gelişim verileri buluta aktarıldı.`);
    }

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
      const { data: email, error } = await supaClient.rpc("resolve_login", { p_key: key, p_role: roleKey });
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
      const ok = confirm(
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
        await run("Şubeler", supaClient.from("branches").upsert(state.branches.map(name => ({ name })), { onConflict: "name" }));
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
      if (!confirm("Hesabı olmayan tüm öğrenci ve öğretmenler için geçici şifreli hesap oluşturulacak. Devam edilsin mi?")) return;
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
      switchSectionTab("admin", "passwordRequestsPanel"); return;
      const panel = document.getElementById("passwordRequestsPanel");
      if (panel) {
        panel.open = true;
        setTimeout(() => panel.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      }
    }

    async function handlePasswordRequest(id, approve) {
      const req = passwordRequests.find(r => Number(r.id) === Number(id));
      if (!req) return;
      const stu = state.students.find(s => s.username === req.student_username);
      try {
        if (approve) {
          if (!stu) return alert("Bu talebe ait öğrenci kaydı bulunamadı.");
          if (!confirm(`${stu.name} (No: ${stu.studentNo}) için yeni geçici şifre oluşturulsun mu? Eski şifre geçersiz olur.`)) return;
          const res = await callAdminUsers("reset_password", { username: stu.username });
          stu.hasAuth = true;
          saveState();
          showCredentialsModal(res.credentials, `🔑 ${stu.name} için yeni şifre (${req.requester} talebi)`);
        } else if (!confirm("Bu talep reddedilsin mi?")) {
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
      if (!confirm("Bu hesabın Telegram bildirimleri kapatılsın mı?")) return;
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
          <button type="button" class="primary" onclick="saveTelegramSettings()">💾 Ayarları Kaydet</button>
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

    function logout() {
      if (document.getElementById("dailyEntryModal") && !document.getElementById("dailyEntryModal").classList.contains("hidden")) closeDailyEntryPrompt();
      if (loadOutbox().length && !confirm("Bu cihazda henüz buluta gönderilmemiş kayıtlar var. Çıkış yaparsanız bu kayıtlar kaybolur. Yine de çıkılsın mı?")) return;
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
          <img class="hero-mascot" src="img/mascot-tablet.webp" alt="" />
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
      return `<div class="empty-state"><div class="es-ico">${icon}</div><strong>${escapeHtml(title)}</strong>${text ? `<p>${escapeHtml(text)}</p>` : ""}${actionHtml}</div>`;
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

