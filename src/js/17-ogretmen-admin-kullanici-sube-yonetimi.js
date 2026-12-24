    // =========================================================
    // ÖĞRETMEN / ADMİN: KULLANICI & ŞUBE YÖNETİMİ
    // =========================================================
    function canTeacherEditStudent(student) {
      if (!currentUser || currentUser.role !== "teacher" || !student) return false;
      if (currentUser.superAdmin) return true;
      return String(student.mentorUsername || "").toLowerCase() === String(currentUser.username || "").toLowerCase();
    }

    async function addTeacherAccount() {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) {
        return alert("Yeni öğretmen hesabı ekleme yetkisi Süper Admin'e aittir.");
      }
      const name = document.getElementById("newTchName").value.trim();
      const username = document.getElementById("newTchUser").value.trim().toLowerCase();
      const password = document.getElementById("newTchPass").value;
      if (!name || !username || !password) return alert("Lütfen ad soyad, kullanıcı adı ve şifre girin.");
      if (state.teachers.some(t => t.username.toLowerCase() === username)) {
        return alert("Bu kullanıcı adı zaten kayıtlı.");
      }
      if (authState.active) {
        if (password.length < 6) return alert("Şifre en az 6 karakter olmalı.");
        if (await pwLeakBlock(password)) return;
        try {
          const res = await callAdminUsers("create_user", { role: "teacher", username, full_name: name, password });
          await syncFromSupabase(false);
          populateTeacherSelectors();
          ["newTchName", "newTchUser", "newTchPass"].forEach(id => { document.getElementById(id).value = ""; });
          showCredentialsModal(res.credentials, `🔑 ${name} öğretmen hesabı oluşturuldu`);
        } catch (err) {
          alert(err.message);
        }
        return;
      }
      const newTeacher = {
        id: "t_" + Date.now(),
        username,
        password,
        name,
        superAdmin: false
      };
      state.teachers.push(newTeacher);
      saveState();
      if (supaClient) {
        try {
          await supaClient.from("profiles").upsert({
            username: newTeacher.username,
            role: "teacher",
            full_name: newTeacher.name,
            is_super_admin: false
          }, { onConflict: "username" });
        } catch (err) {
          console.error(err);
        }
      }
      populateTeacherSelectors();
      document.getElementById("newTchName").value = "";
      document.getElementById("newTchUser").value = "";
      document.getElementById("newTchPass").value = "";
      showNotice(`${name} (${username}) öğretmen hesabı eklendi.`);
    }

    async function resetStudentPassword(studentId) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      if (!canTeacherEditStudent(stu)) {
        return alert("Bu öğrencinin şifresini yalnızca mentör öğretmeni veya Süper Admin sıfırlayabilir.");
      }
      if (authState.active) {
        if (!await uiConfirm(`${stu.name} için yeni geçici şifre oluşturulsun mu? Eski şifre geçersiz olur.`)) return;
        try {
          const res = await callAdminUsers("reset_password", { username: stu.username });
          stu.hasAuth = true;
          saveState();
          renderSuperAdminLists();
          showCredentialsModal(res.credentials, `🔑 ${stu.name} için yeni şifre`);
        } catch (err) {
          alert(err.message);
        }
        return;
      }
      stu.password = "123";
      saveState();
      showNotice(`${stu.name} öğrencisinin şifresi varsayılan (123) olarak sıfırlandı.`);
    }

    function sortStudentsByName() { if (Array.isArray(state.students)) state.students.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "tr", { sensitivity: "base" })); }
    function populateTeacherSelectors() {
      sortStudentsByName();
      try { renderImportLog(); } catch (_) {}
      const bf = document.getElementById("branchFilter");
      if (bf) {
        const prev = bf.value || "ALL";
        bf.innerHTML = '<option value="ALL">Tüm Şubeler</option>' +
          state.branches.map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join("");
        if (state.branches.includes(prev) || prev === "ALL") bf.value = prev;
      }
      const nsb = document.getElementById("newStuBranch");
      if (nsb) {
        nsb.innerHTML = state.branches.map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join("");
      }
      const nsm = document.getElementById("newStuMentor");
      if (nsm) {
        nsm.innerHTML = state.teachers.map(t => `<option value="${escapeHtml(t.username)}">${escapeHtml(t.name)} (${escapeHtml(t.username)})</option>`).join("");
      }
      const es = document.getElementById("examStudentSelect");
      if (es) {
        const prevEx = es.value;
        es.innerHTML = state.students.map(s => {
          const trk = inferStudentTrack(s);
          const fld = trk === "YKS" ? `/${inferStudentFieldType(s)}` : "";
          return `<option value="${escapeHtml(s.id)}">[${escapeHtml(trk)}${escapeHtml(fld)}] ${s.studentNo ? escapeHtml(s.studentNo) + " - " : ""}${escapeHtml(s.name)} (${escapeHtml(s.branch)})</option>`;
        }).join("");
        if (state.students.some(s => s.id === prevEx)) es.value = prevEx;
      }
      const ts = document.getElementById("tchEditStudent");
      if (ts) {
        const prevTs = ts.value;
        ts.innerHTML = state.students.map(s => {
          const trk = inferStudentTrack(s);
          const fld = trk === "YKS" ? `/${inferStudentFieldType(s)}` : "";
          return `<option value="${escapeHtml(s.id)}">[${escapeHtml(trk)}${escapeHtml(fld)}] ${s.studentNo ? escapeHtml(s.studentNo) + " - " : ""}${escapeHtml(s.name)} (${escapeHtml(s.branch)})</option>`;
        }).join("");
        if (state.students.some(s => s.id === prevTs)) ts.value = prevTs;
      }
      renderSuperAdminLists();
      const teDate = document.getElementById("tchEditDate");
      if (teDate && !teDate.value) teDate.value = todayStr(-1);
      const exDate = document.getElementById("examDateInput");
      if (exDate && !exDate.value) exDate.value = todayStr(0);
    }

    function syncChartStudentSelector(targetStudents) {
      const picker = document.getElementById("chartStudentSelect");
      if (!picker || currentUser?.role !== "teacher") return;
      const prev = picker.value;
      picker.innerHTML = targetStudents.length
        ? targetStudents.map(s => `<option value="${escapeHtml(s.id)}">[${escapeHtml(inferStudentTrack(s))}] ${escapeHtml(s.name)} (${escapeHtml(s.branch)})</option>`).join("")
        : `<option value="">Öğrenci yok</option>`;
      if (targetStudents.some(s => s.id === prev)) {
        picker.value = prev;
      } else if (targetStudents[0]) {
        picker.value = targetStudents[0].id;
      }
    }

    function upsertStudentInternal({ name, stuNo = "", branch = "8-A", track = null, fieldType = null, mentorUsername = "yakup", grade = null }) {
      const resolvedGrade = Number(grade) || gradeFromBranch(branch) || null;
      const resolvedTrack = TRACKS.includes(track) ? track : inferStudentTrack({ branch, grade: resolvedGrade });
      const resolvedField = resolvedTrack === "YKS"
        ? (["SAY", "EA", "SOZ"].includes(String(fieldType || "").toUpperCase()) ? String(fieldType).toUpperCase() : "SAY")
        : "LGS";
      const resolvedBranch = branch || (isYksFam(resolvedTrack) ? "YKS-12A" : "8-A");
      if (!state.branches.includes(resolvedBranch)) {
        state.branches.push(resolvedBranch);
      }
      const resolvedMentor = state.teachers.some(t => t.username === mentorUsername)
        ? mentorUsername
        : (currentUser?.username || "yakup");

      let existing = state.students.find(s =>
        (stuNo && String(s.studentNo).trim() === String(stuNo).trim()) ||
        s.name.toLowerCase() === name.toLowerCase()
      );
      let isNew = false;

      if (existing) {
        if (!canTeacherEditStudent(existing)) {
          return { ok: false, reason: `${name} sizin mentör ekibinizde değil.` };
        }
        existing.track = resolvedTrack;
        existing.grade = resolvedGrade || existing.grade || null;
        existing.fieldType = resolvedField;
        existing.studentNo = stuNo ? String(stuNo).trim() : existing.studentNo;
        existing.name = name;
        existing.branch = resolvedBranch;
        existing.mentorUsername = resolvedMentor;
        return { ok: true, student: existing, isNew };
      }

      const baseUser = name.toLowerCase().replace(/[^a-z0-9ğüşöçıİ]/gi, "").slice(0, 12) || ("ogr" + (state.students.length + 1));
      const finalNo = stuNo ? String(stuNo).trim() : String((isYksFam(resolvedTrack) ? 200 : 100) + state.students.length + 1);
      existing = {
        id: "s_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        track: resolvedTrack,
        grade: resolvedGrade,
        fieldType: resolvedField,
        studentNo: finalNo,
        username: `${baseUser}_${finalNo}`,
        password: "123",
        name,
        branch: resolvedBranch,
        mentorUsername: resolvedMentor,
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
      };
      state.students.push(existing);
      isNew = true;
      return { ok: true, student: existing, isNew };
    }

    async function persistStudentsToCloud(studentsArr) {
      if (!supaClient || !studentsArr?.length) return;
      try {
        await supaClient.from("branches").upsert(state.branches.map(name => ({ name })), { onConflict: "school_id,name" });
        await supaClient.from("profiles").upsert(studentsArr.map(s => ({
          username: s.username,
          role: "student",
          full_name: s.name,
          student_no: s.studentNo || "",
          branch: s.branch || "8-A",
          track: s.track || "LGS",
          grade: Number(s.grade) || gradeFromBranch(s.branch) || null,
          field_type: s.track === "YKS" ? (s.fieldType || "SAY") : "LGS",
          mentor_username: s.mentorUsername || "yakup",
          is_super_admin: false
        })), { onConflict: "username" });
      } catch (err) {
        console.error(err);
      }
    }

    async function addOrUpdateStudent() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const track = document.getElementById("newStuTrack")?.value || "LGS";
      const grade = Number(document.getElementById("newStuGrade")?.value) || null;
      const fieldType = document.getElementById("newStuFieldType")?.value || "SAY";
      const stuNo = document.getElementById("newStuNo").value.trim();
      const name = document.getElementById("newStuName").value.trim();
      const branch = document.getElementById("newStuBranch").value;
      const mentorUsername = document.getElementById("newStuMentor").value;
      if (!name) return alert("Lütfen öğrenci adı soyadı girin.");

      const res = upsertStudentInternal({ name, stuNo, branch, track, fieldType, mentorUsername, grade });
      if (!res.ok) return alert(res.reason);

      saveState();
      await finalizeStudentAccounts([res.student], res.isNew ? [res.student] : []);
      populateTeacherSelectors();
      renderDashboard();
      showNotice(`${res.student.name} — ${res.student.track}${res.student.track === "YKS" ? "/" + res.student.fieldType : ""} öğrenci kaydı ${res.isNew ? "eklendi" : "güncellendi"}.`);
    }

    function downloadBulkStudentTemplateExcel(...a) { return withXLSX(() => downloadBulkStudentTemplateExcel__x(...a)); }
    function downloadBulkStudentTemplateExcel__x() {
      if (!window.XLSX) return alert("Excel kütüphanesi yüklenemedi.");
      const rows = [
        ["Ad Soyad", "Öğrenci No", "Şube", "Sınıf", "Kademe", "Alan", "Mentör"],
        ["Ece Aydın", "105", "8-A", "8", "LGS", "LGS", "yakup"],
        ["Kaan Kaya", "203", "YKS-12A", "12", "YKS", "SAY", "yakup"],
        ["Zehra Demir", "204", "YKS-Mezun", "Mezun", "YKS", "EA", "ayse"]
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(rows);
      applyAutoColumnWidths(ws, [
        { "Ad Soyad": "Ece Aydın", "Öğrenci No": "105", "Şube": "8-A", "Kademe": "LGS", "Alan": "LGS", "Mentör": "yakup" }
      ]);
      XLSX.utils.book_append_sheet(wb, ws, "Toplu_Ogrenci");
      XLSX.writeFile(wb, "toplu_ogrenci_sablonu.xlsx");
    }

    // =========================================================
    // 📥 İÇE AKTARMA: ÖNİZLE → DENETLE → ONAYLA (öğrenci & deneme)
    // =========================================================
    let stuImportPending = null;
    const IMP_ST = { new: ["Yeni", "pill-green"], update: ["Güncellenecek", "pill-amber"], same: ["Değişiklik yok", ""], error: ["Hatalı", "pill-red"] };

    function impBackup(kind) {
      const snap = { at: new Date().toISOString(), by: currentUser?.username || "", kind, students: state.students, exams: kind === "exam" ? state.exams : undefined };
      try {
        const key = STORAGE_KEY + "_aktarim_yedek";
        const list = JSON.parse(localStorage.getItem(key) || "[]").slice(-2);
        list.push(snap);
        localStorage.setItem(key, JSON.stringify(list));
      } catch (_) { /* depolama dolu olabilir: indirme düğmesi yine çalışır */ }
      return snap;
    }
    function impDownloadBackup(kind) {
      const snap = { at: new Date().toISOString(), kind, students: state.students, exams: kind === "exam" ? state.exams : undefined };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(snap, null, 1)], { type: "application/json" }));
      a.download = `Aktarim_Oncesi_Yedek_${kind}_${todayStr(0)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
    }
    function impErrorReport(rows, name) {
      const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const csv = "\uFEFF" + [["Satır", "Öğrenci", "Durum", "Açıklama"], ...rows].map(r => r.map(esc).join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = name + ".csv"; document.body.appendChild(a); a.click(); a.remove();
    }
    function impLog(entry) {
      state.importLog = [{ at: nowTrTimestamp(), by: currentUser?.name || currentUser?.username || "", ...entry }, ...(state.importLog || [])].slice(0, 40);
      saveState();
      renderImportLog();
    }
    function renderImportLog() {
      document.querySelectorAll(".imp-log-box").forEach(box => {
        const kind = box.dataset.kind;
        const list = (state.importLog || []).filter(l => !kind || l.kind === kind).slice(0, 6);
        box.innerHTML = list.length ? `<div class="imp-log"><b>🧾 Aktarım geçmişi</b>${list.map(l => `<div>${escapeHtml(l.at)} • ${escapeHtml(l.by)} • ${escapeHtml(l.src || "")}: <span class="ls-ok">${l.added || 0} yeni</span>, ${l.updated || 0} güncellendi${l.skipped ? `, <span class="ls-no">${l.skipped} atlandı</span>` : ""}</div>`).join("")}</div>` : "";
      });
    }
    function impToggleAll(on) { document.querySelectorAll("#hwDialog .imp-chk:not(:disabled)").forEach(c => { c.checked = on; }); impCount(); }
    function impCount() {
      const n = document.querySelectorAll("#hwDialog .imp-chk:checked").length;
      const b = document.getElementById("impGoBtn"); if (b) { b.disabled = !n; b.querySelector("span").textContent = n; }
    }
    function impFilter(k) {
      document.querySelectorAll("#hwDialog tr[data-st]").forEach(tr => { tr.style.display = !k || tr.dataset.st === k ? "" : "none"; });
      document.querySelectorAll("#hwDialog .imp-f").forEach(b => b.classList.toggle("hw-tab-on", b.dataset.k === k));
    }

    // ---------- Öğrenci satırlarını denetle ----------
    function checkStudentRows(rows, src) {
      const tName = u => state.teachers.find(t => lowerU(t.username) === lowerU(u));
      const seenNo = new Map(), seenName = new Map();
      const items = rows.map((r, idx) => {
        const errs = [], warns = [];
        const name = String(r.name || "").replace(/\s+/g, " ").trim();
        const stuNo = String(r.stuNo || "").trim();
        let branch = String(r.branch || "").trim();
        const trackRaw = String(r.track || "").trim().toLocaleUpperCase("tr-TR");
        const track = !trackRaw ? null : (trackRaw.startsWith("ORTA") ? "ORTA" : (/^L[İI]SE/.test(trackRaw) ? "LISE" : trackRaw));
        const fieldRaw = String(r.fieldType || "").trim().toLocaleUpperCase("tr-TR").replace("SÖZ", "SOZ");
        const grade = r.grade ? (/mezun/i.test(String(r.grade)) ? 13 : parseInt(r.grade, 10) || null) : null;
        let mentor = String(r.mentor || "").trim() || currentUser.username;
        if (!name) errs.push("Ad soyad boş");
        else if (name.length < 3 || /\d/.test(name)) warns.push("Ad soyad şüpheli");
        if (stuNo && !/^\d{1,8}$/.test(stuNo)) errs.push(`Öğrenci no geçersiz (${stuNo})`);
        if (track && !TRACKS.includes(track)) errs.push(`Kademe geçersiz (${trackRaw}); LGS, YKS, ORTA ya da LISE olmalı`);
        if (grade && (grade < 5 || grade > 13)) errs.push(`Sınıf geçersiz (${r.grade})`);
        if (!branch) { branch = "8-A"; warns.push("Şube boş → 8-A"); }
        else if (!state.branches.includes(branch)) warns.push(`Yeni şube açılacak: ${branch}`);
        const resTrack = track && TRACKS.includes(track) ? track : inferStudentTrack({ branch, grade });
        if (resTrack === "YKS" && fieldRaw && !["SAY", "EA", "SOZ"].includes(fieldRaw)) warns.push(`Alan geçersiz (${fieldRaw}) → SAY`);
        if (resTrack === "YKS" && !fieldRaw) warns.push("Alan boş → SAY");
        if (!tName(mentor)) { warns.push(`Mentör bulunamadı (${mentor}) → ${currentUser.username}`); mentor = currentUser.username; }
        const gB = gradeFromBranch(branch);
        if (grade && gB && grade !== gB) warns.push(`Sınıf (${grade}) şube adıyla (${branch}) uyuşmuyor`);
        if (stuNo) { if (seenNo.has(stuNo)) errs.push(`Dosyada tekrar eden no (${seenNo.get(stuNo) + 1}. satır)`); else seenNo.set(stuNo, idx); }
        const nk = trLow(name);
        if (name) { if (seenName.has(nk) && !stuNo) errs.push(`Dosyada tekrar eden ad (${seenName.get(nk) + 1}. satır)`); else seenName.set(nk, idx); }
        const ex = state.students.find(s => (stuNo && String(s.studentNo).trim() === stuNo)) || (name ? state.students.find(s => trLow(s.name) === nk) : null);
        if (ex && stuNo && ex.studentNo && String(ex.studentNo).trim() !== stuNo) warns.push(`Aynı adlı öğrencinin no'su farklı (${ex.studentNo}); no güncellenecek`);
        if (ex && !canTeacherEditStudent(ex)) errs.push("Bu öğrenci sizin mentör ekibinizde değil");
        const args = { name, stuNo, branch, track: track && TRACKS.includes(track) ? track : null, fieldType: fieldRaw || null, mentorUsername: mentor, grade };
        let status = errs.length ? "error" : (ex ? "update" : "new");
        const diff = [];
        if (ex && !errs.length) {
          const nf = resTrack === "YKS" ? (["SAY", "EA", "SOZ"].includes(fieldRaw) ? fieldRaw : "SAY") : "LGS";
          const cmp = [["Ad", ex.name, name], ["No", ex.studentNo, stuNo || ex.studentNo], ["Şube", ex.branch, branch], ["Kademe", inferStudentTrack(ex), resTrack], ["Alan", inferStudentFieldType(ex), nf], ["Mentör", ex.mentorUsername, mentor]];
          if (grade) cmp.push(["Sınıf", studentGrade(ex), grade]);
          cmp.forEach(([k, a, b]) => { if (String(a ?? "") !== String(b ?? "")) diff.push(`${k}: ${a || "—"} → ${b || "—"}`); });
          if (!diff.length) status = "same";
        }
        return { idx, row: idx + 1, name, stuNo, branch, track: resTrack, status, errs, warns, diff, args };
      });
      return items;
    }

    function showStudentImportPreview(items, src) {
      stuImportPending = { items, src };
      const c = k => items.filter(i => i.status === k).length;
      const ov = hwDialog("📥 Öğrenci aktarımı — önizleme ve denetim", `
        <div class="ls-kpis">
          <button type="button" class="chip-btn imp-f hw-tab-on" data-k="" onclick="impFilter('')">Tümü ${items.length}</button>
          ${["new", "update", "same", "error"].filter(c).map(k => `<button type="button" class="chip-btn imp-f" data-k="${k}" onclick="impFilter('${k}')">${IMP_ST[k][0]} ${c(k)}</button>`).join("")}
          ${items.some(i => i.warns.length) ? `<span class="pill pill-amber">Uyarılı ${items.filter(i => i.warns.length).length}</span>` : ""}
        </div>
        <small style="color:var(--muted); display:block; margin:4px 0 6px;">Kaynak: ${escapeHtml(src)}. Hiçbir şey henüz kaydedilmedi. Eklenmesini istemediğiniz satırların işaretini kaldırın; hatalı satırlar aktarılmaz. Onayladığınızda önce bu cihaza yedek alınır.</small>
        <div class="table-wrap" style="max-height:50vh; overflow:auto;"><table class="ls-table imp-table"><thead><tr><th><input type="checkbox" checked onchange="impToggleAll(this.checked)" aria-label="Tümünü seç" /></th><th>#</th><th>Öğrenci</th><th>No</th><th>Şube</th><th>Kademe</th><th>Durum</th><th>Denetim</th></tr></thead><tbody>
          ${items.map(i => `<tr data-st="${i.status}" class="${i.status === "error" ? "imp-err" : ""}">
            <td><input type="checkbox" class="imp-chk" data-i="${i.idx}" ${i.status === "new" || i.status === "update" ? "checked" : ""} ${i.status === "error" || i.status === "same" ? "disabled" : ""} onchange="impCount()" /></td>
            <td>${i.row}</td><td><b>${escapeHtml(i.name || "—")}</b></td><td>${escapeHtml(i.stuNo || "otomatik")}</td><td>${escapeHtml(i.branch)}</td><td>${escapeHtml(trackShort(i.track))}</td>
            <td><span class="pill ${IMP_ST[i.status][1]}">${IMP_ST[i.status][0]}</span></td>
            <td class="imp-notes">${[...i.errs.map(e => `<div class="ls-no">✘ ${escapeHtml(e)}</div>`), ...i.diff.map(d => `<div>↻ ${escapeHtml(d)}</div>`), ...i.warns.map(w => `<div class="imp-warn">⚠️ ${escapeHtml(w)}</div>`)].join("") || `<span class="ls-ok">✔</span>`}</td></tr>`).join("")}
        </tbody></table></div>
        <div class="row-actions">
          <button type="button" id="impGoBtn" class="primary" onclick="commitStudentImport()"><img class="si" src="img/si-onay.webp?v=5" alt="" /> Onayla ve <span>0</span> öğrenciyi ekle/güncelle</button>
          <button type="button" class="chip-btn" onclick="impDownloadBackup('student')"><img class="si" src="img/si-indir.webp?v=5" alt="" /> Mevcut listeyi yedekle (.json)</button>
          ${c("error") || items.some(i => i.warns.length) ? `<button type="button" class="chip-btn" onclick="impStudentReport()">Hata/uyarı raporu (.csv)</button>` : ""}
          <button type="button" onclick="closeHwDialog()">Vazgeç</button>
        </div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "1000px";
      impCount();
    }
    function impStudentReport() {
      const items = stuImportPending?.items || [];
      impErrorReport(items.filter(i => i.errs.length || i.warns.length).map(i => [i.row, i.name, IMP_ST[i.status][0], [...i.errs, ...i.warns].join(" | ")]), `Ogrenci_Aktarim_Denetim_${todayStr(0)}`);
    }

    async function commitStudentImport() {
      const p = stuImportPending; if (!p) return;
      const pick = new Set([...document.querySelectorAll("#hwDialog .imp-chk:checked")].map(c => Number(c.dataset.i)));
      const sel = p.items.filter(i => pick.has(i.idx) && (i.status === "new" || i.status === "update"));
      if (!sel.length) return;
      impBackup("student");
      const processed = [], newOnes = []; let added = 0, updated = 0, failed = 0;
      sel.forEach(i => {
        const res = upsertStudentInternal(i.args);
        if (!res.ok) { failed++; return; }
        processed.push(res.student);
        if (res.isNew) { added++; newOnes.push(res.student); } else updated++;
      });
      closeHwDialog(true);
      saveState();
      await finalizeStudentAccounts(processed, newOnes);
      populateTeacherSelectors();
      renderDashboard();
      const skipped = p.items.length - sel.length + failed;
      impLog({ kind: "student", src: p.src, added, updated, skipped });
      stuImportPending = null;
      const ta = document.getElementById("bulkStudentTextInput"); if (ta && p.src === "Metin listesi") ta.value = "";
      showNotice(`✅ Aktarım onaylandı: ${added} yeni, ${updated} güncellendi${skipped ? `, ${skipped} satır aktarılmadı` : ""}. Aktarım öncesi yedek bu cihazda saklandı.`);
    }

    async function importStudentsFromText() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const raw = (document.getElementById("bulkStudentTextInput")?.value || "").trim();
      if (!raw) return alert("Lütfen en az bir öğrenci satırı girin.");
      const rows = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
        const c = (line.includes("|") ? line.split("|") : line.split(/[,;\t]/)).map(x => String(x || "").trim());
        if (c[1] && !/^\d+$/.test(c[1]) && !/\d|mezun/i.test(c[2] || "")) return { name: c[0], stuNo: "", branch: c[1], track: c[2], fieldType: c[3], mentor: c[4] };
        return { name: c[0], stuNo: c[1], branch: c[2], track: c[3], fieldType: c[4], mentor: c[5] };
      });
      showStudentImportPreview(checkStudentRows(rows, "Metin listesi"), "Metin listesi");
    }

    function importStudentsFromExcel(...a) { return withXLSX(() => importStudentsFromExcel__x(...a)); }
    function importStudentsFromExcel__x(event) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const file = event.target.files?.[0];
      if (!file || !window.XLSX) return;
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
          if (!rows.length) return alert("Excel dosyasında satır bulunamadı.");
          const g = (r, ks) => { for (const k of ks) if (String(r[k] ?? "").trim() !== "") return String(r[k]).trim(); return ""; };
          const mapped = rows.map(r => ({
            name: g(r, ["Ad Soyad", "Ad", "Öğrenci", "name"]), stuNo: g(r, ["Öğrenci No", "No", "studentNo"]),
            branch: g(r, ["Şube", "Sube", "branch"]), grade: g(r, ["Sınıf", "Sinif", "grade"]), track: g(r, ["Kademe", "track"]),
            fieldType: g(r, ["Alan", "Alan Türü", "fieldType"]), mentor: g(r, ["Mentör", "Mentor", "mentorUsername"])
          })).filter(r => Object.values(r).some(Boolean));
          showStudentImportPreview(checkStudentRows(mapped, file.name), file.name);
        } catch (err) {
          console.error(err);
          alert("Öğrenci Excel dosyası okunamadı. Dosyanın .xlsx ya da .csv olduğundan emin olun.");
        }
        event.target.value = "";
      };
      reader.readAsArrayBuffer(file);
    }

    async function deleteStudentAccount(studentId) {
      if (!currentUser || currentUser.role !== "teacher" || !currentUser.superAdmin) {
        return alert("Öğrenci silme yetkisi Süper Admin'e aittir.");
      }
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      if (!await uiConfirm(`${stu.name} (${stu.branch}) öğrencisini ve ilişkili kayıtlarını silmek istediğinize emin misiniz?`)) return;
      if (authState.active) {
        try {
          await callAdminUsers("delete_user", { username: stu.username });
        } catch (err) {
          return alert("Silinemedi: " + err.message);
        }
      }
      state.students = state.students.filter(s => s.id !== studentId);
      state.logs = state.logs.filter(l => l.studentId !== studentId && l.username !== stu.username);
      state.exams = state.exams.filter(e => e.studentId !== studentId && e.username !== stu.username);
      saveState();
      populateTeacherSelectors();
      renderDashboard();
      showNotice(`${stu.name} silindi.`);
    }

    async function setTeacherAdmin(username, makeAdmin) {
      if (!currentUser?.superAdmin) return showNotice("Bu işlemi yalnızca Süper Admin yapabilir.");
      if (username === currentUser.username) return showNotice("Kendi yetkinizi buradan değiştiremezsiniz.");
      const t = state.teachers.find(x => x.username === username);
      if (!t) return;
      const msg = makeAdmin
        ? `${t.name} Süper Admin yapılsın mı?\n\nSınav tarihleri, öğrenci ekleme/güncelleme, hesap açma, raporlar ve tüm ödev alanlarında sizinle aynı yetkiye sahip olur. Değişiklik bir sonraki girişinde geçerli olur.`
        : `${t.name} kullanıcısının Süper Admin yetkisi kaldırılsın mı? Normal öğretmen olarak devam eder.`;
      if (!await uiConfirm(msg)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("profiles").update({ is_super_admin: makeAdmin }).eq("username", username).eq("role", "teacher");
        if (error) return alert("Yetki değiştirilemedi: " + error.message);
      }
      t.superAdmin = makeAdmin;
      saveState();
      renderSuperAdminLists();
      if (typeof renderBranchTeacherAdmin === "function") renderBranchTeacherAdmin();
      showNotice(makeAdmin ? `${t.name} artık Süper Admin.` : `${t.name} artık normal öğretmen.`);
    }

    function renderSuperAdminLists() {
      const tList = document.getElementById("superAdminTeacherList");
      if (tList) {
        tList.innerHTML = `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Ad Soyad</th><th>Kullanıcı Adı</th><th>Yetki</th><th>Atanan Öğrenci</th><th>Admin Yetkisi</th><th>İşlem</th></tr></thead>
              <tbody>
                ${state.teachers.map(t => {
                  const cnt = state.students.filter(s => s.mentorUsername === t.username).length;
                  return `<tr><td><strong>${escapeHtml(t.name)}</strong></td><td>${escapeHtml(t.username)}</td><td>${t.superAdmin ? '<span class="pill pill-blue">Süper Admin</span>' : '<span class="pill pill-green">Öğretmen</span>'}</td><td>${cnt}</td><td>${t.username === currentUser?.username ? '<small style="color:var(--muted);">Siz</small>' : (t.superAdmin ? `<button type="button" class="link-btn" style="color:var(--danger);" onclick="setTeacherAdmin('${escapeHtml(t.username)}', false)">Adminliği kaldır</button>` : `<button type="button" class="link-btn" onclick="setTeacherAdmin('${escapeHtml(t.username)}', true)"><img class="si" src="img/si-yildiz.webp?v=5" alt="" /> Admin yap</button>`)}</td><td style="white-space:nowrap;"><button type="button" class="chip-btn" onclick="editTeacherAccount('${escapeHtml(t.username)}')"><img class="si" src="img/si-duzenle.webp?v=5" alt="" /> Güncelle</button>${t.username === currentUser?.username ? "" : ` <button type="button" class="chip-btn" style="color:var(--danger);" onclick="deleteTeacherAccount('${escapeHtml(t.username)}')"><img class="si" src="img/si-sil.webp?v=5" alt="" /> Sil</button>`}</td></tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        `;
      }

      renderAdminStudentList();
    }



    async function addBranch() {
      const name = document.getElementById("newBranchName").value.trim();
      if (!name) return;
      if (!state.branches.includes(name)) {
        state.branches.push(name);
        saveState();
        populateTeacherSelectors();
        if (supaClient) {
          try { await supaClient.from("branches").upsert({ name }, { onConflict: "school_id,name" }); } catch (err) { console.error(err); }
        }
      }
      document.getElementById("newBranchName").value = "";
      renderDashboard();
    }
