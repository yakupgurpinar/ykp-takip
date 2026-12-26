    // =========================================================
    // BRANŞ ÖĞRETMENLERİ • KAYNAK KİTAPLAR • ÖDEV TAKİP PLANI
    // =========================================================
    const ALL_SUBJECTS = Array.from(new Set([...ORTA_SUBJECTS, ...LGS_SUBJECTS, ...LISE_SUBJECTS, ...YKS_SUBJECTS]));

    function teacherRec(username) {
      return state.teachers.find(t => t.username === username) || null;
    }
    function canTeachSubject(subject) { return mySubjectsList().includes(subject); }

    function inAudience(stu, x) {
      return inferStudentTrack(stu) === x.track && (!x.branch || stu.branch === x.branch) && (!x.student_username || stu.username === x.student_username);
    }
    function hwAudience(h) { return state.students.filter(s => inAudience(s, h)); }
    function hwDone(h, username) {
      return Boolean((state.homeworkStatus || []).find(x => x.homework_id === h.id && x.student_username === username && x.done));
    }
    function hwStatusRow(h, username) {
      return (state.homeworkStatus || []).find(x => x.homework_id === h.id && x.student_username === username) || null;
    }
    function hwParentChecked(h, username) { return Boolean(hwStatusRow(h, username)?.parent_checked); }


    async function toggleParentCheck(id) {
      if (!currentUser || currentUser.role !== "parent") return;
      const stu = getLinkedStudentForParent();
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!stu || !h) return;
      state.homeworkStatus = state.homeworkStatus || [];
      const st = hwStatusRow(h, stu.username);
      const next = !(st && st.parent_checked);
      const row = {
        homework_id: id, student_username: stu.username,
        done: st ? Boolean(st.done) : false, done_at: st?.done_at || new Date().toISOString(),
        parent_checked: next, parent_checked_at: next ? new Date().toISOString() : null
      };
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken işaretlenemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) return alert(error.message);
      }
      if (st) Object.assign(st, row); else state.homeworkStatus.push(row);
      saveState();
      renderParentHomeworkCheck(stu); renderParentKonuGrid(stu);
      if (next) showNotice("Teşekkürler! Kontrol bilgisi öğretmene iletildi.");
    }

    function bookOf(h) { return (state.books || []).find(b => b.id === h.book_id) || null; }
    function newUuid() {
      return crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
    }
    function audienceLabel(x) {
      if (x.student_username) { const s = state.students.find(z => z.username === x.student_username); return s ? s.name : x.student_username; }
      return x.branch ? `${x.track} / ${x.branch}` : `Tüm ${x.track}`;
    }


    // ---------- Süper Admin: branş öğretmeni ataması ----------


    // ---------- Öğretmen: Ödev Planı sekmesi ----------
    const TSTAT = {
      complete: { label: "Tam", icon: "✔", cls: "pill-green" },
      partial: { label: "Eksik", icon: "½", cls: "pill-amber" },
      missing: { label: "Yapmadı", icon: "✘", cls: "pill-red" }
    };

    function trackSubjectOptions(track) {
      const subs = mySubjectsList();
      return getDailySubjectsForTrack(track).filter(s => subs.includes(s));
    }

    function bkTracks() {
      if (saFull()) return TRACKS.slice();
      const trackOfBr = br => inferStudentTrack(state.students.find(s => s.branch === br) || { branch: br });
      return TRACKS.filter(t => myClassPairs().some(r => trackOfBr(r.branch) === t && getDailySubjectsForTrack(t).includes(r.subject)));
    }
    function renderBookForm(force = false) {
      const wrap = document.getElementById("bookFormWrap");
      if (!wrap) return;
      const subs = mySubjectsList();
      wrap.closest("details")?.classList.toggle("hidden", !subs.length);
      if (!subs.length) return;
      const myTracks = bkTracks();
      if (!myTracks.length) { wrap.innerHTML = `<div class="info-box">Size atanmış ders/şube yok; kitap ekleyemezsiniz.</div>`; return; }
      let track = document.getElementById("bkTrack")?.value || (myTracks.includes("LGS") ? "LGS" : myTracks[0]);
      if (!myTracks.includes(track)) track = myTracks[0];
      if (!force && document.getElementById("bkTitle") && wrap.dataset.track === track) return;
      const keep = { title: document.getElementById("bkTitle")?.value || "", pub: document.getElementById("bkPub")?.value || "" };
      wrap.dataset.track = track;
      const branches = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === track).map(s => s.branch).filter(Boolean))).sort();
      const studs = state.students.filter(s => inferStudentTrack(s) === track).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const tsubs = trackSubjectOptions(track);
      wrap.innerHTML = `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end;">
          <div><label for="bkTitle">Kitap adı</label><input id="bkTitle" placeholder="Örn: Matematik Soru Bankası" /></div>
          <div><label for="bkPub">Yayınevi</label><input id="bkPub" placeholder="Örn: Hız Yayınları" /></div>
          <div><label for="bkTrack">Kademe</label><select id="bkTrack" onchange="renderBookForm(true)">${myTracks.map(t => `<option value="${t}" ${t === track ? "selected" : ""}>${trackShort(t)}</option>`).join("")}</select></div>
          ${track === "ORTA" || track === "LISE" ? `<div><label for="bkGrade">Sınıf düzeyi</label><select id="bkGrade">${(track === "ORTA" ? [5, 6, 7] : [9, 10, 11]).map(g => `<option value="${g}">${g}. sınıf</option>`).join("")}</select></div>` : ""}
          <div><label for="bkSubject">Ders</label><select id="bkSubject" onchange="bkRefreshAud()">${tsubs.map(s => `<option>${escapeHtml(s)}</option>`).join("") || `<option value="">Bu kademede dersiniz yok</option>`}</select></div>
          <div><label for="bkUnits">Toplam</label><input id="bkUnits" type="number" min="0" max="2000" value="40" inputmode="numeric" /></div>
          <div><label for="bkUnitLabel">Birim</label><select id="bkUnitLabel"><option>Test</option><option>Sayfa</option><option>Ünite</option><option>Deneme</option></select></div>
        </div>
        <div id="bkAudWrap"></div>
        <label style="display:flex; gap:6px; align-items:center; margin-top:8px; font-weight:500;"><input type="checkbox" id="bkNumbered" /> Ayrıca numaralı birimleri de liste olarak ekle (Test 1, Test 2 … toplam kadar) — isteğe bağlı</label>
        <small style="color:var(--muted);">Dersin tüm üniteleri/konuları otomatik eklenir; listede olmayanları ödev verirken ekleyebilirsiniz.</small>
        <div class="row-actions"><button type="button" class="primary" onclick="createBook()">📗 Kitabı Ata</button></div>`;
      document.getElementById("bkTitle").value = keep.title;
      document.getElementById("bkPub").value = keep.pub;
      bkRefreshAud();
    }

    async function createBook() {
      const v = id => (document.getElementById(id)?.value || "").trim();
      const track = v("bkTrack") || "LGS";
      const base = {
        title: v("bkTitle"), publisher: v("bkPub"), subject: v("bkSubject"), track,
        total_units: Math.max(0, Math.round(Number(v("bkUnits")) || 0)),
        unit_label: v("bkUnitLabel") || "Test", created_by: currentUser.username || "",
        grade: Number(v("bkGrade")) || (row_trackGrade(track)) || null
      };
      if (!base.title) return alert("Kitap adını yazın.");
      if (!base.subject || !canTeachSubject(base.subject)) return alert("Bu derste kitap atama yetkiniz yok.");
      base.units = defaultBookUnits(base.subject, base.unit_label, base.total_units, Boolean(document.getElementById("bkNumbered")?.checked), base.grade);
      const mode = window._bkMode || "class";
      let targets = [];
      if (mode === "person") {
        targets = [...(window._bkSel || [])].map(u => state.students.find(s => s.username === u)).filter(Boolean).map(s => ({ branch: s.branch || "", student_username: s.username }));
        if (!targets.length) return alert("Kişisel kitap için en az bir öğrenci seçin.");
      } else {
        if (window._bkAll && saFull()) targets = [{ branch: "", student_username: "" }];
        else targets = [...(window._bkSelBr || [])].map(b => ({ branch: b, student_username: "" }));
        if (!targets.length) return alert("En az bir şube seçin.");
      }
      const bad = targets.find(t => !saFull() && !canTeachIn(base.subject, t.branch));
      if (bad) return alert(`${base.subject} dersine ${bad.branch} şubesinde atanmadınız.`);
      const rows = targets.map(t => ({ id: newUuid(), ...base, ...t }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").insert(rows);
        if (error) return alert("Kitap eklenemedi: " + error.message);
      }
      const now = new Date().toISOString();
      state.books = [...rows.map(r => ({ ...r, created_at: now })), ...(state.books || [])];
      saveState();
      ["bkTitle", "bkPub"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
      window._bkSel = new Set(); window._bkSelBr = new Set(); window._bkAll = false;
      renderBookList(); renderHomeworkForm(); bkRefreshAud();
      showNotice(`📗 "${base.title}" ${rows.length > 1 ? rows.length + " " + (mode === "person" ? "öğrenciye" : "şubeye") : audienceLabel(rows[0])} için eklendi; ${base.units.length} ünite/konu otomatik geldi.`);
    }

    async function deleteBook(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b || !canTeachSubject(b.subject)) return;
      if (!await uiConfirm(`"${b.title}" kitabı ve bu kitaptan verilen tüm ödevler kalıcı olarak silinsin mi?`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      const hwIds = new Set((state.bookHomeworks || []).filter(h => h.book_id === id).map(h => h.id));
      state.books = state.books.filter(x => x.id !== id);
      state.bookHomeworks = (state.bookHomeworks || []).filter(h => h.book_id !== id);
      state.homeworkStatus = (state.homeworkStatus || []).filter(s => !hwIds.has(s.homework_id));
      saveState();
      renderTeacherHomework();
    }

    function myBooks() {
      const subs = mySubjectsList();
      return (state.books || []).filter(b => subs.includes(b.subject));
    }

    /** Kitap eklenince dersin tüm üniteleri (konu kataloğu) otomatik gelir. */
    function row_trackGrade(t) { return t === "LGS" ? 8 : (t === "YKS" ? 12 : 0); }
    function defaultBookUnits(subject, unitLabel, total, includeNumbered = false, grade = 0) {
      const units = getTopicsForSubject(subject, grade || 0).map(name => ({ name }));
      if (includeNumbered) {
        const n = Math.min(80, Math.max(0, Number(total) || 0));
        for (let i = 1; i <= n; i++) units.push({ name: `${unitLabel || "Test"} ${i}` });
      }
      return units;
    }
    function bookUnits(b) {
      return Array.isArray(b?.units) ? b.units : [];
    }

    async function saveBookUnits(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b || !canTeachSubject(b.subject)) return;
      const lines = (document.getElementById("bkUnits_" + id)?.value || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 80);
      const units = lines.map(name => ({ name: name.slice(0, 80) }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").update({ units }).eq("id", id);
        if (error) return alert(error.message);
      }
      b.units = units;
      saveState();
      renderBookList();
      renderHomeworkForm();
      showNotice(`${b.title}: ${units.length} ünite kaydedildi.`);
    }

    async function updateBookHomework(id, patch) {
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!h || !canTeachSubject(h.subject)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").update(patch).eq("id", id);
        if (error) return alert(error.message);
      }
      Object.assign(h, patch);
      saveState();
      renderHomeworkTracking();
      renderHomeworkCheck();
      showNotice("Ödev güncellendi.");
    }

    async function deleteBookHomework(id) {
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!h || !canTeachSubject(h.subject)) return;
      if (!await uiConfirm(`"${h.title}" ödevi ve öğrencilerin işaretleri silinsin mi?`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.bookHomeworks = state.bookHomeworks.filter(x => x.id !== id);
      state.homeworkStatus = (state.homeworkStatus || []).filter(s => s.homework_id !== id);
      saveState();
      renderHomeworkTracking();
    }


    function renderBranchStudentView() {
      const box = document.getElementById("branchStudentsWrap");
      if (!box) return;
      const subs = currentUser.superAdmin ? [] : mySubjectsList();
      const brs = myTeachBranches();
      if (!subs.length) { box.closest("details")?.classList.add("hidden"); return; }
      box.closest("details")?.classList.remove("hidden");
      const studs = state.students.filter(s => !brs.length || brs.includes(s.branch))
        .filter(s => getDailySubjectsForTrack(inferStudentTrack(s)).some(x => subs.includes(x)))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch)) || String(a.name).localeCompare(String(b.name), "tr"));
      if (!studs.length) { box.innerHTML = `<div style="color:var(--muted);">Şubelerinizde öğrenci yok.</div>`; return; }
      box.innerHTML = subs.map(sub => {
        const rows = studs.filter(s => getDailySubjectsForTrack(inferStudentTrack(s)).includes(sub) && canTeachIn(sub, s.branch)).map(s => {
          const ex = studentExamsSorted(s).find(e => e.subjects && e.subjects[sub] && typeof e.subjects[sub].net === "number");
          const weak = computeTopicWeakness(s).find(w => w.subject === sub);
          const hws = (state.bookHomeworks || []).filter(h => h.subject === sub && inAudience(s, h));
          const hd = hws.filter(h => hwDone(h, s.username)).length;
          const late = hws.filter(h => !hwDone(h, s.username) && h.due_date && h.due_date < todayStr(0)).length;
          const solved = state.logs.filter(l => (l.studentId === s.id || l.username === s.username) && l.date >= todayStr(-6)).reduce((a, l) => a + (Number(l.counts?.[sub]) || 0), 0);
          return `<tr><td><strong>${escapeHtml(s.name)}</strong> <small style="color:var(--muted);">${escapeHtml(s.branch)}</small></td>
            <td>${ex ? Number(ex.subjects[sub].net).toFixed(2) : "-"}</td><td>${solved}</td>
            <td>${weak ? `${escapeHtml(weak.topic)} <small>(${weak.wrong})</small>` : "-"}</td>
            <td>${hws.length ? `<span class="pill ${late ? "pill-red" : (hd === hws.length ? "pill-green" : "pill-amber")}">${hd}/${hws.length}${late ? ` • ${late} gecikme` : ""}</span>` : "-"}</td></tr>`;
        }).join("");
        return rows ? `<h4 style="margin:10px 0 4px;">${escapeHtml(sub)}</h4><div class="table-wrap"><table><thead><tr><th>Öğrenci</th><th>Son deneme neti</th><th>Bu hafta soru</th><th>En zayıf konu</th><th>Ödev</th></tr></thead><tbody>${rows}</tbody></table></div>` : "";
      }).join("");
    }

    // ---------- Öğrenci: Ödev Planı ----------
    function myHomeworks(stu) {
      return (state.bookHomeworks || []).filter(h => inAudience(stu, h));
    }


    async function toggleHomeworkDone(id) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      { const hh = (state.bookHomeworks || []).find(x => x.id === id); if (hh && hwLocked(hh)) { alert(`⏰ Bu ödevin son giriş süresi doldu (${hwDeadlineText(hh)}). Öğretmenine haber ver.`); return renderStudentHomework(); } }
      state.homeworkStatus = state.homeworkStatus || [];
      let st = state.homeworkStatus.find(x => x.homework_id === id && x.student_username === stu.username);
      const next = !(st && st.done);
      const row = { homework_id: id, student_username: stu.username, done: next, done_at: new Date().toISOString(), parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null };
      const keepTeacher = st ? { teacher_status: st.teacher_status || null, teacher_note: st.teacher_note || "", checked_by: st.checked_by || null, checked_at: st.checked_at || null } : {};
      if (usingCloudData()) {
        if (navigator.onLine === false) { alert("İnternet yokken işaretlenemiyor; bağlantı gelince tekrar dene."); return renderStudentHomework(); }
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) { alert(error.message); return renderStudentHomework(); }
      }
      if (st) Object.assign(st, row, keepTeacher); else state.homeworkStatus.push(row);
      saveState();
      renderStudentHomework();
      if (next) showNotice("Ödev tamamlandı olarak işaretlendi ✅");
    }

    // ---------- Veli & mentör özeti ----------

    // =========================================================
    // ÖDEV PLANI — sade çalışma alanı (Kontrol • Ödev Ver • Takip • Kitaplar • Öğrencilerim)
    // =========================================================
    const HW_TABS = [
      ["kontrol", "Kontrol Et"], ["check", "✅ Kontrol Et"], ["give", "Ödev Ver"], ["test", "🧾 Cevap Anahtarlı Test"], ["track", "📊 Takip"], ["books", "Kitaplarım"], ["curr", "📚 Müfredat"], ["pool", "🧩 Soru Havuzu"], ["students", "🔎 Öğrencilerim"]
    ];
    let hwDraft = { classes: new Set(), bookId: "", units: new Set(), track: "" };
    let hwCheckFilter = "all";
    let hwOpenPop = "";
    function hwPopToggle(d) {
      if (d.open) { hwOpenPop = d.dataset.k; document.querySelectorAll("details.hwp[open]").forEach(o => { if (o !== d) o.open = false; }); }
      else if (hwOpenPop === d.dataset.k) hwOpenPop = "";
    }
    document.addEventListener("click", e => { if (!e.target.closest || e.target.closest("details.hwp")) return; document.querySelectorAll("details.hwp[open]").forEach(o => { o.open = false; }); hwOpenPop = ""; });

    function renderTeacherHomework() {
      const card = document.getElementById("teacherHomeworkCard");
      if (!card || currentUser?.role !== "teacher") return;
      const subs = mySubjectsList();
      const canGive = subs.length > 0;
      let tab = state.hwSubTab || (canGive ? "kontrol" : "check");
      if (canGive && (tab === "check" || tab === "track")) tab = "kontrol";
      if (!canGive && (tab === "give" || tab === "books" || tab === "pool" || tab === "test" || tab === "kontrol")) tab = "check";
      if (tab === "students" && (currentUser.superAdmin || !canGive)) tab = "check";

      renderHwHeader();
      const nav = document.getElementById("hwSubNav");
      if (nav) {
        const HW_MAIN = { kontrol: ["nv-yoklama", "Öğrenci × ödev tablosu"], give: ["nv-odev", "Sınıfa ya da öğrenciye"], books: ["nv-kutuphane", "Kaynak kitaplar"] };
        const okTabs = HW_TABS.filter(([k]) => (canGive ? (k !== "check" && k !== "track") : (k !== "give" && k !== "books" && k !== "pool" && k !== "test" && k !== "kontrol")) && (k !== "students" || (canGive && !currentUser.superAdmin)));
        const mains = okTabs.filter(([k]) => HW_MAIN[k]), rest = okTabs.filter(([k]) => !HW_MAIN[k]);
        const tools = document.getElementById("hwTools");
        if (tools) tools.innerHTML = rest.length ? `<span class="hw-more-l">Diğer araçlar:</span>${rest.map(([k, label]) => `<button type="button" class="chip-btn ${k === tab ? "hw-tab-on" : ""}" onclick="switchHwSubTab('${k}')">${label}</button>`).join("")}` : "";
        nav.innerHTML = (mains.length ? `<div class="hw-main">${mains.map(([k, label]) => `<button type="button" class="hw-main-btn ${k === tab ? "on" : ""}" onclick="switchHwSubTab('${k}')"><img src="img/${HW_MAIN[k][0]}.webp?v=8" alt="" /><span><b>${label}</b><small>${HW_MAIN[k][1]}</small></span></button>`).join("")}</div>` : "")
          + "";
      }
      HW_TABS.forEach(([k]) => document.getElementById("hwPane_" + k)?.classList.toggle("hidden", k !== tab));
      document.getElementById("hwLay")?.classList.toggle("hw-side-on", canGive && (tab === "give" || tab === "kontrol" || tab === "books"));
      renderHwHub(canGive);
      document.getElementById("hwTeacherInfo")?.classList.toggle("hidden", canGive);
      if (tab === "kontrol") renderKonuCheck();
      if (tab === "check") renderHomeworkCheck();
      if (tab === "give") renderHomeworkForm();
      if (tab === "track") renderHomeworkTracking();
      if (tab === "books") { renderBookForm(); renderBookList(); const ba = document.getElementById("hwBookAdd"); if (ba && !(state.books || []).some(b => mySubjectsList().includes(b.subject))) ba.open = true; }
      if (tab === "students") renderBranchStudentView();
      if (tab === "curr") renderCurriculumPane();
      if (tab === "pool") renderPracticePane();
      if (tab === "test") renderTeacherAssignments();
      const kcLink = document.getElementById("hwKonuLink");
      if (kcLink) kcLink.classList.toggle("hidden", !canGive);
    }

    function konuVisible() { return currentUser?.role === "teacher" && state.activeTeacherTab === "homework" && (state.hwSubTab || "kontrol") === "kontrol" && mySubjectsList().length > 0; }
    function hwBookAddToggle() { const d = document.getElementById("hwBookAdd"); if (!d) return; d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); }
    function renderHwHub(canGive) {
      const el = document.getElementById("hwHub"); if (!el) return;
      if (!canGive) { el.innerHTML = ""; return; }
      let pend = 0, photos = 0, today = 0;
      try { pend = pendingChecks().length; photos = pendingPhotoChecks().length; today = myCheckableHws().filter(h => h.due_date === todayStr(0)).length; } catch (_) {}
      const c = (icon, n, t, fn, cls) => `<button type="button" class="hub-c ${cls} ${n ? "" : "zero"}" onclick="${fn}">${si(icon, "si-lg")}<span><b>${n}</b><small>${t}</small></span></button>`;
      el.innerHTML = c("onay", pend, "kontrol bekliyor", "state.hwSubTab='kontrol'; kcState.view='book'; bcState.range='14'; renderTeacherHomework()", "hub-blue")
        + c("goster", photos, "fotoğraflı ödev", "openPhotoCheck()", "hub-violet")
        + c("bekliyor", today, "bugün teslim", "state.hwSubTab='kontrol'; kcState.view='book'; renderTeacherHomework()", "hub-amber")
        + (() => { const mine = new Set(state.students.map(x => x.username)); const n = (state.helpRequests || []).filter(x => x.status === "open" && mine.has(x.student_username)).length; return c("mesaj", n, "öğrenci sorusu", "kbOpen('help')", "hub-green"); })()
        + `<button type="button" class="hub-c hub-star" onclick="openIndividualHw([])">${si("yildiz", "si-lg")}<span><b>Kişiye özel</b><small>tek öğrenciye ödev</small></span></button>`;
    }
    function renderHwHeader() {
      const subs = mySubjectsList();
      const canGive = subs.length > 0;
      const info = document.getElementById("hwTeacherInfo");
      if (info) {
        const today = todayStr(0);
        const list = checkableHomeworks();
        const dueToday = list.filter(h => h.due_date === today).length;
        let waitingStudents = 0, lateUnchecked = 0;
        list.filter(h => h.due_date && h.due_date <= today).forEach(h => {
          const n = hwAudience(h).filter(s => hwCanCheckStudent(h, s) && !hwStatusRow(h, s.username)?.teacher_status).length;
          waitingStudents += n;
          if (n && h.due_date < today) lateUnchecked++;
        });
        info.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
            <span><strong>${escapeHtml(currentUser.name || "")}</strong> • ${canGive ? escapeHtml(currentUser.superAdmin ? "Tüm dersler (Süper Admin)" : subs.join(", ")) : "Ders atanmadı (yalnızca mentör görünümü)"}</span>
            <span class="pill pill-blue">Bugün kontrol: ${dueToday} ödev</span>
            <span class="pill ${waitingStudents ? "pill-amber" : "pill-green"}">Kontrol bekleyen: ${waitingStudents} öğrenci</span>
            ${lateUnchecked ? `<span class="pill pill-red">Kontrolü geciken: ${lateUnchecked} ödev</span>` : ""}${hwHeaderStreakPill()}
          </div>`;
      }
    }

    function switchHwSubTab(k) {
      state.hwSubTab = k;
      saveState();
      renderTeacherHomework();
    }

    function checkableHomeworks() {
      const subs = mySubjectsList();
      const mentees = new Set(state.students.filter(s => (s.mentorUsername || "").toLowerCase() === String(currentUser.username || "").toLowerCase()).map(s => s.username));
      return (state.bookHomeworks || []).filter(h => currentUser.superAdmin || teachesHwAny(h) || hwAudience(h).some(s => mentees.has(s.username)))
        .sort((a, b) => String(b.due_date || "").localeCompare(String(a.due_date || "")) || String(a.subject).localeCompare(String(b.subject)));
    }

    function hwCheckCounts(h) {
      const aud = hwAudience(h).filter(s => hwCanCheckStudent(h, s));
      const c = { total: aud.length, complete: 0, partial: 0, missing: 0, none: 0, declared: 0 };
      aud.forEach(s => {
        const st = hwStatusRow(h, s.username);
        c[st?.teacher_status || "none"]++;
        if (st?.done) c.declared++;
      });
      return c;
    }

    // ---------- ✅ KONTROL ET ----------
    function renderHomeworkCheck() {
      const box = document.getElementById("hwCheckWrap");
      if (!box) return;
      if (hwCheckMode === "grid") return renderClassCheckGrid(box);
      const all = checkableHomeworks();
      if (!all.length) { box.innerHTML = hwModeSwitchHtml() + emptyStateHtml("✅", "Kontrol edilecek ödev yok", "Ödev verdiğinizde son gün geldiğinde burada sıraya girer."); return; }
      const today = todayStr(0);
      const pending = h => hwCheckCounts(h).none > 0;
      const groups = [
        ["⏰ Bugün kontrol", all.filter(h => h.due_date === today)],
        ["⚠️ Kontrolü geciken", all.filter(h => h.due_date && h.due_date < today && pending(h))],
        ["📅 Yaklaşan", all.filter(h => !h.due_date || h.due_date > today).sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9"))).slice(0, 8)],
        ["✔ Tamamlanan", all.filter(h => h.due_date && h.due_date < today && !pending(h)).slice(0, 6)]
      ].filter(([, l]) => l.length);
      const sel = document.getElementById("hwCheckSel")?.value || state.hwCheckSel;
      const h = all.find(x => x.id === sel) || groups[0]?.[1][0] || all[0];
      state.hwCheckSel = h.id;
      const cls = document.getElementById("hwCheckClass")?.value || "";
      const branches = Array.from(new Set(hwAudience(h).filter(s => hwCanCheckStudent(h, s)).map(s => s.branch))).sort();
      let aud = hwAudience(h).filter(s => (!cls || s.branch === cls) && hwCanCheckStudent(h, s))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch)) || String(a.name).localeCompare(String(b.name), "tr"));
      if (hwCheckFilter === "unchecked") aud = aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status);
      if (hwCheckFilter === "declared") aud = aud.filter(s => hwStatusRow(h, s.username)?.done);
      const c = hwCheckCounts(h);
      const pct = c.total ? Math.round((c.total - c.none) / c.total * 100) : 0;
      const queue = all.filter(pending);
      const nextH = queue.find(x => x.id !== h.id);

      box.innerHTML = hwModeSwitchHtml() + `
        <div class="hw-check-layout">
          <div class="hw-queue">
            ${groups.map(([title, l]) => `<div class="hw-queue-title">${title} <small>(${l.length})</small></div>
              ${l.map(x => { const k = hwCheckCounts(x); const done = k.total - k.none;
                return `<button type="button" class="hw-queue-item ${x.id === h.id ? "on" : ""}" onclick="state.hwCheckSel='${escapeHtml(x.id)}'; const s=document.getElementById('hwCheckSel'); if(s) s.value='${escapeHtml(x.id)}'; renderHomeworkCheck();">
                  <span class="hw-q-sub">${escapeHtml(x.subject)} • ${escapeHtml(audienceLabel(x))}</span>
                  <span class="hw-q-title">${escapeHtml(x.title)}</span>
                  <span class="hw-q-meta">${x.due_date ? escapeHtml(x.due_date.slice(8) + "." + x.due_date.slice(5, 7)) : "—"} • ${done}/${k.total} kontrol${k.declared ? ` • ${k.declared} "yaptım"` : ""}</span>
                </button>`; }).join("")}`).join("")}
          </div>
          <div class="hw-check-main">
            <input type="hidden" id="hwCheckSel" value="${escapeHtml(h.id)}" />
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:flex-start;">
              <div>
                <div style="font-weight:800; font-size:1rem;">${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</div>
                <div style="font-size:0.8rem; color:var(--muted);">${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(audienceLabel(h))}${h.due_date ? " • son gün " + escapeHtml(formatTurkishLongDate(h.due_date)) : ""}${h.note ? " • 📝 " + escapeHtml(h.note) : ""}</div>
              </div>
              ${branches.length > 1 ? `<select id="hwCheckClass" onchange="renderHomeworkCheck()" style="max-width:160px;"><option value="">Tüm sınıflar</option>${branches.map(b => `<option ${b === cls ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>` : ""}
            </div>
            <div class="wp-progress" style="margin-top:8px;"><span style="width:${pct}%"></span></div>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; font-size:0.8rem;">
              <span class="pill pill-green">✔ Tam ${c.complete}</span><span class="pill pill-amber">½ Eksik ${c.partial}</span><span class="pill pill-red">✘ Yapmadı ${c.missing}</span><span class="pill" style="background:var(--border); color:var(--text);">? Bekleyen ${c.none}</span>${(() => { const sc = hwScoreStats(h, hwAudience(h)); return sc.pct !== null ? `<span class="pill pill-blue">Sınıf başarısı %${sc.pct} <small>(${sc.n} sonuç)</small></span>` : ""; })()}
            </div>
            <div class="hw-filter-row">
              ${[["all", "Tümü"], ["unchecked", "Kontrol edilmeyen"], ["declared", "\"Yaptım\" diyen"]].map(([k, l]) => `<button type="button" class="chip-btn ${hwCheckFilter === k ? "hw-tab-on" : ""}" onclick="hwCheckFilter='${k}'; renderHomeworkCheck();">${l}</button>`).join("")}
            </div>
            <div class="hw-bulk">
              <button type="button" class="success" onclick="bulkHomeworkCheck('complete', 'declared')" title="Öğrencinin 'yaptım' işaretlediği ve henüz kontrol edilmemiş herkes">⚡ "Yaptım" diyenleri Tam say</button>
              <button type="button" class="chip-btn" onclick="bulkHomeworkCheck('complete', 'rest')">Kalanların hepsi Tam</button>
              <button type="button" class="chip-btn" onclick="bulkHomeworkCheck('missing', 'rest')">Kalanların hepsi Yapmadı</button>
              ${teachesHwAny(h) && (c.partial + c.missing) ? `<button type="button" class="chip-btn" onclick="giveMakeupHomework('${escapeHtml(h.id)}', document.getElementById('hwCheckClass')?.value || '')">🔁 Eksik/Yapmadı olanlara telafi (${c.partial + c.missing})</button>` : ""}
            </div>
            <div class="hw-student-list">
              ${aud.length ? aud.map(s => {
                const st = hwStatusRow(h, s.username);
                const t = st?.teacher_status;
                const u = escapeHtml(s.username);
                return `<div class="hw-stu-row ${t ? "st-" + t : ""}" data-u="${u}">
                  <div class="hw-stu-name"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.branch)}${s.studentNo ? " • " + escapeHtml(s.studentNo) : ""}${st?.done ? " • ✅ yaptım dedi" : ""}${st?.parent_checked ? " • 👪 veli baktı" : ""}${hwScoreText(st) ? " • " + hwScoreText(st) : ""}</small>${hwPhotoThumb(st, "sm")}</div>
                  <div class="hw-seg" role="group" aria-label="${escapeHtml(s.name)} kontrol">
                    ${Object.entries(TSTAT).map(([k, v]) => `<button type="button" class="hw-seg-btn seg-${k} ${t === k ? "on" : ""}" onclick="setHomeworkCheck('${escapeHtml(h.id)}', ['${u}'], ${t === k ? "''" : `'${k}'`})" aria-pressed="${t === k}">${v.icon}<span> ${v.label}</span></button>`).join("")}
                  </div>
                  <div class="hw-note-wrap"><input class="hw-note" data-hw-note="${u}" value="${escapeHtml(st?.teacher_note || "")}" placeholder="not" onchange="setHomeworkCheck('${escapeHtml(h.id)}', ['${u}'], null, this.value)" />${hwPresetSelectHtml(h.id, s.username)}</div>
                </div>`;
              }).join("") : `<div style="color:var(--muted); padding:8px;">Bu filtrede öğrenci yok.</div>`}
            </div>
            <div class="row-actions" style="margin-top:8px;">
              ${nextH ? `<button type="button" class="primary" onclick="state.hwCheckSel='${escapeHtml(nextH.id)}'; hwCheckFilter='all'; document.getElementById('hwCheckSel').value='${escapeHtml(nextH.id)}'; renderHomeworkCheck(); document.getElementById('hwCheckWrap').scrollIntoView({behavior:'smooth'});">Sonraki ödev ➜ ${escapeHtml(nextH.subject)} • ${escapeHtml(nextH.title)}</button>` : `<span class="pill pill-green">Kontrol sırası bitti 👏</span>`}
              <small style="color:var(--muted); align-self:center;">Her dokunuş anında kaydedilir. Aynı düğmeye tekrar basmak işareti kaldırır. Telefonda satırı sağa kaydır: Tam, sola kaydır: Yapmadı. "Eksik/Yapmadı" veliye Telegram'dan bildirilir.</small>
            </div>
          </div>
        </div>`;
      bindHwSwipe(box, h.id);
      hydrateHwThumbs(box);
    }

    // ---------- 🏫 SINIF LİSTESİ (tablo) ile hızlı kontrol ----------
    let hwCheckMode = "grid";
    const GRID_CYCLE = [null, "complete", "partial", "missing"];
    const GRID_LOOK = {
      none: { icon: "?", cls: "g-none", label: "Kontrol edilmedi" },
      complete: { icon: "✔", cls: "g-complete", label: "Tamamladı" },
      partial: { icon: "½", cls: "g-partial", label: "Eksik" },
      missing: { icon: "✘", cls: "g-missing", label: "Yapmadı" }
    };

    function hwModeSwitchHtml() {
      return `<div class="chip-row" style="margin-bottom:10px;">
        <button type="button" class="chip-btn ${hwCheckMode === "grid" ? "hw-tab-on" : ""}" onclick="hwCheckMode='grid'; renderHomeworkCheck();">🏫 Sınıf listesi</button>
        <button type="button" class="chip-btn ${hwCheckMode === "single" ? "hw-tab-on" : ""}" onclick="hwCheckMode='single'; renderHomeworkCheck();"><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Ödev ödev</button>
      </div>`;
    }

    function renderClassCheckGrid(box) {
      const all = checkableHomeworks();
      const classes = Array.from(new Set(all.flatMap(h => hwAudience(h).filter(s => hwCanCheckStudent(h, s)).map(s => s.branch)).filter(Boolean)))
        .sort((a, b) => (myTeachBranches().includes(b) - myTeachBranches().includes(a)) || a.localeCompare(b, "tr"));
      if (!classes.length) { box.innerHTML = hwModeSwitchHtml() + emptyStateHtml("🏫", "Kontrol edilecek ödev yok", "Ödev verdiğinizde sınıf listesi burada açılır."); return; }
      const cls = classes.includes(state.hwGridClass) ? state.hwGridClass : classes[0];
      state.hwGridClass = cls;
      const subjects = Array.from(new Set(all.map(h => h.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      const subj = subjects.includes(state.hwGridSubject) ? state.hwGridSubject : "";
      const range = state.hwGridRange || "recent";
      const today = todayStr(0);
      let cols = all.filter(h => hwAudience(h).some(s => s.branch === cls && hwCanCheckStudent(h, s)) && (!subj || h.subject === subj));
      if (range === "recent") cols = cols.filter(h => !h.due_date || (h.due_date >= todayStr(-14) && h.due_date <= todayStr(7)));
      if (range === "pending") cols = cols.filter(h => hwAudience(h).some(s => s.branch === cls && !hwStatusRow(h, s.username)?.teacher_status) && (!h.due_date || h.due_date <= today));
      cols = cols.sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9")) || String(a.subject).localeCompare(String(b.subject))).slice(-20);
      const students = state.students.filter(s => s.branch === cls).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      hwGridLast = { cls, subj, cols, students };

      const cell = (h, s) => {
        if (!inAudience(s, h) || !hwCanCheckStudent(h, s)) return `<td class="g-na">—</td>`;
        const st = hwStatusRow(h, s.username);
        const k = st?.teacher_status || "none";
        const look = GRID_LOOK[k];
        const tip = `${s.name} • ${h.subject} ${h.title}: ${look.label}${st?.done ? " • öğrenci: yaptım" : ""}${st?.parent_checked ? " • veli kontrol etti" : ""}${st?.teacher_note ? " • not: " + st.teacher_note : ""}${hwScoreText(st) ? " • " + hwScoreText(st) : ""}${st?.photo_path ? " • 📷 fotoğraf var" : ""}`;
        return `<td><button type="button" class="g-cell ${look.cls}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}" onclick="cycleGridCell('${escapeHtml(h.id)}','${escapeHtml(s.username)}')">${look.icon}${st?.done ? `<i class="g-dot" title="öğrenci: yaptım"></i>` : ""}${st?.parent_checked ? `<i class="g-dot g-dot-p" title="veli kontrol etti"></i>` : ""}</button>${st?.photo_path ? `<button type="button" class="g-photo" title="Ödev fotoğrafını aç" data-p="${escapeHtml(st.photo_path)}" onclick="openHwPhoto(this.dataset.p)">📷</button>` : ""}</td>`;
      };
      const colStats = h => {
        const aud = hwAudience(h).filter(s => s.branch === cls && hwCanCheckStudent(h, s));
        const c = { complete: 0, partial: 0, missing: 0, none: 0 };
        aud.forEach(s => c[hwStatusRow(h, s.username)?.teacher_status || "none"]++);
        return c;
      };

      box.innerHTML = hwModeSwitchHtml() + `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items:end; margin-bottom:8px;">
          <div><label for="gridClass">Sınıf</label><select id="gridClass" onchange="state.hwGridClass=this.value; renderHomeworkCheck();">${classes.map(c => `<option ${c === cls ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}</select></div>
          <div><label for="gridSubject">Ders</label><select id="gridSubject" onchange="state.hwGridSubject=this.value; renderHomeworkCheck();"><option value="">Tüm dersler</option>${subjects.map(x => `<option ${x === subj ? "selected" : ""}>${escapeHtml(x)}</option>`).join("")}</select></div>
          <div><label for="gridRange">Gösterilen ödevler</label><select id="gridRange" onchange="state.hwGridRange=this.value; renderHomeworkCheck();">
            <option value="recent" ${range === "recent" ? "selected" : ""}>Son 2 hafta + bu hafta</option>
            <option value="pending" ${range === "pending" ? "selected" : ""}>Yalnızca kontrol bekleyen</option>
            <option value="all" ${range === "all" ? "selected" : ""}>Tümü (son 20)</option></select></div>
        </div>
        <div class="g-legend">Hücreye dokundukça değişir: <span class="g-cell g-none">?</span> Kontrol edilmedi → <span class="g-cell g-complete">✔</span> Tamamladı → <span class="g-cell g-partial">½</span> Eksik → <span class="g-cell g-missing">✘</span> Yapmadı → ? • <i class="g-dot"></i> öğrenci "yaptım" dedi • <i class="g-dot g-dot-p"></i> veli kontrol etti • 📷 öğrencinin fotoğrafı</div>
        <div class="row-actions" style="margin:4px 0 8px;"><button type="button" class="chip-btn" onclick="exportHwGridExcel()"><img class="si" src="img/si-indir.webp?v=8" alt="" /> Excel'e aktar</button><button type="button" class="chip-btn" onclick="printHwGrid()"><img class="si" src="img/si-yazdir.webp?v=8" alt="" /> Yazdır / PDF</button></div>
        ${!cols.length ? `<div style="color:var(--muted); padding:10px;">Bu seçimde ödev yok. "Gösterilen ödevler"i "Tümü" yapmayı deneyin.</div>` : `
        <div class="g-wrap"><table class="g-table">
          <thead>
            <tr><th class="g-sticky">Öğrenci (${students.length})</th>${cols.map(h => { const c = colStats(h);
              return `<th class="g-col ${h.due_date && h.due_date <= today && c.none ? "g-col-due" : ""}">
                <div class="g-col-sub">${escapeHtml(h.subject)}</div>
                <div class="g-col-title" title="${escapeHtml((bookOf(h)?.title || "") + " • " + h.title)}">${escapeHtml(h.title)}</div>
                <div class="g-col-date">${h.due_date ? escapeHtml(h.due_date.slice(8) + "." + h.due_date.slice(5, 7)) : "—"} • ${c.complete + c.partial + c.missing}/${c.complete + c.partial + c.missing + c.none}</div>
                <div class="g-col-act">
                  <button type="button" title="'Yaptım' diyenleri Tamamladı yap" onclick="gridColumnBulk('${escapeHtml(h.id)}','declared')">⚡</button>
                  <button type="button" title="Kontrol edilmeyenlerin hepsi Tamamladı" onclick="gridColumnBulk('${escapeHtml(h.id)}','complete')">✔</button>
                  <button type="button" title="Kontrol edilmeyenlerin hepsi Yapmadı" onclick="gridColumnBulk('${escapeHtml(h.id)}','missing')">✘</button>
                  ${teachesHwAny(h) && (c.partial + c.missing) ? `<button type="button" title="Eksik/Yapmadı olanlara telafi ödevi" onclick="giveMakeupHomework('${escapeHtml(h.id)}', state.hwGridClass)">🔁</button>` : ""}
                  <button type="button" title="Bu ödevi tek tek aç" onclick="state.hwCheckSel='${escapeHtml(h.id)}'; hwCheckMode='single'; renderHomeworkCheck();">↗</button>
                </div>
              </th>`; }).join("")}<th>Özet</th></tr>
          </thead>
          <tbody>
            ${students.map(s => {
              const mine = cols.filter(h => inAudience(s, h) && hwCanCheckStudent(h, s));
              const k = { complete: 0, partial: 0, missing: 0, none: 0 };
              mine.forEach(h => k[hwStatusRow(h, s.username)?.teacher_status || "none"]++);
              return `<tr><th class="g-sticky g-name"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.studentNo || "")}</small>
                  <span class="g-row-act"><button type="button" title="Bu öğrencinin kontrol edilmemiş tüm ödevleri Tamamladı" onclick="gridRowBulk('${escapeHtml(s.username)}','complete')">✔ hepsi</button></span></th>
                ${cols.map(h => cell(h, s)).join("")}
                <td class="g-sum"><span class="g-s-c">${k.complete}</span>/<span class="g-s-p">${k.partial}</span>/<span class="g-s-m">${k.missing}</span>${k.none ? ` <small>?${k.none}</small>` : ""}</td></tr>`;
            }).join("")}
          </tbody>
        </table></div>`}
        <small style="color:var(--muted); display:block; margin-top:6px;">Her dokunuş anında kaydedilir. "Eksik" ve "Yapmadı" Telegram'a bağlı veliye bildirilir. Özet sütunu: tamamladı / eksik / yapmadı.</small>`;
    }

    async function cycleGridCell(hid, username) {
      const st = (state.homeworkStatus || []).find(x => x.homework_id === hid && x.student_username === username);
      const cur = st?.teacher_status || null;
      const next = GRID_CYCLE[(GRID_CYCLE.indexOf(cur) + 1) % GRID_CYCLE.length];
      await setHomeworkCheck(hid, [username], next === null ? "" : next);
    }

    async function gridColumnBulk(hid, mode) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      const aud = hwAudience(h).filter(s => s.branch === state.hwGridClass && hwCanCheckStudent(h, s));
      const users = (mode === "declared"
        ? aud.filter(s => hwDone(h, s.username) && !hwStatusRow(h, s.username)?.teacher_status)
        : aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status)).map(s => s.username);
      if (!users.length) return showNotice("Bu ödevde işaretlenecek öğrenci kalmadı.");
      const status = mode === "missing" ? "missing" : "complete";
      if (mode !== "declared" && !await uiConfirm(`${h.title}: kontrol edilmemiş ${users.length} öğrenci "${GRID_LOOK[status].label}" olarak işaretlensin mi?`)) return;
      setHomeworkCheck(hid, users, status);
    }

    async function gridRowBulk(username, status) {
      const cls = state.hwGridClass;
      const subj = state.hwGridSubject || "";
      const stu = state.students.find(s => s.username === username);
      if (!stu) return;
      const hws = checkableHomeworks().filter(h => inAudience(stu, h) && hwCanCheckStudent(h, stu) && hwAudience(h).some(s => s.branch === cls) && (!subj || h.subject === subj)
        && !hwStatusRow(h, username)?.teacher_status && (!h.due_date || h.due_date <= todayStr(0)));
      if (!hws.length) return showNotice(`${stu.name}: kontrol bekleyen (son günü gelmiş) ödev yok.`);
      if (!await uiConfirm(`${stu.name}: son günü gelmiş ${hws.length} ödevin hepsi "${GRID_LOOK[status].label}" olarak işaretlensin mi?`)) return;
      if (await setHomeworkChecksBulk(hws.map(h => [h.id, username]), status)) showNotice(`${stu.name}: ${hws.length} ödev "${GRID_LOOK[status].label}" olarak işaretlendi.`);
    }

    async function bulkHomeworkCheck(status, mode) {
      const h = (state.bookHomeworks || []).find(x => x.id === (document.getElementById("hwCheckSel")?.value || state.hwCheckSel));
      if (!h) return;
      const cls = document.getElementById("hwCheckClass")?.value || "";
      const aud = hwAudience(h).filter(s => (!cls || s.branch === cls) && hwCanCheckStudent(h, s));
      const users = mode === "declared"
        ? aud.filter(s => hwDone(h, s.username) && !hwStatusRow(h, s.username)?.teacher_status).map(s => s.username)
        : aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status).map(s => s.username);
      if (!users.length) return showNotice("Bu kurala uyan öğrenci kalmadı.");
      if (mode === "rest" && !await uiConfirm(`Kontrol edilmemiş ${users.length} öğrencinin hepsi "${TSTAT[status].label}" olarak işaretlensin mi?`)) return;
      setHomeworkCheck(h.id, users, status);
    }

    /** Birden çok (ödev, öğrenci) çiftini tek seferde aynı duruma getirir: tek upsert, tek çizim. */
    async function setHomeworkChecksBulk(pairs, status) {
      if (!currentUser || currentUser.role !== "teacher" || !pairs.length) return true;
      const now = new Date().toISOString();
      state.homeworkStatus = state.homeworkStatus || [];
      const rows = pairs.map(([hid, u]) => {
        const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === u);
        return { homework_id: hid, student_username: u, done: Boolean(st?.done), done_at: st?.done_at || now, parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null,
          teacher_status: status === "" ? null : status, teacher_note: st?.teacher_note || "", checked_by: currentUser.name || currentUser.username, checked_at: now };
      });
      if (usingCloudData()) {
        if (navigator.onLine === false) { alert("İnternet yokken kontrol kaydedilemiyor."); return false; }
        const { error } = await supaClient.from("homework_status").upsert(rows, { onConflict: "homework_id,student_username" });
        if (error) { alert("Kaydedilemedi: " + error.message); return false; }
      }
      rows.forEach(r => {
        const st = state.homeworkStatus.find(x => x.homework_id === r.homework_id && x.student_username === r.student_username);
        if (st) Object.assign(st, { teacher_status: r.teacher_status, checked_by: r.checked_by, checked_at: r.checked_at }); else state.homeworkStatus.push(r);
      });
      saveState();
      try { renderHomeworkCheck(); renderHwHeader(); } catch (_) {}
      return true;
    }
    async function setHomeworkCheck(hid, usernames, status, note) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const now = new Date().toISOString();
      state.homeworkStatus = state.homeworkStatus || [];
      const rows = usernames.map(u => {
        const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === u);
        const newStatus = status === "" ? null : (status === null || status === undefined ? (st?.teacher_status || null) : status);
        return {
          homework_id: hid, student_username: u,
          done: Boolean(st?.done), done_at: st?.done_at || now,
          parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null,
          teacher_status: newStatus,
          teacher_note: note !== undefined ? String(note).slice(0, 200) : (st?.teacher_note || ""),
          checked_by: currentUser.name || currentUser.username, checked_at: now
        };
      });
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken kontrol kaydedilemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(rows, { onConflict: "homework_id,student_username" });
        if (error) return alert("Kaydedilemedi: " + error.message);
      }
      rows.forEach(r => {
        const st = state.homeworkStatus.find(x => x.homework_id === r.homework_id && x.student_username === r.student_username);
        if (st) Object.assign(st, { teacher_status: r.teacher_status, teacher_note: r.teacher_note, checked_by: r.checked_by, checked_at: r.checked_at });
        else state.homeworkStatus.push(r);
      });
      saveState();
      renderHomeworkCheck();
      renderHwHeader();
      if (status && rows.length > 1) showNotice(`${rows.length} öğrenci "${TSTAT[status].label}" olarak işaretlendi.`);
    }

    // ---------- 📋 ÖDEV VER (adım adım) ----------
    function compatibleBooks() {
      const cls = [...hwDraft.classes];
      const trackOf = br => inferStudentTrack(state.students.find(s => s.branch === br) || { branch: br });
      const tracks = new Set(cls.map(trackOf));
      return myBooks().filter(b => {
        if (b.student_username) { const sb = state.students.find(s => s.username === b.student_username)?.branch; return (!cls.length || cls.includes(sb)) && canTeachIn(b.subject, sb); }
        if (tracks.size > 1) return false;
        if (tracks.size === 1 && !tracks.has(b.track)) return false;
        if (b.branch && cls.length && cls.some(c => c !== b.branch)) return false;
        return cls.every(c => canTeachIn(b.subject, c));
      });
    }

    function renderHomeworkForm() {
      const wrap = document.getElementById("hwFormWrap");
      if (!wrap) return;
      const books = myBooks();
      if (!books.length) {
        wrap.innerHTML = emptyStateHtml("📗", "Önce kaynak kitap ekleyin", "Ödev vermek için derslerinize ait en az bir kitap gerekli.", `<button type="button" class="link-btn" onclick="switchHwSubTab('books')">📗 Kitap ekle</button>`);
        return;
      }
      // Sınıflar: önce kendi şubelerim
      const mine = myTeachBranches();
      const allBranches = Array.from(new Set(state.students.map(s => s.branch).filter(b => b && (currentUser.superAdmin || mine.includes(b)))))
        .sort((a, b) => (mine.includes(b) - mine.includes(a)) || a.localeCompare(b, "tr"));
      if (!hwDraft.classes.size && mine.length) mine.forEach(b => allBranches.includes(b) && hwDraft.classes.add(b));
      const cBooks = compatibleBooks();
      if (!cBooks.some(b => b.id === hwDraft.bookId)) { hwDraft.bookId = cBooks[0]?.id || ""; hwDraft.units = new Set(); }
      const book = cBooks.find(b => b.id === hwDraft.bookId);
      const hws = (state.bookHomeworks || []).filter(h => h.book_id === book?.id);
      const units = bookUnits(book);
      const weakSet = new Set(book && hwDraft.classes.size ? hwClassWeakTopics(book.subject).map(w => trLow(w.topic)) : []);
      const keep = id => document.getElementById(id)?.value ?? "";
      const vals = { from: keep("hwFrom"), to: keep("hwTo"), due: keep("hwDue") || todayStr(2), note: keep("hwNote"), kc: keep("hwKeyCount"), key: keep("hwKey") };
      const studentsN = book?.student_username ? 1 : state.students.filter(s => hwDraft.classes.has(s.branch) && book && inferStudentTrack(s) === book.track).length;
      const nUnits = Math.max(1, hwDraft.units.size);
      const nHw = book?.student_username ? nUnits : nUnits * hwDraft.classes.size;
      const quick = [["Yarın", 1], ["2 gün", 2], ["1 hafta", 7]];
      const nextMon = (() => { const d = new Date(todayStr(0) + "T12:00:00"); const add = ((8 - d.getDay()) % 7) || 7; return todayStr(add); })();

      const pop = (key, n, title, sumMain, sumSub, body, extra = "") => `<div class="hwp-col"><div class="hwp-t"><span class="hwp-n">${n}</span>${title}<i></i></div>
        <details class="hwp" data-k="${key}" ${hwOpenPop === key ? "open" : ""} ontoggle="hwPopToggle(this)"><summary class="hwp-s"><span><b>${sumMain}</b>${sumSub ? `<small>${sumSub}</small>` : ""}</span><em>▾</em></summary><div class="hwp-b">${body}</div></details>${extra}</div>`;
      const clsSum = hwDraft.classes.size ? [...hwDraft.classes].join(", ") : "Sınıf seçin";
      const clsBody = `<div class="hwp-h">${mine.length ? "Kendi şubeleriniz önde" : "Sınıflar"}</div><div class="chip-row">${allBranches.map(br => `<button type="button" class="chip-btn ${hwDraft.classes.has(br) ? "hw-tab-on" : ""}" onclick="toggleHwClass('${escapeHtml(br)}')">${escapeHtml(br)} <small>${state.students.filter(s => s.branch === br).length}</small></button>`).join("")}</div>`;
      const bookBody = cBooks.length ? `<div class="hwp-list">${cBooks.map(b => `<button type="button" class="hwp-opt ${b.id === hwDraft.bookId ? "on" : ""}" onclick="hwDraft.bookId='${escapeHtml(b.id)}'; hwDraft.units=new Set(); hwOpenPop='unit'; renderHomeworkForm();"><b>${escapeHtml(b.title)}</b><small>${escapeHtml(b.subject)}${b.branch || b.student_username ? " • " + escapeHtml(audienceLabel(b)) : ""}</small></button>`).join("")}</div>`
        : `<div class="muted" style="font-size:.86rem;">Seçili sınıflara uygun kitap yok. ${hwDraft.classes.size > 1 ? "LGS ve YKS sınıflarını aynı anda seçmeyin. " : ""}<button type="button" class="link-btn" onclick="switchHwSubTab('books')">Kitap ekle</button></div>`;
      const unitBody = book ? `<div class="hwp-add"><input id="hwNewUnit" placeholder="✏️ Listede olmayan konu yaz…" onkeydown="if(event.key==='Enter'){event.preventDefault(); addCustomUnitToBook();}" /><button type="button" class="primary" onclick="addCustomUnitToBook()">＋ Ekle</button></div>${hwWeakSuggestHtml(book, units)}<div class="hwp-h">Birden fazla seçebilirsiniz • ✓ daha önce verilen • 🎯 sınıfın zayıf konusu</div><div class="chip-row">${units.map(u => { const n = hws.filter(x => x.unit === u.name).length; const on = hwDraft.units.has(u.name);
            return `<button type="button" class="chip-btn ${on ? "hw-tab-on" : ""}" onclick="toggleHwUnit(this.dataset.u)" data-u="${escapeHtml(u.name)}">${weakSet.has(trLow(u.name)) ? "🎯 " : ""}${escapeHtml(u.name)}${n ? ` <small style="color:var(--success);">✓${n}</small>` : ""}</button>`; }).join("") || `<span class="muted" style="font-size:.84rem;">Bu kitapta ünite yok.</span>`}</div>` : "";

      wrap.innerHTML = `
        <div class="hwf">
          <div class="hwp-row">
            ${pop("cls", 1, "Sınıf Seç", hwDraft.classes.size ? `${hwDraft.classes.size} sınıf • ${studentsN} öğrenci` : "Sınıf seçin", hwDraft.classes.size ? clsSum : "", clsBody)}
            ${pop("book", 2, "Kitap Seç", book ? escapeHtml(book.title) : "Kitap seçin", book ? escapeHtml(book.subject + (book.branch || book.student_username ? " • " + audienceLabel(book) : "")) : "", bookBody)}
            ${book ? pop("unit", 3, "Ünite / Konu Seç", hwDraft.units.size ? `${hwDraft.units.size} konu seçildi` : "Ünite / konu seçin", hwDraft.units.size ? escapeHtml([...hwDraft.units].join(", ")) : "", unitBody) : `<div class="hwp-col"><div class="hwp-t"><span class="hwp-n">3</span>Ünite / Konu Seç<i></i></div><div class="hwp-s off"><span><b>Önce kitap seçin</b></span></div></div>`}
            <div class="hwp-col"><div class="hwp-t"><span class="hwp-n">4</span>Son Gün</div>
              <label class="hwp-s hwp-date"><span>📅</span><input id="hwDue" type="date" value="${escapeHtml(vals.due)}" onchange="renderHomeworkForm()" /></label></div>
          </div>
          ${book ? `
          <div class="hwf-card">${hwLoadStripHtml(vals.due)}</div>
          <div class="hwf-card">
            <div class="hwf-ct">Ödev detayları &amp; not</div>
            <div class="hwf-grid">
              <div><label for="hwFrom">${escapeHtml(book.unit_label)} başlangıç <small class="muted">(isteğe bağlı)</small></label><input id="hwFrom" type="number" min="1" inputmode="numeric" placeholder="⏱ Başlangıç" value="${escapeHtml(vals.from)}" /></div>
              <div><label for="hwTo">Bitiş</label><input id="hwTo" type="number" min="1" inputmode="numeric" placeholder="⏱ Bitiş" value="${escapeHtml(vals.to)}" /></div>
              <div class="hwf-note"><label for="hwNote">Not <small class="muted">(isteğe bağlı)</small></label><input id="hwNote" maxlength="300" value="${escapeHtml(vals.note)}" placeholder="Örn: Yanlışları deftere çöz ✍️" /></div>
            </div>
            <details class="hwf-key" ${vals.kc || vals.key ? "open" : ""}><summary><span class="hwf-sw"></span>Cevap anahtarı <small class="muted">(isteğe bağlı — öğrenci şıkları işaretler, otomatik puanlanır)</small></summary>
              <div class="grid" style="grid-template-columns: 120px 1fr; align-items:end; margin-top:8px;">
                <div><label for="hwKeyCount">Soru sayısı</label><input id="hwKeyCount" type="number" min="1" max="200" value="${escapeHtml(vals.kc)}" /></div>
                <div><label for="hwKey">Anahtar</label><input id="hwKey" value="${escapeHtml(vals.key)}" placeholder="ABCDA BBCDA ..." style="font-family:ui-monospace, Menlo, monospace;" /></div>
              </div>
            </details>
          </div>

          <div class="hw-summary">
            <div>📅 <strong>${nHw} ödev</strong> • ${book.student_username ? escapeHtml(audienceLabel(book)) : `${hwDraft.classes.size} sınıf, ${studentsN} öğrenci`} • ${escapeHtml(book.title)} • ${hwDraft.units.size ? escapeHtml([...hwDraft.units].join(", ")) : "ünite seçilmedi"} • son gün ${escapeHtml(vals.due ? formatTurkishLongDate(vals.due) : "—")}</div>
            <button type="button" class="primary" onclick="createBookHomework()" ${(!book.student_username && !hwDraft.classes.size) ? "disabled" : ""}><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Ödevi Ver</button>
          </div>
          ${book.student_username ? "" : hwTemplatePanelHtml()}` : ""}
        </div>`;
      wrap.insertAdjacentHTML("beforeend", hwTemplateListHtml());
    }

    function toggleHwClass(br) {
      hwDraft.classes.has(br) ? hwDraft.classes.delete(br) : hwDraft.classes.add(br);
      renderHomeworkForm();
    }
    function toggleHwUnit(u) {
      hwDraft.units.has(u) ? hwDraft.units.delete(u) : hwDraft.units.add(u);
      renderHomeworkForm();
    }

    async function addCustomUnitToBook() {
      const b = (state.books || []).find(x => x.id === hwDraft.bookId);
      const inp = document.getElementById("hwNewUnit");
      const name = (inp?.value || "").trim().slice(0, 80);
      if (!b || !name) return;
      if (!canTeachSubject(b.subject)) return alert("Bu kitapta değişiklik yetkiniz yok.");
      if (!bookUnits(b).some(u => u.name.toLocaleLowerCase("tr-TR") === name.toLocaleLowerCase("tr-TR"))) {
        const units = [...bookUnits(b), { name }];
        if (usingCloudData()) {
          const { error } = await supaClient.from("books").update({ units }).eq("id", b.id);
          if (error) return alert(error.message);
        }
        b.units = units;
        saveState();
      }
      hwDraft.units.add(name);
      if (inp) inp.value = "";
      renderHomeworkForm();
    }

    async function createBookHomework() {
      const book = (state.books || []).find(b => b.id === hwDraft.bookId);
      if (!book || !canTeachSubject(book.subject)) return alert("Bu kitaptan ödev verme yetkiniz yok.");
      const units = [...hwDraft.units];
      const classes = book.student_username ? [book.branch || ""] : [...hwDraft.classes];
      const from = Math.round(Number(document.getElementById("hwFrom")?.value) || 0);
      const to = Math.round(Number(document.getElementById("hwTo")?.value) || 0) || from;
      if (!from && !units.length) return alert("En az bir ünite seçin ya da test/sayfa aralığı yazın.");
      if (!book.student_username && !classes.length) return alert("En az bir sınıf seçin.");
      const notMine = book.student_username ? [] : classes.filter(c => !canTeachIn(book.subject, c));
      if (notMine.length) return alert(`${book.subject} dersine ${notMine.join(", ")} sınıfında atanmadınız. Atamayı Süper Admin yapar.`);
      if (from && to < from) return alert("Bitiş, başlangıçtan küçük olamaz.");
      if (book.total_units && to > book.total_units) return alert(`Bu kitapta ${book.total_units} ${book.unit_label} var.`);
      const range = from ? (from === to ? `${book.unit_label} ${from}` : `${book.unit_label} ${from}–${to}`) : "";
      const unitList = units.length ? units : [""];
      const due = document.getElementById("hwDue")?.value || null;
      const note = (document.getElementById("hwNote")?.value || "").trim();
      const keyCount = Math.round(Number(document.getElementById("hwKeyCount")?.value) || 0);
      const key = cleanKey(document.getElementById("hwKey")?.value || "");
      const total = unitList.length * classes.length;
      if (total > 1 && !await uiConfirm(`${unitList.length} ünite × ${classes.length} sınıf = ${total} ödev oluşturulacak. Devam edilsin mi?`)) return;
      try {
        let assignmentId = null;
        if (keyCount || key) {
          if (key.length !== keyCount) return alert(`Cevap anahtarında ${key.length} cevap var, soru sayısı ${keyCount}.`);
          if (book.track === "LGS" && /E/.test(key)) return alert("LGS testlerinde E şıkkı yok.");
          const t0 = unitList[0] ? (range ? `${unitList[0]} • ${range}` : unitList[0]) : range;
          const asg = { id: newUuid(), title: `${book.title} • ${t0}`, track: book.track, branch: classes.length === 1 ? classes[0] : "", subject: book.subject, topic: unitList[0] || "", question_count: keyCount, answer_key: key, due_date: due, active: true, created_by: currentUser.username || "" };
          if (usingCloudData()) {
            const { error } = await supaClient.from("assignments").insert(asg);
            if (error) throw new Error(error.message);
          }
          state.assignments = [{ ...asg, created_at: new Date().toISOString() }, ...(state.assignments || [])];
          assignmentId = asg.id;
        }
        const rows = [];
        unitList.forEach(u => classes.forEach(cl => rows.push({
          id: newUuid(), book_id: book.id, subject: book.subject, title: u ? (range ? `${u} • ${range}` : u) : range, unit: u, track: book.track,
          branch: book.student_username ? (book.branch || "") : cl, student_username: book.student_username || "", due_date: due, note,
          assignment_id: assignmentId, created_by: currentUser.username || ""
        })));
        if (usingCloudData()) {
          const { error } = await supaClient.from("book_homeworks").insert(rows);
          if (error) throw new Error(error.message);
        }
        const now = new Date().toISOString();
        state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
        saveState();
        hwDraft.units = new Set();
        ["hwFrom", "hwTo", "hwNote", "hwKeyCount", "hwKey"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        renderHomeworkForm();
        const students = rows.reduce((a, r) => a + hwAudience(r).length, 0);
        showNotice(`✅ ${rows.length} ödev verildi → ${students} öğrenci. Telegram'a bağlı öğrencilere bildirim gitti.`);
      } catch (err) {
        alert("Ödev verilemedi: " + (err.message || ""));
      }
    }

    // ---------------------------------------------------------
    // ÖĞRENCİ HAFTALIK RAPORU (Süper Admin) — yazdır / PDF
    // ---------------------------------------------------------
    const SR_DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

    function srOpenHomeworks(stu) {
      const today = todayStr(0);
      const list = (state.bookHomeworks || []).filter(h => inAudience(stu, h));
      const rows = list.map(h => {
        const st = hwStatusRow(h, stu.username);
        const t = st?.teacher_status || null;
        const done = Boolean(st?.done);
        if (t === "complete") return null;                 // öğretmen onayladı → tamam
        if (done && !t) return null;                       // öğrenci yaptı, kontrol bekliyor → açık sayılmaz
        const due = String(h.due_date || "").slice(0, 10);
        const late = due && due < today ? daysBetween(due, today) : 0;
        const left = due && due >= today ? daysBetween(today, due) : null;
        return { h, st, t, done, late, left, book: bookOf(h) };
      }).filter(Boolean);
      // öncelik: öğretmen "yapmadı" > gecikme gün sayısı > "eksik" > teslim tarihi yakın
      const rank = r => (r.t === "missing" ? 3000 : 0) + r.late * 10 + (r.t === "partial" ? 500 : 0);
      rows.sort((a, b) => rank(b) - rank(a) || String(a.h.due_date || "9999").localeCompare(String(b.h.due_date || "9999")));
      return { rows, total: list.length };
    }

    function buildStudentWeeklyReportHtml(stu) {
      const N = Math.max(1, Math.min(180, Number(state.srDays) || 7));
      const M = Math.max(1, Math.min(20, Number(state.srExams) || 3));
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const today = todayStr(0);
      const days = [...Array(N)].map((_, i) => todayStr(-(N - 1) + i));
      const start = days[0];
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      const logs = state.logs.filter(l => mine(l) && l.date >= start && l.date <= today);
      const subjects = getDailySubjectsForTrack(track).slice();
      logs.forEach(l => Object.keys(l.counts || {}).forEach(k => { if (!subjects.includes(k) && Number(l.counts[k]) > 0) subjects.push(k); }));
      const dayVal = (d, s) => logs.filter(l => l.date === d).reduce((a, l) => a + (Number(l.counts?.[s]) || 0), 0);
      const dayTotAll = days.map(d => subjects.reduce((a, s) => a + dayVal(d, s), 0));
      const total = dayTotAll.reduce((a, b) => a + b, 0);
      const goalDays = dayTotAll.filter(x => x >= goal).length;
      const activeDays = dayTotAll.filter(x => x > 0).length;
      const openDay = typeof logActiveDate === "function" ? logActiveDate() : today;
      const missingDays = days.filter((d, i) => d < openDay && !dayTotAll[i]);
      const fmt = d => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
      const fmtS = d => d ? `${String(d).slice(8, 10)}.${String(d).slice(5, 7)}` : "—";

      // sütunlar: 14 güne kadar gün gün, sonrası haftalık
      const cols = [];
      if (N <= 14) days.forEach(d => cols.push({ from: d, to: d, label: (() => { const dt = new Date(d + "T12:00:00"); return `${SR_DAYS[dt.getDay()]}<br><small>${d.slice(8)}.${d.slice(5, 7)}</small>`; })(), n: 1 }));
      else { for (let e = N - 1; e >= 0; e -= 7) { const s0 = Math.max(0, e - 6); cols.unshift({ from: days[s0], to: days[e], label: `${fmtS(days[s0])}<br><small>–${fmtS(days[e])}</small>`, n: e - s0 + 1 }); } }
      const cellV = (c, s) => days.filter(d => d >= c.from && d <= c.to).reduce((a, d) => a + dayVal(d, s), 0);
      const grid = subjects.map(s => cols.map(c => cellV(c, s)));
      const colTot = cols.map((_, i) => grid.reduce((a, r) => a + r[i], 0));
      const maxCell = Math.max(1, ...grid.flat());
      const heat = v => v ? `background:rgba(37,99,235,${(0.12 + 0.6 * v / maxCell).toFixed(2)}); color:${v / maxCell > 0.55 ? "#fff" : "#0f172a"}; font-weight:700;` : "color:#cbd5e1;";

      // ödevler
      const hw = srOpenHomeworks(stu);
      const lateN = hw.rows.filter(r => r.late > 0).length;
      const inWin = h => (h.due_date && h.due_date >= start && h.due_date <= today) || (String(h.created_at || "").slice(0, 10) >= start);
      const winHws = (state.bookHomeworks || []).filter(h => inAudience(stu, h) && inWin(h));
      const doneN = winHws.filter(h => hwStatusRow(h, stu.username)?.teacher_status === "complete").length;
      const declaredN = winHws.filter(h => { const r = hwStatusRow(h, stu.username); return r?.done && !r.teacher_status; }).length;
      const hwStatusChip = r => {
        if (r.t === "missing") return `<span class="sr-chip sr-red">✘ Yapmadı</span>`;
        if (r.t === "partial") return `<span class="sr-chip sr-amber">½ Eksik</span>`;
        if (r.late) return `<span class="sr-chip sr-red">${r.late} gün gecikti</span>`;
        if (r.left === 0) return `<span class="sr-chip sr-amber">Bugün teslim</span>`;
        if (r.left !== null) return `<span class="sr-chip sr-blue">${r.left} gün kaldı</span>`;
        return `<span class="sr-chip sr-gray">Tarihsiz</span>`;
      };
      const hwRows = hw.rows.map((r, i) => `<tr class="${r.late || r.t === "missing" ? "sr-row-hot" : ""}">
          <td class="sr-num">${i + 1}</td>
          <td><b>${escapeHtml(r.h.subject)}</b>${r.h.student_username ? `<div class="sr-sub">⭐ kişiye özel</div>` : ""}</td>
          <td>${escapeHtml(r.book?.title || "—")}${r.h.unit ? `<div class="sr-sub">${escapeHtml(r.h.unit)}</div>` : ""}</td>
          <td>${escapeHtml(r.h.title || "")}${r.st?.teacher_note ? `<div class="sr-sub">“${escapeHtml(r.st.teacher_note)}”</div>` : ""}</td>
          <td style="white-space:nowrap;">${r.h.created_at ? escapeHtml(fmt(String(r.h.created_at).slice(0, 10))) : "—"}</td>
          <td style="white-space:nowrap;">${r.h.due_date ? escapeHtml(fmt(r.h.due_date)) : "—"}</td>
          <td>${hwStatusChip(r)}</td>
        </tr>`).join("");

      // ders öğretmeni notları
      const notes = (state.homeworkStatus || []).filter(x => x.student_username === stu.username && String(x.teacher_note || "").trim() && (!x.checked_at || String(x.checked_at).slice(0, 10) >= start))
        .map(x => ({ x, h: (state.bookHomeworks || []).find(h => h.id === x.homework_id) })).filter(o => o.h)
        .sort((a, b) => String(b.x.checked_at || "").localeCompare(String(a.x.checked_at || "")));
      const notesBySub = {};
      notes.forEach(o => (notesBySub[o.h.subject] = notesBySub[o.h.subject] || []).push(o));

      // mentör
      const mentor = stu.mentorUsername ? (typeof teacherName === "function" ? teacherName(stu.mentorUsername) : stu.mentorUsername) : "";
      const exams = studentExamsSorted(stu).slice(0, M);
      const weak = computeTopicWeakness(stu).slice(0, 5);
      const kpi = (v, l, cls = "") => `<div class="sr-kpi ${cls}"><b>${v}</b><span>${l}</span></div>`;

      // grafik
      const maxD = Math.max(goal * (cols[0]?.n || 1), ...colTot, 1);
      const W = 640, H = 150, nC = cols.length, bw = Math.max(8, Math.min(54, (W - 40) / nC - 6)), gap = nC > 1 ? (W - 40 - nC * bw) / (nC - 1) : 0;
      const gGoal = goal * (cols[cols.length - 1]?.n || 1), gy = 120 - Math.round(gGoal / maxD * 95);
      const chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Soru sayısı">
        ${colTot.map((v, i) => { const h = Math.round(v / maxD * 95); const x = 20 + i * (bw + gap); const ok = v >= goal * cols[i].n; return `<rect x="${x}" y="${120 - h}" width="${bw}" height="${Math.max(h, 1)}" rx="${Math.min(7, bw / 3)}" fill="${ok ? "#16a34a" : (v ? "#3b82f6" : "#e2e8f0")}"/>${nC <= 16 ? `<text x="${x + bw / 2}" y="${115 - h}" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">${v || ""}</text><text x="${x + bw / 2}" y="138" text-anchor="middle" font-size="9" fill="#64748b">${N <= 14 ? fmtS(cols[i].from) : fmtS(cols[i].from)}</text>` : ""}`; }).join("")}
        <line x1="12" x2="${W - 12}" y1="${gy}" y2="${gy}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5 4"/>
        <text x="${W - 14}" y="${gy - 4}" text-anchor="end" font-size="10" font-weight="700" fill="#b45309">Hedef ${gGoal}</text>
      </svg>`;
      let n = 0; const sec = t => `<h2><span class="sr-badge">${++n}</span> ${t}</h2>`;

      return `
        <div class="sr-head">
          <div class="sr-head-l">
            <img class="sr-emblem" src="img/emblem-128.webp" width="46" height="46" alt="" />
            <div>
              <div class="sr-eyebrow">Öğrenci Raporu • Son ${N} gün</div>
              <h1>${escapeHtml(stu.name)}</h1>
              <div class="sr-meta">No: ${escapeHtml(stu.studentNo || "-")} • ${escapeHtml(stu.branch || "-")} • ${escapeHtml(track)}${track === "YKS" ? " / " + escapeHtml(inferStudentFieldType(stu)) : ""}${mentor ? ` • Mentör: ${escapeHtml(mentor)}` : ""}</div>
            </div>
          </div>
          <div class="sr-head-r">
            <div>${fmt(start)} – ${fmt(today)}</div>
            <small>Hazırlayan: ${escapeHtml(currentUser?.name || "")}<br>${escapeHtml(nowTrTimestamp())}</small>
          </div>
        </div>

        <section class="sr-section sr-mentor">
          <h2>🧭 Mentör Öğretmen Notu${mentor ? ` <small>— ${escapeHtml(mentor)}</small>` : ""}</h2>
          ${stu.specialNote ? `<div class="sr-mentor-note">${escapeHtml(stu.specialNote)}</div>` : `<div class="sr-sub">Mentör notu girilmemiş.</div>`}
          ${stu.actionTask ? `<div class="sr-mentor-task"><b>Bu haftanın görevi:</b> ${escapeHtml(stu.actionTask)}${stu.actionDueDate ? ` <span class="sr-sub">(son: ${escapeHtml(fmt(String(stu.actionDueDate).slice(0, 10)))})</span>` : ""} ${stu.actionCompleted ? `<span class="sr-chip sr-blue">✔ tamamlandı</span>` : `<span class="sr-chip sr-amber">devam ediyor</span>`}</div>` : ""}
        </section>

        <div class="sr-kpis sr-kpis6">
          ${kpi(doneN, `tamamlanan ödev (${N} gün)`, doneN ? "sr-kpi-green" : "")}
          ${kpi(hw.rows.length, "tamamlanmamış ödev", hw.rows.length ? "sr-kpi-red" : "sr-kpi-green")}
          ${kpi(missingDays.length, "soru girilmeyen gün", missingDays.length ? "sr-kpi-red" : "sr-kpi-green")}
          ${kpi(total, `toplam soru (${N} gün)`)}
          ${kpi(Math.round(total / N), "günlük ortalama")}
          ${kpi(`${goalDays}/${N}`, `hedef (${goal}) tutan gün`, goalDays >= N * 0.7 ? "sr-kpi-green" : "")}
        </div>

        <section class="sr-section sr-priority">
          ${sec("Tamamlanmamış Ödevler")}
          ${hw.rows.length ? `<table class="sr-table">
            <thead><tr><th>#</th><th>Ders</th><th>Kitap / Ünite</th><th>Ödev</th><th>Veriliş</th><th>Son gün</th><th>Durum</th></tr></thead>
            <tbody>${hwRows}</tbody></table>
            <div class="sr-foot">${lateN ? `${lateN} ödevin teslim tarihi geçti. ` : ""}Son ${N} günde ${winHws.length} ödev verildi: <b>${doneN}</b> tamamlandı${declaredN ? `, ${declaredN} tanesi öğrenci "yaptım" dedi ve öğretmen kontrolünü bekliyor` : ""}.</div>`
          : `<div class="sr-ok">✔ Tamamlanmamış ödev yok${winHws.length ? ` — son ${N} günde verilen ${winHws.length} ödevin ${doneN} tanesi öğretmen onaylı tamamlandı` : ""}.</div>`}
        </section>

        <section class="sr-section">
          ${sec(`Soru Girilmeyen Günler (${missingDays.length}/${N})`)}
          ${missingDays.length ? `<div class="sr-days">${missingDays.map(d => { const dt = new Date(d + "T12:00:00"); return `<span class="sr-chip sr-red">${SR_DAYS[dt.getDay()]} ${fmtS(d)}</span>`; }).join(" ")}</div>` : `<div class="sr-ok">✔ Son ${N} günün tamamında soru kaydı girildi.</div>`}
        </section>

        <section class="sr-section">
          ${sec(`Son ${N} Günlük Soru Çizelgesi${N > 14 ? " (haftalık)" : ""}`)}
          <table class="sr-table sr-grid">
            <thead><tr><th>Ders</th>${cols.map(c => `<th>${c.label}</th>`).join("")}<th>Toplam</th></tr></thead>
            <tbody>
              ${subjects.map((s, si) => `<tr><td><b>${escapeHtml(s)}</b></td>${grid[si].map(v => `<td style="${heat(v)}">${v || "·"}</td>`).join("")}<td class="sr-tot">${grid[si].reduce((a, b) => a + b, 0)}</td></tr>`).join("")}
            </tbody>
            <tfoot><tr><td>Toplam</td>${colTot.map((v, i) => `<td class="${v >= goal * cols[i].n ? "sr-hit" : (v ? "" : "sr-zero")}">${v}</td>`).join("")}<td class="sr-tot">${total}</td></tr></tfoot>
          </table>
          <div class="sr-chart">${chart}</div>
          <div class="sr-foot">${activeDays}/${N} gün kayıt girildi. Yeşil sütunlar hedefin tutturulduğu ${N > 14 ? "haftalardır" : "günlerdir"}.</div>
        </section>

        <section class="sr-section">
          ${sec("Ders Öğretmenlerinin Notları")}
          ${notes.length ? Object.entries(notesBySub).map(([sub, list]) => `<div class="sr-tnote"><b>${escapeHtml(sub)}</b>${list.slice(0, 8).map(o => `<div class="sr-tnote-row"><span class="sr-sub">${o.x.checked_at ? fmtS(String(o.x.checked_at).slice(0, 10)) : ""} • ${escapeHtml(o.h.title || "")}${o.x.checked_by ? " • " + escapeHtml(o.x.checked_by) : ""}</span><div>“${escapeHtml(o.x.teacher_note)}”</div></div>`).join("")}</div>`).join("") : `<div class="sr-sub">Bu dönemde ders öğretmenlerinin ödev notu yok.</div>`}
        </section>

        <div class="sr-two">
          <section class="sr-section">
            ${sec(`Son ${M} Deneme`)}
            ${exams.length ? `<table class="sr-table"><thead><tr><th>Tarih</th><th>Deneme</th><th>Tür</th><th>Net</th><th>Değişim</th></tr></thead><tbody>${exams.map((e, i) => { const prev = exams.slice(i + 1).find(x => (x.examType || "") === (e.examType || "")); const d = prev ? Number(e.net) - Number(prev.net) : null; return `<tr><td>${escapeHtml(e.date || "")}</td><td>${escapeHtml(e.name || "")}</td><td>${escapeHtml(e.examType || track)}</td><td><b>${Number(e.net || 0).toFixed(2)}</b></td><td>${d === null ? "—" : `<span style="color:${d >= 0 ? "#15803d" : "#b91c1c"}; font-weight:700;">${d >= 0 ? "+" : ""}${d.toFixed(2)}</span>`}</td></tr>`; }).join("")}</tbody></table>` : `<div class="sr-sub">Kayıtlı deneme yok.</div>`}
          </section>
          <section class="sr-section">
            ${sec("Öncelikli Konu Eksikleri")}
            ${weak.length ? `<ol class="sr-list">${weak.map(w => `<li><b>${escapeHtml(w.topic)}</b> <span class="sr-sub">(${escapeHtml(w.subject)}) — ${w.wrong} yanlış</span></li>`).join("")}</ol>` : `<div class="sr-sub">Yanlış defterine konu eklenmemiş.</div>`}
          </section>
        </div>

        <section class="sr-section">
          ${sec("Ödev Karnesi")}
          ${hwReportCardHtml(stu, { print: true, noTitle: true })}
        </section>

        <section class="sr-section">
          <h2>Görüşme Notları</h2>
          <div class="sr-notes"></div>
        </section>
        <div class="report-sign"><div>Mentör / Öğretmen</div><div>Veli</div></div>`;
    }
    function srRerender() {
      const n = document.getElementById("srDaysSel"), m = document.getElementById("srExamsSel");
      if (n) state.srDays = Math.max(1, Math.min(180, Number(n.value) || 7));
      if (m) state.srExams = Math.max(1, Math.min(20, Number(m.value) || 3));
      saveState();
      const ov = document.getElementById("reportOverlay"); const stu = state.students.find(s => s.id === window._srStuId);
      const p = ov?.querySelector(".sr-page"); if (p && stu) p.innerHTML = buildStudentWeeklyReportHtml(stu);
    }

    function openStudentWeeklyReport(studentId) {
      if (!currentUser?.superAdmin) return showNotice("Öğrenci raporunu yalnızca Süper Admin alabilir.");
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Öğrenci raporu");
      window._srStuId = studentId;
      const nd = Number(state.srDays) || 7, ne = Number(state.srExams) || 3;
      ov.innerHTML = `
        <div class="report-toolbar sr-toolbar">
          <div class="sr-ctl">
            <label>Son <input id="srDaysSel" type="number" min="1" max="180" value="${nd}" onchange="srRerender()" /> gün</label>
            <span class="sr-quick">${[7, 14, 30, 60, 90].map(d => `<button type="button" onclick="document.getElementById('srDaysSel').value=${d}; srRerender(); this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on')); this.classList.add('on')" class="${d === nd ? "on" : ""}">${d}</button>`).join("")}</span>
            <label>Son <select id="srExamsSel" onchange="srRerender()">${[1, 3, 5, 10].map(d => `<option value="${d}" ${d === ne ? "selected" : ""}>${d}</option>`).join("")}</select> deneme</label>
          </div>
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=8" alt="" /> Yazdır / PDF</button>
          <button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button>
        </div>
        <div class="report-page sr-page">${buildStudentWeeklyReportHtml(stu)}</div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
      if (typeof loadHomeworkFromCloud === "function" && usingCloudData()) {
        loadHomeworkFromCloud().then(() => { const p = ov.querySelector(".sr-page"); if (p && document.body.contains(ov)) p.innerHTML = buildStudentWeeklyReportHtml(stu); });
      }
    }
