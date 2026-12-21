    function sieReadForm() {
      const v = k => (document.getElementById(k)?.value || "").trim();
      const br = v("sieBranch") === NEW_BRANCH ? v("sieNewBranch") : v("sieBranch");
      const track = TRACKS.includes(v("sieTrack")) ? v("sieTrack") : "LGS";
      return { name: v("sieName"), no: v("sieNo"), branch: br, grade: Number(v("sieGrade")) || null, track, field: track === "YKS" ? (v("sieField") || "SAY") : "LGS", mentor: v("sieMentor") };
    }

    function sieChanges(s, f) {
      const ch = [];
      if (f.name !== s.name) ch.push(`Ad: ${s.name} → ${f.name}`);
      if (f.no !== String(s.studentNo || "")) ch.push(`No: ${s.studentNo || "-"} → ${f.no || "-"}`);
      if (f.branch !== s.branch) ch.push(`Şube: ${s.branch || "-"} → ${f.branch || "-"}`);
      if (f.grade && f.grade !== studentGrade(s)) ch.push(`Sınıf: ${gradeLabel(studentGrade(s))} → ${gradeLabel(f.grade)}`);
      if (f.track !== inferStudentTrack(s)) ch.push(`Kademe: ${trackShort(inferStudentTrack(s))} → ${trackShort(f.track)}`);
      if (f.track === "YKS" && f.field !== inferStudentFieldType(s)) ch.push(`Alan: ${inferStudentFieldType(s)} → ${f.field}`);
      if (lowerU(f.mentor) !== lowerU(s.mentorUsername)) ch.push(`Mentör: ${teacherName(s.mentorUsername)} → ${teacherName(f.mentor)}`);
      return ch;
    }

    function sieRefreshSummary(id) {
      const s = state.students.find(x => x.id === id);
      const el = document.getElementById("sieSummary");
      if (!s || !el) return;
      const ch = sieChanges(s, sieReadForm());
      el.innerHTML = ch.length ? `<b>Değişecek:</b> ${ch.map(escapeHtml).join(" • ")}` : `<span style="color:var(--muted);">Henüz değişiklik yok.</span>`;
    }

    async function saveStudentInfo(id) {
      if (!currentUser?.superAdmin) return;
      const s = state.students.find(x => x.id === id);
      if (!s) return;
      const f = sieReadForm();
      if (!f.name) return alert("Ad soyad boş olamaz.");
      if (!f.branch) return alert("Şube seçin ya da yeni şube adı yazın.");
      if (f.no && state.students.some(x => x.id !== id && String(x.studentNo) === f.no)) return alert("Bu öğrenci numarası başka bir öğrencide kayıtlı.");
      const ch = sieChanges(s, f);
      if (!ch.length) { document.getElementById("studentInfoEditor")?.remove(); return showNotice("Değişiklik yok."); }
      if (!confirm(`${s.name} için şu değişiklikler kaydedilsin mi?\n\n• ${ch.join("\n• ")}`)) return;
      const patch = { full_name: f.name, student_no: f.no, branch: f.branch, grade: f.grade, track: f.track, field_type: f.field, mentor_username: f.mentor };
      try {
        await ensureBranchExists(f.branch);
        if (usingCloudData()) {
          const { error } = await supaClient.from("profiles").update(patch).eq("username", s.username);
          if (error) throw new Error(error.message);
        }
      } catch (err) { return alert("Kaydedilemedi: " + (err.message || "")); }
      Object.assign(s, { name: f.name, studentNo: f.no, branch: f.branch, grade: f.grade, track: f.track, fieldType: f.field, mentorUsername: f.mentor });
      saveState();
      document.getElementById("studentInfoEditor")?.remove();
      populateTeacherSelectors();
      renderDashboard();
      showNotice(`✅ ${f.name}: ${ch.join(" • ")}`);
    }

    // ---------- Öğrenci listesi: arama, filtre, toplu değişiklik ----------
    function renderAdminStudentList() {
      const sList = document.getElementById("superAdminStudentList");
      if (!sList) return;
      const q = trLow(state.stuListQ || "");
      const brF = state.stuListBr || "";
      const allBr = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      const filtered = state.students
        .filter(s => state.activeTrackFilter === "ALL" || inferStudentTrack(s) === state.activeTrackFilter)
        .filter(s => !brF || s.branch === brF)
        .filter(s => !q || trLow(`${s.name} ${s.studentNo} ${s.username} ${s.mentorUsername}`).includes(q))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      stuListSel = new Set([...stuListSel].filter(id => state.students.some(s => s.id === id)));
      const isSA = Boolean(currentUser?.superAdmin);
      const allOn = filtered.length && filtered.every(s => stuListSel.has(s.id));
      window.__stuListIds = filtered.map(s => s.id);
      sList.innerHTML = `
        <div class="grid" style="grid-template-columns: minmax(180px, 2fr) minmax(130px, 1fr); align-items:end; margin-bottom:8px;">
          <div><label for="stuListQ">Ara</label><input id="stuListQ" value="${escapeHtml(state.stuListQ || "")}" placeholder="Ad, numara, kullanıcı adı, mentör…" oninput="state.stuListQ=this.value; clearTimeout(window.__slq); window.__slq=setTimeout(() => { window.__slqFocus = true; renderAdminStudentList(); }, 250);" /></div>
          <div><label for="stuListBr">Şube</label><select id="stuListBr" onchange="state.stuListBr=this.value; renderAdminStudentList();"><option value="">Tüm şubeler</option>${allBr.map(b => `<option ${b === brF ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select></div>
        </div>
        ${isSA ? `<div class="bulk-bar ${stuListSel.size ? "on" : ""}">
          <b>${stuListSel.size ? `${stuListSel.size} öğrenci seçili` : "Toplu değişiklik için öğrenci seçin"}</b>
          <select id="bulkBranch" aria-label="Yeni şube" onchange="document.getElementById('bulkNewBranch').classList.toggle('hidden', this.value !== '${NEW_BRANCH}')">${branchOptionsHtml("", true)}</select>
          <input id="bulkNewBranch" class="hidden" placeholder="Yeni şube adı" maxlength="30" style="max-width:150px;" />
          <select id="bulkMentor" aria-label="Yeni mentör">${mentorOptionsHtml("", true)}</select>
          <select id="bulkGrade" aria-label="Yeni sınıf düzeyi"><option value="">— sınıf düzeyi değiştirme —</option>${gradeOptionsHtml(0)}</select>
          <select id="bulkTrack" aria-label="Yeni kademe"><option value="">— kademe değiştirme —</option><option value="ORTA">Ortaokul (5–7)</option><option value="LGS">LGS (8)</option><option value="LISE">Lise (9–11)</option><option value="YKS:SAY">YKS • Sayısal</option><option value="YKS:EA">YKS • Eşit Ağırlık</option><option value="YKS:SOZ">YKS • Sözel</option></select>
          <button type="button" class="primary" onclick="applyBulkStudentChange()" ${stuListSel.size ? "" : "disabled"}>Seçilenlere uygula</button>
          ${stuListSel.size ? `<button type="button" class="chip-btn" onclick="stuListSel.clear(); renderAdminStudentList();">Seçimi temizle</button>` : ""}
        </div>` : ""}
        <div class="table-wrap">
          <table>
            <thead><tr>${isSA ? `<th style="width:28px;"><input type="checkbox" aria-label="Tümünü seç" ${allOn ? "checked" : ""} onchange="toggleAllStu(this.checked)" style="width:auto; min-height:0;" /></th>` : ""}<th>Sınıf / Kademe</th><th>No</th><th>Ad Soyad</th><th>Şube</th><th>Mentör</th><th>${authState.active ? "Hesap" : "Şifre"}</th><th>İşlem</th></tr></thead>
            <tbody>
              ${filtered.map(s => {
                const trk = inferStudentTrack(s);
                const fld = trk === "YKS" ? ` ${inferStudentFieldType(s)}` : "";
                const canEdit = canTeacherEditStudent(s);
                const sid = escapeHtml(s.id);
                return `<tr class="${stuListSel.has(s.id) ? "row-sel" : ""}">
                  ${isSA ? `<td><input type="checkbox" aria-label="${escapeHtml(s.name)} seç" ${stuListSel.has(s.id) ? "checked" : ""} onchange="this.checked ? stuListSel.add('${sid}') : stuListSel.delete('${sid}'); renderAdminStudentList();" style="width:auto; min-height:0;" /></td>` : ""}
                  <td><span class="pill ${isYksFam(trk) ? "pill-purple" : "pill-blue"}">${escapeHtml(gradeLabel(studentGrade(s)))} • ${escapeHtml(trackShort(trk))}${escapeHtml(fld)}</span></td>
                  <td>${escapeHtml(s.studentNo || "-")}</td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td>${escapeHtml(s.branch)}</td>
                  <td>${escapeHtml(teacherName(s.mentorUsername))}</td>
                  <td>${authState.active ? (s.hasAuth ? '<span class="pill pill-green">🔒 Hesap aktif</span>' : '<span class="pill pill-amber">Hesap yok</span>') : `<code>${escapeHtml(s.password || "123")}</code>`}</td>
                  <td style="white-space:nowrap;">
                    ${isSA ? `<button type="button" class="link-btn" onclick="openStudentInfoEditor('${sid}')"><img class="si" src="img/si-duzenle.webp?v=2" alt="" /> Düzenle</button>` : ""}
                    ${canEdit ? `<button type="button" class="link-btn" onclick="resetStudentPassword('${sid}')">${authState.active && !s.hasAuth ? "Hesap Aç" : "Şifre Sıfırla"}</button>` : ""}
                    ${isSA ? `<button type="button" class="link-btn" onclick="openStudentWeeklyReport('${sid}')">📄 Rapor</button> <button type="button" class="danger" style="padding:5px 9px; min-height:30px;" onclick="deleteStudentAccount('${sid}')">Sil</button>` : ""}
                  </td>
                </tr>`;
              }).join("") || `<tr><td colspan="8" style="color:var(--muted);">Bu filtrede öğrenci yok.</td></tr>`}
            </tbody>
          </table>
        </div>
        <small style="color:var(--muted); display:block; margin-top:6px;">${filtered.length} öğrenci gösteriliyor. Yıl sonunda sınıf atlatmak için şubeyi filtreleyip "Tümünü seç" ve yeni şubeyi seçerek tek seferde taşıyabilirsiniz.</small>`;
      if (window.__slqFocus) { window.__slqFocus = false; const inp = document.getElementById("stuListQ"); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
    }

    function toggleAllStu(on) {
      (window.__stuListIds || []).forEach(id => on ? stuListSel.add(id) : stuListSel.delete(id));
      renderAdminStudentList();
    }

    async function applyBulkStudentChange() {
      if (!currentUser?.superAdmin) return;
      const studs = state.students.filter(s => stuListSel.has(s.id));
      if (!studs.length) return alert("Önce öğrenci seçin.");
      const brSel = document.getElementById("bulkBranch")?.value || "";
      const branch = brSel === NEW_BRANCH ? (document.getElementById("bulkNewBranch")?.value || "").trim() : brSel;
      if (brSel === NEW_BRANCH && !branch) return alert("Yeni şube adını yazın.");
      const mentor = document.getElementById("bulkMentor")?.value || "";
      const trSel = document.getElementById("bulkTrack")?.value || "";
      const grSel = Number(document.getElementById("bulkGrade")?.value) || 0;
      const patch = {};
      const desc = [];
      if (branch) { patch.branch = branch; desc.push(`şube → ${branch}`); }
      if (mentor) { patch.mentor_username = mentor; desc.push(`mentör → ${teacherName(mentor)}`); }
      if (grSel) {
        patch.grade = grSel; desc.push(`sınıf → ${gradeLabel(grSel)}`);
        if (!trSel) { const t = trackForGrade(grSel); patch.track = t; if (t !== "YKS") patch.field_type = "LGS"; desc.push(`kademe → ${trackShort(t)}`); }
      }
      if (trSel) {
        const [t, f] = trSel.split(":");
        patch.track = t; patch.field_type = t === "YKS" ? (f || "SAY") : "LGS";
        desc.push(`kademe → ${trackShort(t)}${t === "YKS" ? " " + patch.field_type : ""}`);
      }
      if (!desc.length) return alert("Değiştirilecek en az bir alan seçin (şube, sınıf düzeyi, mentör ya da kademe).");
      if (!confirm(`${studs.length} öğrenci için: ${desc.join(", ")}\n\n${studs.slice(0, 12).map(s => "• " + s.name + " (" + s.branch + ")").join("\n")}${studs.length > 12 ? `\n… ve ${studs.length - 12} öğrenci daha` : ""}\n\nUygulansın mı?`)) return;
      try {
        if (patch.branch) await ensureBranchExists(patch.branch);
        if (usingCloudData()) {
          const { error } = await supaClient.from("profiles").update(patch).in("username", studs.map(s => s.username));
          if (error) throw new Error(error.message);
        }
      } catch (err) { return alert("Uygulanamadı: " + (err.message || "")); }
      studs.forEach(s => {
        if (patch.branch) s.branch = patch.branch;
        if (patch.mentor_username) s.mentorUsername = patch.mentor_username;
        if (patch.grade) s.grade = patch.grade;
        if (patch.track) { s.track = patch.track; if (patch.field_type) s.fieldType = patch.field_type; }
      });
      stuListSel.clear();
      saveState();
      populateTeacherSelectors();
      renderDashboard();
      showNotice(`✅ ${studs.length} öğrenci güncellendi: ${desc.join(", ")}`);
    }

    // =========================================================
    // DÖNEM SONU: SINIF ATLATMA (Süper Admin)
    // =========================================================
    let termExclude = new Set();

    function promotedBranch(branch, newGrade) {
      if (newGrade >= 13) return "Mezun";
      const b = String(branch || "");
      const m = b.match(/(\d{1,2})/);
      if (m && Number(m[1]) >= 5 && Number(m[1]) <= 12) return b.replace(m[1], String(newGrade));
      return `${newGrade}-${b || "A"}`;
    }

    function termPlan() {
      return state.students.map(s => {
        const g = studentGrade(s);
        if (!g || g >= 13) return { s, skip: true, reason: g >= 13 ? "Mezun" : "Sınıf düzeyi bilinmiyor" };
        const ng = g + 1;
        const nt = trackForGrade(ng);
        return { s, g, ng, nb: promotedBranch(s.branch, ng), nt, nf: nt === "YKS" ? (["SAY", "EA", "SOZ"].includes(String(s.fieldType)) ? s.fieldType : "SAY") : "LGS" };
      }).sort((a, b) => String(a.s.branch).localeCompare(String(b.s.branch), "tr", { numeric: true }) || String(a.s.name).localeCompare(String(b.s.name), "tr"));
    }

    function renderTermPanel() {
      const box = document.getElementById("termBox");
      if (!box || !currentUser?.superAdmin) return;
      const plan = termPlan();
      const act = plan.filter(p => !p.skip && !termExclude.has(p.s.id));
      const byBr = {};
      plan.filter(p => !p.skip).forEach(p => { const k = `${p.s.branch} → ${p.nb}`; byBr[k] = (byBr[k] || 0) + (termExclude.has(p.s.id) ? 0 : 1); });
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Yıl sonunda tüm öğrencileri bir üst sınıfa geçirir: şube adı güncellenir (7-A → 8-A, 12-A → Mezun) ve kademe kendiliğinden değişir (7 → LGS, 8 → Lise, 11 → YKS). Sınıf tekrarı yapacak öğrencilerin işaretini kaldırın. İşlemden önce otomatik yedek alınır. Öğrencilerin tüm geçmiş kayıtları korunur.</small>
        <div class="ls-kpis">${Object.entries(byBr).map(([k, n]) => `<span class="pill pill-blue">${escapeHtml(k)}: ${n}</span>`).join("") || `<span class="pill">Geçirilecek öğrenci yok</span>`}</div>
        <div class="table-wrap" style="max-height:380px; overflow:auto;"><table class="ls-table"><thead><tr><th style="width:28px;"></th><th>Öğrenci</th><th>Şu an</th><th>Yeni</th></tr></thead><tbody>
          ${plan.map(p => p.skip
            ? `<tr style="opacity:.55;"><td></td><td>${escapeHtml(p.s.name)}</td><td>${escapeHtml(p.s.branch || "")}</td><td>${escapeHtml(p.reason)} — değişmez</td></tr>`
            : `<tr><td><input type="checkbox" style="width:auto; min-height:0;" ${termExclude.has(p.s.id) ? "" : "checked"} onchange="this.checked ? termExclude.delete('${escapeHtml(p.s.id)}') : termExclude.add('${escapeHtml(p.s.id)}'); renderTermPanel();" aria-label="${escapeHtml(p.s.name)} sınıf atlasın" /></td>
                <td><b>${escapeHtml(p.s.name)}</b> <small style="color:var(--muted);">${escapeHtml(p.s.studentNo || "")}</small></td>
                <td>${escapeHtml(p.s.branch || "")} <small>(${gradeLabel(p.g)}, ${trackShort(inferStudentTrack(p.s))})</small></td>
                <td>${termExclude.has(p.s.id) ? `<span style="color:var(--muted);">Sınıf tekrarı — değişmez</span>` : `<b>${escapeHtml(p.nb)}</b> <small>(${gradeLabel(p.ng)}, ${trackShort(p.nt)})</small>`}</td></tr>`).join("")}
        </tbody></table></div>
        <div class="row-actions"><button type="button" class="primary" onclick="applyTermPromotion()" ${act.length ? "" : "disabled"}>🎓 Yedek al ve ${act.length} öğrenciyi sınıf atlat</button></div>
        <small style="color:var(--muted);">Not: Sınıf ders öğretmeni atamaları şube adına bağlıdır (örneğin 8-A Matematik öğretmeni 8-A'da kalır). Yeni oluşan şubeler için Sınıf Ders Öğretmenleri tablosunu kontrol edin.</small>`;
    }

    async function applyTermPromotion() {
      if (!currentUser?.superAdmin) return;
      const act = termPlan().filter(p => !p.skip && !termExclude.has(p.s.id));
      if (!act.length) return;
      if (!confirm(`${act.length} öğrenci bir üst sınıfa geçirilecek.\n\nÖnce tam yedek alınacak. Devam edilsin mi?`)) return;
      try {
        if (usingCloudData()) {
          const { error } = await supaClient.rpc("make_backup", { p_kind: "donem" });
          if (error) throw new Error("Yedek alınamadı, işlem yapılmadı: " + error.message);
        }
        for (const nb of Array.from(new Set(act.map(p => p.nb)))) await ensureBranchExists(nb);
        let done = 0;
        for (const p of act) {
          const patch = { grade: p.ng, branch: p.nb, track: p.nt, field_type: p.nf };
          if (usingCloudData()) {
            const { error } = await supaClient.from("profiles").update(patch).eq("username", p.s.username);
            if (error) throw new Error(`${p.s.name}: ${error.message} (${done} öğrenci geçirildi)`);
          }
          Object.assign(p.s, { grade: p.ng, branch: p.nb, track: p.nt, fieldType: p.nf });
          done++;
        }
        termExclude.clear();
        saveState();
        populateTeacherSelectors();
        renderDashboard();
        renderTermPanel();
        showNotice(`🎓 ${done} öğrenci bir üst sınıfa geçirildi. Yedek alındı.`);
      } catch (err) {
        saveState();
        alert(err.message || String(err));
        renderTermPanel();
      }
    }

    // =========================================================
    // AŞAMA 2: TOPLU DENEME AKTARIMI • SINIF ANALİZİ • PUAN SİMÜLATÖRÜ
    // =========================================================

    // ---------- (4) Deneme sonuçlarını Excel/CSV'den toplu alma ----------
    const EXAM_SUBJECT_ALIASES = {
      "Türkçe": ["türkçe", "turkce", "tr"], "Matematik": ["matematik", "mat"], "Fen Bilimleri": ["fen bilimleri", "fen"],
      "İnkılap Tarihi": ["inkılap tarihi", "inkılap", "inkilap", "ink", "tc inkılap", "t c inkılap"], "Din Kültürü": ["din kültürü", "din kulturu", "din"],
      "İngilizce": ["ingilizce", "ing", "yabancı dil", "yabanci dil"], "Sosyal Bilgiler": ["sosyal bilgiler", "sosyal", "sos"],
      "TYT Türkçe": ["tyt türkçe", "türkçe", "turkce"], "TYT Sosyal": ["tyt sosyal", "sosyal bilimler", "sosyal"], "TYT Matematik": ["tyt matematik", "temel matematik", "matematik", "mat"],
      "TYT Fen": ["tyt fen", "fen bilimleri", "fen"], "AYT Matematik": ["ayt matematik", "matematik", "mat"], "AYT Fizik": ["ayt fizik", "fizik"],
      "AYT Kimya": ["ayt kimya", "kimya"], "AYT Biyoloji": ["ayt biyoloji", "biyoloji"], "AYT Edebiyat-Sosyal": ["ayt edebiyat sosyal", "edebiyat sosyal", "edebiyat", "türk dili ve edebiyatı"]
    };
    const EXAM_TEMPLATE_KINDS = {
      LGS: { label: "LGS (8. sınıf)", track: "LGS", type: "LGS", field: "LGS" },
      ORTA: { label: "Ortaokul (5–7) deneme", track: "ORTA", type: "LGS", field: "LGS" },
      TYT: { label: "TYT (Lise / YKS)", track: "YKS", type: "TYT", field: "SAY" },
      "AYT-SAY": { label: "AYT Sayısal", track: "YKS", type: "AYT", field: "SAY" },
      "AYT-EA": { label: "AYT Eşit Ağırlık", track: "YKS", type: "AYT", field: "EA" },
      "AYT-SOZ": { label: "AYT Sözel", track: "YKS", type: "AYT", field: "SOZ" }
    };
    let examImportPending = null;

    function normHdr(h) {
      return String(h || "").toLocaleLowerCase("tr-TR").replace(/[_\-\.\/\(\)]+/g, " ").replace(/\s+/g, " ").trim();
    }
    function examColumnMap(headers, key) {
      // Ders için olası D / Y sütunlarını (önce tam, sonra "başlıyor" eşleşmesi) sırayla döndürür
      const aliases = (EXAM_SUBJECT_ALIASES[key] || [key.toLocaleLowerCase("tr-TR")]).map(normHdr);
      const out = { D: [], Y: [] };
      const parsed = headers.map(h => { const m = normHdr(h).match(/^(.*?)\s*(d|doğru|dogru|y|yanlış|yanlis)$/); return m ? { h, name: m[1].trim(), kind: /^(d|doğru|dogru)$/.test(m[2]) ? "D" : "Y" } : null; }).filter(Boolean);
      parsed.forEach(p => { if (p.name && aliases.includes(p.name)) out[p.kind].push(p.h); });
      parsed.forEach(p => { if (p.name && !out[p.kind].includes(p.h) && aliases.some(a => a.length >= 3 && p.name.startsWith(a))) out[p.kind].push(p.h); });
      return out;
    }
    function firstFilled(r, cols) { for (const c of cols) if (r[c] !== undefined && String(r[c]).trim() !== "") return r[c]; return ""; }

    function downloadExamTemplate(...a) { return withXLSX(() => downloadExamTemplate__x(...a)); }
    function downloadExamTemplate__x() {
      if (!window.XLSX) return alert("Excel kütüphanesi yüklenemedi; internet bağlantınızı kontrol edin.");
      const kindKey = document.getElementById("examTplKind")?.value || "LGS";
      const k = EXAM_TEMPLATE_KINDS[kindKey];
      const br = document.getElementById("examTplBranch")?.value || "";
      const subs = getExamSubjectsForConfig(k.track === "YKS" && kindKey === "TYT" ? "YKS" : k.track, k.type, k.field);
      const head = ["Öğrenci No", "Ad Soyad", "Şube", "Deneme Adı", "Tarih", "Oturum", ...subs.flatMap(s => [`${s.key} D`, `${s.key} Y`])];
      const studs = state.students.filter(s => (!br || s.branch === br) && canTeacherEditStudent(s))
        .filter(s => kindKey === "TYT" ? isYksFam(inferStudentTrack(s)) : (k.track === "YKS" ? inferStudentTrack(s) === "YKS" : inferStudentTrack(s) === k.track))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      const rows = [head, ...studs.map(s => [s.studentNo || "", s.name, s.branch || "", "", todayStr(0), k.type, ...subs.flatMap(() => ["", ""])])];
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = head.map((h, i) => ({ wch: i === 1 ? 24 : Math.max(8, String(h).length + 2) }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Deneme");
      XLSX.writeFile(wb, `Deneme_Sablonu_${kindKey}${br ? "_" + br : ""}.xlsx`);
    }

    function importExamsFromExcel(...a) { return withXLSX(() => importExamsFromExcel__x(...a)); }
    function importExamsFromExcel__x(event) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const file = event.target.files?.[0];
      if (!file) return;
      if (!window.XLSX) { event.target.value = ""; return alert("Excel kütüphanesi yüklenemedi; internet bağlantınızı kontrol edin."); }
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
          if (!rows.length) return alert("Dosyada satır bulunamadı.");
          examImportSrc = file.name;
          prepareExamImport(rows);
        } catch (err) {
          console.error(err);
          alert("Dosya okunamadı. Excel (.xlsx) ya da CSV olduğundan emin olun.");
        }
        event.target.value = "";
      };
      reader.readAsArrayBuffer(file);
    }

    let examImportSrc = "";
    function prepareExamImport(rows) {
      const headers = Array.from(new Set(rows.flatMap(r => Object.keys(r || {}))));
      const defName = (document.getElementById("examImportName")?.value || "").trim();
      const defDate = document.getElementById("examImportDate")?.value || todayStr(0);
      const pick = (r, names) => { for (const n of names) { const h = headers.find(x => normHdr(x) === normHdr(n)); if (h && String(r[h]).trim() !== "") return r[h]; } return ""; };
      const items = rows.map((r, idx) => {
        const no = String(pick(r, ["Öğrenci No", "No", "Numara", "Okul No", "Öğrenci Numarası"])).trim();
        const nm = String(pick(r, ["Ad Soyad", "Adı Soyadı", "Öğrenci", "Öğrenci Adı", "Ad"])).trim();
        if (!no && !nm) return null;
        const stu = state.students.find(s => no && String(s.studentNo).trim() === no) || state.students.find(s => nm && trLow(s.name) === trLow(nm));
        const base = { idx, no, nm, stu };
        if (!stu) return { ...base, status: "nomatch" };
        if (!canTeacherEditStudent(stu)) return { ...base, status: "noauth" };
        const track = inferStudentTrack(stu);
        const ses = String(pick(r, ["Oturum", "Tür", "Sınav Türü"]) || "").toLocaleUpperCase("tr-TR");
        const examType = isYksFam(track) ? (ses.includes("AYT") ? "AYT" : "TYT") : "LGS";
        const fieldType = track === "YKS" ? inferStudentFieldType(stu) : "LGS";
        const subDefs = getExamSubjectsForConfig(track, examType, fieldType);
        const subjectMap = {};
        const warn = [];
        let found = 0;
        subDefs.forEach(s => {
          const cm = examColumnMap(headers, s.key);
          const dv = firstFilled(r, cm.D), yv = firstFilled(r, cm.Y);
          if (dv !== "" || yv !== "") found++;
          let c = Math.max(0, parseInt(dv, 10) || 0);
          let w = Math.max(0, parseInt(yv, 10) || 0);
          if (c > s.max) { warn.push(`${s.key}: doğru ${c} > ${s.max}`); c = s.max; }
          if (c + w > s.max) { warn.push(`${s.key}: D+Y ${c + w} > ${s.max}`); w = s.max - c; }
          subjectMap[s.key] = { correct: c, wrong: w };
        });
        if (!found) return { ...base, status: "nocols" };
        let date = pick(r, ["Tarih", "Sınav Tarihi"]);
        if (typeof date === "number") { const d = XLSX.SSF?.parse_date_code?.(date); date = d ? `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}` : defDate; }
        date = String(date || defDate).slice(0, 10);
        if (/^\d{2}[.\/]\d{2}[.\/]\d{4}$/.test(date)) date = `${date.slice(6, 10)}-${date.slice(3, 5)}-${date.slice(0, 2)}`;
        const name = String(pick(r, ["Deneme Adı", "Deneme", "Sınav Adı", "Sınav"]) || defName || "İçe Aktarılan Deneme").trim();
        const puanRaw = pick(r, ["Puan", "LGS Puanı", "TYT Puanı"]);
        const payload = buildExamPayload(stu, name, date, subjectMap, puanRaw !== "" && !Number.isNaN(Number(puanRaw)) ? Number(puanRaw) : null,
          String(pick(r, ["Hata Etiketi"]) || "Genel Değerlendirme"), String(pick(r, ["Konu Notu", "Not"]) || ""), examType, fieldType);
        return { ...base, status: "ok", payload, warn };
      }).filter(Boolean);
      const seen = new Map();
      items.forEach(i => {
        i.notes = [];
        if (i.status !== "ok") return;
        const p = i.payload;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || isNaN(new Date(p.date + "T12:00:00"))) { i.status = "baddate"; return; }
        if (p.date > todayStr(0)) i.warn.push(`Tarih ileri bir gün (${p.date})`);
        if (p.date < todayStr(-400)) i.warn.push(`Tarih çok eski (${p.date})`);
        const key = `${p.username}|${p.name}|${p.date}|${p.examType}`;
        if (seen.has(key)) { i.status = "dupfile"; i.dupOf = seen.get(key) + 2; return; }
        seen.set(key, i.idx);
        if (!(p.correct + p.wrong)) i.warn.push("Tüm dersler boş (0 doğru 0 yanlış)");
        const ex = state.exams.find(x => x.username === p.username && x.name === p.name && x.date === p.date && (x.examType || "LGS") === p.examType);
        if (ex) { i.update = true; i.notes.push(`Mevcut kayıt güncellenecek (${Number(ex.net).toFixed(2)} → ${p.net.toFixed(2)} net)`); }
      });
      examImportPending = items;
      const ok = items.filter(i => i.status === "ok");
      const lab = { nomatch: "Öğrenci bulunamadı", noauth: "Yetkiniz yok (mentör değilsiniz)", nocols: "Ders sütunu bulunamadı", baddate: "Tarih okunamadı", dupfile: "Dosyada tekrar eden satır" };
      const kpi = [["", "Tümü", items.length], ["ok", "Yeni", ok.filter(i => !i.update).length], ["upd", "Güncellenecek", ok.filter(i => i.update).length], ["warn", "Uyarılı", ok.filter(i => i.warn.length).length], ["bad", "Aktarılmayacak", items.length - ok.length]].filter(k => k[2] || !k[0]);
      const st = i => i.status !== "ok" ? "bad" : (i.warn.length ? "warn" : (i.update ? "upd" : "ok"));
      const ov = hwDialog("📥 Deneme aktarımı — önizleme ve denetim", `
        <div class="ls-kpis">${kpi.map(([k, l, n]) => `<button type="button" class="chip-btn imp-f ${!k ? "hw-tab-on" : ""}" data-k="${k}" onclick="impFilter('${k}')">${l} ${n}</button>`).join("")}</div>
        <small style="color:var(--muted); display:block; margin:4px 0 6px;">Hiçbir şey henüz kaydedilmedi. Netler kademeye göre hesaplandı (LGS/Ortaokul: 3 yanlış 1 doğruyu, TYT/AYT: 4 yanlış 1 doğruyu götürür). İstemediğiniz satırların işaretini kaldırın; onayladığınızda önce bu cihaza yedek alınır.</small>
        <div class="table-wrap" style="max-height:50vh; overflow:auto;"><table class="ls-table imp-table"><thead><tr><th><input type="checkbox" checked onchange="impToggleAll(this.checked)" aria-label="Tümünü seç" /></th><th>#</th><th>Öğrenci</th><th>Deneme</th><th>Tür</th><th>Net</th><th>Ders netleri</th><th>Denetim</th></tr></thead><tbody>
          ${items.map(i => i.status === "ok"
            ? `<tr data-st="${st(i)}"><td><input type="checkbox" class="imp-chk" data-i="${i.idx}" checked onchange="impCount()" /></td><td>${i.idx + 2}</td><td><b>${escapeHtml(i.stu.name)}</b> <small>${escapeHtml(i.stu.branch || "")}</small></td><td>${escapeHtml(i.payload.name)}<br><small>${escapeHtml(i.payload.date)}</small></td><td>${escapeHtml(i.payload.examType)}</td><td><b>${i.payload.net.toFixed(2)}</b></td>
                <td style="font-size:0.74rem;">${Object.entries(i.payload.subjects).map(([k, v]) => `${escapeHtml(k.replace(/^(TYT|AYT) /, ""))} ${Number(v.net).toFixed(1)}`).join(" • ")}</td>
                <td class="imp-notes">${[...i.notes.map(n => `<div>↻ ${escapeHtml(n)}</div>`), ...i.warn.map(w => `<div class="imp-warn">⚠️ ${escapeHtml(w)}</div>`)].join("") || `<span class="ls-ok">✔</span>`}</td></tr>`
            : `<tr data-st="bad" class="imp-err"><td><input type="checkbox" disabled /></td><td>${i.idx + 2}</td><td>${escapeHtml(i.nm || i.no)}</td><td colspan="4"></td><td><span class="ls-no">✘ ${lab[i.status]}${i.dupOf ? ` (${i.dupOf}. satır ile aynı)` : ""}</span></td></tr>`).join("")}
        </tbody></table></div>
        <div class="row-actions">
          <button type="button" id="impGoBtn" class="primary" onclick="commitExamImport()"><img class="si" src="img/si-onay.webp?v=2" alt="" /> Onayla ve <span>0</span> denemeyi aktar</button>
          <button type="button" class="chip-btn" onclick="impDownloadBackup('exam')"><img class="si" src="img/si-indir.webp?v=2" alt="" /> Mevcut kayıtları yedekle (.json)</button>
          ${items.length - ok.length || ok.some(i => i.warn.length) ? `<button type="button" class="chip-btn" onclick="impExamReport()">Hata/uyarı raporu (.csv)</button>` : ""}
          <button type="button" onclick="closeHwDialog()">Vazgeç</button>
        </div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "1040px";
      examImportPending.src = examImportSrc || "Excel";
      impCount();
    }
    function impExamReport() {
      const lab = { nomatch: "Öğrenci bulunamadı", noauth: "Yetki yok", nocols: "Ders sütunu yok", baddate: "Tarih okunamadı", dupfile: "Tekrar eden satır" };
      impErrorReport((examImportPending || []).filter(i => i.status !== "ok" || i.warn.length).map(i => [i.idx + 2, i.stu?.name || i.nm || i.no, i.status === "ok" ? "Uyarılı" : "Aktarılmadı", i.status === "ok" ? i.warn.join(" | ") : lab[i.status]]), `Deneme_Aktarim_Denetim_${todayStr(0)}`);
    }

    async function commitExamImport() {
      const pick = new Set([...document.querySelectorAll("#hwDialog .imp-chk:checked")].map(c => Number(c.dataset.i)));
      const all = examImportPending || [];
      const ok = all.filter(i => i.status === "ok" && pick.has(i.idx));
      if (!ok.length) return;
      impBackup("exam");
      const touched = []; let upd = 0;
      ok.forEach((i, n) => {
        const exObj = { id: "ex_xl_" + Date.now() + "_" + n, ...i.payload };
        const dupIdx = state.exams.findIndex(x => x.username === exObj.username && x.name === exObj.name && x.date === exObj.date && (x.examType || "LGS") === exObj.examType);
        if (dupIdx >= 0) { exObj.id = state.exams[dupIdx].id; state.exams[dupIdx] = exObj; upd++; } else state.exams.push(exObj);
        touched.push(exObj);
      });
      saveState();
      closeHwDialog();
      showNotice(`📥 ${touched.length} deneme aktarılıyor…`);
      let queued = 0;
      for (const ex of touched) { try { if (!(await upsertExamToCloud(ex))) queued++; } catch (e) { queued++; console.error("exam import", e); } }
      impLog({ kind: "exam", src: all.src || "Excel", added: touched.length - upd, updated: upd, skipped: all.length - touched.length });
      examImportPending = null;
      renderDashboard();
      showNotice(queued ? `⚠️ ${touched.length - queued} deneme buluta yazıldı; ${queued} kayıt bağlantı sorunu nedeniyle sırada bekliyor (bağlantı gelince otomatik gönderilecek).` : `✅ ${touched.length} deneme kaydı aktarıldı.`);
    }

    // ---------- (5) Sınıf geneli konu & ders analizi ----------
    function analysisBranches() {
      const brs = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean)));
      if (currentUser?.superAdmin) return brs.sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      const mine = new Set(myTeachBranches());
      state.students.filter(s => lowerU(s.mentorUsername) === lowerU(currentUser?.username)).forEach(s => mine.add(s.branch));
      return brs.filter(b => mine.has(b)).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
    }

    function renderClassAnalysis() {
      const box = document.getElementById("classAnalysisBox");
      if (!box || currentUser?.role !== "teacher") return;
      const brs = analysisBranches();
      if (!brs.length) { box.innerHTML = `<div style="color:var(--muted);">Analiz için sınıfınız yok.</div>`; return; }
      const cls = brs.includes(state.anBranch) ? state.anBranch : brs[0];
      const studs = state.students.filter(s => s.branch === cls);
      const track = studs[0] ? inferStudentTrack(studs[0]) : "LGS";
      // Deneme: her öğrencinin son 3 denemesinin ders ortalaması (en yaygın tür)
      const exams = studs.flatMap(s => studentExamsSorted(s).slice(0, 3).map(e => ({ s, e })));
      const typeCount = {};
      exams.forEach(({ e }) => { typeCount[e.examType || "LGS"] = (typeCount[e.examType || "LGS"] || 0) + 1; });
      const type = Object.entries(typeCount).sort((a, b) => b[1] - a[1])[0]?.[0] || (isYksFam(track) ? "TYT" : "LGS");
      const subDefs = getExamSubjectsForConfig(track, type, "SAY");
      const subStats = subDefs.map(sd => {
        const vals = exams.filter(({ e }) => (e.examType || "LGS") === type && e.subjects?.[sd.key]).map(({ e }) => Number(e.subjects[sd.key].net) || 0);
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        return { key: sd.key, max: sd.max, avg, pct: avg === null ? null : Math.round(avg / sd.max * 100), n: vals.length };
      }).sort((a, b) => (a.pct ?? 999) - (b.pct ?? 999));
      // Konu eksikleri (yanlış defteri)
      const agg = {};
      studs.forEach(s => (computeTopicWeakness(s) || []).forEach(w => {
        const k = w.subject + "||" + w.topic;
        const o = (agg[k] = agg[k] || { subject: w.subject, topic: w.topic, students: new Set(), wrong: 0, reasons: {} });
        o.students.add(s.name); o.wrong += Number(w.wrong) || 0; o.reasons[w.mainReason] = (o.reasons[w.mainReason] || 0) + 1;
      }));
      const subjF = state.anSubject || "";
      const topics = Object.values(agg).filter(t => !subjF || t.subject === subjF)
        .sort((a, b) => b.students.size - a.students.size || b.wrong - a.wrong).slice(0, 15);
      const subjList = Array.from(new Set(Object.values(agg).map(t => t.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      const color = p => p === null ? "#cbd5e1" : (p >= 70 ? "#16a34a" : (p >= 45 ? "#f59e0b" : "#dc2626"));
      box.innerHTML = `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); align-items:end; margin-bottom:8px;">
          <div><label for="anBranch">Sınıf</label><select id="anBranch" onchange="state.anBranch=this.value; renderClassAnalysis();">${brs.map(b => `<option ${b === cls ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select></div>
          <div><label for="anSubject">Konu analizinde ders</label><select id="anSubject" onchange="state.anSubject=this.value; renderClassAnalysis();"><option value="">Tüm dersler</option>${subjList.map(x => `<option ${x === subjF ? "selected" : ""}>${escapeHtml(x)}</option>`).join("")}</select></div>
        </div>
        <div class="an-grid">
          <div class="an-card">
            <div class="hw-step-t">📊 Deneme ders başarısı <small>(${escapeHtml(cls)} • ${escapeHtml(type)} • öğrenci başına son 3 deneme)</small></div>
            ${subStats.some(x => x.avg !== null) ? subStats.map(x => `<div class="an-row"><span class="an-lab">${escapeHtml(x.key.replace(/^(TYT|AYT) /, ""))}</span><div class="hw-rc-bar"><span style="width:${x.pct ?? 0}%; background:${color(x.pct)};"></span></div><span class="an-val">${x.avg === null ? "—" : `${x.avg.toFixed(1)}/${x.max} <small>%${x.pct}</small>`}</span></div>`).join("")
              : `<div style="color:var(--muted); font-size:0.86rem;">Bu sınıfta deneme kaydı yok.</div>`}
            ${subStats[0]?.avg !== null && subStats[0] ? `<div class="an-tip">💡 Sınıfın en zayıf dersi: <b>${escapeHtml(subStats[0].key.replace(/^(TYT|AYT) /, ""))}</b> (%${subStats[0].pct}). Tekrar planında önceliklendirin.</div>` : ""}
          </div>
          <div class="an-card">
            <div class="hw-step-t">🎯 Ortak konu eksikleri <small>(yanlış defterinden, ${studs.length} öğrenci)</small></div>
            ${topics.length ? `<table class="ls-table"><thead><tr><th>Konu</th><th>Öğrenci</th><th>Yanlış</th><th>En sık neden</th><th></th></tr></thead><tbody>
              ${topics.map(t => { const reason = Object.entries(t.reasons).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
                return `<tr><td><b>${escapeHtml(t.topic)}</b><br><small style="color:var(--muted);">${escapeHtml(t.subject)}</small></td><td title="${escapeHtml([...t.students].join(", "))}">${t.students.size}/${studs.length}</td><td>${t.wrong}</td><td style="font-size:0.78rem;">${escapeHtml(reason)}</td>
                  <td>${canTeachIn(t.subject, cls) ? `<button type="button" class="chip-btn" data-s="${escapeHtml(t.subject)}" data-t="${escapeHtml(t.topic)}" onclick="assignTopicToClass('${escapeHtml(cls)}', this.dataset.s, this.dataset.t)"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Ödev ver</button>` : ""}</td></tr>`; }).join("")}
            </tbody></table>` : `<div style="color:var(--muted); font-size:0.86rem;">Öğrenciler yanlış defterine konu ekledikçe burada sınıfın ortak eksikleri listelenir.</div>`}
          </div>
        </div>`;
    }

    function assignTopicToClass(cls, subject, topic) {
      const book = myBooks().find(b => b.subject === subject && !b.student_username && (!b.branch || b.branch === cls) && b.track === inferStudentTrack(state.students.find(s => s.branch === cls) || { branch: cls }));
      switchSectionTab("homework");
      switchHwSubTab(book ? "give" : "books");
      if (!book) return showNotice(`${subject} için önce bir kaynak kitap ekleyin; sonra bu konudan ödev verebilirsiniz.`);
      hwDraft.classes = new Set([cls]);
      hwDraft.bookId = book.id;
      hwDraft.units = new Set();
      renderHomeworkForm();
      pickWeakTopic(topic);
      document.getElementById("hwFormWrap")?.scrollIntoView({ behavior: "smooth" });
      showNotice(`📋 ${cls} • ${subject} • "${topic}" seçildi. Son günü belirleyip ödevi verin.`);
    }

    // ---------- (1) Puan / hedef simülatörü ----------
    const SIM_COEF = {
      LGS: { "Türkçe": 4, "Matematik": 4, "Fen Bilimleri": 4, "İnkılap Tarihi": 1, "Din Kültürü": 1, "İngilizce": 1 },
      ORTA: { "Türkçe": 4, "Matematik": 4, "Fen Bilimleri": 4, "Sosyal Bilgiler": 1, "Din Kültürü": 1, "İngilizce": 1 },
      TYT: { "TYT Türkçe": 3.3, "TYT Sosyal": 3.4, "TYT Matematik": 3.3, "TYT Fen": 3.4 }
    };
    function simKind(stu) {
      const t = inferStudentTrack(stu);
      return t === "ORTA" ? "ORTA" : (isYksFam(t) ? "TYT" : "LGS");
    }
    function simDefs(stu) {
      const k = simKind(stu), t = inferStudentTrack(stu);
      return getExamSubjectsForConfig(t, k === "TYT" ? "TYT" : "LGS", "SAY").map(s => ({ ...s, coef: SIM_COEF[k][s.key] || 1 }));
    }
    function simScore(kind, defs, nets) {
      if (kind === "TYT") return Math.min(500, 100 + defs.reduce((a, d) => a + d.coef * (Number(nets[d.key]) || 0), 0));
      const maxW = defs.reduce((a, d) => a + d.coef * d.max, 0) || 1;
      const w = defs.reduce((a, d) => a + d.coef * (Number(nets[d.key]) || 0), 0);
      return Math.min(500, 100 + w / maxW * 400);
    }
    function simBaseNets(stu, defs) {
      const kind = simKind(stu);
      const ex = studentExamsSorted(stu).filter(e => (e.examType || "LGS") === (kind === "TYT" ? "TYT" : "LGS")).slice(0, 3);
      const out = {};
      defs.forEach(d => { const v = ex.map(e => Number(e.subjects?.[d.key]?.net)).filter(x => !Number.isNaN(x)); out[d.key] = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 4) / 4 : 0; });
      return { nets: out, n: ex.length };
    }
    const simState = {};

    function renderScoreSimulator(stu, boxId) {
      const box = document.getElementById(boxId);
      if (!box || !stu) return;
      const defs = simDefs(stu), kind = simKind(stu);
      const st = simState[boxId] && simState[boxId].u === stu.username ? simState[boxId] : (simState[boxId] = { u: stu.username, ...simBaseNets(stu, defs), target: Number(stu.targetScore) || 0 });
      const score = simScore(kind, defs, st.nets);
      const base = simBaseNets(stu, defs);
      const baseScore = simScore(kind, defs, base.nets);
      // Hedef için en verimli dağıtım (katsayı yüksek + boşluk büyük olan derse önce)
      let plan = [], reach = null;
      if (st.target > 0) {
        const nets = { ...st.nets };
        const order = defs.slice().sort((a, b) => b.coef - a.coef || (b.max - (nets[b.key] || 0)) - (a.max - (nets[a.key] || 0)));
        let guard = 0;
        while (simScore(kind, defs, nets) < st.target && guard++ < 2000) {
          const d = order.find(x => (nets[x.key] || 0) + 0.25 <= x.max);
          if (!d) break;
          nets[d.key] = (nets[d.key] || 0) + 0.25;
        }
        reach = simScore(kind, defs, nets) >= st.target;
        plan = defs.map(d => ({ key: d.key, plus: Math.round(((nets[d.key] || 0) - (st.nets[d.key] || 0)) * 4) / 4 })).filter(p => p.plus > 0);
      }
      const id = boxId;
      box.innerHTML = `<div class="sim">
        <div class="sim-head"><b>🎯 Puan & hedef simülatörü</b> <small>${kind === "TYT" ? "TYT ham puanı" : (kind === "ORTA" ? "deneme puanı" : "LGS puanı")} — yaklaşık tahmin</small></div>
        <div class="sim-score"><span class="sim-big">${score.toFixed(1)}</span><span>${base.n ? `son ${base.n} deneme ortalamasına göre: <b>${baseScore.toFixed(1)}</b>` : "henüz deneme yok; netleri deneyerek görebilirsiniz"}</span></div>
        <div class="sim-grid">${defs.map(d => `<label class="sim-in"><span>${escapeHtml(d.key.replace(/^TYT /, ""))} <small>×${d.coef} • en çok ${d.max}</small></span>
          <input type="number" min="0" max="${d.max}" step="0.25" value="${st.nets[d.key] ?? 0}" data-k="${escapeHtml(d.key)}" oninput="simSet('${id}', this.dataset.k, this.value)" /></label>`).join("")}</div>
        <div class="sim-target">
          <label>Hedef puan <input type="number" min="100" max="500" step="1" value="${st.target || ""}" placeholder="örn. ${kind === "TYT" ? "380" : "450"}" onchange="simTarget('${id}', this.value)" /></label>
          <button type="button" class="chip-btn" onclick="simReset('${id}')">↺ Ortalamaya dön</button>
        </div>
        ${st.target > 0 ? `<div class="sim-plan ${reach ? "ok" : "bad"}">${reach
          ? (plan.length ? `Hedefe ulaşmak için yaklaşık <b>+${plan.reduce((a, p) => a + p.plus, 0).toFixed(2)} net</b> gerekiyor. En verimli dağıtım: ${plan.map(p => `<b>${escapeHtml(p.key.replace(/^TYT /, ""))} +${p.plus}</b>`).join(" • ")}` : `🎉 Bu netlerle hedefe ulaşılıyor.`)
          : `Bu hedef, tüm derslerde tam net ile bile tahmini puanın üzerinde.`}
          ${currentUser?.role === "student" && reach ? `<div style="margin-top:6px;"><button type="button" class="success" onclick="simSaveTarget('${id}')">🎯 Bunu hedefim yap (${(defs.reduce((a, d) => a + (st.nets[d.key] || 0), 0) + plan.reduce((a, p) => a + p.plus, 0)).toFixed(1)} net)</button></div>` : ""}
        </div>` : ""}
        <small style="color:var(--muted); display:block; margin-top:6px;">Tahmin, katsayılı netlerle yapılan yaklaşık bir hesaptır; resmî puan, sınavın ortalamasına ve standart sapmasına göre her yıl değişir. Hedef okulun taban puanını güncel tercih kılavuzundan kontrol edin.</small>
      </div>`;
      box.dataset.stu = stu.username;
    }
    function simStu(id) { const u = document.getElementById(id)?.dataset.stu; return state.students.find(s => s.username === u); }
    function simSet(id, k, v) {
      const st = simState[id]; if (!st) return;
      st.nets[k] = Math.max(0, Number(v) || 0);
      clearTimeout(st.t); st.t = setTimeout(() => { const a = document.activeElement?.dataset?.k; renderScoreSimulator(simStu(id), id); if (a) { const inp = document.querySelector(`#${id} input[data-k="${CSS.escape(a)}"]`); inp?.focus(); } }, 350);
    }
    function simTarget(id, v) { const st = simState[id]; if (!st) return; st.target = Math.max(0, Math.min(500, Number(v) || 0)); renderScoreSimulator(simStu(id), id); }
    function simReset(id) { const stu = simStu(id); delete simState[id]; renderScoreSimulator(stu, id); }
    function simSaveTarget(id) {
      const stu = simStu(id), st = simState[id];
      if (!stu || !st || currentUser?.role !== "student") return;
      const defs = simDefs(stu), kind = simKind(stu);
      const nets = { ...st.nets };
      const order = defs.slice().sort((a, b) => b.coef - a.coef);
      let guard = 0;
      while (simScore(kind, defs, nets) < st.target && guard++ < 2000) { const d = order.find(x => (nets[x.key] || 0) + 0.25 <= x.max); if (!d) break; nets[d.key] += 0.25; }
      const total = Math.round(defs.reduce((a, d) => a + (nets[d.key] || 0), 0) * 2) / 2;
      const netInp = document.getElementById("stuTargetNetInput"), labInp = document.getElementById("stuTargetGoalLabel");
      if (netInp) netInp.value = total;
      if (labInp && !labInp.value.trim()) labInp.value = `${st.target} puan hedefi`;
      stu.targetScore = st.target;
      saveStudentSelfGrowth();
    }

    // =========================================================
    // İLETİŞİM: 📣 DUYURULAR • 💬 MESAJLAR • 📅 GÖRÜŞMELER
    // =========================================================
    function commState() { return (state.comm = state.comm || { ann: [], reads: [], msgs: [], slots: [] }); }
    function commRole() { return currentUser?.role === "teacher" ? "teacher" : (currentUser?.role === "parent" ? "parent" : "student"); }
    function commStudent() {
      if (!currentUser || currentUser.role === "teacher") return null;
      return currentUser.role === "parent" ? getLinkedStudentForParent() : state.students.find(s => s.id === currentUser.id);
    }
    function commMe() { return currentUser?.role === "teacher" ? currentUser.username : (commStudent()?.username || ""); }
    function fmtDT(iso) { try { return new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (_) { return iso || ""; } }
    function fmtDayLong(iso) { try { return new Date(iso).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" }); } catch (_) { return iso || ""; } }
    function fmtHM(iso) { try { return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } }
    function newCommId() { return newUuid(); }

    async function loadCommFromCloud() {
      if (!usingCloudData() || !currentUser) { ensureLocalComm(); return; }
      try {
        const since = new Date(Date.now() - 60 * 864e5).toISOString();
        const [a, r, m, s] = await Promise.all([
          supaClient.from("announcements").select("*").order("created_at", { ascending: false }).limit(200),
          supaClient.from("announcement_reads").select("*").limit(10000),
          supaClient.from("messages").select("*").gte("created_at", new Date(Date.now() - 180 * 864e5).toISOString()).order("created_at").limit(3000),
          supaClient.from("meeting_slots").select("*").gte("starts_at", since).order("starts_at").limit(1000)
        ]);
        const c = commState();
        cloudResultsFail("mesajlar", a, r, m, s);
        if (!a.error) c.ann = a.data || [];
        if (!r.error) c.reads = r.data || [];
        if (!m.error) c.msgs = m.data || [];
        if (!s.error) c.slots = s.data || [];
        saveState();
      } catch (err) { cloudLoadFail("mesajlar", err); }
    }

    function ensureLocalComm() {
      const c = commState();
      if (usingCloudData() || c.seeded || DEFAULT_SUPABASE_URL) return;
      c.seeded = true;
      const d = n => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(15, 0, 0, 0); return x.toISOString(); };
      c.ann.push({ id: newCommId(), created_by: "yakup", title: "Veli toplantısı", body: "Cuma 17:00'de okul konferans salonunda 8. sınıf veli toplantımız var. Katılımınız önemli.", track: "", branch: "", audience: "all", pinned: true, expires_on: null, created_at: new Date().toISOString() });
      c.ann.push({ id: newCommId(), created_by: "ayse", title: "Fen deneyi malzemeleri", body: "Pazartesi Basınç deneyi için pet şişe getirelim.", track: "", branch: "8-A", audience: "student", pinned: false, expires_on: null, created_at: new Date(Date.now() - 864e5).toISOString() });
      [1, 1, 2].forEach((n, i) => { const t = new Date(d(n)); t.setMinutes(i === 1 ? 20 : 0); c.slots.push({ id: newCommId(), teacher_username: "ayse", starts_at: t.toISOString(), duration_min: 20, place: "Okul — rehberlik odası", status: "open", student_username: null, family_note: "", created_at: new Date().toISOString() }); });
      c.msgs.push({ id: newCommId(), student_username: "ahmet", teacher_username: "yakup", sender_role: "teacher", body: "Merhaba, Ahmet bu hafta matematik ödevlerini çok güzel yaptı. Üslü ifadeler tekrarına devam edelim.", created_at: new Date(Date.now() - 3 * 3600e3).toISOString(), read_at: null });
      saveState();
    }

    // ---------- Kimlerle iletişim kurulabilir ----------
    function familyTeachers(stu) {
      if (!stu) return [];
      const set = new Set();
      if (stu.mentorUsername) set.add(lowerU(stu.mentorUsername));
      classTeacherRows().filter(r => r.branch === stu.branch).forEach(r => set.add(lowerU(r.teacher_username)));
      state.teachers.filter(t => t.superAdmin).forEach(t => set.add(lowerU(t.username)));
      return state.teachers.filter(t => set.has(lowerU(t.username))).map(t => {
        const subs = classTeacherRows().filter(r => r.branch === stu.branch && lowerU(r.teacher_username) === lowerU(t.username)).map(r => r.subject);
        const roleTxt = [lowerU(stu.mentorUsername) === lowerU(t.username) ? "Mentör" : "", subs.join(", "), t.superAdmin && !subs.length && lowerU(stu.mentorUsername) !== lowerU(t.username) ? "Yönetici" : ""].filter(Boolean).join(" • ");
        return { username: t.username, name: t.name, roleTxt };
      });
    }
    function teacherContacts() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      if (currentUser.superAdmin) return state.students.slice();
      const brs = new Set(myTeachBranches());
      return state.students.filter(s => brs.has(s.branch) || lowerU(s.mentorUsername) === lowerU(currentUser.username));
    }
    function announceTargets() {
      if (currentUser?.superAdmin) {
        return [["", "Tüm okul"], ...TRACKS.map(t => ["T:" + t, `Tüm ${trackShort(t)} öğrencileri`]), ...allClassBranches().map(b => ["B:" + b, b])];
      }
      const brs = new Set(myTeachBranches());
      state.students.filter(s => lowerU(s.mentorUsername) === lowerU(currentUser?.username)).forEach(s => brs.add(s.branch));
      return [...brs].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr", { numeric: true })).map(b => ["B:" + b, b]);
    }

    // ---------- Duyurular ----------
    function annVisible(a) {
      if (a.expires_on && a.expires_on < todayStr(0)) return currentUser?.role === "teacher" && (lowerU(a.created_by) === lowerU(currentUser.username) || currentUser.superAdmin);
      if (currentUser?.role === "teacher") return true;
      const stu = commStudent(); if (!stu) return false;
      const role = commRole();
      if (a.audience === "teacher" || (a.audience !== "all" && a.audience !== role)) return false;
      if (a.track && inferStudentTrack(stu) !== a.track) return false;
      if (a.branch && stu.branch !== a.branch) return false;
      return true;
    }
    function annRead(a) {
      const me = commMe(), role = commRole();
      return commState().reads.some(r => r.announcement_id === a.id && r.username === me && r.role === role);
    }
    function annUnreadCount() {
      if (currentUser?.role === "teacher") return 0;
      return commState().ann.filter(a => annVisible(a) && !annRead(a)).length;
    }
    function annTargetLabel(a) {
      const where = a.branch ? a.branch : (a.track ? `Tüm ${trackShort(a.track)}` : "Tüm okul");
      const who = { all: "öğrenci + veli", student: "öğrenciler", parent: "veliler", teacher: "öğretmenler" }[a.audience] || a.audience;
      return `${where} • ${who}`;
    }

    function renderAnnPane(isTeacher) {
      const c = commState();
      const list = c.ann.filter(annVisible).sort((a, b) => (b.pinned - a.pinned) || String(b.created_at).localeCompare(String(a.created_at)));
      const targets = isTeacher ? announceTargets() : [];
      const form = isTeacher ? (targets.length ? `<div class="comm-form">
          <div class="grid" style="grid-template-columns: 2fr 1fr 1fr; align-items:end;">
            <div><label for="annTitle">Başlık</label><input id="annTitle" maxlength="120" placeholder="Örn: Yarın deneme sınavı var" /></div>
            <div><label for="annTarget">Kime</label><select id="annTarget">${targets.map(([v, l]) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`).join("")}</select></div>
            <div><label for="annAudience">Görsün</label><select id="annAudience"><option value="all">Öğrenci + veli</option><option value="parent">Yalnızca veliler</option><option value="student">Yalnızca öğrenciler</option>${currentUser.superAdmin ? `<option value="teacher">Öğretmenler</option>` : ""}</select></div>
          </div>
          <label for="annBody" style="margin-top:6px;">Mesaj</label><textarea id="annBody" maxlength="2000" rows="3" placeholder="Duyuru metni"></textarea>
          <div class="row-actions" style="align-items:center;">
            <label style="display:flex; gap:6px; align-items:center; margin:0; font-weight:600;"><input type="checkbox" id="annPinned" style="width:auto; min-height:0;" /> 📌 Sabitle</label>
            <label style="display:flex; gap:6px; align-items:center; margin:0; font-weight:600;">Son gün <input type="date" id="annExpires" style="max-width:160px;" /></label>
            <button type="button" class="primary" onclick="postAnnouncement()">📣 Duyuruyu yayınla</button>
          </div>
          <small style="color:var(--muted);">Duyuru uygulamada görünür ve Telegram'a bağlı öğrenci/velilere anında gönderilir.</small>
        </div>` : `<div class="info-box" style="margin:0 0 10px;">Duyuru yapabilmek için en az bir sınıfta ders öğretmeni ya da mentör olmanız gerekir.</div>`) : "";
      const items = list.map(a => {
        const mine = isTeacher && (lowerU(a.created_by) === lowerU(currentUser.username) || currentUser.superAdmin);
        const readers = isTeacher ? c.reads.filter(r => r.announcement_id === a.id && r.role !== "teacher").length : 0;
        const unread = !isTeacher && !annRead(a);
        return `<div class="comm-ann ${a.pinned ? "pinned" : ""} ${unread ? "unread" : ""}">
          <div class="comm-ann-head"><b>${a.pinned ? "📌 " : ""}${escapeHtml(a.title)}</b>${unread ? ` <span class="pill pill-blue">Yeni</span>` : ""}<small>${escapeHtml(teacherName(a.created_by))} • ${escapeHtml(fmtDT(a.created_at))}</small></div>
          ${a.body ? `<div class="comm-ann-body">${escapeHtml(a.body).replace(/\n/g, "<br>")}</div>` : ""}
          <div class="comm-ann-foot"><small>${escapeHtml(annTargetLabel(a))}${a.expires_on ? ` • son gün ${escapeHtml(ddmm(a.expires_on))}` : ""}${isTeacher ? ` • 👁 ${readers} kişi okudu` : ""}</small>
            ${mine ? `<span><button type="button" class="chip-btn" onclick="toggleAnnPin('${escapeHtml(a.id)}')">${a.pinned ? "Sabitlemeyi kaldır" : "📌 Sabitle"}</button> <button type="button" class="chip-btn" onclick="deleteAnnouncement('${escapeHtml(a.id)}')">Sil</button></span>` : ""}</div>
        </div>`;
      }).join("");
      if (!isTeacher) setTimeout(markAnnouncementsRead, 1500);
      return form + (items || `<div style="color:var(--muted); padding:8px;">Henüz duyuru yok.</div>`);
    }

    async function postAnnouncement() {
      const title = (document.getElementById("annTitle")?.value || "").trim();
      const body = (document.getElementById("annBody")?.value || "").trim();
      if (!title) return alert("Başlık yazın.");
      const tv = document.getElementById("annTarget")?.value || "";
      const row = { id: newCommId(), created_by: currentUser.username, title, body, track: tv.startsWith("T:") ? tv.slice(2) : "", branch: tv.startsWith("B:") ? tv.slice(2) : "",
        audience: document.getElementById("annAudience")?.value || "all", pinned: Boolean(document.getElementById("annPinned")?.checked),
        expires_on: document.getElementById("annExpires")?.value || null, created_at: new Date().toISOString() };
      if (usingCloudData()) {
        const { error } = await supaClient.from("announcements").insert(row);
        if (error) return alert("Duyuru yayınlanamadı: " + error.message);
      }
      commState().ann.unshift(row);
      saveState();
      renderCommAll();
      showNotice(`📣 Duyuru yayınlandı: ${annTargetLabel(row)}.`);
    }
    function canEditAnn(a) { return Boolean(a && currentUser?.role === "teacher" && (currentUser.superAdmin || lowerU(a.created_by) === lowerU(currentUser.username))); }
    async function deleteAnnouncement(id) {
      if (!canEditAnn(commState().ann.find(x => x.id === id))) return alert("Bu duyuruyu yalnızca yazan öğretmen ya da yönetici silebilir.");
      if (!confirm("Duyuru silinsin mi?")) return;
      if (usingCloudData()) { const { error } = await supaClient.from("announcements").delete().eq("id", id); if (error) return alert(error.message); }
      const c = commState(); c.ann = c.ann.filter(a => a.id !== id); saveState(); renderCommAll();
    }
    async function toggleAnnPin(id) {
      const a = commState().ann.find(x => x.id === id); if (!a) return;
      if (!canEditAnn(a)) return alert("Sabitleme yalnızca duyuruyu yazan öğretmen ya da yönetici içindir.");
      if (usingCloudData()) { const { error } = await supaClient.from("announcements").update({ pinned: !a.pinned }).eq("id", id); if (error) return alert(error.message); }
      a.pinned = !a.pinned; saveState(); renderCommAll();
    }
    async function markAnnouncementsRead() {
      if (!currentUser || currentUser.role === "teacher") return;
      const c = commState(), me = commMe(), role = commRole();
      const rows = c.ann.filter(a => annVisible(a) && !annRead(a)).map(a => ({ announcement_id: a.id, username: me, role, read_at: new Date().toISOString() }));
      if (!rows.length) return;
      if (usingCloudData()) { const { error } = await supaClient.from("announcement_reads").upsert(rows, { onConflict: "announcement_id,username,role", ignoreDuplicates: true }); if (error) return; }
      c.reads.push(...rows); saveState(); updateCommBadges();
    }

    // ---------- Mesajlar ----------
    function threadKey(stuU, tchU) { return `${stuU}||${lowerU(tchU)}`; }
    function myThreads() {
      const c = commState(), isT = currentUser?.role === "teacher";
      const me = lowerU(commMe());
      const by = {};
      c.msgs.forEach(m => {
        if (isT ? lowerU(m.teacher_username) !== me && !currentUser.superAdmin : m.student_username !== commMe()) return;
        if (isT && lowerU(m.teacher_username) !== me) return; // admin yalnızca kendi yazışmalarını listeler
        const k = threadKey(m.student_username, m.teacher_username);
        (by[k] = by[k] || []).push(m);
      });
      return by;
    }
    function msgUnread(m) {
      if (m.read_at) return false;
      return currentUser?.role === "teacher" ? m.sender_role !== "teacher" : m.sender_role === "teacher";
    }
    function msgUnreadCount() { return Object.values(myThreads()).flat().filter(msgUnread).length; }

    function renderMsgPane(isTeacher) {
      const th = myThreads();
      const sel = state.commThread || "";
      let contacts;
      if (isTeacher) {
        const studs = teacherContacts();
        const keys = new Set(Object.keys(th));
        contacts = Object.entries(th).map(([k, ms]) => { const [su] = k.split("||"); const s = state.students.find(x => x.username === su); return { k, title: s?.name || su, sub: s ? `${s.branch} • ${s.studentNo || ""}` : "", last: ms[ms.length - 1], unread: ms.filter(msgUnread).length }; })
          .sort((a, b) => String(b.last.created_at).localeCompare(String(a.last.created_at)));
        // Yeni başlatılan (henüz mesajı olmayan) yazışma: listede en üste geçici kişi olarak ekle
        const draftStu = sel && !th[sel] ? studs.find(s => threadKey(s.username, currentUser.username) === sel) : null;
        if (draftStu) { contacts.unshift({ k: sel, title: draftStu.name || draftStu.username, sub: `${draftStu.branch || ""} • ${draftStu.studentNo || ""}`, last: null, unread: 0 }); keys.add(sel); }
        const newOpts = studs.filter(s => !keys.has(threadKey(s.username, currentUser.username))).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
        contacts.newSelect = newOpts.length ? `<div style="display:flex; gap:6px; margin-bottom:8px;"><select id="msgNewStu" aria-label="Yeni mesaj için öğrenci">${newOpts.map(s => `<option value="${escapeHtml(s.username)}">${escapeHtml(s.name)} (${escapeHtml(s.branch)})</option>`).join("")}</select><button type="button" class="chip-btn" onclick="startNewThread()">✉️ Yeni</button></div>` : "";
      } else {
        const stu = commStudent();
        contacts = familyTeachers(stu).map(t => { const k = threadKey(stu.username, t.username); const ms = th[k] || []; return { k, title: t.name, sub: t.roleTxt, last: ms[ms.length - 1], unread: ms.filter(msgUnread).length }; })
          .sort((a, b) => String(b.last?.created_at || "").localeCompare(String(a.last?.created_at || "")));
      }
      const active = sel && (th[sel] || contacts.some(x => x.k === sel)) ? sel : "";
      const list = `<div class="comm-threads">${contacts.newSelect || ""}${contacts.map(x => `<button type="button" class="comm-thread ${x.k === active ? "on" : ""}" onclick="openThread('${escapeHtml(x.k)}')">
          <span class="ct-name">${escapeHtml(x.title)} ${x.unread ? `<span class="pill pill-red">${x.unread}</span>` : ""}</span>
          <span class="ct-sub">${escapeHtml(x.sub || "")}</span>
          ${x.last ? `<span class="ct-last">${escapeHtml(String(x.last.body).slice(0, 60))}</span>` : `<span class="ct-last" style="font-style:italic;">Henüz mesaj yok</span>`}
        </button>`).join("") || `<div style="color:var(--muted); padding:8px;">${isTeacher ? "Yazışma yok. Yukarıdan öğrenci seçip yeni mesaj başlatabilirsiniz." : "Mesaj gönderebileceğiniz öğretmen bulunamadı."}</div>`}</div>`;
      let conv = `<div class="comm-conv empty">Bir kişi seçin.</div>`;
      if (active) {
        const [su, tu] = active.split("||");
        const ms = (th[active] || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
        const s = state.students.find(x => x.username === su);
        const head = isTeacher ? `${s?.name || su} <small>(${escapeHtml(s?.branch || "")}) — öğrenci/veli hesabıyla</small>` : `${escapeHtml(teacherName(tu))}`;
        const mineSide = m => isTeacher ? m.sender_role === "teacher" : m.sender_role !== "teacher";
        const who = m => m.sender_role === "teacher" ? teacherName(m.teacher_username) : (m.sender_role === "parent" ? "Veli" : "Öğrenci");
        conv = `<div class="comm-conv">
          <div class="comm-conv-head">${head}</div>
          <div class="comm-bubbles" id="commBubbles">${ms.map(m => `<div class="bub ${mineSide(m) ? "me" : "them"}"><div class="bub-who">${escapeHtml(who(m))} • ${escapeHtml(fmtDT(m.created_at))}${mineSide(m) && m.read_at ? " • ✓✓ okundu" : ""}</div>${escapeHtml(m.body).replace(/\n/g, "<br>")}</div>`).join("") || `<div style="color:var(--muted); text-align:center; padding:20px;">İlk mesajı siz yazın.</div>`}</div>
          <div class="comm-send"><textarea id="msgBody" rows="2" maxlength="2000" placeholder="Mesajınızı yazın…" onkeydown="if(event.key==='Enter' && (event.ctrlKey || event.metaKey)) sendMessage();"></textarea><button type="button" class="primary" onclick="sendMessage()">Gönder</button></div>
          <small style="color:var(--muted);">${isTeacher ? "Mesaj, öğrencinin ve velinin Telegram'ına da bildirilir." : "Mesajınız öğretmene Telegram'dan da bildirilir. Acil durumlarda okulu arayın."}</small>
        </div>`;
      }
      return `<div class="comm-msg">${list}${conv}</div>`;
    }

    function startNewThread() {
      const u = document.getElementById("msgNewStu")?.value;
      if (!u) return;
      state.commThread = threadKey(u, currentUser.username);
      renderCommAll();
      setTimeout(() => { const t = document.getElementById("msgBody"); if (t) { t.focus(); t.scrollIntoView({ block: "center", behavior: "smooth" }); } }, 40);
    }
    async function openThread(k) {
      state.commThread = k;
      const c = commState(), isT = currentUser?.role === "teacher";
      const [su, tu] = k.split("||");
      const unread = c.msgs.filter(m => m.student_username === su && lowerU(m.teacher_username) === tu && msgUnread(m));
      if (unread.length) {
        const now = new Date().toISOString();
        if (usingCloudData()) await supaClient.from("messages").update({ read_at: now }).in("id", unread.map(m => m.id));
        unread.forEach(m => m.read_at = now);
        saveState();
      }
      renderCommAll();
      setTimeout(() => { const b = document.getElementById("commBubbles"); if (b) b.scrollTop = b.scrollHeight; }, 30);
    }

    async function sendMessage() {
      const k = state.commThread; if (!k) return;
      const body = (document.getElementById("msgBody")?.value || "").trim();
      if (!body) return;
      const [su, tu] = k.split("||");
      const teacher = state.teachers.find(t => lowerU(t.username) === tu);
      const row = { id: newCommId(), student_username: su, teacher_username: teacher?.username || tu, sender_role: currentUser.role === "teacher" ? "teacher" : (currentUser.role === "parent" ? "parent" : "student"), body: body.slice(0, 2000), created_at: new Date().toISOString(), read_at: null };
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken mesaj gönderilemiyor.");
        const { error } = await supaClient.from("messages").insert(row);
        if (error) return alert("Mesaj gönderilemedi: " + error.message);
      }
      commState().msgs.push(row);
      saveState();
      renderCommAll();
      setTimeout(() => { const b = document.getElementById("commBubbles"); if (b) b.scrollTop = b.scrollHeight; document.getElementById("msgBody")?.focus(); }, 30);
    }

    // ---------- Görüşme randevuları ----------
    function renderMeetPane(isTeacher) {
      const c = commState(), now = Date.now();
      if (isTeacher) {
        const mine = c.slots.filter(s => lowerU(s.teacher_username) === lowerU(currentUser.username) && new Date(s.starts_at).getTime() > now - 864e5 && s.status !== "cancelled")
          .sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)));
        const byDay = {};
        mine.forEach(s => { const k = String(fmtDayLong(s.starts_at)); (byDay[k] = byDay[k] || []).push(s); });
        return `<div class="comm-form">
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); align-items:end;">
              <div><label for="msDate">Tarih</label><input id="msDate" type="date" value="${todayStr(1)}" /></div>
              <div><label for="msTime">Başlangıç</label><input id="msTime" type="time" value="15:00" /></div>
              <div><label for="msCount">Kaç randevu</label><input id="msCount" type="number" min="1" max="16" value="4" /></div>
              <div><label for="msDur">Süre (dk)</label><input id="msDur" type="number" min="5" max="120" value="20" /></div>
              <div><label for="msPlace">Yer</label><input id="msPlace" value="Okul" maxlength="80" placeholder="Okul / Online / Telefon" /></div>
            </div>
            <div class="row-actions"><button type="button" class="primary" onclick="createMeetingSlots()"><img class="si" src="img/si-takvim.webp?v=2" alt="" /> Uygun saatleri aç</button></div>
            <small style="color:var(--muted);">Açtığınız saatleri mentörü ya da ders öğretmeni olduğunuz öğrencilerin velileri görür ve randevu alır; randevu alınınca size Telegram'dan haber gelir. Görüşme günü sabah 08:00'de iki tarafa hatırlatma gider.</small>
          </div>
          ${Object.entries(byDay).map(([day, ss]) => `<div class="comm-day"><div class="comm-day-t">${escapeHtml(day)}</div>${ss.map(s => { const st = state.students.find(x => x.username === s.student_username);
            return `<div class="comm-slot ${s.status}"><span><b>${escapeHtml(fmtHM(s.starts_at))}</b> • ${s.duration_min} dk • ${escapeHtml(s.place)}</span>
              <span>${s.status === "open" ? `<span class="pill">Boş</span>` : (s.status === "booked" ? `<span class="pill pill-blue">📌 ${escapeHtml(st?.name || s.student_username)} ${st ? `(${escapeHtml(st.branch)})` : ""}</span>${s.family_note ? ` <small>“${escapeHtml(s.family_note)}”</small>` : ""}` : `<span class="pill pill-green">✔ Görüşüldü${st ? " — " + escapeHtml(st.name) : ""}</span>`)}</span>
              <span>${s.status === "booked" ? `<button type="button" class="chip-btn" onclick="setSlotStatus('${escapeHtml(s.id)}','done')">✔ Görüşüldü</button> ` : ""}${s.status !== "done" ? `<button type="button" class="chip-btn" onclick="deleteSlot('${escapeHtml(s.id)}')">${s.status === "booked" ? "İptal et" : "Sil"}</button>` : ""}</span></div>`; }).join("")}</div>`).join("") || `<div style="color:var(--muted); padding:8px;">Açık randevu saatiniz yok.</div>`}`;
      }
      const stu = commStudent();
      const tchs = familyTeachers(stu);
      const mineB = c.slots.filter(s => s.student_username === stu?.username && s.status === "booked" && new Date(s.starts_at).getTime() > now - 3600e3);
      const open = c.slots.filter(s => s.status === "open" && new Date(s.starts_at).getTime() > now && tchs.some(t => lowerU(t.username) === lowerU(s.teacher_username)))
        .sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)));
      const byT = {};
      open.forEach(s => (byT[lowerU(s.teacher_username)] = byT[lowerU(s.teacher_username)] || []).push(s));
      return `${mineB.length ? `<div class="comm-mine"><div class="hw-step-t">📌 Randevularım</div>${mineB.map(s => `<div class="comm-slot booked"><span><b>${escapeHtml(fmtDayLong(s.starts_at))} ${escapeHtml(fmtHM(s.starts_at))}</b> • ${escapeHtml(teacherName(s.teacher_username))} • ${s.duration_min} dk • ${escapeHtml(s.place)}</span><span><button type="button" class="chip-btn" onclick="cancelBooking('${escapeHtml(s.id)}')">İptal et</button></span></div>`).join("")}</div>` : ""}
        ${Object.keys(byT).length ? Object.entries(byT).map(([tu, ss]) => `<div class="comm-day"><div class="comm-day-t">${escapeHtml(teacherName(tu))} <small>${escapeHtml(tchs.find(t => lowerU(t.username) === tu)?.roleTxt || "")}</small></div>
            <div class="comm-chips">${ss.map(s => `<button type="button" class="chip-btn" onclick="bookSlot('${escapeHtml(s.id)}')">${escapeHtml(new Date(s.starts_at).toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short" }))} ${escapeHtml(fmtHM(s.starts_at))}</button>`).join("")}</div>
            <small style="color:var(--muted);">${escapeHtml(ss[0].place)} • ${ss[0].duration_min} dk</small></div>`).join("")
          : `<div style="color:var(--muted); padding:8px;">Öğretmenlerinizin açık randevu saati yok. Görüşme isterseniz Mesajlar bölümünden yazabilirsiniz.</div>`}`;
    }

    async function createMeetingSlots() {
      const date = document.getElementById("msDate")?.value, time = document.getElementById("msTime")?.value || "15:00";
      const n = clampInt(document.getElementById("msCount")?.value, 1, 16, 1), dur = clampInt(document.getElementById("msDur")?.value, 5, 120, 20);
      const place = (document.getElementById("msPlace")?.value || "Okul").trim().slice(0, 80) || "Okul";
      if (!date) return alert("Tarih seçin.");
      const start = new Date(`${date}T${time}`);
      if (Number.isNaN(start.getTime()) || start.getTime() < Date.now()) return alert("Geçmiş bir zaman seçilemez.");
      const rows = [...Array(n)].map((_, i) => ({ id: newCommId(), teacher_username: currentUser.username, starts_at: new Date(start.getTime() + i * dur * 60000).toISOString(), duration_min: dur, place, status: "open", student_username: null, family_note: "", created_at: new Date().toISOString() }));
      const taken = new Set(commState().slots.filter(x => lowerU(x.teacher_username) === lowerU(currentUser.username) && x.status !== "cancelled").map(x => new Date(x.starts_at).getTime()));
      const dupN = rows.filter(r => taken.has(new Date(r.starts_at).getTime())).length;
      rows.splice(0, rows.length, ...rows.filter(r => !taken.has(new Date(r.starts_at).getTime())));
      if (!rows.length) return alert("Bu saatlerin hepsi zaten açık.");
      if (dupN) showNotice(`${dupN} saat zaten açık olduğu için atlandı.`);
      if (usingCloudData()) { const { error } = await supaClient.from("meeting_slots").insert(rows); if (error) return alert("Kaydedilemedi: " + error.message); }
      commState().slots.push(...rows); saveState(); renderCommAll();
      showNotice(`📅 ${rows.length} randevu saati açıldı (${fmtDayLong(rows[0].starts_at)} ${fmtHM(rows[0].starts_at)}–${fmtHM(new Date(new Date(rows[rows.length - 1].starts_at).getTime() + dur * 60000).toISOString())}).`);
    }
    async function setSlotStatus(id, status) {
      if (usingCloudData()) { const { error } = await supaClient.from("meeting_slots").update({ status }).eq("id", id); if (error) return alert(error.message); }
      const s = commState().slots.find(x => x.id === id); if (s) s.status = status; saveState(); renderCommAll();
    }
    async function deleteSlot(id) {
      const s = commState().slots.find(x => x.id === id); if (!s) return;
      if (s.status === "booked" && !confirm("Bu randevu alınmış. İptal edilsin mi? (Veliye mesajla haber vermeyi unutmayın.)")) return;
      if (usingCloudData()) {
        const { error } = s.status === "booked" ? await supaClient.from("meeting_slots").update({ status: "cancelled" }).eq("id", id) : await supaClient.from("meeting_slots").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      if (s.status === "booked") s.status = "cancelled"; else commState().slots = commState().slots.filter(x => x.id !== id);
      saveState(); renderCommAll();
    }
    async function bookSlot(id) {
      const s = commState().slots.find(x => x.id === id); if (!s) return;
      const note = prompt(`${teacherName(s.teacher_username)} • ${fmtDayLong(s.starts_at)} ${fmtHM(s.starts_at)} için randevu alınacak.\n\nGörüşmek istediğiniz konu (isteğe bağlı):`, "");
      if (note === null) return;
      if (usingCloudData()) {
        const { error } = await supaClient.rpc("book_meeting", { p_slot: id, p_note: note || "" });
        if (error) { alert(error.message); await loadCommFromCloud(); return renderCommAll(); }
      } else if (commState().slots.some(x => lowerU(x.teacher_username) === lowerU(s.teacher_username) && x.student_username === commMe() && x.status === "booked")) {
        return alert("Bu öğretmenle zaten bekleyen bir randevunuz var.");
      }
      Object.assign(s, { status: "booked", student_username: commMe(), family_note: (note || "").slice(0, 500), booked_at: new Date().toISOString() });
      saveState(); renderCommAll();
      showNotice(`📅 Randevunuz alındı: ${fmtDayLong(s.starts_at)} ${fmtHM(s.starts_at)}. Öğretmene bildirildi.`);
    }
    async function cancelBooking(id) {
      if (!confirm("Randevunuz iptal edilsin mi?")) return;
      if (usingCloudData()) { const { error } = await supaClient.rpc("cancel_meeting", { p_slot: id }); if (error) return alert(error.message); }
      const s = commState().slots.find(x => x.id === id); if (s) Object.assign(s, { status: "open", student_username: null, family_note: "", booked_at: null });
      saveState(); renderCommAll();
    }

    // ---------- Çerçeve ----------
    function renderCommInto(boxId) {
      const box = document.getElementById(boxId);
      if (!box || !currentUser) return;
      const isTeacher = currentUser.role === "teacher";
      const tab = state.commTab || "ann";
      const ua = annUnreadCount(), um = msgUnreadCount();
      const myBooked = isTeacher ? commState().slots.filter(s => lowerU(s.teacher_username) === lowerU(currentUser.username) && s.status === "booked" && new Date(s.starts_at) > new Date()).length : 0;
      box.innerHTML = `<div class="chip-row comm-tabs">
          <button type="button" class="chip-btn ${tab === "ann" ? "hw-tab-on" : ""}" onclick="state.commTab='ann'; renderCommAll();">📣 Duyurular ${ua ? `<span class="pill pill-red">${ua}</span>` : ""}</button>
          <button type="button" class="chip-btn ${tab === "msg" ? "hw-tab-on" : ""}" onclick="state.commTab='msg'; renderCommAll();"><img class="si" src="img/si-mesaj.webp?v=2" alt="" /> Mesajlar ${um ? `<span class="pill pill-red">${um}</span>` : ""}</button>
          <button type="button" class="chip-btn ${tab === "meet" ? "hw-tab-on" : ""}" onclick="state.commTab='meet'; renderCommAll();"><img class="si" src="img/si-takvim.webp?v=2" alt="" /> Görüşmeler ${myBooked ? `<span class="pill pill-blue">${myBooked}</span>` : ""}</button>
        </div>
        <div class="comm-pane">${tab === "msg" ? renderMsgPane(isTeacher) : (tab === "meet" ? renderMeetPane(isTeacher) : renderAnnPane(isTeacher))}</div>`;
    }
    function updateCommBadges() {
      const n = (currentUser?.role === "teacher" ? 0 : annUnreadCount()) + msgUnreadCount();
      [["commTabBadge", currentUser?.role === "teacher"], ["stuCommTabBadge", currentUser?.role === "student"], ["parentCommBadge", currentUser?.role === "parent"]].forEach(([id, on]) => {
        const el = document.getElementById(id); if (!el) return;
        el.textContent = n || ""; el.classList.toggle("hidden", !on || !n);
      });      try { syncMoreTabBadge(); syncParentTabBadge(); } catch (_) {}
    }
    function renderCommAll() {
      const target = currentUser?.role === "parent" ? "parentCommBox" : "commBox";
      ["commBox", "parentCommBox"].forEach(id => { if (id !== target) { const el = document.getElementById(id); if (el) el.innerHTML = ""; } });
      renderCommInto(target);
      updateCommBadges();
    }
    let commTimer = null;
    function debouncedComm() {
      clearTimeout(commTimer);
      commTimer = setTimeout(async () => {
        const typing = document.activeElement && ["msgBody", "annBody", "annTitle"].includes(document.activeElement.id);
        await loadCommFromCloud();
        if (!typing) renderCommAll(); else updateCommBadges();
      }, 800);
    }

    // =========================================================
    // AŞAMA 3: OKUL PANOSU • ÖĞRETMEN ETKİNLİĞİ • ROZETLER • GİZLİ SIRALAMA
    // =========================================================
    function p3Logs(stu, from, to) {
      return getLogsInRange(from, to).filter(l => l.studentId === stu.id || l.username === stu.username);
    }
    function p3Pct(a, b) { return b ? Math.round((a / b) * 100) : null; }
    function p3Cell(v, good, mid, suffix = "%") {
      if (v === null || v === undefined || Number.isNaN(v)) return `<td class="p3-na">–</td>`;
      const cls = v >= good ? "p3-good" : (v >= mid ? "p3-mid" : "p3-bad");
      return `<td class="${cls}">${v}${suffix}</td>`;
    }
    function p3TgLinks() { return (typeof tgState !== "undefined" && tgState.links) || []; }
    function p3HwStats(students, sinceDays) {
      const today = todayStr(0), since = todayStr(-sinceDays);
      let total = 0, done = 0;
      (state.bookHomeworks || []).forEach(h => {
        const due = String(h.due_date || "").slice(0, 10);
        if (!due || due > today || due < since) return;
        students.forEach(s => {
          if (!inAudience(s, h)) return;
          total++;
          if (hwDone(h, s.username)) done++;
        });
      });
      return { total, done, pct: p3Pct(done, total) };
    }
    function p3LastExamNet(stu, days = 60) {
      const since = todayStr(-days);
      const ex = state.exams.filter(e => (e.studentId === stu.id || e.username === stu.username) && String(e.date) >= since)
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
      return ex.length ? Number(ex[ex.length - 1].net) || 0 : null;
    }
    function p3ClassStats(branch, studs) {
      const links = p3TgLinks();
      const n = studs.length;
      let active = 0, weekQ = 0, goalDays = 0, risky = 0, parentTg = 0;
      const nets = [];
      studs.forEach(s => {
        const logs = p3Logs(s, 6, 0);
        const goal = getStudentDailyTarget(s);
        if (logs.some(l => sumCounts(l.counts) > 0)) active++;
        weekQ += logs.reduce((a, l) => a + sumCounts(l.counts), 0);
        goalDays += logs.filter(l => sumCounts(l.counts) >= goal).length;
        if (computeStudentRiskProfile(s).score >= 25) risky++;
        if (links.some(l => l.username === s.username && l.role === "parent" && l.active !== false)) parentTg++;
        const net = p3LastExamNet(s);
        if (net !== null) nets.push({ net, track: inferStudentTrack(s) });
      });
      const hw = p3HwStats(studs, 14);
      const tracks = Array.from(new Set(studs.map(s => inferStudentTrack(s))));
      return {
        branch, n, tracks,
        activePct: p3Pct(active, n),
        avgWeekQ: n ? Math.round(weekQ / n) : 0,
        goalPct: p3Pct(goalDays, n * 7),
        hwPct: hw.pct, hwTotal: hw.total,
        examAvg: nets.length ? Number((nets.reduce((a, x) => a + x.net, 0) / nets.length).toFixed(1)) : null,
        examN: nets.length,
        risky,
        parentTgPct: p3Pct(parentTg, n)
      };
    }
    function p3BranchSort(a, b) { return String(a).localeCompare(String(b), "tr", { numeric: true }); }

    function renderSchoolDashboard() {
      const box = document.getElementById("schoolDashBox");
      if (!box || !(currentUser?.role === "teacher" && currentUser.superAdmin)) return;
      const trackF = state.schoolDashTrack || "ALL";
      const studs = state.students.filter(s => trackF === "ALL" || inferStudentTrack(s) === trackF);
      const byBranch = {};
      studs.forEach(s => { (byBranch[s.branch || "—"] = byBranch[s.branch || "—"] || []).push(s); });
      const rows = Object.keys(byBranch).sort(p3BranchSort).map(b => p3ClassStats(b, byBranch[b]));
      const all = p3ClassStats("Okul geneli", studs);
      const sortKey = state.schoolDashSort || "branch";
      if (sortKey !== "branch") rows.sort((a, b) => (sortKey === "risky" ? b.risky - a.risky : (a[sortKey] ?? 999) - (b[sortKey] ?? 999)));
      const th = (k, label, title) => `<th class="p3-sort ${sortKey === k ? "on" : ""}" title="${escapeHtml(title)}" onclick="state.schoolDashSort='${k}'; renderSchoolDashboard();">${label}</th>`;
      const tile = (label, val, sub, cls = "") => `<div class="p3-tile ${cls}"><small>${label}</small><b>${val}</b><span>${sub}</span></div>`;
      const fmt = v => v === null ? "–" : `%${v}`;
      box.innerHTML = `
        <div class="row-actions" style="margin-bottom:8px;">
          <select style="max-width:190px;" onchange="state.schoolDashTrack=this.value; renderSchoolDashboard();">
            <option value="ALL">Tüm kademeler</option>
            ${TRACKS.map(t => `<option value="${t}" ${t === trackF ? "selected" : ""}>${escapeHtml(TRACK_LABELS[t] || t)}</option>`).join("")}
          </select>
          <small style="color:var(--muted);">Son 7 gün • ödevler son 14 günde teslim tarihi gelenler • deneme: son 60 gündeki son deneme</small>
        </div>
        <div class="p3-tiles">
          ${tile("Öğrenci", all.n, `${rows.length} sınıf`)}
          ${tile("Aktif (7 gün)", fmt(all.activePct), "en az 1 gün kayıt", all.activePct >= 80 ? "good" : (all.activePct >= 50 ? "mid" : "bad"))}
          ${tile("Hedef tutturma", fmt(all.goalPct), "öğrenci-gün oranı", all.goalPct >= 60 ? "good" : (all.goalPct >= 35 ? "mid" : "bad"))}
          ${tile("Ödev yapılma", fmt(all.hwPct), `${all.hwTotal} öğrenci-ödev`, all.hwPct === null ? "" : (all.hwPct >= 80 ? "good" : (all.hwPct >= 60 ? "mid" : "bad")))}
          ${tile("Riskli öğrenci", all.risky, "rehberlik puanı ≥ 25", all.risky ? "bad" : "good")}
          ${tile("Veli Telegram", fmt(all.parentTgPct), "bildirim alan veli", all.parentTgPct >= 70 ? "good" : (all.parentTgPct >= 40 ? "mid" : "bad"))}
        </div>
        <div class="table-wrap"><table class="p3-table">
          <thead><tr>
            ${th("branch", "Sınıf", "Sınıfa göre sırala")}<th>Kademe</th><th>Öğr.</th>
            ${th("activePct", "Aktif", "Son 7 günde en az bir gün kayıt giren öğrenci oranı")}
            ${th("avgWeekQ", "Ort. soru/hafta", "Öğrenci başına son 7 gün soru")}
            ${th("goalPct", "Hedef", "Günlük hedefin tutturulduğu öğrenci-gün oranı")}
            ${th("hwPct", "Ödev", "Son 14 günde teslim tarihi gelen ödevlerin yapılma oranı")}
            ${th("examAvg", "Son deneme ort. net", "Son 60 günde denemesi olan öğrencilerin son netleri")}
            ${th("risky", "Riskli", "Rehberlik risk puanı 25 ve üzeri")}
            ${th("parentTgPct", "Veli TG", "Telegram'a bağlı veli oranı")}
          </tr></thead>
          <tbody>
            ${rows.map(r => `<tr>
              <td><b>${escapeHtml(r.branch)}</b></td>
              <td>${r.tracks.map(t => `<span class="pill ${isYksFam(t) ? "pill-purple" : "pill-blue"}">${escapeHtml(trackShort(t))}</span>`).join(" ")}</td>
              <td>${r.n}</td>
              ${p3Cell(r.activePct, 80, 50)}
              <td>${r.avgWeekQ}</td>
              ${p3Cell(r.goalPct, 60, 35)}
              ${p3Cell(r.hwPct, 80, 60)}
              <td>${r.examAvg === null ? "–" : `${r.examAvg} <small style="color:var(--muted);">(${r.examN})</small>`}</td>
              <td class="${r.risky ? "p3-bad" : "p3-good"}">${r.risky}</td>
              ${p3Cell(r.parentTgPct, 70, 40)}
            </tr>`).join("") || `<tr><td colspan="10" style="color:var(--muted);">Öğrenci yok.</td></tr>`}
          </tbody>
        </table></div>
        <small style="color:var(--muted); display:block; margin-top:6px;">Sütun başlığına tıklayarak sıralayabilirsiniz (en zayıf sınıf en üstte). Farklı kademelerin deneme netleri birbiriyle karşılaştırılamaz; kademe filtresini kullanın.</small>`;
    }

    // ---------- Öğretmen etkinlik raporu ----------
    function p3TeacherActivity(t, days) {
      const sinceIso = new Date(Date.now() - days * 864e5).toISOString();
      const sinceDay = todayStr(-days), today = todayStr(0);
      const me = lowerU(t.username);
      const names = new Set([lowerU(t.username), lowerU(t.name)]);
      const myHw = (state.bookHomeworks || []).filter(h => lowerU(h.created_by) === me);
      const hwGiven = myHw.filter(h => String(h.created_at || "") >= sinceIso).length;
      const checks = (state.homeworkStatus || []).filter(s => s.checked_at && String(s.checked_at) >= sinceIso && names.has(lowerU(s.checked_by))).length;
      let pending = 0;
      myHw.forEach(h => {
        const due = String(h.due_date || "").slice(0, 10);
        if (!due || due > today || due < todayStr(-30)) return;
        hwAudience(h).forEach(s => { if (!hwStatusRow(h, s.username)?.teacher_status) pending++; });
      });
      const c = commState();
      const ann = c.ann.filter(a => lowerU(a.created_by) === me && String(a.created_at) >= sinceIso).length;
      const msgs = c.msgs.filter(m => lowerU(m.teacher_username) === me && m.sender_role === "teacher" && String(m.created_at) >= sinceIso).length;
      const unread = c.msgs.filter(m => lowerU(m.teacher_username) === me && m.sender_role !== "teacher" && !m.read_at).length;
      const slots = c.slots.filter(s => lowerU(s.teacher_username) === me && String(s.created_at || s.starts_at) >= sinceIso);
      const mentees = state.students.filter(s => lowerU(s.mentorUsername) === me);
      const riskyMentees = mentees.filter(s => computeStudentRiskProfile(s).score >= 25);
      const stamps = [
        ...myHw.map(h => h.created_at),
        ...(state.homeworkStatus || []).filter(s => names.has(lowerU(s.checked_by))).map(s => s.checked_at),
        ...c.ann.filter(a => lowerU(a.created_by) === me).map(a => a.created_at),
        ...c.msgs.filter(m => lowerU(m.teacher_username) === me && m.sender_role === "teacher").map(m => m.created_at)
      ].filter(Boolean).sort();
      const last = stamps.length ? stamps[stamps.length - 1] : null;
      return {
        t, hwGiven, checks, pending, ann, msgs, unread,
        slotsOpen: slots.length, slotsBooked: slots.filter(s => s.status === "booked").length,
        mentees: mentees.length, riskyMentees, last,
        idleDays: last ? Math.floor((Date.now() - new Date(last).getTime()) / 864e5) : null,
        sinceDay
      };
    }

    function renderTeacherActivity() {
      const box = document.getElementById("teacherActivityBox");
      if (!box || !(currentUser?.role === "teacher" && currentUser.superAdmin)) return;
      const days = Number(state.taDays || 7);
      const rows = (state.teachers || []).map(t => p3TeacherActivity(t, days))
        .sort((a, b) => (b.pending - a.pending) || String(a.t.name).localeCompare(String(b.t.name), "tr"));
      const idle = r => r.idleDays === null ? `<span class="pill pill-red">hiç</span>` : (r.idleDays === 0 ? `<span class="pill pill-green">bugün</span>` : `<span class="pill ${r.idleDays > 7 ? "pill-red" : (r.idleDays > 3 ? "pill-amber" : "pill-green")}">${r.idleDays} gün önce</span>`);
      box.innerHTML = `
        <div class="row-actions" style="margin-bottom:8px;">
          ${[7, 30].map(d => `<button type="button" class="chip-btn ${d === days ? "active" : ""}" onclick="state.taDays=${d}; renderTeacherActivity();">Son ${d} gün</button>`).join("")}
          <small style="color:var(--muted);">Bekleyen kontrol: son 30 günde teslim tarihi geçmiş, öğretmenin henüz işaretlemediği öğrenci-ödev sayısı.</small>
        </div>
        <div class="table-wrap"><table class="p3-table">
          <thead><tr><th>Öğretmen</th><th>Verilen ödev</th><th>Yapılan kontrol</th><th>Bekleyen kontrol</th><th>Duyuru</th><th>Gönderilen mesaj</th><th>Okunmamış</th><th>Görüşme (açılan / dolu)</th><th>Mentör öğr.</th><th>Riskli mentör öğr.</th><th>Son etkinlik</th></tr></thead>
          <tbody>
            ${rows.map(r => `<tr>
              <td><b>${escapeHtml(r.t.name || r.t.username)}</b>${r.t.superAdmin ? ` <span class="pill pill-purple">admin</span>` : ""}<div style="font-size:0.74rem; color:var(--muted);">${escapeHtml((r.t.subjects || []).join(", ") || r.t.username)}</div></td>
              <td>${r.hwGiven}</td>
              <td>${r.checks}</td>
              <td class="${r.pending > 20 ? "p3-bad" : (r.pending > 0 ? "p3-mid" : "p3-good")}">${r.pending}</td>
              <td>${r.ann}</td>
              <td>${r.msgs}</td>
              <td class="${r.unread > 0 ? "p3-mid" : ""}">${r.unread}</td>
              <td>${r.slotsOpen} / ${r.slotsBooked}</td>
              <td>${r.mentees}</td>
              <td title="${escapeHtml(r.riskyMentees.map(s => s.name).join(", "))}" class="${r.riskyMentees.length ? "p3-bad" : ""}">${r.riskyMentees.length}</td>
              <td>${idle(r)}</td>
            </tr>`).join("") || `<tr><td colspan="11" style="color:var(--muted);">Öğretmen yok.</td></tr>`}
          </tbody>
        </table></div>
        <small style="color:var(--muted); display:block; margin-top:6px;">Bu tablo yalnızca Süper Admin'e görünür; amaç destek gereken yeri görmektir, öğretmenleri yarıştırmak değil.</small>`;
    }

    // ---------- Rozetler ----------
    function computeStudentBadges(stu) {
      if (!stu) return [];
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const streak = computeStudentStreak(stu.id);
      const week = p3Logs(stu, 6, 0);
      const goalDays = week.filter(l => sumCounts(l.counts) >= goal).length;
      const pages30 = p3Logs(stu, 29, 0).reduce((a, l) => a + (Number(l.bookPages) || 0), 0);
      const today = todayStr(0);
      const dueHw = (state.bookHomeworks || [])
        .filter(h => h.due_date && String(h.due_date).slice(0, 10) <= today && inAudience(stu, h))
        .sort((a, b) => String(b.due_date).localeCompare(String(a.due_date))).slice(0, 10);
      const hwDoneN = dueHw.filter(h => hwDone(h, stu.username)).length;
      const hwPct = dueHw.length ? Math.round(hwDoneN / dueHw.length * 100) : 0;
      const exams = state.exams.filter(e => e.studentId === stu.id || e.username === stu.username)
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const lastType = exams.length ? (exams[exams.length - 1].examType || exams[exams.length - 1].track) : null;
      const sameType = exams.filter(e => (e.examType || e.track) === lastType).slice(-3).map(e => Number(e.net) || 0);
      let rising = 0;
      for (let i = sameType.length - 1; i > 0; i--) { if (sameType[i] > sameType[i - 1]) rising++; else break; }
      const reviewsFull = (stu.mistakeReviews || []).filter(m => m.d1 && m.d7 && m.d21).length;
      const prog = (v, max) => Math.max(0, Math.min(100, Math.round(v / max * 100)));
      return [
        { id: "streak7", icon: "🔥", title: "İstikrar", desc: "7 gün üst üste soru kaydı", earned: streak >= 7, progress: prog(streak, 7), hint: `${Math.min(streak, 7)}/7 gün` },
        { id: "streak30", icon: "☄️", title: "Durdurulamaz", desc: "30 gün üst üste soru kaydı", earned: streak >= 30, progress: prog(streak, 30), hint: `${Math.min(streak, 30)}/30 gün` },
        { id: "goal", icon: "🎯", title: "Hedef Avcısı", desc: "Son 7 günün en az 5'inde günlük hedef", earned: goalDays >= 5, progress: prog(goalDays, 5), hint: `${goalDays}/5 gün` },
        { id: "hw", icon: "📘", title: "Ödev Ustası", desc: "Son 10 ödevin en az %90'ı yapıldı (en az 5 ödev)", earned: dueHw.length >= 5 && hwPct >= 90, progress: dueHw.length ? prog(hwPct, 90) : 0, hint: dueHw.length ? `%${hwPct} (${hwDoneN}/${dueHw.length})` : "henüz ödev yok" },
        { id: "rising", icon: "📈", title: "Yükselen Net", desc: "Aynı türde son 3 denemede net hep arttı", earned: rising >= 2, progress: prog(rising, 2), hint: `${rising}/2 artış` },
        { id: "book", icon: "📚", title: "Kitap Kurdu", desc: "Son 30 günde 300 sayfa kitap", earned: pages30 >= 300, progress: prog(pages30, 300), hint: `${pages30}/300 sf` },
        { id: "review", icon: "🔁", title: "Tekrar Ustası", desc: "5 yanlışın 1-7-21. gün tekrarını bitir", earned: reviewsFull >= 5, progress: prog(reviewsFull, 5), hint: `${reviewsFull}/5 soru` },
        { id: "peer", icon: "🦸", title: "Kurtarıcı", desc: "Öğretmen seni bir arkadaşına akran kurtarıcı seçti", earned: peerHelperCount(stu) >= 1, progress: prog(peerHelperCount(stu), 1), hint: `${Math.min(peerHelperCount(stu), 1)}/1 görev` },
      ];
    }

    function badgesHtml(stu, compact = false) {
      const list = computeStudentBadges(stu);
      const earned = list.filter(b => b.earned).length;
      return `
        <div class="p3-badge-head"><img class="badge-mascot" src="img/mascot-flat.webp" alt="" /><b>🏅 Rozetler</b> <span class="pill ${earned ? "pill-green" : "pill-blue"}">${earned}/${list.length} kazanıldı</span></div>
        <div class="p3-badges ${compact ? "compact" : ""}">
          ${list.map(b => `
            <div class="p3-badge ${b.earned ? "on" : ""}" title="${escapeHtml(b.desc)}">
              <div class="p3-badge-ic">${b.icon}</div>
              <div class="p3-badge-body">
                <div class="p3-badge-t">${escapeHtml(b.title)}${b.earned ? " ✓" : ""}</div>
                <div class="p3-badge-d">${escapeHtml(b.desc)}</div>
                ${b.earned ? "" : `<div class="p3-bar"><i style="width:${b.progress}%"></i></div><div class="p3-badge-d">${escapeHtml(b.hint)}</div>`}
              </div>
            </div>`).join("")}
        </div>`;
    }

    function renderBadgeBoxes() {
      const sBox = document.getElementById("stuBadgesBox");
      if (sBox) sBox.innerHTML = currentUser?.role === "student" ? badgesHtml(state.students.find(s => s.id === currentUser.id) || currentUser) : "";
      const pBox = document.getElementById("parentBadgesBox");
      if (pBox) pBox.innerHTML = currentUser?.role === "parent" && getLinkedStudentForParent() ? badgesHtml(getLinkedStudentForParent(), true) : "";
    }

    // ---------- Gizli sıralama (yalnızca kendi dilimin) ----------
    function myCohortPercentile(stu, metric = "week") {
      if (!stu) return null;
      const track = inferStudentTrack(stu);
      const cohort = state.students.filter(s => inferStudentTrack(s) === track);
      let vals;
      if (metric === "exam") {
        vals = computeLastNStatsForStudents(cohort, Math.max(1, parseInt(document.getElementById("lastNExamsInput")?.value, 10) || 3))
          .filter(x => x.avgNet !== null).map(x => ({ id: x.studentId, v: x.avgNet }));
      } else {
        const logs = getLogsInRange(metric === "month" ? 29 : 6, 0);
        vals = cohort.map(s => ({ id: s.id, v: logs.filter(l => l.studentId === s.id).reduce((a, l) => a + sumCounts(l.counts), 0) }));
      }
      const mine = vals.find(x => x.id === stu.id);
      if (!mine || (metric !== "exam" && mine.v <= 0)) return { n: vals.length, pct: null, value: mine ? mine.v : 0, track };
      const better = vals.filter(x => x.v > mine.v).length;
      const pct = Math.max(1, Math.ceil(((better + 1) / vals.length) * 100));
      return { n: vals.length, pct, value: mine.v, track };
    }
    function percentileText(p, what) {
      if (!p) return "";
      if (p.pct === null) return `${what}: henüz veri yok`;
      if (p.n < 3) return `${what}: kademende ${p.n} öğrenci var, dilim hesaplanmıyor`;
      return `${what}: ${escapeHtml(trackShort(p.track))} kademesinde ilk %${p.pct} içindesin`;
    }
    function percentileCardHtml(stu, forParent = false) {
      const w = myCohortPercentile(stu, "week"), m = myCohortPercentile(stu, "month"), e = myCohortPercentile(stu, "exam");
      const chip = (p, label) => {
        const val = !p || p.pct === null ? "–" : (p.n < 3 ? "—" : `İlk %${p.pct}`);
        const cls = !p || p.pct === null || p.n < 3 ? "" : (p.pct <= 25 ? "good" : (p.pct <= 50 ? "mid" : ""));
        return `<div class="p3-tile ${cls}"><small>${label}</small><b>${val}</b><span>${p ? `${p.n} öğrenci içinde` : ""}</span></div>`;
      };
      return `
        <div class="p3-tiles">${chip(w, "Son 7 gün soru")}${chip(m, "Son 30 gün soru")}${chip(e, "Deneme ortalaması")}</div>
        <small style="color:var(--muted); display:block;">🔒 ${forParent ? "Gizlilik için diğer öğrencilerin adları ve sıraları gösterilmez; yalnızca öğrencinizin kademesindeki dilimi görünür." : "Diğer öğrencilerin adlarını ve sıralarını göremezsin; onlar da seninkini göremez. Yalnızca kendi dilimin görünür."}</small>`;
    }
    // =========================================================
    // AŞAMA 4: TELEFON BİLDİRİMİ • MÜFREDAT TAKİBİ • SORU HAVUZU & BENZER SORU
    // =========================================================
    function isPushChatId(id) { return Number(id) <= -7.9e18; }
    function p4LocalDemo() { return !usingCloudData() && !DEFAULT_SUPABASE_URL; }

    // ---------- Excel kütüphanesi: yalnızca gerektiğinde yüklenir ----------
    let xlsxLoading = null;
    function ensureXLSX() {
      if (window.XLSX) return Promise.resolve(window.XLSX);
      if (!xlsxLoading) {
        xlsxLoading = new Promise((resolve, reject) => {
          const sc = document.createElement("script");
          sc.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
          sc.onload = () => resolve(window.XLSX);
          sc.onerror = () => { xlsxLoading = null; reject(new Error("Excel kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.")); };
          document.head.appendChild(sc);
        });
      }
      return xlsxLoading;
    }
    function withXLSX(fn) {
      if (window.XLSX) return fn();
      showNotice("📊 Excel hazırlanıyor…");
      return ensureXLSX().then(() => fn()).catch(err => alert(err.message));
    }

    // ---------- Telefon bildirimi (Web Push) ----------
    const pushState = { supported: false, permission: "default", endpoint: "", key: "", busy: false };
    function pushEnvInfo() {
      const ua = navigator.userAgent || "";
      const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches || navigator.standalone === true;
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      return { ios, standalone, supported };
    }
    function b64uToBytes(s) {
      const pad = "=".repeat((4 - (s.length % 4)) % 4);
      const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
      return Uint8Array.from(raw, c => c.charCodeAt(0));
    }
    async function refreshPushState() {
      const env = pushEnvInfo();
      pushState.supported = env.supported;
      pushState.permission = env.supported ? Notification.permission : "unsupported";
      pushState.endpoint = "";
      if (env.supported) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          pushState.endpoint = sub?.endpoint || "";
        } catch (_) {}
      }
    }
    function myPushRoleOn(role) {
      const on = (state.pushOn || {})[role];
      return Boolean(on && pushState.endpoint && on === pushState.endpoint);
    }
    async function enablePush(role) {
      if (!authState.active || !supaClient) return alert("Telefon bildirimleri güvenli giriş (Supabase) ile çalışır.");
      const env = pushEnvInfo();
      if (env.ios && !env.standalone) {
        return hwDialog("📱 iPhone / iPad'de bildirim", `<ol style="margin:0; padding-left:18px; line-height:1.7;">
          <li>Bu sayfayı <b>Safari</b> ile açın.</li>
          <li>Alttaki <b>Paylaş</b> (□↑) düğmesine dokunun → <b>Ana Ekrana Ekle</b>.</li>
          <li>Ana ekrandaki <b>simgeden</b> uygulamayı açıp giriş yapın.</li>
          <li>Buraya dönüp <b>"Bu cihazda bildirimleri aç"</b> düğmesine yeniden dokunun.</li>
        </ol><small style="color:var(--muted);">Apple, web bildirimlerine yalnızca ana ekrana eklenen uygulamalarda izin verir (iOS 16.4 ve üzeri).</small>`);
      }
      if (!env.supported) return alert("Bu tarayıcı telefon bildirimlerini desteklemiyor. Chrome, Edge, Firefox ya da (iPhone'da) ana ekrana eklenmiş Safari kullanın. Telegram bağlantısı her cihazda çalışır.");
      if (pushState.busy) return;
      pushState.busy = true;
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") { pushState.permission = perm; renderPushBoxes(); return alert("Bildirim izni verilmedi. Tarayıcı ayarlarından bu site için bildirimlere izin verip tekrar deneyin."); }
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          if (!pushState.key) {
            const { data, error } = await supaClient.functions.invoke("push-send", { body: { action: "key" } });
            if (error || !data?.publicKey) throw new Error("Bildirim anahtarı alınamadı: " + (error?.message || ""));
            pushState.key = data.publicKey;
          }
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(pushState.key) });
        }
        const j = sub.toJSON();
        const { error } = await supaClient.rpc("push_register", { p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh || "", p_auth: j.keys?.auth || "", p_role: role, p_ua: navigator.userAgent.slice(0, 200) });
        if (error) throw new Error(error.message);
        state.pushOn = { ...(state.pushOn || {}), [role]: j.endpoint };
        saveState();
        await refreshPushState();
        await loadTelegramState();
        showNotice("📱 Bu cihazda bildirimler açıldı. Deneme bildirimi gönderiliyor…");
        supaClient.rpc("push_test").then(() => {}, () => {});
      } catch (err) {
        alert(err.message || String(err));
      } finally {
        pushState.busy = false;
        renderPushBoxes();
      }
    }
    async function disablePush(role) {
      try {
        if (pushState.endpoint && supaClient) await supaClient.rpc("push_unregister", { p_endpoint: pushState.endpoint, p_role: role });
      } catch (_) {}
      const on = { ...(state.pushOn || {}) }; delete on[role]; state.pushOn = on; saveState();
      if (!Object.keys(on).length) {
        try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (_) {}
      }
      await refreshPushState();
      await loadTelegramState();
      renderPushBoxes();
      showNotice("🔕 Bu cihazın bildirimleri kapatıldı.");
    }
    async function testPush() {
      if (!supaClient) return;
      const { data, error } = await supaClient.rpc("push_test");
      if (error) return alert(error.message);
      showNotice(Number(data) ? "🔔 Deneme bildirimi gönderildi; birkaç saniye içinde gelir." : "Bu hesapta açık telefon bildirimi bulunamadı.");
    }
    function pushBoxHtml(role) {
      if (!authState.active) return "";
      const env = pushEnvInfo();
      const on = myPushRoleOn(role);
      const otherDevices = (tgState.links || []).filter(l => isPushChatId(l.chat_id) && l.role === role && l.active).length;
      const head = `<div class="push-head"><b>📱 Telefon / bilgisayar bildirimi</b> <small>Telegram'sız, doğrudan bu cihaza</small></div>`;
      if (on) {
        return `<div class="push-box on">${head}
          <div class="ws-line good"><span class="ws-ico">✅</span><span>Bu cihazda açık. Telegram'a giden tüm hatırlatma, ödev ve mesaj bildirimleri buraya da gelir.${otherDevices > 1 ? ` <small class="muted">(${otherDevices} cihaz)</small>` : ""}</span></div>
          <div class="row-actions"><button type="button" class="chip-btn" onclick="testPush()"><img class="si" src="img/si-bildirim.webp?v=2" alt="" /> Deneme gönder</button><button type="button" onclick="disablePush('${role}')">🔕 Bu cihazda kapat</button></div></div>`;
      }
      const note = pushState.permission === "denied"
        ? `<small class="muted" style="display:block; margin-top:4px;">⚠️ Bu tarayıcıda bildirimler engellenmiş. Adres çubuğundaki kilit simgesinden "Bildirimler: İzin ver" seçip tekrar deneyin.</small>`
        : (env.ios && !env.standalone ? `<small class="muted" style="display:block; margin-top:4px;">iPhone'da önce "Ana Ekrana Ekle" gerekir; düğme adımları gösterir.</small>` : "");
      return `<div class="push-box">${head}
        <button type="button" class="primary" onclick="enablePush('${role}')"><img class="si" src="img/si-bildirim.webp?v=2" alt="" /> Bu cihazda bildirimleri aç</button>${otherDevices ? ` <small class="muted">Başka ${otherDevices} cihazda açık.</small>` : ""}${note}</div>`;
    }
    function renderPushBoxes() {
      const map = { parent: "parentPushBox", student: "studentPushBox", teacher: "teacherPushBox" };
      const role = currentUser?.role;
      Object.entries(map).forEach(([r, id]) => { const el = document.getElementById(id); if (el) el.innerHTML = r === role ? pushBoxHtml(r) : ""; });
      try { renderHeaderTg(); } catch (_) {}
    }

    // ---------- Aşama 4 verileri ----------
    function p4State() {
      state.curriculum = state.curriculum || [];
      state.practiceItems = state.practiceItems || [];
      state.practiceAttempts = state.practiceAttempts || [];
      return state;
    }
    async function loadPhase4FromCloud() {
      p4State();
      if (!usingCloudData() || !currentUser) { ensureLocalPhase4(); return; }
      try {
        const [c, i, a] = await Promise.all([
          supaClient.from("curriculum_progress").select("*").limit(10000),
          supaClient.from("practice_items").select("*").order("created_at", { ascending: false }).limit(3000),
          supaClient.from("practice_attempts").select("*").limit(20000)
        ]);
        if (!c.error) state.curriculum = c.data || [];
        if (!i.error) state.practiceItems = i.data || [];
        if (!a.error) state.practiceAttempts = a.data || [];
        saveState();
      } catch (err) { cloudLoadFail("hedefler", err); }
    }
    function ensureLocalPhase4() {
      if (!p4LocalDemo() || state.p4Seeded) return;
      state.p4Seeded = true;
      const d = n => todayStr(-n);
      [["8-A", "Fen Bilimleri", ["Mevsimler ve İklim", "DNA ve Genetik Kod", "Basınç"], "ayse"], ["8-B", "Fen Bilimleri", ["Mevsimler ve İklim", "DNA ve Genetik Kod"], "ayse"],
       ["8-A", "Matematik", ["Çarpanlar ve Katlar", "Üslü İfadeler", "Kareköklü İfadeler", "Veri Analizi"], "yakup"], ["8-B", "Matematik", ["Çarpanlar ve Katlar", "Üslü İfadeler"], "yakup"]]
        .forEach(([branch, subject, topics, t]) => topics.forEach((topic, i) => state.curriculum.push({ id: newUuid(), branch, subject, topic, covered_on: d((topics.length - i) * 9), teacher_username: t, note: "", created_at: new Date().toISOString() })));
      const add = (subject, topic, body, choices, answer, solution, level = 2) => state.practiceItems.push({ id: newUuid(), track: "LGS", grade: 8, subject, topic, title: "", body, choices, answer, solution, level, created_by: subject === "Matematik" ? "yakup" : "ayse", created_at: new Date().toISOString() });
      add("Matematik", "Üslü İfadeler", "(−2)³ · 2⁻² işleminin sonucu kaçtır?", "A) −2\nB) −1/2\nC) 1/2\nD) 2", "A", "(−2)³ = −8, 2⁻² = 1/4 → −8 · 1/4 = −2");
      add("Matematik", "Üslü İfadeler", "0,0005 sayısının bilimsel gösterimi hangisidir?", "A) 5 · 10⁻³\nB) 5 · 10⁻⁴\nC) 0,5 · 10⁻³\nD) 50 · 10⁻⁵", "B", "Virgül 4 basamak sağa kayar: 5 · 10⁻⁴");
      add("Matematik", "Kareköklü İfadeler", "√48 + √27 işleminin sonucu kaçtır?", "A) 5√3\nB) 7√3\nC) 12√3\nD) 25√3", "B", "4√3 + 3√3 = 7√3");
      add("Fen Bilimleri", "Basınç", "Aynı tuğla yere farklı yüzeyleri üzerine konuluyor. Hangisi doğrudur?", "A) En geniş yüzeyde basınç en büyüktür\nB) Ağırlık değişmez, dar yüzeyde basınç büyüktür\nC) Basınç yüzeyden bağımsızdır\nD) Dar yüzeyde ağırlık azalır", "B", "Basınç = Kuvvet / Yüzey alanı. Kuvvet (ağırlık) sabit, alan küçülünce basınç artar.");
      add("Fen Bilimleri", "DNA ve Genetik Kod", "DNA'da Adenin nükleotidi hangi nükleotidle eşleşir?", "A) Guanin\nB) Sitozin\nC) Timin\nD) Urasil", "C", "A–T ve G–C eşleşir.", 1);
    }

    // ---------- Müfredat takibi ----------
    function branchTrack(branch) {
      const g = gradeFromBranch(branch);
      const t = g ? trackForGrade(g) : null;
      if (t) return t;
      const s = state.students.find(x => x.branch === branch);
      return s ? inferStudentTrack(s) : "LGS";
    }
    function curSubjectsFor(branch) {
      const g = gradeFromBranch(branch);
      const track = branchTrack(branch);
      return getDailySubjectsForTrack(track).filter(sub => getTopicsForSubject(sub, g || (track === "LGS" ? 8 : 0)).length);
    }
    function curTopicsFor(branch, subject) {
      const g = gradeFromBranch(branch);
      const base = getTopicsForSubject(subject, g || (branchTrack(branch) === "LGS" ? 8 : 0)).slice();
      (state.curriculum || []).filter(r => r.branch === branch && r.subject === subject && !base.includes(r.topic)).forEach(r => base.push(r.topic));
      return base;
    }
    function curRow(branch, subject, topic) {
      return (state.curriculum || []).find(r => r.branch === branch && r.subject === subject && r.topic === topic) || null;
    }
    function curProgress(branch, subject) {
      const topics = curTopicsFor(branch, subject);
      const done = topics.filter(t => curRow(branch, subject, t)).length;
      return { topics, done, total: topics.length, pct: topics.length ? Math.round(done / topics.length * 100) : 0 };
    }
    function curPairs() {
      if (currentUser?.superAdmin) {
        const branches = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).sort(p3BranchSort);
        return branches.flatMap(b => curSubjectsFor(b).map(subject => ({ branch: b, subject })));
      }
      return myClassPairs().filter(p => p.branch && getTopicsForSubject(p.subject, gradeFromBranch(p.branch) || 8).length);
    }
    function curBar(pct) { return `<div class="p4-bar"><i style="width:${pct}%"></i></div>`; }

    function renderCurriculumPane() {
      const wrap = document.getElementById("hwCurrWrap");
      if (!wrap) return;
      p4State();
      const pairs = curPairs();
      if (!pairs.length) { wrap.innerHTML = emptyStateHtml("📚", "Size atanmış sınıf/ders yok", "Süper Admin, Kullanıcı & Ayarlar › Sınıf Ders Öğretmenleri bölümünden ders atadığında müfredat takibi burada açılır."); return; }
      const branches = Array.from(new Set(pairs.map(p => p.branch))).sort(p3BranchSort);
      let br = state.curBranch && branches.includes(state.curBranch) ? state.curBranch : branches[0];
      const subs = pairs.filter(p => p.branch === br).map(p => p.subject);
      let sub = state.curSubject && subs.includes(state.curSubject) ? state.curSubject : subs[0];
      state.curBranch = br; state.curSubject = sub;
      const pr = curProgress(br, sub);
      const canEdit = canTeachIn(sub, br);
      const today = todayStr(0);
      const nextIdx = pr.topics.findIndex(t => !curRow(br, sub, t));
      const studs = state.students.filter(s => s.branch === br);
      const weakCount = topic => studs.filter(s => computeTopicWeakness(s).slice(0, 5).some(w => w.subject === sub && normalizeTopicKey(w.topic) === normalizeTopicKey(topic))).length;
      wrap.innerHTML = `
        <div class="row-actions" style="margin-bottom:8px;">
          <select style="max-width:150px;" onchange="state.curBranch=this.value; state.curSubject=''; renderCurriculumPane();">${branches.map(b => `<option ${b === br ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>
          <select style="max-width:220px;" onchange="state.curSubject=this.value; renderCurriculumPane();">${subs.map(s => `<option ${s === sub ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}</select>
          <span class="pill ${pr.pct >= 70 ? "pill-green" : "pill-blue"}">${pr.done}/${pr.total} konu işlendi • %${pr.pct}</span>
        </div>
        ${curBar(pr.pct)}
        <small style="color:var(--muted); display:block; margin:6px 0 8px;">Konuyu sınıfta işlediğinizde işaretleyin. Öğrenciler ve veliler sınıfın nerede olduğunu görür; "Benzer soru" önerileri işlenen konulara göre gelir.${canEdit ? "" : " (Bu dersi düzenleme yetkiniz yok; yalnızca görüntüleme.)"}</small>
        <div class="p4-topic-list">
          ${pr.topics.map((t, i) => {
            const r = curRow(br, sub, t);
            const w = weakCount(t);
            return `<div class="p4-topic ${r ? "on" : ""} ${i === nextIdx ? "next" : ""}">
              <label style="display:flex; gap:8px; align-items:center; margin:0; flex:1; cursor:${canEdit ? "pointer" : "default"};">
                <input type="checkbox" style="width:auto; min-height:0;" ${r ? "checked" : ""} ${canEdit ? "" : "disabled"} onchange="toggleCurriculumTopic(${escapeHtml(JSON.stringify(br))}, ${escapeHtml(JSON.stringify(sub))}, ${escapeHtml(JSON.stringify(t))})" />
                <span><b>${i + 1}. ${escapeHtml(t)}</b>${i === nextIdx ? ` <span class="pill pill-amber">sıradaki</span>` : ""}</span>
              </label>
              ${w ? `<span class="pill pill-red" title="Bu konuyu en zayıf 5 konusu arasında sayan öğrenci">${w} öğrencide eksik</span>` : ""}
              ${r ? (canEdit ? `<input type="date" value="${escapeHtml(String(r.covered_on).slice(0, 10))}" max="${today}" style="max-width:150px; margin:0;" onchange="setCurriculumDate('${escapeHtml(r.id)}', this.value)" />` : `<small>${escapeHtml(formatShortDate(String(r.covered_on).slice(0, 10)))}</small>`) : ""}
            </div>`;
          }).join("")}
        </div>
        ${canEdit ? `<div class="row-actions" style="margin-top:8px;"><input id="curCustomTopic" placeholder="Listede olmayan konu ekle (ör. Proje haftası)" style="max-width:320px; margin:0;" /><button type="button" class="chip-btn" onclick="addCustomCurriculumTopic()">+ İşlendi olarak ekle</button></div>` : ""}
        ${currentUser.superAdmin ? curOverviewHtml() : ""}`;
    }
    function curOverviewHtml() {
      const branches = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).sort(p3BranchSort);
      if (!branches.length) return "";
      const allSubs = Array.from(new Set(branches.flatMap(curSubjectsFor)));
      return `<h4 style="margin:16px 0 6px;">🏫 Okul geneli müfredat ilerlemesi</h4>
        <div class="table-wrap"><table class="p3-table"><thead><tr><th>Sınıf</th>${allSubs.map(s => `<th>${escapeHtml(SUBJECT_SHORT[s] || s)}</th>`).join("")}</tr></thead>
        <tbody>${branches.map(b => `<tr><td><b>${escapeHtml(b)}</b></td>${allSubs.map(s => {
          if (!curSubjectsFor(b).includes(s)) return `<td class="p3-na">·</td>`;
          const p = curProgress(b, s);
          return `<td class="${p.pct >= 60 ? "p3-good" : (p.pct >= 30 ? "p3-mid" : "p3-bad")}" style="cursor:pointer;" onclick="state.curBranch='${escapeHtml(b)}'; state.curSubject=${escapeHtml(JSON.stringify(s))}; renderCurriculumPane();">%${p.pct}</td>`;
        }).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    async function toggleCurriculumTopic(branch, subject, topic) {
      if (!canTeachIn(subject, branch)) return alert("Bu sınıfın bu dersine yetkiniz yok.");
      const r = curRow(branch, subject, topic);
      if (r) {
        if (usingCloudData()) { const { error } = await supaClient.from("curriculum_progress").delete().eq("id", r.id); if (error) { alert(error.message); return renderCurriculumPane(); } }
        state.curriculum = state.curriculum.filter(x => x.id !== r.id);
      } else {
        const row = { id: newUuid(), branch, subject, topic, covered_on: todayStr(0), teacher_username: currentUser.username || "", note: "" };
        if (usingCloudData()) { const { error } = await supaClient.from("curriculum_progress").insert(row); if (error) { alert(error.message); return renderCurriculumPane(); } }
        state.curriculum.push({ ...row, created_at: new Date().toISOString() });
      }
      saveState();
      renderCurriculumPane();
    }
    async function setCurriculumDate(id, val) {
      const r = (state.curriculum || []).find(x => x.id === id);
      if (!r || !val) return;
      if (usingCloudData()) { const { error } = await supaClient.from("curriculum_progress").update({ covered_on: val }).eq("id", id); if (error) return alert(error.message); }
      r.covered_on = val; saveState();
      renderCurriculumPane();
    }
    async function addCustomCurriculumTopic() {
      const t = document.getElementById("curCustomTopic")?.value.trim();
      if (!t) return;
      if (curRow(state.curBranch, state.curSubject, t)) return showNotice("Bu konu zaten işaretli.");
      await toggleCurriculumTopic(state.curBranch, state.curSubject, t.slice(0, 120));
    }
    function curriculumStudentHtml(stu) {
      if (!stu?.branch) return "";
      const subs = curSubjectsFor(stu.branch);
      const rows = subs.map(s => ({ s, p: curProgress(stu.branch, s) }));
      if (!rows.some(r => r.p.done)) return `<small style="color:var(--muted);">Öğretmenler işledikleri konuları işaretledikçe ${escapeHtml(stu.branch)} sınıfının müfredat ilerlemesi burada görünür.</small>`;
      return `<div class="p4-cur-grid">${rows.map(({ s, p }) => {
        const covered = (state.curriculum || []).filter(r => r.branch === stu.branch && r.subject === s).sort((a, b) => String(b.covered_on).localeCompare(String(a.covered_on)));
        const next = p.topics.find(t => !curRow(stu.branch, s, t));
        return `<div class="p4-cur-card">
          <div style="display:flex; justify-content:space-between; gap:6px;"><b>${escapeHtml(s)}</b><span class="pill ${p.pct >= 60 ? "pill-green" : "pill-blue"}">%${p.pct}</span></div>
          ${curBar(p.pct)}
          <div class="p4-cur-meta">${covered[0] ? `Son işlenen: <b>${escapeHtml(covered[0].topic)}</b> (${escapeHtml(formatShortDate(String(covered[0].covered_on).slice(0, 10)))})` : "Henüz işaretlenmedi"}</div>
          ${next ? `<div class="p4-cur-meta">Sıradaki: ${escapeHtml(next)}</div>` : `<div class="p4-cur-meta">✅ Tüm konular işlendi</div>`}
        </div>`;
      }).join("")}</div>`;
    }

    // ---------- Soru havuzu ----------
    function topicMatches(a, b) {
      const x = normalizeTopicKey(String(a).replace(/^(Fizik|Kimya|Biyoloji|Tarih|Coğrafya|Felsefe): /, "")), y = normalizeTopicKey(String(b).replace(/^(Fizik|Kimya|Biyoloji|Tarih|Coğrafya|Felsefe): /, ""));
      return Boolean(x && y && (x === y || x.includes(y) || y.includes(x)));
    }
    function practiceStats(itemId) {
      const at = (state.practiceAttempts || []).filter(a => a.item_id === itemId);
      return { n: at.length, ok: at.filter(a => a.correct).length };
    }
    function practiceTracksForMe() {
      if (currentUser?.superAdmin) return TRACKS.slice();
      const set = new Set(myClassPairs().map(p => branchTrack(p.branch)));
      return set.size ? Array.from(set) : TRACKS.slice();
    }
    function renderPracticePane() {
      const wrap = document.getElementById("hwPoolWrap");
      if (!wrap) return;
      p4State();
      const tracks = practiceTracksForMe();
      const track = tracks.includes(state.piTrack) ? state.piTrack : tracks[0];
      const subs = getDailySubjectsForTrack(track).filter(s => mySubjectsList().includes(s));
      const sub = subs.includes(state.piSubject) ? state.piSubject : subs[0] || "";
      state.piTrack = track; state.piSubject = sub;
      const grades = track === "ORTA" ? [5, 6, 7] : (track === "LISE" ? [9, 10, 11] : (track === "LGS" ? [8] : [12]));
      const grade = grades.includes(Number(state.piGrade)) ? Number(state.piGrade) : grades[grades.length - 1];
      state.piGrade = grade;
      const topics = sub ? getTopicsForSubject(sub, grade) : [];
      const items = (state.practiceItems || []).filter(i => i.track === track && (!sub || i.subject === sub));
      const byTopic = {};
      items.forEach(i => { (byTopic[i.topic] = byTopic[i.topic] || []).push(i); });
      const me = lowerU(currentUser.username);
      wrap.innerHTML = `
        <div class="info-box" style="margin-top:0;">🧩 Eklediğiniz sorular, o konuda eksiği olan ya da konusu sınıfta yeni işlenen öğrencilere <b>"Sana önerilen benzer sorular"</b> kartında otomatik önerilir. Öğrenci çözünce doğru/yanlış sonucu burada görünür.</div>
        <div class="row-actions">
          <select style="max-width:170px;" onchange="state.piTrack=this.value; state.piSubject=''; renderPracticePane();">${tracks.map(t => `<option value="${t}" ${t === track ? "selected" : ""}>${escapeHtml(TRACK_LABELS[t] || t)}</option>`).join("")}</select>
          ${grades.length > 1 ? `<select style="max-width:110px;" onchange="state.piGrade=this.value; renderPracticePane();">${grades.map(g => `<option value="${g}" ${g === grade ? "selected" : ""}>${g}. sınıf</option>`).join("")}</select>` : ""}
          <select style="max-width:220px;" onchange="state.piSubject=this.value; renderPracticePane();">${subs.map(s => `<option ${s === sub ? "selected" : ""}>${escapeHtml(s)}</option>`).join("") || `<option value="">Ders yok</option>`}</select>
        </div>
        ${sub ? `<div class="sub-panel">
          <h4 style="margin:0 0 6px;">+ Yeni soru</h4>
          <div class="grid" style="grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
            <div><label>Konu</label><select id="piTopic">${topics.map(t => `<option>${escapeHtml(t)}</option>`).join("")}<option value="__other">Diğer…</option></select></div>
            <div><label>Zorluk</label><select id="piLevel"><option value="1">Kolay</option><option value="2" selected>Orta</option><option value="3">Zor</option></select></div>
            <div><label>Doğru cevap</label><input id="piAnswer" placeholder="ör. B" maxlength="40" /></div>
          </div>
          <label>Soru metni</label><textarea id="piBody" rows="3" placeholder="Soruyu yazın"></textarea>
          <label>Şıklar (her satıra bir şık, boş bırakılırsa açık uçlu)</label><textarea id="piChoices" rows="4" placeholder="A) ...&#10;B) ...&#10;C) ...&#10;D) ..."></textarea>
          <label>Çözüm / ipucu (isteğe bağlı)</label><textarea id="piSolution" rows="2"></textarea>
          <div class="row-actions"><button type="button" class="primary" onclick="savePracticeItem()">Soruyu havuza ekle</button></div>
        </div>` : ""}
        <h4 style="margin:12px 0 6px;">Havuzdaki sorular (${items.length})</h4>
        ${Object.keys(byTopic).length ? Object.entries(byTopic).sort((a, b) => a[0].localeCompare(b[0], "tr")).map(([t, list]) => `
          <details class="panel" style="margin-bottom:6px;"><summary>${escapeHtml(t)} <small>${list.length} soru</small></summary><div class="panel-body">
            ${list.map(i => { const st = practiceStats(i.id); return `<div class="p4-item">
              <div style="white-space:pre-wrap;">${escapeHtml(i.body)}</div>
              ${i.choices ? `<div class="p4-choices-view">${escapeHtml(i.choices)}</div>` : ""}
              <div class="p4-item-meta">Cevap: <b>${escapeHtml(i.answer || "-")}</b> • ${["", "Kolay", "Orta", "Zor"][i.level] || ""} • ${st.n ? `${st.n} öğrenci çözdü, %${Math.round(st.ok / st.n * 100)} doğru` : "henüz çözülmedi"} • ${escapeHtml(i.created_by)}
                ${currentUser.superAdmin || lowerU(i.created_by) === me ? ` <button type="button" class="link-btn" style="color:#b91c1c;" onclick="deletePracticeItem('${escapeHtml(i.id)}')">Sil</button>` : ""}</div>
            </div>`; }).join("")}
          </div></details>`).join("") : `<small style="color:var(--muted);">Bu derste henüz soru yok.</small>`}`;
    }
    async function savePracticeItem() {
      const v = id => document.getElementById(id)?.value.trim() || "";
      let topic = v("piTopic");
      if (topic === "__other") { topic = (prompt("Konu adı:") || "").trim(); if (!topic) return; }
      const body = v("piBody");
      if (body.length < 5) return alert("Soru metnini yazın.");
      const row = { id: newUuid(), track: state.piTrack, grade: Number(state.piGrade) || null, subject: state.piSubject, topic, title: "", body: body.slice(0, 4000), choices: v("piChoices").slice(0, 2000), answer: v("piAnswer").slice(0, 40), solution: v("piSolution").slice(0, 3000), level: Number(v("piLevel")) || 2, created_by: currentUser.username || "" };
      if (usingCloudData()) { const { error } = await supaClient.from("practice_items").insert(row); if (error) return alert(error.message); }
      state.practiceItems = [{ ...row, created_at: new Date().toISOString() }, ...(state.practiceItems || [])];
      saveState();
      showNotice("🧩 Soru havuza eklendi.");
      renderPracticePane();
    }
    async function deletePracticeItem(id) {
      if (!confirm("Bu soru havuzdan silinsin mi?")) return;
      if (usingCloudData()) { const { error } = await supaClient.from("practice_items").delete().eq("id", id); if (error) return alert(error.message); }
      state.practiceItems = state.practiceItems.filter(i => i.id !== id);
      saveState(); renderPracticePane();
    }

    // ---------- Öğrenci: benzer soru önerisi ----------
    function practiceFocusTopics(stu) {
      const out = [];
      const seen = new Set();
      const push = (subject, topic, why) => { const k = subject + "|" + normalizeTopicKey(topic); if (!topic || seen.has(k)) return; seen.add(k); out.push({ subject, topic, why }); };
      computeTopicWeakness(stu).slice(0, 5).forEach(w => push(w.subject, w.topic, `${w.wrong} soru kaçtı`));
      (state.curriculum || []).filter(r => r.branch === stu.branch && daysBetween(String(r.covered_on).slice(0, 10), todayStr(0)) <= 14)
        .sort((a, b) => String(b.covered_on).localeCompare(String(a.covered_on))).slice(0, 4)
        .forEach(r => push(r.subject, r.topic, "sınıfta yeni işlendi"));
      return out;
    }
    function practiceSuggestions(stu) {
      const track = inferStudentTrack(stu);
      const done = new Set((state.practiceAttempts || []).filter(a => a.student_username === stu.username && a.correct).map(a => a.item_id));
      return practiceFocusTopics(stu).map(f => {
        const items = (state.practiceItems || []).filter(i => i.track === track && i.subject === f.subject && topicMatches(i.topic, f.topic) && !done.has(i.id))
          .sort((a, b) => (a.level - b.level));
        const units = [];
        (state.books || []).filter(b => b.subject === f.subject && (!b.track || b.track === track)).forEach(b => {
          (b.units || []).forEach((u, idx) => { const name = u?.name || u; if (topicMatches(name, f.topic)) units.push(`${b.title} • ${b.unit_label || "Ünite"} ${idx + 1}: ${name}`); });
        });
        return { ...f, items: items.slice(0, 3), more: Math.max(0, items.length - 3), units: units.slice(0, 3) };
      }).filter(x => x.items.length || x.units.length);
    }
    function practiceItemCardHtml(i) {
      const opts = String(i.choices || "").split(/\n+/).map(s => s.trim()).filter(Boolean);
      const at = (state.practiceAttempts || []).find(a => a.item_id === i.id && a.student_username === (currentUser?.username || ""));
      const reveal = practiceReveal[i.id];
      const letters = opts.map(o => (o.match(/^([A-Ea-e])[\)\.\-:]/) || [])[1]?.toUpperCase() || "");
      return `<div class="p4-item" id="pi_${escapeHtml(i.id)}">
        <div style="white-space:pre-wrap; font-weight:600;">${escapeHtml(i.body)}</div>
        ${opts.length ? `<div class="p4-choice-row">${opts.map((o, k) => {
          const L = letters[k] || String.fromCharCode(65 + k);
          const cls = reveal ? (L === String(i.answer).trim().toUpperCase() ? "ok" : (reveal.pick === L ? "bad" : "")) : "";
          return `<button type="button" class="p4-choice ${cls}" ${reveal ? "disabled" : ""} onclick="answerPractice('${escapeHtml(i.id)}', '${L}')">${escapeHtml(o)}</button>`;
        }).join("")}</div>` : (reveal ? "" : `<div class="row-actions"><button type="button" class="chip-btn" onclick="answerPractice('${escapeHtml(i.id)}', '?')">Cevabı göster</button></div>`)}
        ${reveal ? `<div class="p4-reveal ${reveal.ok === true ? "ok" : (reveal.ok === false ? "bad" : "")}">${reveal.ok === true ? "✅ Doğru!" : (reveal.ok === false ? `❌ Doğru cevap: <b>${escapeHtml(i.answer)}</b>` : `Cevap: <b>${escapeHtml(i.answer || "-")}</b>`)}${i.solution ? `<div style="margin-top:4px; white-space:pre-wrap;">💡 ${escapeHtml(i.solution)}</div>` : ""}
          ${reveal.ok === null ? `<div class="row-actions"><button type="button" class="chip-btn" onclick="selfGradePractice('${escapeHtml(i.id)}', true)">Doğru yaptım</button><button type="button" class="chip-btn" onclick="selfGradePractice('${escapeHtml(i.id)}', false)">Yanlış yaptım</button></div>` : ""}</div>`
          : (at ? `<small style="color:var(--muted);">Daha önce ${at.correct ? "doğru" : "yanlış"} yaptın — tekrar dene.</small>` : "")}
      </div>`;
    }
    const practiceReveal = {};
    async function recordPracticeAttempt(item, correct) {
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const row = { item_id: item.id, student_username: stu.username, correct, created_at: new Date().toISOString() };
      if (usingCloudData()) { const { error } = await supaClient.from("practice_attempts").upsert(row, { onConflict: "item_id,student_username" }); if (error) console.warn(error.message); }
      state.practiceAttempts = (state.practiceAttempts || []).filter(a => !(a.item_id === item.id && a.student_username === stu.username));
      state.practiceAttempts.push(row);
      if (correct === false) {
        stu.mistakeReviews = stu.mistakeReviews || [];
        const exists = stu.mistakeReviews.some(m => m.source === "Soru havuzu" && m.subject === item.subject && normalizeTopicKey(m.topic) === normalizeTopicKey(item.topic) && m.addedAt === todayStr(0));
        if (!exists) {
          stu.mistakeReviews.unshift({ id: "mr_" + Date.now(), subject: item.subject, reason: "Konu Eksikliği", topic: item.topic, wrongCount: 1, source: "Soru havuzu", addedAt: todayStr(0), d1: false, d7: false, d21: false });
          upsertCoachingToCloud(stu, ["studentGrowth"]);
        }
      }
      saveState();
    }
    async function answerPractice(id, pick) {
      if (currentUser?.role !== "student") return;
      const item = (state.practiceItems || []).find(i => i.id === id);
      if (!item) return;
      if (pick === "?") { practiceReveal[id] = { pick, ok: null }; return renderPracticeSuggestions(); }
      const ok = String(item.answer).trim().toUpperCase().startsWith(pick);
      practiceReveal[id] = { pick, ok };
      await recordPracticeAttempt(item, ok);
      renderPracticeSuggestions();
      if (!ok) showNotice("Bu konu yanlış tekrar listene eklendi 🔁");
    }
    async function selfGradePractice(id, ok) {
      const item = (state.practiceItems || []).find(i => i.id === id);
      if (!item) return;
      practiceReveal[id] = { pick: "?", ok };
      await recordPracticeAttempt(item, ok);
      renderPracticeSuggestions();
    }
    function renderPracticeSuggestions() {
      const box = document.getElementById("stuPracticeBox");
      if (!box) return;
      if (currentUser?.role !== "student") { box.innerHTML = ""; return; }
      const stu = state.students.find(s => s.id === currentUser.id) || currentUser;
      const list = practiceSuggestions(stu);
      const focus = practiceFocusTopics(stu);
      box.innerHTML = `
        <h4 class="step-title" style="margin-top:0;"><span class="step-num">🧩</span> Sana Önerilen Benzer Sorular</h4>
        <small style="color:var(--muted); display:block; margin-bottom:8px;">En çok kaybettiğin konulara ve sınıfta yeni işlenen konulara göre seçilir. Yanlış yaptığın soru, konusuyla birlikte tekrar listene eklenir.</small>
        ${list.length ? list.map(x => `
          <div class="p4-sugg">
            <div class="p4-sugg-head"><b>${escapeHtml(x.topic)}</b> <span style="color:var(--muted);">• ${escapeHtml(x.subject)}</span> <span class="pill pill-amber">${escapeHtml(x.why)}</span></div>
            ${x.items.map(practiceItemCardHtml).join("")}
            ${x.more ? `<small style="color:var(--muted);">Bu konuda ${x.more} soru daha var; bunları bitirince sıradakiler gelir.</small>` : ""}
            ${x.units.length ? `<div class="p4-units">📗 Kitaplarından bu konu: ${x.units.map(u => `<span class="pill pill-blue">${escapeHtml(u)}</span>`).join(" ")}</div>` : ""}
          </div>`).join("")
          : `<small style="color:var(--muted);">${focus.length ? `Şu an odaklanman gereken konular: ${focus.map(f => escapeHtml(f.topic)).join(", ")}. Öğretmenlerin bu konulara soru ekledikçe burada görünecek.` : "Yanlış yaptığın konuları tekrar listene ekledikçe ve öğretmenlerin konu işledikçe sana özel sorular burada çıkar."}</small>`}`;
    }
    function renderPhase4Student() {
      const cb = document.getElementById("stuCurriculumBox");
      if (cb) cb.innerHTML = currentUser?.role === "student" ? `<h4 class="step-title" style="margin-top:0;"><span class="step-num">📚</span> Sınıfımda İşlenen Konular</h4>${curriculumStudentHtml(state.students.find(s => s.id === currentUser.id) || currentUser)}` : "";
      renderPracticeSuggestions();
      const pc = document.getElementById("parentCurriculumBox");
      if (pc) pc.innerHTML = currentUser?.role === "parent" ? curriculumStudentHtml(getLinkedStudentForParent()) : "";
    }

    let p4Timer = null;
    function debouncedP4() {
      clearTimeout(p4Timer);
      p4Timer = setTimeout(async () => {
        await loadPhase4FromCloud();
        renderPhase4Student();
        if (currentUser?.role === "teacher" && state.hwSubTab === "curr" && !(document.activeElement && document.activeElement.id === "curCustomTopic")) renderCurriculumPane();
      }, 900);
    }
    // =========================================================
    // YOKLAMA / ETÜT TAKİBİ
    // =========================================================
    const ATT_STATUS = {
      present: { ico: "✓", label: "Var", cls: "att-p" },
      absent: { ico: "✗", label: "Yok", cls: "att-a" },
      late: { ico: "⏱", label: "Geç", cls: "att-l" },
      excused: { ico: "📄", label: "İzinli", cls: "att-e" }
    };
    let attDraft = {};
    let attNotes = {};
    function attState() {
      state.attSessions = state.attSessions || [];
      state.attMarks = state.attMarks || [];
      return state;
    }
    async function loadAttendanceFromCloud() {
      attState();
      if (!usingCloudData() || !currentUser) { ensureLocalAttendance(); return; }
      try {
        const since = todayStr(-120);
        const [s, m] = await Promise.all([
          supaClient.from("attendance_sessions").select("*").gte("session_date", since).order("session_date", { ascending: false }).limit(5000),
          supaClient.from("attendance_marks").select("*").limit(50000)
        ]);
        if (!s.error) state.attSessions = s.data || [];
        if (!m.error) {
          const ids = new Set(state.attSessions.map(x => x.id));
          state.attMarks = (m.data || []).filter(x => ids.has(x.session_id));
        }
        saveState();
      } catch (err) { cloudLoadFail("yoklama", err); }
    }
    function ensureLocalAttendance() {
      if (!p4LocalDemo() || state.attSeeded) return;
      state.attSeeded = true;
      const studs = state.students.filter(s => s.branch === "8-A");
      [[3, "ders", "Matematik", "2. ders", "yakup"], [1, "etut", "Fen Bilimleri", "Akşam etüdü", "ayse"]].forEach(([d, kind, subject, label, t], k) => {
        const id = newUuid();
        state.attSessions.push({ id, branch: "8-A", kind, subject, label, session_date: todayStr(-d), teacher_username: t, created_at: new Date().toISOString() });
        studs.forEach((s, i) => state.attMarks.push({ session_id: id, student_username: s.username, status: i === 1 && k === 1 ? "absent" : (i === 1 ? "late" : "present"), note: "", updated_at: new Date().toISOString() }));
      });
    }
    function attBranches() {
      if (currentUser?.superAdmin) return Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).sort(p3BranchSort);
      const me = lowerU(currentUser?.username);
      const set = new Set(myTeachBranches());
      state.students.filter(s => lowerU(s.mentorUsername) === me && s.branch).forEach(s => set.add(s.branch));
      return Array.from(set).sort(p3BranchSort);
    }
    function attMarksOf(sessionId) { return (state.attMarks || []).filter(m => m.session_id === sessionId); }
    function attCounts(sessionId) {
      const c = { present: 0, absent: 0, late: 0, excused: 0 };
      attMarksOf(sessionId).forEach(m => { c[m.status] = (c[m.status] || 0) + 1; });
      return c;
    }
    function attStudentStats(username, days = 30) {
      const since = todayStr(-days);
      const sess = new Map((state.attSessions || []).filter(s => String(s.session_date) >= since).map(s => [s.id, s]));
      const rows = (state.attMarks || []).filter(m => m.student_username === username && sess.has(m.session_id)).map(m => ({ ...m, s: sess.get(m.session_id) }));
      const c = { present: 0, absent: 0, late: 0, excused: 0, total: rows.length };
      rows.forEach(r => { c[r.status] = (c[r.status] || 0) + 1; });
      c.pct = rows.length ? Math.round(((c.present + c.late + c.excused) / rows.length) * 100) : null;
      c.rows = rows.sort((a, b) => String(b.s.session_date).localeCompare(String(a.s.session_date)));
      return c;
    }
    function attSessionTitle(s) {
      return [s.kind === "etut" ? "Etüt" : "Ders", s.subject, s.label].filter(Boolean).join(" • ");
    }

    function renderAttendance() {
      const box = document.getElementById("attBox");
      if (!box || currentUser?.role !== "teacher") return;
      attState();
      const branches = attBranches();
      if (!branches.length) { box.innerHTML = emptyStateHtml("📝", "Yoklama alabileceğiniz sınıf yok", "Sınıfa ders öğretmeni olarak atandığınızda ya da mentör öğrenciniz olduğunda yoklama burada açılır."); return; }
      const br = branches.includes(state.attBranch) ? state.attBranch : branches[0];
      state.attBranch = br;
      const editing = state.attEditId ? (state.attSessions || []).find(s => s.id === state.attEditId) : null;
      const studs = state.students.filter(s => s.branch === br).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      if (!Object.keys(attDraft).length || attDraft.__branch !== br || attDraft.__edit !== (editing?.id || "")) {
        attDraft = { __branch: br, __edit: editing?.id || "" }; attNotes = {};
        studs.forEach(s => {
          const m = editing ? attMarksOf(editing.id).find(x => x.student_username === s.username) : null;
          attDraft[s.username] = m?.status || "present";
          if (m?.note) attNotes[s.username] = m.note;
        });
      }
      const subs = currentUser.superAdmin ? curSubjectsFor(br) : myClassPairs().filter(p => p.branch === br).map(p => p.subject);
      const kind = editing?.kind || state.attKind || "ders";
      const cnt = { present: 0, absent: 0, late: 0, excused: 0 };
      studs.forEach(s => { cnt[attDraft[s.username] || "present"]++; });
      const recent = (state.attSessions || []).filter(s => s.branch === br).sort((a, b) => String(b.session_date).localeCompare(String(a.session_date)) || String(b.created_at).localeCompare(String(a.created_at))).slice(0, 12);
      const me = lowerU(currentUser.username);
      const summary = studs.map(s => ({ s, st: attStudentStats(s.username, 30) })).filter(x => x.st.total).sort((a, b) => (b.st.absent - a.st.absent) || (b.st.late - a.st.late));
      box.innerHTML = `
        ${editing ? `<div class="info-box" style="margin-top:0;">✏️ <b>${escapeHtml(formatShortDate(String(editing.session_date)))} • ${escapeHtml(attSessionTitle(editing))}</b> yoklamasını düzenliyorsunuz. <button type="button" class="link-btn" onclick="cancelAttEdit()">Vazgeç</button></div>` : ""}
        <div class="row-actions">
          <select style="max-width:140px;" ${editing ? "disabled" : ""} onchange="state.attBranch=this.value; attDraft={}; renderAttendance();">${branches.map(b => `<option ${b === br ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>
          <select id="attKind" style="max-width:120px;" onchange="state.attKind=this.value; renderAttendance();"><option value="ders" ${kind === "ders" ? "selected" : ""}>Ders</option><option value="etut" ${kind === "etut" ? "selected" : ""}>Etüt</option></select>
          <select id="attSubject" style="max-width:200px;" onchange="state.attSubject=this.value;"><option value="">${kind === "etut" ? "Genel etüt" : "Ders seçin"}</option>${subs.map(s => `<option ${s === (editing ? editing.subject : (subs.includes(state.attSubject) ? state.attSubject : (kind === "ders" && subs.length === 1 ? subs[0] : ""))) ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}</select>
          <input id="attLabel" placeholder="${kind === "etut" ? "ör. Akşam etüdü" : "ör. 3. ders"}" value="${escapeHtml(editing?.label || "")}" style="max-width:170px; margin:0;" />
          <input id="attDate" type="date" value="${escapeHtml(editing ? String(editing.session_date).slice(0, 10) : todayStr(0))}" max="${todayStr(0)}" style="max-width:160px; margin:0;" />
        </div>
        <div class="row-actions" style="margin-top:6px;">
          <span class="pill pill-green">✓ ${cnt.present}</span><span class="pill pill-red">✗ ${cnt.absent}</span><span class="pill pill-amber">⏱ ${cnt.late}</span><span class="pill pill-blue">📄 ${cnt.excused}</span>
          <button type="button" class="chip-btn" onclick="attSetAll('present')">Hepsi var</button>
          <small style="color:var(--muted);">Gelmeyen ya da geç kalan öğrencinin velisine Telegram / telefon bildirimi gider.</small>
        </div>
        <div class="att-list">
          ${studs.map(s => {
            const v = attDraft[s.username] || "present";
            return `<div class="att-row ${ATT_STATUS[v].cls}">
              <div class="att-name"><b>${escapeHtml(s.name)}</b> <small>${escapeHtml(s.studentNo || "")}</small></div>
              <div class="att-btns">${Object.entries(ATT_STATUS).map(([k, o]) => `<button type="button" class="att-btn ${k === v ? "on " + o.cls : ""}" onclick="attSet('${escapeHtml(s.username)}', '${k}')" title="${o.label}">${o.ico} <span>${o.label}</span></button>`).join("")}</div>
              ${v !== "present" ? `<input class="att-note" placeholder="Not (isteğe bağlı)" value="${escapeHtml(attNotes[s.username] || "")}" oninput="attNotes['${escapeHtml(s.username)}']=this.value" />` : ""}
            </div>`;
          }).join("") || `<small style="color:var(--muted);">Bu sınıfta öğrenci yok.</small>`}
        </div>
        ${studs.length ? `<div class="row-actions" style="margin-top:8px;"><button type="button" class="primary" onclick="saveAttendance()">${editing ? "💾 Değişiklikleri kaydet" : "💾 Yoklamayı kaydet"}</button></div>` : ""}

        <h4 style="margin:16px 0 6px;">Son yoklamalar — ${escapeHtml(br)}</h4>
        ${recent.length ? `<div class="table-wrap"><table class="p3-table"><thead><tr><th>Tarih</th><th>Yoklama</th><th>✓</th><th>✗</th><th>⏱</th><th>📄</th><th>Alan</th><th></th></tr></thead><tbody>
          ${recent.map(s => { const c = attCounts(s.id); const mine = currentUser.superAdmin || lowerU(s.teacher_username) === me; return `<tr>
            <td>${escapeHtml(formatShortDate(String(s.session_date).slice(0, 10)))}</td><td>${escapeHtml(attSessionTitle(s))}</td>
            <td>${c.present}</td><td class="${c.absent ? "p3-bad" : ""}">${c.absent}</td><td class="${c.late ? "p3-mid" : ""}">${c.late}</td><td>${c.excused}</td>
            <td>${escapeHtml(teacherRec(s.teacher_username)?.name || s.teacher_username)}</td>
            <td>${mine ? `<button type="button" class="link-btn" onclick="editAttendance('${escapeHtml(s.id)}')">Düzenle</button> <button type="button" class="link-btn" style="color:#b91c1c;" onclick="deleteAttendance('${escapeHtml(s.id)}')">Sil</button>` : ""}</td></tr>`; }).join("")}
        </tbody></table></div>` : `<small style="color:var(--muted);">Henüz yoklama alınmadı.</small>`}

        <h4 style="margin:16px 0 6px;">Son 30 gün devam özeti</h4>
        ${summary.length ? `<div class="table-wrap"><table class="p3-table"><thead><tr><th>Öğrenci</th><th>Yoklama</th><th>Yok</th><th>Geç</th><th>İzinli</th><th>Devam</th></tr></thead><tbody>
          ${summary.map(({ s, st }) => `<tr><td><b>${escapeHtml(s.name)}</b></td><td>${st.total}</td><td class="${st.absent >= 3 ? "p3-bad" : (st.absent ? "p3-mid" : "")}">${st.absent}</td><td>${st.late}</td><td>${st.excused}</td><td class="${st.pct >= 90 ? "p3-good" : (st.pct >= 75 ? "p3-mid" : "p3-bad")}">%${st.pct}</td></tr>`).join("")}
        </tbody></table></div>` : `<small style="color:var(--muted);">Yoklama alındıkça özet burada oluşur.</small>`}`;
    }
    function attSet(u, k) { attDraft[u] = k; renderAttendance(); }
    function attSetAll(k) { Object.keys(attDraft).forEach(u => { if (!u.startsWith("__")) attDraft[u] = k; }); renderAttendance(); }
    function editAttendance(id) { state.attEditId = id; attDraft = {}; renderAttendance(); document.getElementById("attBox")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    function cancelAttEdit() { state.attEditId = null; attDraft = {}; renderAttendance(); }
    async function saveAttendance() {
      const br = state.attBranch;
      const editing = state.attEditId ? state.attSessions.find(s => s.id === state.attEditId) : null;
      const kind = document.getElementById("attKind")?.value || "ders";
      const subject = document.getElementById("attSubject")?.value || "";
      const label = (document.getElementById("attLabel")?.value || "").trim().slice(0, 60);
      const date = document.getElementById("attDate")?.value || todayStr(0);
      if (kind === "ders" && !subject) return alert("Ders yoklaması için dersi seçin.");
      if (date > todayStr(0)) return alert("İleri tarihli yoklama alınamaz.");
      const studs = state.students.filter(s => s.branch === br);
      const sid = editing?.id || newUuid();
      const session = { id: sid, branch: br, kind, subject, label, session_date: date, teacher_username: editing?.teacher_username || currentUser.username || "" };
      if (!editing && state.attSessions.some(s => s.branch === br && String(s.session_date).slice(0, 10) === date && s.kind === kind && s.subject === subject && s.label === label)) {
        if (!confirm("Bu sınıf için aynı gün, aynı ders/etüt adıyla bir yoklama zaten var. Yine de yeni yoklama olarak kaydedilsin mi?")) return;
      }
      const marks = studs.map(s => ({ session_id: sid, student_username: s.username, status: attDraft[s.username] || "present", note: attDraft[s.username] === "present" ? "" : (attNotes[s.username] || "").slice(0, 200), updated_at: new Date().toISOString() }));
      if (usingCloudData()) {
        if (editing) {
          const { error } = await supaClient.from("attendance_sessions").update({ kind, subject, label, session_date: date }).eq("id", sid);
          if (error) return alert(error.message);
        } else {
          const { error } = await supaClient.from("attendance_sessions").insert(session);
          if (error) return alert(error.message);
        }
        const { error } = await supaClient.from("attendance_marks").upsert(marks, { onConflict: "session_id,student_username" });
        if (error) return alert(error.message);
      }
      if (editing) Object.assign(editing, { kind, subject, label, session_date: date });
      else state.attSessions.unshift({ ...session, created_at: new Date().toISOString() });
      state.attMarks = state.attMarks.filter(m => m.session_id !== sid).concat(marks);
      saveState();
      const absent = marks.filter(m => m.status === "absent").length, late = marks.filter(m => m.status === "late").length;
      state.attEditId = null; attDraft = {};
      renderAttendance();
      showNotice(`📝 Yoklama kaydedildi • ${absent} yok, ${late} geç${absent + late ? " — velilere bildirim gönderildi" : ""}.`);
    }
    async function deleteAttendance(id) {
      const s = state.attSessions.find(x => x.id === id);
      if (!s || !confirm(`${formatShortDate(String(s.session_date).slice(0, 10))} • ${attSessionTitle(s)} yoklaması silinsin mi? Bu işlem geri alınamaz.`)) return;
      if (usingCloudData()) { const { error } = await supaClient.from("attendance_sessions").delete().eq("id", id); if (error) return alert(error.message); }
      state.attSessions = state.attSessions.filter(x => x.id !== id);
      state.attMarks = state.attMarks.filter(m => m.session_id !== id);
      if (state.attEditId === id) state.attEditId = null;
      saveState(); attDraft = {}; renderAttendance();
    }
    function attendanceStudentHtml(stu) {
      if (!stu) return "";
      const st = attStudentStats(stu.username, 30);
      if (!st.total) return `<small style="color:var(--muted);">Son 30 günde yoklama kaydı yok.</small>`;
      const miss = st.rows.filter(r => r.status !== "present").slice(0, 8);
      return `<div class="p3-tiles">
          <div class="p3-tile ${st.pct >= 90 ? "good" : (st.pct >= 75 ? "mid" : "bad")}"><small>Devam (30 gün)</small><b>%${st.pct}</b><span>${st.total} yoklama</span></div>
          <div class="p3-tile ${st.absent ? "bad" : "good"}"><small>Gelmedi</small><b>${st.absent}</b><span>ders / etüt</span></div>
          <div class="p3-tile ${st.late ? "mid" : ""}"><small>Geç kaldı</small><b>${st.late}</b><span>&nbsp;</span></div>
          <div class="p3-tile"><small>İzinli</small><b>${st.excused}</b><span>&nbsp;</span></div>
        </div>
        ${miss.length ? `<div class="att-hist">${miss.map(r => `<div><span class="pill ${r.status === "absent" ? "pill-red" : (r.status === "late" ? "pill-amber" : "pill-blue")}">${ATT_STATUS[r.status].ico} ${ATT_STATUS[r.status].label}</span> ${escapeHtml(formatShortDate(String(r.s.session_date).slice(0, 10)))} • ${escapeHtml(attSessionTitle(r.s))}${r.note ? ` <small style="color:var(--muted);">— ${escapeHtml(r.note)}</small>` : ""}</div>`).join("")}</div>` : `<small style="color:var(--muted);">Son 30 günde devamsızlık yok 👏</small>`}`;
    }
    function renderAttendanceViews() {
      const sb = document.getElementById("stuAttendanceBox");
      if (sb) sb.innerHTML = currentUser?.role === "student" ? `<h4 class="step-title" style="margin-top:0;"><span class="step-num">📝</span> Devam Durumum</h4>${attendanceStudentHtml(state.students.find(s => s.id === currentUser.id) || currentUser)}` : "";
      const pb = document.getElementById("parentAttendanceBox");
      if (pb) pb.innerHTML = currentUser?.role === "parent" ? attendanceStudentHtml(getLinkedStudentForParent()) : "";
    }
    let attTimer = null;
    function debouncedAtt() {
      clearTimeout(attTimer);
      attTimer = setTimeout(async () => {
        await loadAttendanceFromCloud();
        renderAttendanceViews();
        if (currentUser?.role === "teacher" && state.activeTeacherTab === "att" && !state.attEditId && !(document.activeElement && /^att/.test(document.activeElement.className || document.activeElement.id || ""))) renderAttendance();
      }, 900);
    }
    // =========================================================
    // AYLIK VELİ KARNESİ (yazdırılabilir / PDF)
    // =========================================================
    const TR_MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    function ymOf(d) { return String(d).slice(0, 7); }
    function ymAdd(ym, n) { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); }
    function ymLabel(ym) { const [y, m] = ym.split("-").map(Number); return `${TR_MONTHS[m - 1]} ${y}`; }
    function ymDays(ym) { const [y, m] = ym.split("-").map(Number); const n = new Date(Date.UTC(y, m, 0)).getUTCDate(); return [...Array(n)].map((_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`); }
    function karneTarget() {
      if (currentUser?.role === "parent") return getLinkedStudentForParent();
      if (currentUser?.role === "student") return state.students.find(s => s.id === currentUser.id) || currentUser;
      return null;
    }
    function monthStats(stu, ym) {
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const today = todayStr(0);
      const days = ymDays(ym);
      const counted = days.filter(d => d <= today);
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      const logs = state.logs.filter(l => mine(l) && ymOf(l.date) === ym);
      const dayTot = days.map(d => logs.filter(l => l.date === d).reduce((a, l) => a + sumCounts(l.counts), 0));
      const subj = {};
      logs.forEach(l => Object.entries(l.counts || {}).forEach(([k, v]) => { subj[k] = (subj[k] || 0) + (Number(v) || 0); }));
      const total = dayTot.reduce((a, b) => a + b, 0);
      const pages = logs.reduce((a, l) => a + (Number(l.bookPages) || 0), 0);
      const exams = state.exams.filter(e => (e.studentId === stu.id || e.username === stu.username) && ymOf(e.date) === ym).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const hws = (state.bookHomeworks || []).filter(h => h.due_date && ymOf(h.due_date) === ym && inAudience(stu, h));
      const hwRow = h => hwStatusRow(h, stu.username);
      const hwDone = hws.filter(h => { const s = hwRow(h); return s?.teacher_status === "complete" || (!s?.teacher_status && s?.done); }).length;
      const hwBad = hws.filter(h => ["partial", "missing"].includes(hwRow(h)?.teacher_status)).length;
      const sess = new Map((state.attSessions || []).filter(s => ymOf(s.session_date) === ym).map(s => [s.id, s]));
      const att = (state.attMarks || []).filter(m => m.student_username === stu.username && sess.has(m.session_id));
      return {
        track, goal, days, counted, dayTot, subj, total, pages, exams, hws, hwDone, hwBad,
        activeDays: dayTot.filter(x => x > 0).length,
        goalDays: dayTot.filter(x => x >= goal).length,
        attN: att.length, attAbs: att.filter(m => m.status === "absent").length, attLate: att.filter(m => m.status === "late").length,
        attRows: att.filter(m => m.status !== "present").map(m => ({ ...m, s: sess.get(m.session_id) })).sort((a, b) => String(a.s.session_date).localeCompare(String(b.s.session_date)))
      };
    }
    function karneComment(stu, cur, prev) {
      const good = [], grow = [];
      const nd = Math.max(1, cur.counted.length);
      if (cur.activeDays >= nd * 0.8) good.push(`Ayın ${cur.activeDays} gününde düzenli kayıt girdi; çalışma alışkanlığı oturmuş görünüyor.`);
      else if (cur.activeDays <= nd * 0.5) grow.push(`Kayıt girilen gün sayısı (${cur.activeDays}/${nd}) düşük; her akşam kısa bir kontrol düzeni kurulabilir.`);
      if (prev.total > 0 && cur.total >= prev.total * 1.1) good.push(`Soru sayısı önceki aya göre %${Math.round((cur.total - prev.total) / prev.total * 100)} arttı.`);
      if (prev.total > 0 && cur.total <= prev.total * 0.85) grow.push(`Soru sayısı önceki aya göre %${Math.round((prev.total - cur.total) / prev.total * 100)} azaldı.`);
      if (cur.hws.length && cur.hwDone === cur.hws.length) good.push(`Ayın ${cur.hws.length} ödevinin tamamını yaptı.`);
      else if (cur.hws.length && cur.hwDone / cur.hws.length < 0.7) grow.push(`Ödevlerin %${Math.round(cur.hwDone / cur.hws.length * 100)}'i tamamlandı; yapılmayan ödevler birlikte takip edilmeli.`);
      if (cur.exams.length >= 2 && Number(cur.exams[cur.exams.length - 1].net) > Number(cur.exams[0].net)) good.push(`Ay içindeki denemelerde net ${Number(cur.exams[0].net).toFixed(1)} → ${Number(cur.exams[cur.exams.length - 1].net).toFixed(1)} yükseldi.`);
      if (cur.attAbs >= 3) grow.push(`${cur.attAbs} ders/etüde katılmadı.`);
      const subs = Object.entries(cur.subj).filter(([, v]) => v > 0).sort((a, b) => a[1] - b[1]);
      if (subs.length >= 3) grow.push(`En az çalışılan ders: ${subs[0][0]} (${subs[0][1]} soru).`);
      const weak = computeTopicWeakness(stu)[0];
      const next = [];
      next.push(`Günlük hedef: ${cur.goal} soru; ayın en az ${Math.min(nd, Math.max(cur.goalDays + 3, Math.round(nd * 0.6)))} gününde tutturmak.`);
      if (weak) next.push(`Öncelikli konu: ${weak.topic} (${weak.subject}) — haftada 2 tekrar.`);
      if (subs.length >= 3) next.push(`${subs[0][0]} dersine günde en az 15 soru ayırmak.`);
      return { good: good.length ? good : ["Bu ay için belirgin bir güçlü yön çıkmadı; düzenli kayıt girildikçe değerlendirme zenginleşir."], grow: grow.length ? grow : ["Belirgin bir eksik görünmüyor; mevcut düzen korunmalı. 👏"], next };
    }
    function buildMonthlyReportHtml(stu, ym) {
      const cur = monthStats(stu, ym);
      const prev = monthStats(stu, ymAdd(ym, -1));
      const nd = Math.max(1, cur.counted.length);
      const kpi = (v, l, cls = "") => `<div class="sr-kpi ${cls}"><b>${v}</b><span>${l}</span></div>`;
      const delta = (a, b) => b > 0 ? `<small class="${a >= b ? "km-up" : "km-down"}">${a >= b ? "▲" : "▼"} %${Math.abs(Math.round((a - b) / b * 100))}</small>` : "";
      // takvim ısı haritası
      const first = new Date(cur.days[0] + "T12:00:00").getDay();
      const offset = (first + 6) % 7;
      const maxD = Math.max(cur.goal, ...cur.dayTot, 1);
      const cells = [...Array(offset)].map(() => `<div class="km-cal-cell km-empty"></div>`).concat(cur.days.map((d, i) => {
        const v = cur.dayTot[i]; const future = d > todayStr(0);
        const bg = future ? "#f8fafc" : (v >= cur.goal ? "#16a34a" : (v ? `rgba(37,99,235,${(0.15 + 0.6 * v / maxD).toFixed(2)})` : "#fee2e2"));
        const fg = !future && (v >= cur.goal || v / maxD > 0.55) ? "#fff" : "#0f172a";
        return `<div class="km-cal-cell" style="background:${bg}; color:${fg};"><span>${Number(d.slice(8))}</span><b>${future ? "" : (v || "·")}</b></div>`;
      }));
      const subjRows = Object.keys({ ...cur.subj, ...prev.subj }).filter(k => (cur.subj[k] || 0) + (prev.subj[k] || 0) > 0).sort((a, b) => (cur.subj[b] || 0) - (cur.subj[a] || 0));
      const maxS = Math.max(1, ...subjRows.map(k => cur.subj[k] || 0));
      const badges = computeStudentBadges(stu).filter(b => b.earned);
      const weak = computeTopicWeakness(stu).slice(0, 4);
      const covered = (state.curriculum || []).filter(r => r.branch === stu.branch && ymOf(r.covered_on) === ym).sort((a, b) => String(a.covered_on).localeCompare(String(b.covered_on)));
      const cm = karneComment(stu, cur, prev);
      const hwPct = cur.hws.length ? Math.round(cur.hwDone / cur.hws.length * 100) : null;
      const attPct = cur.attN ? Math.round((cur.attN - cur.attAbs) / cur.attN * 100) : null;
      const exAvg = cur.exams.length ? cur.exams.reduce((a, e) => a + Number(e.net || 0), 0) / cur.exams.length : null;
      const exPrev = prev.exams.length ? prev.exams.reduce((a, e) => a + Number(e.net || 0), 0) / prev.exams.length : null;
      const mentor = state.teachers.find(t => t.username === stu.mentorUsername);
      return `
        <div class="sr-head km-head">
          <div class="sr-head-l">
            <img class="sr-emblem" src="img/emblem-128.webp" width="46" height="46" alt="" />
            <div>
              <div class="sr-eyebrow">Aylık Veli Karnesi</div>
              <h1>${escapeHtml(stu.name)}</h1>
              <div class="sr-meta">No: ${escapeHtml(stu.studentNo || "-")} • ${escapeHtml(stu.branch || "-")} • ${escapeHtml(trackShort(cur.track))}${mentor ? " • Mentör: " + escapeHtml(mentor.name) : ""}</div>
            </div>
          </div>
          <div class="sr-head-r"><div style="font-size:18px;">${escapeHtml(ymLabel(ym))}</div><small>${ym === ymOf(todayStr(0)) ? `Ay devam ediyor (${nd}. gün)` : "Ay sonu karnesi"}<br>${escapeHtml(nowTrTimestamp())}</small></div>
        </div>

        <div class="sr-kpis km-kpis">
          ${kpi(`${cur.total} ${delta(cur.total, prev.total)}`, `toplam soru • günlük ort. ${Math.round(cur.total / nd)}`)}
          ${kpi(`${cur.goalDays}/${nd}`, `hedef (${cur.goal}) tutan gün`, cur.goalDays >= nd * 0.6 ? "sr-kpi-green" : (cur.goalDays < nd * 0.3 ? "sr-kpi-red" : ""))}
          ${kpi(`${cur.activeDays}/${nd}`, "kayıt girilen gün", cur.activeDays >= nd * 0.8 ? "sr-kpi-green" : (cur.activeDays < nd * 0.5 ? "sr-kpi-red" : ""))}
          ${kpi(hwPct === null ? "–" : `%${hwPct}`, `ödev (${cur.hwDone}/${cur.hws.length})`, hwPct === null ? "" : (hwPct >= 85 ? "sr-kpi-green" : (hwPct < 60 ? "sr-kpi-red" : "")))}
          ${kpi(exAvg === null ? "–" : exAvg.toFixed(1), `deneme ort. net (${cur.exams.length})`)}
          ${kpi(attPct === null ? "–" : `%${attPct}`, `devam (${cur.attAbs} yok)`, attPct === null ? "" : (attPct >= 95 ? "sr-kpi-green" : (attPct < 85 ? "sr-kpi-red" : "")))}
        </div>

        <section class="sr-section">
          <h2><span class="sr-badge">1</span> Ayın Çalışma Takvimi</h2>
          <div class="km-cal">${["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map(d => `<div class="km-cal-h">${d}</div>`).join("")}${cells.join("")}</div>
          <div class="sr-foot">Yeşil: günlük hedef (${cur.goal}) tutturuldu • Mavi: çalışıldı, hedefin altında • Kırmızı: kayıt yok. ${cur.pages ? `Bu ay ${cur.pages} sayfa kitap okundu.` : ""}</div>
        </section>

        <div class="sr-two">
          <section class="sr-section">
            <h2><span class="sr-badge">2</span> Ders Ders Soru Dağılımı</h2>
            ${subjRows.length ? `<div class="km-bars">${subjRows.map(k => `<div class="km-bar-row"><span class="km-bar-l">${escapeHtml(SUBJECT_SHORT[k] || k)}</span><span class="km-bar-t"><i style="width:${Math.round((cur.subj[k] || 0) / maxS * 100)}%"></i></span><b>${cur.subj[k] || 0}</b>${delta(cur.subj[k] || 0, prev.subj[k] || 0)}</div>`).join("")}</div><div class="sr-foot">▲▼ önceki aya (${escapeHtml(ymLabel(ymAdd(ym, -1)))}) göre değişim.</div>` : `<div class="sr-sub">Bu ay soru kaydı yok.</div>`}
          </section>
          <section class="sr-section">
            <h2><span class="sr-badge">3</span> Denemeler</h2>
            ${cur.exams.length ? `<table class="sr-table"><thead><tr><th>Tarih</th><th>Deneme</th><th>Net</th></tr></thead><tbody>${cur.exams.map(e => `<tr><td>${escapeHtml(formatShortDate(String(e.date).slice(0, 10)))}</td><td>${escapeHtml(e.name || "")}</td><td><b>${Number(e.net || 0).toFixed(2)}</b></td></tr>`).join("")}</tbody></table>
              <div class="sr-foot">Ay ortalaması ${exAvg.toFixed(2)} net${exPrev !== null ? ` • önceki ay ${exPrev.toFixed(2)} (${exAvg >= exPrev ? "+" : ""}${(exAvg - exPrev).toFixed(2)})` : ""}</div>` : `<div class="sr-sub">Bu ay deneme kaydı yok.</div>`}
          </section>
        </div>

        <div class="sr-two">
          <section class="sr-section">
            <h2><span class="sr-badge">4</span> Ödevler</h2>
            ${cur.hws.length ? `<div class="km-hw"><span class="sr-chip sr-blue">${cur.hws.length} ödev</span> <span class="sr-chip" style="background:#dcfce7; color:#15803d;">✔ ${cur.hwDone} tamam</span> ${cur.hwBad ? `<span class="sr-chip sr-red">${cur.hwBad} eksik / yapılmadı</span>` : ""}</div>
              ${(() => { const open = cur.hws.filter(h => { const s = hwStatusRow(h, stu.username); return !(s?.teacher_status === "complete" || (!s?.teacher_status && s?.done)); }); return open.length ? `<ul class="sr-list km-small">${open.slice(0, 6).map(h => `<li>${escapeHtml(h.subject)} • ${escapeHtml(h.title)} <span class="sr-sub">(${escapeHtml(formatShortDate(String(h.due_date)))})</span></li>`).join("")}${open.length > 6 ? `<li class="sr-sub">… ve ${open.length - 6} ödev daha</li>` : ""}</ul>` : `<div class="sr-ok" style="margin-top:6px;">✔ Tüm ödevler tamam</div>`; })()}` : `<div class="sr-sub">Bu ay teslim tarihli ödev yok.</div>`}
          </section>
          <section class="sr-section">
            <h2><span class="sr-badge">5</span> Devam Durumu</h2>
            ${cur.attN ? `<div class="km-hw"><span class="sr-chip sr-blue">${cur.attN} yoklama</span> ${cur.attAbs ? `<span class="sr-chip sr-red">✗ ${cur.attAbs} yok</span>` : `<span class="sr-chip" style="background:#dcfce7; color:#15803d;">devamsızlık yok</span>`} ${cur.attLate ? `<span class="sr-chip sr-amber">⏱ ${cur.attLate} geç</span>` : ""}</div>
              ${cur.attRows.length ? `<ul class="sr-list km-small">${cur.attRows.slice(0, 6).map(r => `<li>${escapeHtml(formatShortDate(String(r.s.session_date).slice(0, 10)))} • ${escapeHtml(attSessionTitle(r.s))} — ${ATT_STATUS[r.status].label}</li>`).join("")}</ul>` : ""}` : `<div class="sr-sub">Bu ay yoklama kaydı yok.</div>`}
          </section>
        </div>

        <div class="sr-two">
          <section class="sr-section">
            <h2><span class="sr-badge">6</span> Konu Eksikleri &amp; İşlenen Konular</h2>
            ${weak.length ? `<div class="sr-sub" style="margin-bottom:3px;">Öncelikli tekrar edilecek konular:</div><ol class="sr-list km-small">${weak.map(w => `<li><b>${escapeHtml(w.topic)}</b> <span class="sr-sub">(${escapeHtml(w.subject)}) — ${w.wrong} yanlış</span></li>`).join("")}</ol>` : `<div class="sr-sub">Yanlış defterinde öncelikli konu yok.</div>`}
            ${covered.length ? `<div class="sr-sub" style="margin:6px 0 3px;">Bu ay sınıfta işlenen konular:</div><div class="km-tags">${covered.map(r => `<span class="sr-chip sr-gray">${escapeHtml(SUBJECT_SHORT[r.subject] || r.subject)}: ${escapeHtml(r.topic)}</span>`).join(" ")}</div>` : ""}
          </section>
          <section class="sr-section">
            <h2><span class="sr-badge">7</span> Rozetler</h2>
            ${badges.length ? `<div class="km-tags">${badges.map(b => `<span class="km-badge">${b.icon} ${escapeHtml(b.title)}</span>`).join(" ")}</div>` : `<div class="sr-sub">Henüz kazanılmış rozet yok — 7 gün üst üste kayıt girmek "İstikrar" rozetini getirir.</div>`}
          </section>
        </div>

        <section class="sr-section km-eval">
          <h2><span class="sr-badge">8</span> Değerlendirme</h2>
          <div class="km-eval-grid">
            <div><h3>💪 Güçlü yönler</h3><ul>${cm.good.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>
            <div><h3>🌱 Gelişim alanları</h3><ul>${cm.grow.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>
            <div><h3>🎯 Gelecek ay hedefleri</h3><ul>${cm.next.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>
          </div>
          <div class="sr-sub" style="margin-top:6px;">Değerlendirme, ay içindeki kayıtlardan otomatik hazırlanmıştır. Öğretmen notu için aşağıdaki alanı kullanabilirsiniz.</div>
          <div class="sr-notes"></div>
        </section>
        <div class="report-sign"><div>Öğretmen / Mentör</div><div>Veli</div></div>`;
    }
    function openMonthlyReport(studentId, ym) {
      const stu = studentId ? state.students.find(s => s.id === studentId) : karneTarget();
      if (!stu) return showNotice("Öğrenci bulunamadı.");
      if (currentUser?.role === "student" && stu.id !== currentUser.id) return;
      ym = /^\d{4}-\d{2}$/.test(ym || "") ? ym : ymOf(todayStr(0));
      const months = [...Array(6)].map((_, i) => ymAdd(ymOf(todayStr(0)), -i));
      if (!months.includes(ym)) months.push(ym);
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Aylık veli karnesi");
      ov.innerHTML = `
        <div class="report-toolbar">
          <select style="max-width:170px; margin:0;" onchange="openMonthlyReport('${escapeHtml(stu.id)}', this.value)">${months.map(m => `<option value="${m}" ${m === ym ? "selected" : ""}>${escapeHtml(ymLabel(m))}</option>`).join("")}</select>
          <span style="color:#e2e8f0; font-size:12px; margin-right:auto; align-self:center;">PDF için yazdırma penceresinde “PDF olarak kaydet” seçin.</span>
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=2" alt="" /> Yazdır / PDF</button>
          <button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button>
        </div>
        <div class="report-page sr-page km-page">${buildMonthlyReportHtml(stu, ym)}</div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
    }
    function checkKarneLink() {
      try {
        const u = new URL(location.href);
        const ym = u.searchParams.get("karne");
        if (!ym || !currentUser) return;
        u.searchParams.delete("karne");
        history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + u.hash);
        if (currentUser.role === "parent" || currentUser.role === "student") setTimeout(() => openMonthlyReport(null, ym), 400);
      } catch (_) {}
    }

    // ---------- Aylık karne gönderim onayı (Süper Admin) ----------
    const mrState = { batches: [], preview: {}, open: "" };
    function demoMonthlyMessage(stu, ym) {
      const st = monthStats(stu, ym), nd = st.days.length;
      return `📄 ${ymLabel(ym).split(" ")[0]} Ayı Karnesi — ${stu.name}\n\n📝 Toplam soru: ${st.total} (günlük ort. ${Math.round(st.total / nd)})\n🎯 Günlük hedef (${st.goal}) tutturulan gün: ${st.goalDays}/${nd}\n📅 Kayıt girilen gün: ${st.activeDays}/${nd}\n📋 Ödevler: ${st.hws.length ? `${st.hwDone}/${st.hws.length} tamam` : "bu ay ödev yok"}\n\nKarnenin tamamı — PDF olarak indirebilirsiniz:\n${location.origin}${location.pathname}?karne=${ym}`;
    }
    async function loadMonthlyBatches() {
      if (!currentUser?.superAdmin) return;
      if (usingCloudData()) {
        const { data, error } = await supaClient.from("monthly_report_batches").select("*").order("month", { ascending: false }).limit(12);
        if (!error) mrState.batches = data || [];
      } else {
        if (!state.mrDemo) state.mrDemo = [{ month: ymAdd(ymOf(todayStr(0)), -1) + "-01", status: "pending", recipients: state.students.length, prepared_at: new Date().toISOString() }];
        mrState.batches = state.mrDemo;
      }
      renderMonthlyApproval();
      try { syncMoreTabBadge(); } catch (_) {}
      const pend = mrState.batches.find(b => b.status === "pending");
      if (pend) {
        showNotice(`📄 ${ymLabel(ymOf(pend.month))} veli karneleri onayınızı bekliyor (Kullanıcı & Ayarlar › Aylık Karne Onayı).`);
      }
    }
    async function loadMonthlyPreview(month) {
      const ym = ymOf(month);
      if (usingCloudData()) {
        const { data, error } = await supaClient.rpc("monthly_report_preview", { p_month: month });
        if (error) return alert(error.message);
        mrState.preview[ym] = data || [];
      } else {
        mrState.preview[ym] = state.students.map(s => ({ username: s.username, full_name: s.name, branch: s.branch, parents: 1, message: demoMonthlyMessage(s, ym) }));
      }
      mrState.open = ym;
      renderMonthlyApproval();
    }
    async function prepareMonthlyNow() {
      const month = ymAdd(ymOf(todayStr(0)), -1) + "-01";
      if (usingCloudData()) {
        const { error } = await supaClient.rpc("monthly_report_prepare_now", { p_month: month });
        if (error) return alert(error.message);
      } else if (!state.mrDemo.some(b => b.month === month)) state.mrDemo.unshift({ month, status: "pending", recipients: state.students.length, prepared_at: new Date().toISOString() });
      await loadMonthlyBatches();
    }
    async function decideMonthly(month, send) {
      const b = mrState.batches.find(x => x.month === month);
      if (!b) return;
      const label = ymLabel(ymOf(month));
      if (!confirm(send ? `${label} karnesi ${b.recipients} öğrencinin velisine Telegram / telefon bildirimiyle gönderilecek. Onaylıyor musunuz?` : `${label} karnesi velilere GÖNDERİLMEYECEK. Emin misiniz?`)) return;
      if (usingCloudData()) {
        const { data, error } = await supaClient.rpc("approve_monthly_report", { p_month: month, p_send: send });
        if (error) return alert(error.message);
        showNotice(send ? `✅ ${label} karnesi gönderildi (${data} mesaj).` : `${label} karnesi atlandı.`);
      } else {
        Object.assign(b, { status: send ? "sent" : "skipped", decided_by: currentUser.username, decided_at: new Date().toISOString(), sent_count: send ? b.recipients : null });
        saveState();
        showNotice(send ? `✅ ${label} karnesi gönderildi (demo).` : `${label} karnesi atlandı.`);
      }
      await loadMonthlyBatches();
    }
    function renderMonthlyApproval() {
      const box = document.getElementById("monthlyApprovalBox");
      if (!box || !currentUser?.superAdmin) return;
      const prevMonth = ymAdd(ymOf(todayStr(0)), -1) + "-01";
      const pending = mrState.batches.filter(b => b.status === "pending");
      const hasPrev = mrState.batches.some(b => b.month === prevMonth);
      const stName = { pending: ["⏳ Onay bekliyor", "pill-amber"], sent: ["✅ Gönderildi", "pill-green"], skipped: ["⏭️ Gönderilmedi", "pill-blue"] };
      const pv = mrState.open ? mrState.preview[mrState.open] : null;
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Her ayın 1'inde geçen ayın karne mesajları hazırlanır ve size Telegram / telefon bildirimiyle haber verilir. Siz onaylamadan velilere hiçbir şey gitmez; onay bekledikçe her sabah hatırlatılır.</small>
        ${pending.map(b => `<div class="mr-card">
          <div><b>${escapeHtml(ymLabel(ymOf(b.month)))} karnesi</b> <span class="pill pill-amber">⏳ Onay bekliyor</span><div class="mr-meta">${b.recipients} öğrencinin velisine gidecek • hazırlandı: ${escapeHtml(fmtDT(b.prepared_at))}</div></div>
          <div class="row-actions" style="margin:0;">
            <button type="button" class="chip-btn" onclick="loadMonthlyPreview('${escapeHtml(b.month)}')"><img class="si" src="img/si-goster.webp?v=2" alt="" /> Mesajları önizle</button>
            <button type="button" class="primary" onclick="decideMonthly('${escapeHtml(b.month)}', true)"><img class="si" src="img/si-onay.webp?v=2" alt="" /> Onayla ve gönder</button>
            <button type="button" onclick="decideMonthly('${escapeHtml(b.month)}', false)">⏭️ Bu ay gönderme</button>
          </div>
        </div>`).join("") || `<div class="ws-line good"><span class="ws-ico">✅</span><span>Onay bekleyen karne yok.</span></div>`}
        ${!hasPrev ? `<div class="row-actions" style="margin-top:6px;"><button type="button" class="chip-btn" onclick="prepareMonthlyNow()">📄 ${escapeHtml(ymLabel(ymOf(prevMonth)))} karnesini şimdi hazırla</button></div>` : ""}
        ${pv ? `<div class="mr-preview">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;"><b>${escapeHtml(ymLabel(mrState.open))} — ${pv.length} öğrenci</b><button type="button" class="link-btn" onclick="mrState.open=''; renderMonthlyApproval();">Önizlemeyi kapat</button></div>
          ${pv.length ? pv.map((r, i) => { const stu = state.students.find(s => s.username === r.username); return `<details class="panel" style="margin-bottom:5px;" ${i === 0 ? "open" : ""}><summary>${escapeHtml(r.full_name)} <small>${escapeHtml(r.branch)} • ${r.parents} veli sohbeti</small></summary><div class="panel-body"><pre class="mr-msg">${escapeHtml(r.message || "")}</pre>${stu ? `<button type="button" class="chip-btn" onclick="openMonthlyReport('${escapeHtml(stu.id)}', '${escapeHtml(mrState.open)}')">📄 Karneyi aç</button>` : ""}</div></details>`; }).join("") : `<small style="color:var(--muted);">Telegram / telefon bildirimine bağlı veli yok; gönderilecek mesaj yok.</small>`}
        </div>` : ""}
        ${mrState.batches.filter(b => b.status !== "pending").length ? `<h4 style="margin:12px 0 4px;">Geçmiş</h4><div class="table-wrap"><table class="p3-table"><thead><tr><th>Ay</th><th>Durum</th><th>Veli</th><th>Gönderilen</th><th>Karar</th></tr></thead><tbody>
          ${mrState.batches.filter(b => b.status !== "pending").map(b => `<tr><td>${escapeHtml(ymLabel(ymOf(b.month)))}</td><td><span class="pill ${stName[b.status][1]}">${stName[b.status][0]}</span></td><td>${b.recipients}</td><td>${b.sent_count ?? "–"}</td><td>${escapeHtml(teacherRec(b.decided_by)?.name || b.decided_by || "")} <small>${b.decided_at ? escapeHtml(fmtDT(b.decided_at)) : ""}</small></td></tr>`).join("")}
        </tbody></table></div>` : ""}`;
    }
    // =========================================================
    // HEDEF OKUL / ÜNİVERSİTE BÖLÜMÜ TAKİBİ
    // =========================================================
    const SCORE_TYPE_LABEL = { LGS: "LGS puanı", TYT: "TYT", SAY: "SAY", EA: "EA", SOZ: "SÖZ" };
    // YKS yerleştirme puanı için yaklaşık katsayılar (Y-puan ≈ 100 + Σ katsayı × net [+ OBP])
    const YKS_COEF = {
      TYT: { "TYT Türkçe": 3.3, "TYT Sosyal": 3.4, "TYT Matematik": 3.3, "TYT Fen": 3.4 },
      SAY: { "TYT Türkçe": 1.32, "TYT Sosyal": 1.36, "TYT Matematik": 1.32, "TYT Fen": 1.36, "AYT Matematik": 3.0, "AYT Fizik": 2.85, "AYT Kimya": 3.07, "AYT Biyoloji": 3.07 },
      EA: { "TYT Türkçe": 1.32, "TYT Sosyal": 1.36, "TYT Matematik": 1.32, "TYT Fen": 1.36, "AYT Matematik": 3.0, "AYT Edebiyat-Sosyal": 3.0 },
      SOZ: { "TYT Türkçe": 1.32, "TYT Sosyal": 1.36, "TYT Matematik": 1.32, "TYT Fen": 1.36, "AYT Edebiyat-Sosyal": 6.0 }
    };
    function tgtState() {
      state.targetPrograms = state.targetPrograms || [];
      state.studentTargets = state.studentTargets || [];
      return state;
    }
    async function loadTargetsFromCloud() {
      tgtState();
      if (!usingCloudData() || !currentUser) { ensureLocalTargets(); return; }
      try {
        const [p, t] = await Promise.all([
          supaClient.from("target_programs").select("*").order("base_score", { ascending: false }).limit(5000),
          supaClient.from("student_targets").select("*").limit(5000)
        ]);
        if (!p.error) state.targetPrograms = p.data || [];
        if (!t.error) state.studentTargets = t.data || [];
        saveState();
      } catch (err) { cloudLoadFail("hedef netler", err); }
    }
    function ensureLocalTargets() {
      if (!p4LocalDemo() || state.tgtSeeded) return;
      state.tgtSeeded = true;
      const add = (track, name, city, score_type, base_score, percentile) => state.targetPrograms.push({ id: newUuid(), track, name, city, score_type, base_score, percentile, year: 2026, quota: null, note: "Demo — örnek değer", created_at: new Date().toISOString() });
      add("LGS", "Örnek Fen Lisesi", "Ankara", "LGS", 480, 1.2);
      add("LGS", "Örnek Anadolu Lisesi", "Ankara", "LGS", 440, 6.5);
      add("LGS", "Örnek Sosyal Bilimler Lisesi", "İstanbul", "LGS", 455, 3.8);
      add("YKS", "Örnek Üniversitesi — Tıp", "İzmir", "SAY", 520, 0.5);
      add("YKS", "Örnek Üniversitesi — Bilgisayar Mühendisliği", "Ankara", "SAY", 470, 4);
      add("YKS", "Örnek Üniversitesi — Hukuk", "İstanbul", "EA", 455, 2.5);
      const ahmet = state.students.find(s => s.username === "ahmet");
      if (ahmet) state.studentTargets.push({ student_username: "ahmet", program_ids: [state.targetPrograms[0].id, state.targetPrograms[1].id], diploma: null, updated_at: new Date().toISOString() });
    }
    function myTargetRow(stu) { return (state.studentTargets || []).find(t => t.student_username === stu?.username) || null; }
    function programById(id) { return (state.targetPrograms || []).find(p => p.id === id) || null; }
    function avgSubjectNets(stu, type, n = 3) {
      const ex = studentExamsSorted(stu).filter(e => (e.examType || (inferStudentTrack(stu) === "LGS" ? "LGS" : "TYT")) === type).slice(0, n);
      const out = {};
      ex.forEach(e => Object.entries(e.subjects || {}).forEach(([k, v]) => { const x = Number(v?.net); if (!Number.isNaN(x)) (out[k] = out[k] || []).push(x); }));
      Object.keys(out).forEach(k => { out[k] = out[k].reduce((a, b) => a + b, 0) / out[k].length; });
      return { nets: out, n: ex.length };
    }
    function targetDefs(scoreType) {
      if (scoreType === "LGS") return LGS_EXAM_SUBJECTS.map(s => ({ ...s, coef: SIM_COEF.LGS[s.key] || 1 }));
      const c = YKS_COEF[scoreType] || YKS_COEF.TYT;
      return [...TYT_EXAM_SUBJECTS, ...AYT_EXAM_SUBJECTS].filter(s => c[s.key]).map(s => ({ ...s, coef: c[s.key] }));
    }
    function targetScoreOf(scoreType, defs, nets, obp) {
      if (scoreType === "LGS") return simScore("LGS", defs, nets);
      const raw = 100 + defs.reduce((a, d) => a + d.coef * Math.min(d.max, Number(nets[d.key]) || 0), 0);
      return Math.min(560, raw + (obp || 0));
    }
    function targetAnalysis(stu, prog) {
      const defs = targetDefs(prog.score_type);
      let nets = {}, examN = 0, missing = [];
      if (prog.score_type === "LGS") {
        const a = avgSubjectNets(stu, "LGS"); nets = a.nets; examN = a.n;
      } else {
        const t = avgSubjectNets(stu, "TYT"), y = avgSubjectNets(stu, "AYT");
        nets = { ...t.nets, ...y.nets }; examN = t.n + y.n;
        if (!t.n) missing.push("TYT");
        if (prog.score_type !== "TYT" && !y.n) missing.push("AYT");
      }
      const row = myTargetRow(stu);
      const obp = prog.score_type === "LGS" || !row?.diploma ? 0 : Number(row.diploma) * 5 * 0.12;
      const score = targetScoreOf(prog.score_type, defs, nets, obp);
      const target = Number(prog.base_score);
      const gap = target - score;
      const plan = [];
      let reach = gap <= 0;
      if (gap > 0) {
        const work = { ...nets };
        const order = defs.slice().sort((a, b) => b.coef - a.coef || (b.max - (work[b.key] || 0)) - (a.max - (work[a.key] || 0)));
        let guard = 0;
        while (targetScoreOf(prog.score_type, defs, work, obp) < target && guard++ < 4000) {
          // katsayısı yüksek derslerden, her derse en çok %70 doluluğa kadar sırayla ekle; sonra tam nete kadar
          const d = order.find(x => (work[x.key] || 0) + 0.25 <= x.max * 0.85) || order.find(x => (work[x.key] || 0) + 0.25 <= x.max);
          if (!d) break;
          work[d.key] = (work[d.key] || 0) + 0.25;
        }
        reach = targetScoreOf(prog.score_type, defs, work, obp) >= target;
        defs.forEach(d => { const plus = Math.round(((work[d.key] || 0) - (nets[d.key] || 0)) * 4) / 4; if (plus > 0) plan.push({ key: d.key, from: nets[d.key] || 0, to: work[d.key], plus }); });
      }
      const totalPlus = plan.reduce((a, p) => a + p.plus, 0);
      const level = gap <= 0 ? "ok" : (gap <= 20 ? "near" : (reach ? "far" : "out"));
      return { defs, nets, score, target, gap, plan, totalPlus, reach, level, examN, missing, obp };
    }
    const TGT_LEVEL = { ok: ["✅ Ulaşıyor", "pill-green"], near: ["🟡 Çok yakın", "pill-amber"], far: ["🔵 Çalışmayla ulaşılabilir", "pill-blue"], out: ["🔴 Şu an çok uzak", "pill-red"] };
    function targetCardHtml(stu, prog, canEdit) {
      const a = targetAnalysis(stu, prog);
      const pct = Math.max(3, Math.min(100, Math.round(a.score / a.target * 100)));
      const short = k => (SUBJECT_SHORT[k] || k).replace(/^TYT /, "TYT ").replace(/^AYT /, "AYT ");
      return `<div class="tg-card tg-${a.level}">
        <div class="tg-head">
          <div><b>${escapeHtml(prog.name)}</b><div class="tg-meta">${escapeHtml(prog.city || "")}${prog.city ? " • " : ""}${escapeHtml(SCORE_TYPE_LABEL[prog.score_type] || prog.score_type)} taban <b>${Number(prog.base_score).toFixed(2)}</b>${prog.percentile ? (prog.track === "LGS" ? ` • %${Number(prog.percentile)} dilim` : ` • başarı sırası ${Number(prog.percentile).toLocaleString("tr-TR")}`) : ""}${prog.year ? ` • ${prog.year}` : ""}</div></div>
          <div style="display:flex; gap:6px; align-items:center;"><span class="pill ${TGT_LEVEL[a.level][1]}">${TGT_LEVEL[a.level][0]}</span>${canEdit ? `<button type="button" class="link-btn" title="Hedeften çıkar" onclick="removeTarget('${escapeHtml(stu.username)}', '${escapeHtml(prog.id)}')">✕</button>` : ""}</div>
        </div>
        ${a.examN ? `<div class="tg-bar"><i style="width:${pct}%"></i><span>Tahmini ${a.score.toFixed(1)} / ${a.target.toFixed(1)}</span></div>
          <div class="tg-gap">${a.gap <= 0 ? `Son denemelere göre taban puanın <b>${Math.abs(a.gap).toFixed(1)} puan üzerinde</b>. Bu düzeyi korumak hedef! 👏` : `Hedefe <b>${a.gap.toFixed(1)} puan</b> var${a.reach ? ` — yaklaşık <b>+${a.totalPlus.toFixed(2)} net</b> gerekiyor.` : ". Tüm derslerde neredeyse tam net gerekiyor; ara hedef belirlemek iyi olur."}`}</div>
          ${a.plan.length && a.reach ? `<div class="tg-plan">${a.plan.map(p => `<span class="tg-chip"><b>${escapeHtml(short(p.key))}</b> ${p.from.toFixed(1)} → ${p.to.toFixed(1)} <em>+${p.plus}</em></span>`).join("")}</div>` : ""}
          ${a.missing.length ? `<div class="tg-meta" style="margin-top:4px;">⚠️ ${a.missing.join(" ve ")} denemesi kaydı yok; tahmin eksik veriyle yapıldı.</div>` : ""}`
        : `<div class="tg-meta" style="margin-top:6px;">Henüz ${prog.score_type === "LGS" ? "LGS" : "TYT/AYT"} denemesi yok; ilk deneme girildiğinde hedefe uzaklık burada hesaplanır.</div>`}
      </div>`;
    }
    function targetsBoxHtml(stu, canEdit) {
      tgtState();
      const track = inferStudentTrack(stu);
      if (!["LGS", "YKS"].includes(track)) return `<small style="color:var(--muted);">Hedef okul takibi LGS (8. sınıf) ve YKS (12. sınıf / mezun) öğrencileri içindir.</small>`;
      const row = myTargetRow(stu);
      const ids = row?.program_ids || [];
      const progs = ids.map(programById).filter(Boolean);
      const field = track === "YKS" ? inferStudentFieldType(stu) : "LGS";
      const options = (state.targetPrograms || []).filter(p => p.track === track && !ids.includes(p.id))
        .sort((a, b) => (track === "YKS" ? Number(b.score_type === field) - Number(a.score_type === field) : 0) || Number(b.base_score) - Number(a.base_score));
      const listId = "tgList_" + stu.username.replace(/[^a-z0-9_]/gi, "");
      return `
        <div class="tg-title"><b>🎯 Hedef ${track === "LGS" ? "Liselerim" : "Bölümlerim"}</b> <small>en çok 3 hedef • tahmin son 3 denemeye göre</small></div>
        ${progs.length ? progs.map(p => targetCardHtml(stu, p, canEdit)).join("") : `<small style="color:var(--muted); display:block; margin-bottom:6px;">${canEdit ? `Hedef ${track === "LGS" ? "liseni" : "bölümünü"} seç; hangi derste kaç net artırman gerektiğini gösterelim.` : "Henüz hedef seçilmedi."}</small>`}
        ${canEdit && progs.length < 3 ? (options.length ? `<div class="row-actions" style="margin-top:6px;">
            <input id="${listId}_in" list="${listId}" placeholder="${track === "LGS" ? "Lise ara (ör. Fen Lisesi, şehir)" : "Üniversite / bölüm ara"}" style="max-width:360px; margin:0;" />
            <datalist id="${listId}">${options.map(p => `<option value="${escapeHtml(p.name)}${p.city ? " — " + escapeHtml(p.city) : ""} (${escapeHtml(SCORE_TYPE_LABEL[p.score_type])} ${Number(p.base_score).toFixed(1)})"></option>`).join("")}</datalist>
            <button type="button" class="chip-btn" onclick="addTargetFromInput('${escapeHtml(stu.username)}', '${listId}_in')">+ Hedef ekle</button>
          </div>` : `<small style="color:var(--muted);">Okul/bölüm listesi henüz girilmedi; Süper Admin "Hedef Okul & Bölüm Listesi"nden ekleyebilir.</small>`) : ""}
        ${canEdit && track === "YKS" ? `<div class="row-actions" style="margin-top:6px;"><label style="margin:0; display:flex; gap:6px; align-items:center;">Diploma notu (OBP için, isteğe bağlı) <input type="number" min="50" max="100" step="0.01" value="${row?.diploma ?? ""}" style="width:100px; margin:0;" onchange="saveTargetDiploma('${escapeHtml(stu.username)}', this.value)" /></label></div>` : ""}
        <small style="color:var(--muted); display:block; margin-top:6px;">Tahmin yaklaşık katsayılarla yapılır${track === "YKS" ? "; SÖZ puanı için Sosyal-2 testi uygulamada olmadığından Edebiyat-Sosyal neti iki kat sayılır" : ""}. Kesin taban puanları her yıl değişir; güncel tercih kılavuzundan kontrol edin.</small>`;
    }
    async function saveStudentTargets(username, ids, diploma) {
      const row = myTargetRow({ username }) || { student_username: username, program_ids: [], diploma: null };
      const next = { student_username: username, program_ids: ids ?? row.program_ids, diploma: diploma === undefined ? row.diploma : diploma, updated_at: new Date().toISOString() };
      if (usingCloudData()) {
        const { error } = await supaClient.from("student_targets").upsert(next, { onConflict: "student_username" });
        if (error) { alert(error.message); return false; }
      }
      state.studentTargets = (state.studentTargets || []).filter(t => t.student_username !== username).concat(next);
      saveState();
      renderTargetBoxes();
      return true;
    }
    async function addTargetFromInput(username, inputId) {
      const val = document.getElementById(inputId)?.value.trim();
      if (!val) return;
      const stu = state.students.find(s => s.username === username);
      const track = inferStudentTrack(stu);
      const prog = (state.targetPrograms || []).find(p => p.track === track && val.startsWith(p.name) && (!p.city || val.includes(p.city)))
        || (state.targetPrograms || []).find(p => p.track === track && p.name.toLocaleLowerCase("tr-TR").includes(val.toLocaleLowerCase("tr-TR")));
      if (!prog) return alert("Listeden bir okul/bölüm seçin.");
      const ids = (myTargetRow(stu)?.program_ids || []).filter(x => x !== prog.id);
      if (ids.length >= 3) return alert("En çok 3 hedef seçebilirsiniz.");
      if (await saveStudentTargets(username, [...ids, prog.id])) showNotice(`🎯 ${prog.name} hedeflerine eklendi.`);
    }
    async function removeTarget(username, id) {
      const ids = (myTargetRow({ username })?.program_ids || []).filter(x => x !== id);
      await saveStudentTargets(username, ids);
    }
    async function saveTargetDiploma(username, v) {
      const n = v === "" ? null : Math.max(50, Math.min(100, Number(v)));
      await saveStudentTargets(username, undefined, Number.isFinite(n) ? n : null);
    }
    function canEditTargetsFor(stu) {
      if (currentUser?.role === "student") return stu.id === currentUser.id;
      if (currentUser?.role === "teacher") return Boolean(currentUser.superAdmin) || lowerU(stu.mentorUsername) === lowerU(currentUser.username);
      return false;
    }
    function renderTargetBoxes() {
      const sb = document.getElementById("stuTargetBox");
      if (sb && currentUser?.role === "student") { const stu = state.students.find(s => s.id === currentUser.id) || currentUser; sb.innerHTML = targetsBoxHtml(stu, true); }
      const pb = document.getElementById("parentTargetBox");
      if (pb && currentUser?.role === "parent") { const stu = getLinkedStudentForParent(); pb.innerHTML = stu ? targetsBoxHtml(stu, false) : ""; }
      const db = document.getElementById("detailTargetBox");
      if (db && currentUser?.role === "teacher" && typeof detailTargetStudentId !== "undefined" && detailTargetStudentId) {
        const stu = state.students.find(s => s.id === detailTargetStudentId);
        db.innerHTML = stu ? targetsBoxHtml(stu, canEditTargetsFor(stu)) : "";
      }
    }

    // ---------- Süper Admin: okul / bölüm listesi ----------
    function renderTargetProgramAdmin() {
      const box = document.getElementById("targetProgramBox");
      if (!box || !currentUser?.superAdmin) return;
      tgtState();
      const tr = state.tpTrack === "YKS" ? "YKS" : "LGS";
      const q = (state.tpQuery || "").toLocaleLowerCase("tr-TR");
      const list = state.targetPrograms.filter(p => p.track === tr && (!q || `${p.name} ${p.city}`.toLocaleLowerCase("tr-TR").includes(q)));
      const used = id => (state.studentTargets || []).filter(t => (t.program_ids || []).includes(id)).length;
      box.innerHTML = `
        <div class="row-actions">
          ${["LGS", "YKS"].map(t => `<button type="button" class="chip-btn ${t === tr ? "active" : ""}" onclick="state.tpTrack='${t}'; renderTargetProgramAdmin();">${t === "LGS" ? "🏫 Liseler (LGS)" : "🎓 Üniversite bölümleri (YKS)"}</button>`).join("")}
          <input placeholder="Ara…" value="${escapeHtml(state.tpQuery || "")}" style="max-width:200px; margin:0;" oninput="state.tpQuery=this.value; clearTimeout(window.__tpT); window.__tpT=setTimeout(renderTargetProgramAdmin, 300);" />
        </div>
        <div class="sub-panel">
          <h4 style="margin:0 0 6px;">+ ${tr === "LGS" ? "Lise" : "Bölüm"} ekle</h4>
          <div class="grid" style="grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px;">
            <div style="grid-column: span 2;"><label>${tr === "LGS" ? "Lise adı" : "Üniversite — Bölüm"}</label><input id="tpName" placeholder="${tr === "LGS" ? "ör. Ankara Fen Lisesi" : "ör. Ankara Üniversitesi — Hukuk"}" /></div>
            <div><label>Şehir</label><input id="tpCity" /></div>
            ${tr === "YKS" ? `<div><label>Puan türü</label><select id="tpType"><option>SAY</option><option>EA</option><option value="SOZ">SÖZ</option><option>TYT</option></select></div>` : ""}
            <div><label>Taban puan</label><input id="tpScore" type="number" step="0.001" min="100" max="560" /></div>
            <div><label>Yüzdelik / başarı sırası (ops.)</label><input id="tpPct" type="number" step="0.001" min="0" /></div>
            <div><label>Yıl</label><input id="tpYear" type="number" value="${new Date().getFullYear() - 1}" /></div>
          </div>
          <div class="row-actions"><button type="button" class="primary" onclick="saveTargetProgram()">Ekle</button></div>
          <details style="margin-top:8px;"><summary style="cursor:pointer; font-weight:700;"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Toplu ekle (Excel'den kopyala-yapıştır)</summary>
            <small style="color:var(--muted); display:block; margin:6px 0;">Her satıra bir ${tr === "LGS" ? "lise" : "bölüm"}: <code>${tr === "LGS" ? "Ad ; Şehir ; Taban puan ; Yüzdelik" : "Ad ; Şehir ; Puan türü (SAY/EA/SOZ/TYT) ; Taban puan ; Başarı sırası"}</code> — sekme ya da noktalı virgülle ayrılabilir.</small>
            <textarea id="tpBulk" rows="5" placeholder="${tr === "LGS" ? "Ankara Fen Lisesi;Ankara;485,5;0,35" : "Ankara Üniversitesi — Hukuk;Ankara;EA;455,2;12500"}"></textarea>
            <div class="row-actions"><button type="button" class="chip-btn" onclick="bulkAddTargetPrograms()">Toplu ekle</button></div>
          </details>
        </div>
        <div class="table-wrap"><table class="p3-table"><thead><tr><th>Ad</th><th>Şehir</th><th>Tür</th><th>Taban</th><th>${tr === "LGS" ? "Yüzdelik" : "Başarı sırası"}</th><th>Yıl</th><th>Hedefleyen</th><th></th></tr></thead><tbody>
          ${list.map(p => `<tr><td><b>${escapeHtml(p.name)}</b></td><td>${escapeHtml(p.city || "")}</td><td>${escapeHtml(SCORE_TYPE_LABEL[p.score_type])}</td><td>${Number(p.base_score).toFixed(2)}</td><td>${p.percentile ?? "–"}</td><td>${p.year ?? "–"}</td><td>${used(p.id)}</td><td><button type="button" class="link-btn" style="color:#b91c1c;" onclick="deleteTargetProgram('${escapeHtml(p.id)}')">Sil</button></td></tr>`).join("") || `<tr><td colspan="8" style="color:var(--muted);">Liste boş. Güncel taban puanlarını tercih kılavuzundan ekleyin.</td></tr>`}
        </tbody></table></div>`;
    }
    function parseTrNum(v) { const s = String(v ?? "").trim().replace(/\s/g, ""); if (!s) return null; const n = Number(s.includes(",") && !s.includes(".") ? s.replace(",", ".") : s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return Number.isFinite(n) ? n : null; }
    async function insertTargetPrograms(rows) {
      if (!rows.length) return;
      const full = rows.map(r => ({ id: newUuid(), year: null, quota: null, note: "", created_by: currentUser.username || "", ...r }));
      if (usingCloudData()) { const { error } = await supaClient.from("target_programs").insert(full); if (error) return alert(error.message); }
      state.targetPrograms = state.targetPrograms.concat(full.map(r => ({ ...r, created_at: new Date().toISOString() })));
      saveState(); renderTargetProgramAdmin();
      showNotice(`🎯 ${full.length} kayıt eklendi.`);
    }
    async function saveTargetProgram() {
      const tr = state.tpTrack === "YKS" ? "YKS" : "LGS";
      const v = id => document.getElementById(id)?.value.trim() || "";
      const name = v("tpName"), score = parseTrNum(v("tpScore"));
      if (!name || !score || score < 100 || score > 560) return alert("Ad ve geçerli bir taban puan (100–560) girin.");
      await insertTargetPrograms([{ track: tr, name: name.slice(0, 160), city: v("tpCity").slice(0, 60), score_type: tr === "LGS" ? "LGS" : (v("tpType") || "SAY"), base_score: score, percentile: parseTrNum(v("tpPct")), year: parseTrNum(v("tpYear")) }]);
    }
    async function bulkAddTargetPrograms() {
      const tr = state.tpTrack === "YKS" ? "YKS" : "LGS";
      const lines = (document.getElementById("tpBulk")?.value || "").split(/\n+/).map(l => l.trim()).filter(Boolean);
      const rows = [], bad = [];
      lines.forEach((l, i) => {
        const c = l.split(/\t|;/).map(x => x.trim());
        const r = tr === "LGS"
          ? { track: "LGS", name: c[0], city: c[1] || "", score_type: "LGS", base_score: parseTrNum(c[2]), percentile: parseTrNum(c[3]) }
          : { track: "YKS", name: c[0], city: c[1] || "", score_type: (c[2] || "").toUpperCase().replace("SÖZ", "SOZ"), base_score: parseTrNum(c[3]), percentile: parseTrNum(c[4]) };
        if (!r.name || !r.base_score || r.base_score < 100 || r.base_score > 560 || !["LGS", "TYT", "SAY", "EA", "SOZ"].includes(r.score_type)) bad.push(i + 1); else rows.push({ ...r, year: new Date().getFullYear() - 1 });
      });
      if (bad.length) alert(`Şu satırlar okunamadı ve atlandı: ${bad.join(", ")}`);
      await insertTargetPrograms(rows);
    }
    async function deleteTargetProgram(id) {
      const p = programById(id);
      if (!p || !confirm(`${p.name} listeden silinsin mi? Bunu hedefleyen öğrencilerin hedefinden de çıkar.`)) return;
      if (usingCloudData()) { const { error } = await supaClient.from("target_programs").delete().eq("id", id); if (error) return alert(error.message); }
      state.targetPrograms = state.targetPrograms.filter(x => x.id !== id);
      saveState(); renderTargetProgramAdmin(); renderTargetBoxes();
    }
    let tgtTimer = null;
    function debouncedTgt() {
      clearTimeout(tgtTimer);
      tgtTimer = setTimeout(async () => {
        await loadTargetsFromCloud();
        if (!(document.activeElement && /^tg|^tp/.test(document.activeElement.id || ""))) { renderTargetBoxes(); if (currentUser?.superAdmin) renderTargetProgramAdmin(); }
      }, 900);
    }
    function renderLoginSignature() {
      const card = document.getElementById("loginSignatureCard");
      if (card) return;
      const sec = document.getElementById("loginSection");
      if (!sec || !sec.parentNode) return;
      const el = document.createElement("div");
      el.id = "loginSignatureCard";
      el.className = "lx-signature";
      el.innerHTML = `<img src="img/mascot-signature.webp" alt="Yakup Gürpınar — Science • Math • Engineering" loading="lazy" /><div><b>Hazırlayan: Yakup Gürpınar</b><span>Fen ve Matematik Öğretmeni &amp; Bilgisayar Mühendisliği Öğrencisi</span><span class="lx-sig-chips"><em>📊 Soru &amp; deneme</em><em>📋 Ödev</em><em>✅ Yoklama</em><em>📄 Veli karnesi</em></span></div>`;
      sec.parentNode.insertBefore(el, sec.nextSibling);
    }
    document.addEventListener("DOMContentLoaded", () => { try { renderLoginSignature(); } catch (_) {} });
    // =========================================================
    // GÜNLÜK SORU HEDEFLERİ: genel (sunucuda) + öğrenciye özel
    // =========================================================
    function trackGoalOf(x) { const t = inferStudentTrack(x); return getDailyTargetForTrack(t); }
    function studentGoalOverride(stu) {
      const g = (state.studentGoals || {})[stu?.username];
      return Number(g) > 0 ? Number(g) : null;
    }
    function getStudentDailyTarget(stu) {
      return studentGoalOverride(stu) || trackGoalOf(stu);
    }
    async function loadGoalSettings() {
      if (!usingCloudData() || !supaClient || !currentUser) return;
      try {
        const [g, sg] = await Promise.all([
          supaClient.rpc("get_goal_settings"),
          supaClient.from("student_goals").select("student_username, daily_goal").limit(10000)
        ]);
        if (!g.error && g.data) {
          state.dailyTarget = Number(g.data.lgs) || 80;
          state.yksDailyTarget = Number(g.data.yks) || 150;
          state.ortaDailyTarget = Number(g.data.orta) || 50;
          state.liseDailyTarget = Number(g.data.lise) || 100;
        }
        if (!sg.error) {
          state.studentGoals = {};
          (sg.data || []).forEach(r => { if (r.daily_goal) state.studentGoals[r.student_username] = r.daily_goal; });
        }
        saveState();
        fillGoalInputs();
      } catch (err) { console.error("goals", err); }
    }
    function fillGoalInputs() {
      const set = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
      set("cfgDailyTarget", state.dailyTarget || 80);
      set("cfgYksDailyTarget", state.yksDailyTarget || 150);
      set("cfgOrtaDailyTarget", state.ortaDailyTarget || 50);
      set("cfgLiseDailyTarget", state.liseDailyTarget || 100);
      const canEdit = currentUser?.role === "teacher" && (Boolean(currentUser.superAdmin) || !usingCloudData());
      ["cfgDailyTarget", "cfgYksDailyTarget", "cfgOrtaDailyTarget", "cfgLiseDailyTarget"].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.disabled = !canEdit; el.title = canEdit ? "" : "Genel hedefleri Süper Admin değiştirir; öğrenciye özel hedefi aşağıdan verebilirsiniz."; }
      });
      renderStudentGoalEditor();
    }
    function canSetGoalFor(stu) {
      if (currentUser?.role !== "teacher" || !stu) return false;
      if (currentUser.superAdmin || !usingCloudData()) return true;
      return lowerU(stu.mentorUsername) === lowerU(currentUser.username) || myTeachBranches().includes(stu.branch);
    }
    async function saveStudentGoal(username, goal) {
      const stu = state.students.find(s => s.username === username);
      if (!canSetGoalFor(stu)) return alert("Bu öğrencinin hedefini değiştirme yetkiniz yok.");
      const g = goal === null || goal === "" ? null : Math.round(Number(goal));
      if (g !== null && (!Number.isFinite(g) || g < 1 || g > 2000)) return alert("Hedef 1–2000 arasında olmalı.");
      if (usingCloudData()) {
        const { error } = await supaClient.rpc("set_student_goal", { p_username: username, p_goal: g });
        if (error) return alert(error.message);
      }
      state.studentGoals = { ...(state.studentGoals || {}) };
      if (g) state.studentGoals[username] = g; else delete state.studentGoals[username];
      saveState();
      showNotice(g ? `🎯 ${stu?.name || username} için günlük hedef ${g} soru olarak kaydedildi.` : `${stu?.name || username} genel hedefe döndü (${trackGoalOf(stu)} soru).`);
      renderStudentGoalEditor();
      renderDetailGoalBox();
      renderDashboard();
    }
    function renderStudentGoalEditor() {
      const box = document.getElementById("studentGoalEditor");
      if (!box) return;
      if (currentUser?.role !== "teacher") { box.innerHTML = ""; return; }
      const studs = state.students.filter(canSetGoalFor).sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      const overrides = state.students.filter(s => studentGoalOverride(s));
      const sel = state.goalEditStu && studs.some(s => s.username === state.goalEditStu) ? state.goalEditStu : (studs[0]?.username || "");
      const selStu = studs.find(s => s.username === sel);
      box.innerHTML = `
        <h4 style="margin:14px 0 6px;">🎯 Öğrenciye özel günlük hedef</h4>
        ${studs.length ? `<div class="row-actions" style="margin:0;">
          <select style="max-width:260px; margin:0;" onchange="state.goalEditStu=this.value; renderStudentGoalEditor();">${studs.map(s => `<option value="${escapeHtml(s.username)}" ${s.username === sel ? "selected" : ""}>${escapeHtml(s.branch || "-")} • ${escapeHtml(s.name)}${studentGoalOverride(s) ? " ★" : ""}</option>`).join("")}</select>
          <input id="stuGoalInput" type="number" min="1" max="2000" placeholder="Genel: ${selStu ? trackGoalOf(selStu) : ""}" value="${selStu && studentGoalOverride(selStu) ? studentGoalOverride(selStu) : ""}" style="max-width:130px; margin:0;" onkeydown="if(event.key==='Enter') saveStudentGoal('${escapeHtml(sel)}', this.value)" />
          <button type="button" class="primary" onclick="saveStudentGoal('${escapeHtml(sel)}', document.getElementById('stuGoalInput').value)">Kaydet</button>
          ${selStu && studentGoalOverride(selStu) ? `<button type="button" onclick="saveStudentGoal('${escapeHtml(sel)}', null)">Genel hedefe döndür</button>` : ""}
        </div>` : `<small class="muted">Mentörü olduğunuz ya da ders verdiğiniz öğrenci yok.</small>`}
        ${overrides.length ? `<div class="goal-chips">${overrides.map(s => `<span class="goal-chip"><b>${escapeHtml(s.name)}</b> ${studentGoalOverride(s)} soru <small>(genel ${trackGoalOf(s)})</small>${canSetGoalFor(s) ? ` <button type="button" title="Genel hedefe döndür" onclick="saveStudentGoal('${escapeHtml(s.username)}', null)">✕</button>` : ""}</span>`).join("")}</div>` : `<small class="muted" style="display:block; margin-top:6px;">Özel hedefi olan öğrenci yok; herkes kademesinin genel hedefini kullanıyor.</small>`}
        <small class="muted" style="display:block; margin-top:6px;">Özel hedef; öğrencinin ekranında, veli panelinde, rozetlerde, raporlarda ve Telegram / telefon hatırlatmalarında genel hedefin yerine geçer.</small>`;
    }
    function renderDetailGoalBox() {
      const box = document.getElementById("detailGoalBox");
      if (!box) return;
      const stu = currentUser?.role === "teacher" && typeof detailTargetStudentId !== "undefined" ? state.students.find(s => s.id === detailTargetStudentId) : null;
      if (!stu) { box.innerHTML = ""; return; }
      const ov = studentGoalOverride(stu), gen = trackGoalOf(stu);
      const can = canSetGoalFor(stu);
      box.innerHTML = `<div class="goal-detail"><span>🎯 Günlük soru hedefi: <b>${ov || gen}</b> ${ov ? `<span class="pill pill-purple">özel</span> <small class="muted">(genel ${gen})</small>` : `<small class="muted">(kademe genel hedefi)</small>`}</span>
        ${can ? `<span class="row-actions" style="margin:0;"><input id="detGoalInput" type="number" min="1" max="2000" placeholder="Özel hedef" value="${ov || ""}" style="width:110px; margin:0;" /><button type="button" class="chip-btn" onclick="saveStudentGoal('${escapeHtml(stu.username)}', document.getElementById('detGoalInput').value)">Kaydet</button>${ov ? `<button type="button" class="chip-btn" onclick="saveStudentGoal('${escapeHtml(stu.username)}', null)">Genele döndür</button>` : ""}</span>` : ""}</div>`;
    }
    // =========================================================
    // ✅ KONU BAZLI ÖDEV KONTROLÜ (branş öğretmeni)
    // =========================================================
    const kcState = { subject: "", mode: "branch", branch: "", grade: 0, filter: "all" };
    let kcPop = null;
    const KC_LBL = { complete: ["✓", "kc-ok"], partial: ["Eks", "kc-eks"], missing: ["Yok", "kc-yok"], assigned: ["At", "kc-at"], none: ["·", "kc-none"] };

    function kcSubjects() {
      const subs = mySubjectsList();
      if (saFull()) return ALL_SUBJECTS.slice().sort((a, b) => a.localeCompare(b, "tr"));
      return subs.filter(s => saFull() ? (state.books || []).some(b => b.subject === s) || (state.bookHomeworks || []).some(h => h.subject === s) : true).sort((a, b) => a.localeCompare(b, "tr"));
    }
    function kcBranches(subject) {
      const all = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean)));
      const list = saFull() ? all : myClassPairs().filter(r => r.subject === subject).map(r => r.branch);
      return Array.from(new Set(list)).sort((a, b) => a.localeCompare(b, "tr"));
    }
    function kcGrades(subject) {
      const brs = new Set(kcBranches(subject));
      return Array.from(new Set(state.students.filter(s => brs.has(s.branch)).map(studentGrade).filter(Boolean))).sort((a, b) => a - b);
    }
    function kcStudents() {
      const subj = kcState.subject;
      const brs = new Set(kcBranches(subj));
      return state.students.filter(s => brs.has(s.branch)
        && (kcState.mode === "branch" ? s.branch === kcState.branch : studentGrade(s) === Number(kcState.grade)))
        .sort(stuOrderCmp);
    }
    function kcBooksFor(stu, subject) {
      const g = studentGrade(stu);
      return (state.books || []).filter(b => b.subject === subject && inAudience(stu, b) && (!Number(b.grade) || !g || Number(b.grade) === g));
    }
    function kcTopicKey(t) { const c = String(t || "").replace(/^\s*\d+\s*[.)\-–:]\s*/, "").trim(); return typeof normalizeTopicKey === "function" ? normalizeTopicKey(c) : c.toLocaleLowerCase("tr-TR"); }
    function kcHwFor(stu, book, topic) {
      const k = kcTopicKey(topic);
      const list = (state.bookHomeworks || []).filter(h => h.book_id === book.id && h.unit && kcTopicKey(h.unit) === k && inAudience(stu, h));
      list.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
      return list[0] || null;
    }
    function kcCellStatus(stu, h) {
      if (!h) return "none";
      const st = hwStatusRow(h, stu.username);
      return st?.teacher_status || "assigned";
    }
    function kcClean(t) { return String(t || "").replace(/^\s*\d+\s*[.)\-–:]\s*/, "").trim(); }
    function kcExtrasFor(subject, grade) {
      return (state.topicExtras || []).filter(x => x.subject === subject && (!Number(x.grade) || Number(x.grade) === Number(grade)))
        .sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")));
    }
    function kcIsExtra(subject, grade, name) { return kcExtrasFor(subject, grade).some(x => kcTopicKey(x.name) === kcTopicKey(name)); }
    function kcYearTopics(subject, grade) {
      const base = getTopicsForSubject(subject, grade).map(kcClean).filter(Boolean);
      kcExtrasFor(subject, grade).forEach(x => {
        if (base.some(t => kcTopicKey(t) === kcTopicKey(x.name))) return;
        if (x.after_topic === "^") return base.unshift(x.name);
        const i = base.findIndex(t => kcTopicKey(t) === kcTopicKey(x.after_topic));
        if (i < 0) base.push(x.name); else base.splice(i + 1, 0, x.name);
      });
      return base;
    }
    function kcTopicsFor(subject, grade, students) {
      const base = kcYearTopics(subject, grade);
      const seen = new Set(base.map(kcTopicKey));
      const bookIds = new Set();
      students.forEach(s => kcBooksFor(s, subject).forEach(b => bookIds.add(b.id)));
      (state.bookHomeworks || []).filter(h => bookIds.has(h.book_id) && h.unit).forEach(h => { const k = kcTopicKey(h.unit); if (!seen.has(k)) { seen.add(k); base.push(h.unit); } });
      return base;
    }
    function kcCurGrade(students) {
      if (kcState.mode === "grade") return Number(kcState.grade) || 0;
      return gradeFromBranch(kcState.branch) || studentGrade(students[0]) || 0;
    }
    function kcTopics(students) { return kcTopicsFor(kcState.subject, kcCurGrade(students), students); }
    async function loadTopicExtras() {
      if (!usingCloudData()) return;
      const { data, error } = await supaClient.from("subject_topics_extra").select("*").limit(3000);
      if (!error) state.topicExtras = data || [];
    }

    function kcBuild() {
      const students = kcStudents();
      const topics = kcTopics(students);
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
      const rows = students.map(stu => {
        const books = kcBooksFor(stu, kcState.subject).filter(b => !kcState.book || String(b.title || "").trim().toLocaleLowerCase("tr-TR") === kcState.book);
        const bRows = books.map(b => {
          const cells = topics.map(t => { const h = kcHwFor(stu, b, t); return { h, st: kcCellStatus(stu, h), canCheck: h ? hwCanCheckStudent(h, stu) : false }; });
          const asg = cells.filter(c => c.h).length, ok = cells.filter(c => c.st === "complete").length;
          return { book: b, cells, asg, ok };
        });
        const asg = bRows.reduce((a, r) => a + r.asg, 0), ok = bRows.reduce((a, r) => a + r.ok, 0);
        return { stu, bRows, asg, ok };
      });
      const colInfo = topics.map((t, i) => {
        let assigned = 0, bad = 0, recent = false;
        rows.forEach(r => r.bRows.forEach(br => { const c = br.cells[i]; if (c.h) { assigned++; if (c.st === "partial" || c.st === "missing") bad++; if (String(c.h.created_at || "") >= weekAgo) recent = true; } }));
        return { t, i, assigned, bad, recent };
      });
      let cols = colInfo;
      if (kcState.filter === "assigned") cols = colInfo.filter(c => c.assigned);
      if (kcState.filter === "missing") cols = colInfo.filter(c => c.bad);
      const sum = { complete: 0, assigned: 0, partial: 0, missing: 0 };
      rows.forEach(r => r.bRows.forEach(br => br.cells.forEach(c => { if (sum[c.st] !== undefined) sum[c.st]++; })));
      return { students, topics, rows, cols, sum };
    }

    function kcPct(ok, asg) { return asg ? Math.round(ok * 100 / asg) : null; }
    function kcPctCls(p) { return p === null ? "" : (p >= 85 ? "kc-p-g" : (p >= 60 ? "kc-p-a" : "kc-p-r")); }

    function renderKonuCheck() {
      const wrap = document.getElementById("konuCheckWrap");
      if (!wrap || !currentUser || currentUser.role !== "teacher") return;
      kcClosePop();
      const v = kcState.view || "book";
      const sy = window.scrollY, sx = window.scrollX;
      const sc0 = wrap.querySelector(".bc-scroll, .kc-scroll"); const sl = sc0?.scrollLeft || 0, st = sc0?.scrollTop || 0, scKind = sc0?.className;
      if (v === "book") { renderBookCheck(wrap); bcDragInit(wrap); } else renderKonuMap(wrap);
      requestAnimationFrame(() => { const sc1 = wrap.querySelector(".bc-scroll, .kc-scroll"); if (sc1 && sc1.className === scKind) { sc1.scrollLeft = sl; sc1.scrollTop = st; } window.scrollTo(sx, sy); });
      wrap.insertAdjacentHTML("afterbegin", `<div class="bc-viewbar"><div class="kc-seg"><button type="button" class="${v === "book" ? "on" : ""}" onclick="kcState.view='book'; renderKonuCheck()">📗 Kitap Kontrolü</button><button type="button" class="${v === "topic" ? "on" : ""}" onclick="kcState.view='topic'; renderKonuCheck()">🗺️ Konu Haritası</button></div>${adminModeSeg()}</div>`);
    }
    function renderKonuMap(wrap) {
      const subs = kcSubjects();
      if (!subs.length) { wrap.innerHTML = `<div class="info-box">Size atanmış bir ders yok. Süper Admin, Ayarlar &gt; Branş Öğretmeni bölümünden ders/sınıf ataması yapmalı.</div>`; return; }
      if (!subs.includes(kcState.subject)) kcState.subject = subs.find(x => (state.bookHomeworks || []).some(h => h.subject === x)) || subs[0];
      const brs = kcBranches(kcState.subject), grs = kcGrades(kcState.subject);
      if (!brs.includes(kcState.branch)) kcState.branch = brs[0] || "";
      if (!grs.includes(Number(kcState.grade))) kcState.grade = grs[0] || 0;
      const d = kcBuild();
      const opt = (v, l, sel) => `<option value="${escapeHtml(String(v))}" ${String(v) === String(sel) ? "selected" : ""}>${escapeHtml(l)}</option>`;
      const toolbar = `<div class="kc-toolbar">
        <select id="kcSubject" onchange="kcState.subject=this.value; renderKonuCheck()">${subs.map(s => opt(s, s, kcState.subject)).join("")}</select>
        <div class="kc-seg"><button type="button" class="${kcState.mode === "grade" ? "on" : ""}" onclick="kcState.mode='grade'; renderKonuCheck()">Kademe</button><button type="button" class="${kcState.mode === "branch" ? "on" : ""}" onclick="kcState.mode='branch'; renderKonuCheck()">Sınıf</button></div>
        ${kcState.mode === "branch"
          ? `<select id="kcBranch" onchange="kcState.branch=this.value; renderKonuCheck()">${brs.map(b => opt(b, b, kcState.branch)).join("") || `<option>—</option>`}</select>`
          : `<select id="kcGrade" onchange="kcState.grade=Number(this.value); renderKonuCheck()">${grs.map(g => opt(g, gradeLabel(g) + "lar", kcState.grade)).join("") || `<option>—</option>`}</select>`}
        ${(() => { const st = kcStudents(); const titles = Array.from(new Set(st.flatMap(x => kcBooksFor(x, kcState.subject)).map(b => String(b.title || "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")); const keys = titles.map(t => t.toLocaleLowerCase("tr-TR")); if (kcState.book && !keys.includes(kcState.book)) kcState.book = ""; return `<select id="kcBook" title="Kademedeki kitaplar" onchange="kcState.book=this.value; renderKonuCheck()"><option value="">📚 Tüm kitaplar (${titles.length})</option>${titles.map((t, i) => `<option value="${escapeHtml(keys[i])}" ${kcState.book === keys[i] ? "selected" : ""}>${escapeHtml(t)}</option>`).join("")}</select>`; })()}
        ${[["all", "Tüm konular"], ["assigned", "Yalnız ödev verilenler"], ["missing", "Yalnız eksikler"]].map(([k, l]) => `<button type="button" class="kc-chip ${kcState.filter === k ? "on" : ""}" onclick="kcState.filter='${k}'; renderKonuCheck()">${l}</button>`).join("")}
        <span class="kc-sum"><span class="kc-ok">✓ ${d.sum.complete}</span><span class="kc-at">At ${d.sum.assigned}</span><span class="kc-eks">Eks ${d.sum.partial}</span><span class="kc-yok">Yok ${d.sum.missing}</span></span>
        <button type="button" class="chip-btn" onclick="kcAddTopicPop(event)"><img class="si" src="img/si-ekle.webp?v=2" alt="" /> Konu ekle</button>
        <button type="button" class="chip-btn kc-print" onclick="printSection('konu', 'Konu Bazlı Ödev Kontrolü')"><img class="si" src="img/si-yazdir.webp?v=2" alt="" /> Yazdır</button>
      </div>`;
      if (!d.students.length) { wrap.innerHTML = toolbar + emptyStateHtml("👥", "Bu seçimde öğrenci yok", "Sınıf ya da kademe seçimini değiştirin. Öğrenciler Ayarlar › Öğrenci Listesi'nden eklenir."); return; }
      if (!d.cols.length) { wrap.innerHTML = toolbar + (kcState.filter === "all" ? emptyStateHtml("📗", "Bu ders için konu yok", "➕ Konu ekle düğmesiyle konuları ekleyin ya da Ödev Planı › Kitaplar'dan kitap tanımlayın.", `<button type="button" class="chip-btn" onclick="switchSectionTab('homework'); switchHwSubTab('books')">📗 Kitaplara git</button>`) : emptyStateHtml("✅", "Bu filtreye uyan konu yok", "Eksik ya da verilmiş ödev bulunmuyor; \"Tüm konular\" ile hepsini görebilirsiniz.")); return; }
      const head = `<tr><th class="kc-stu">Öğrenci</th><th class="kc-src">Kaynak</th>${d.cols.map(c => `<th class="kc-t ${c.recent ? "kc-recent" : ""}" data-ci="${c.i}" title="${escapeHtml(c.t)} — tıkla: toplu işlem" onclick="kcColMenu(event, ${c.i})"><span class="kc-v">${escapeHtml(kcClean(c.t))}</span>${kcIsExtra(kcState.subject, kcCurGrade(d.students), c.t) ? `<i class="kc-xmark" title="Öğretmenin eklediği konu">＋</i>` : ""}${c.recent ? `<i class="kc-dot"></i>` : ""}</th>`).join("")}<th class="kc-tot">Tamam</th></tr>`;
      const body = d.rows.map((r, ri) => {
        const p = kcPct(r.ok, r.asg);
        const n = Math.max(1, r.bRows.length);
        const stuCell = `<td class="kc-stu" rowspan="${n}"><b>${escapeHtml(r.stu.name || r.stu.username)}</b><small>${escapeHtml(r.stu.branch || "")}</small><div class="kc-pills">${p !== null ? `<span class="kc-pill ${kcPctCls(p)}">%${p}</span>` : ""}<span class="kc-pill kc-p-b">${r.bRows.length} kitap</span></div>${p !== null ? `<div class="kc-bar"><i class="${kcPctCls(p)}" style="width:${p}%"></i></div>` : ""}</td>`;
        if (!r.bRows.length) return `<tr class="kc-first">${stuCell}<td class="kc-src"><small class="muted">Bu derste kitabı yok</small></td>${d.cols.map(() => `<td class="kc-c"><span class="kc-none">·</span></td>`).join("")}<td class="kc-tot">—</td></tr>`;
        return r.bRows.map((br, bi) => {
          const bp = kcPct(br.ok, br.asg);
          return `<tr class="${bi === 0 ? "kc-first" : ""}">${bi === 0 ? stuCell : ""}<td class="kc-src"><b>${escapeHtml(br.book.title || "")}</b><small>${escapeHtml(br.book.publisher || br.book.subject || "")}${br.book.student_username ? " • kişiye özel" : ""}</small></td>${d.cols.map(c => {
            const cell = br.cells[c.i]; const [lbl, cls] = KC_LBL[cell.st];
            const doneByStu = cell.h && cell.st === "assigned" && hwDone(cell.h, r.stu.username);
            return cell.h ? `<td class="kc-c ${cell.canCheck ? "kc-click" : ""}" data-ci="${c.i}" ${cell.canCheck ? `onclick="kcCellPop(event, ${ri}, ${bi}, ${c.i})"` : ""} title="${escapeHtml(cell.h.title || "")}${cell.h.due_date ? " • son gün " + ddmm(cell.h.due_date) : ""}"><span class="${cls}">${lbl}</span>${doneByStu ? `<i class="kc-sdot" title="Öğrenci yaptım dedi"></i>` : ""}${hwStatusRow(cell.h, r.stu.username)?.photo_path ? `<i class="kc-cam" title="Fotoğraf var">📷</i>` : ""}${cell.h.student_username ? `<i class="kc-star" title="Kişiye özel ödev">⭐</i>` : ""}</td>` : (canTeachIn(kcState.subject, r.stu.branch) || currentUser?.superAdmin ? `<td class="kc-c kc-empty" data-ci="${c.i}" onclick="kcEmptyCell(${ri}, ${bi}, ${c.i})" title="Bu öğrenciye bu konudan özel ödev ver"><span class="kc-none">·</span></td>` : `<td class="kc-c"><span class="kc-none">·</span></td>`);
          }).join("")}<td class="kc-tot"><span class="${kcPctCls(bp)}">${bp === null ? "—" : "%" + bp}</span></td></tr>`;
        }).join("");
      }).join("");
      if (!wrap.dataset.hl) { wrap.dataset.hl = "1"; wrap.addEventListener("mouseover", e => { const t = e.target.closest("[data-ci]"); const ci = t?.dataset.ci; if (ci === wrap._hl) return; wrap.querySelectorAll(".kc-colhl").forEach(x => x.classList.remove("kc-colhl")); wrap._hl = ci; if (ci != null) wrap.querySelectorAll(`[data-ci="${ci}"]`).forEach(x => x.classList.add("kc-colhl")); }); wrap.addEventListener("mouseleave", () => { wrap.querySelectorAll(".kc-colhl").forEach(x => x.classList.remove("kc-colhl")); wrap._hl = null; }); }
      wrap.innerHTML = toolbar + `<div class="kc-scroll"><table class="kc-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>
        <div class="kc-legend"><span><span class="kc-ok">✓</span> Yaptı</span><span><span class="kc-at">At</span> Atandı, kontrol bekliyor</span><span><span class="kc-eks">Eks</span> Eksik yaptı</span><span><span class="kc-yok">Yok</span> Yapmadı</span><span><span class="kc-none">·</span> Ödev verilmedi (tıkla: bu öğrenciye özel ödev ver)</span><span>⭐ Kişiye özel ödev</span><span><i class="kc-dot" style="position:static; display:inline-block;"></i> Son 7 günde ödev verilen konu</span><span><i class="kc-sdot" style="position:static; display:inline-block;"></i> Öğrenci "yaptım" dedi</span></div>`;
      window._kcLast = d;
    }

    function kcClosePop() { if (kcPop) { kcPop.remove(); kcPop = null; } }
    function kcPlace(el, ev) {
      document.body.appendChild(el);
      const r = ev.currentTarget.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      let x = r.left + window.scrollX, y = r.bottom + window.scrollY + 4;
      x = Math.max(8, Math.min(x, window.scrollX + document.documentElement.clientWidth - w - 8));
      if (r.bottom + h + 8 > window.innerHeight) y = r.top + window.scrollY - h - 4;
      el.style.left = x + "px"; el.style.top = y + "px";
      setTimeout(() => document.addEventListener("click", function off(e) { if (kcPop && !kcPop.contains(e.target)) { kcClosePop(); document.removeEventListener("click", off); } else if (!kcPop) document.removeEventListener("click", off); }), 0);
    }

    function kcEmptyCell(ri, bi, ci) {
      const d = window._kcLast; const r = d?.rows[ri]; const br = r?.bRows[bi]; const col = d?.cols.find(c => c.i === ci);
      if (!r || !col) return;
      openIndividualHw([r.stu.id], { subject: kcState.subject, bookId: br?.book?.id || "", topic: kcClean(col.t) });
    }
    function kcCellPop(ev, ri, bi, ci) {
      ev.stopPropagation(); kcClosePop();
      const d = window._kcLast; const r = d?.rows[ri]; const br = r?.bRows[bi]; const cell = br?.cells[ci];
      if (!cell?.h) return;
      const st = hwStatusRow(cell.h, r.stu.username) || {};
      const el = document.createElement("div");
      el.className = "kc-pop";
      el.innerHTML = `<b>${escapeHtml(r.stu.name)} • ${escapeHtml(kcClean(d.topics[ci]))}</b>
        <small>${escapeHtml(br.book.title)}${cell.h.due_date ? " • son gün " + ddmm(cell.h.due_date) : ""}${st.done ? " • öğrenci yaptım dedi" : ""}${st.parent_checked ? " • 👪 veli kontrol etti" : ""}</small>${st.photo_path ? `<div class="kc-photo">${hwPhotoThumb(st, "kc-thumb")}<small>Büyütmek için dokun</small></div>` : ""}
        <div class="kc-pop-btns">
          <button type="button" class="kc-b-ok" onclick="kcSet('complete')">✓ Yaptı</button>
          <button type="button" class="kc-b-eks" onclick="kcSet('partial')">Eks</button>
          <button type="button" class="kc-b-yok" onclick="kcSet('missing')">Yok</button>
          <button type="button" onclick="kcSet('')">Temizle</button>
        </div>
        <input id="kcNote" maxlength="200" placeholder="Not (ör. çözümsüz bıraktı)" value="${escapeHtml(st.teacher_note || "")}" />
        <div class="kc-presets">${HW_NOTE_PRESETS.map(p => `<button type="button" onclick="document.getElementById('kcNote').value=this.textContent">${escapeHtml(p)}</button>`).join("")}</div>`;
      kcPop = el; el._ctx = { hid: cell.h.id, u: r.stu.username };
      kcPlace(el, ev);
      if (st.photo_path) hydrateHwThumbs(el);
    }
    async function kcSet(status) {
      if (!kcPop?._ctx) return;
      const { hid, u } = kcPop._ctx;
      const note = document.getElementById("kcNote")?.value || "";
      kcClosePop();
      await setHomeworkCheck(hid, [u], status, note);
      renderKonuCheck();
    }

    function kcColMenu(ev, ci) {
      ev.stopPropagation(); kcClosePop();
      const d = window._kcLast; if (!d) return;
      const pend = [];
      d.rows.forEach(r => r.bRows.forEach(br => { const c = br.cells[ci]; if (c.h && c.canCheck && c.st === "assigned") pend.push({ hid: c.h.id, u: r.stu.username }); }));
      const el = document.createElement("div");
      el.className = "kc-pop";
      el.innerHTML = `<b>${escapeHtml(kcClean(d.topics[ci]))}</b><small>${pend.length} kontrol bekleyen hücre</small>
        <div class="kc-pop-btns" style="grid-template-columns:1fr;">
          <button type="button" class="kc-b-ok" ${pend.length ? "" : "disabled"} onclick="kcColAll(${ci})">✓ Bekleyenlerin hepsi yaptı</button>
          <button type="button" onclick="kcGive(${ci})"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Bu konudan ödev ver</button>
          <button type="button" onclick="kcAddTopicPop(event, ${ci})"><img class="si" src="img/si-ekle.webp?v=2" alt="" /> Arkasına konu ekle</button>
          ${kcIsExtra(kcState.subject, kcCurGrade(d.students), d.topics[ci]) && canTeachSubject(kcState.subject) ? `<button type="button" class="kc-b-yok" onclick="kcRemoveTopic(${ci})"><img class="si" src="img/si-sil.webp?v=2" alt="" /> Eklenen konuyu kaldır</button>` : ""}
        </div>`;
      kcPop = el; kcPlace(el, ev);
    }
    async function kcColAll(ci) {
      const d = window._kcLast; kcClosePop(); if (!d) return;
      const byHw = {};
      d.rows.forEach(r => r.bRows.forEach(br => { const c = br.cells[ci]; if (c.h && c.canCheck && c.st === "assigned") (byHw[c.h.id] = byHw[c.h.id] || []).push(r.stu.username); }));
      const n = Object.values(byHw).reduce((a, x) => a + x.length, 0);
      if (!n || !confirm(`"${d.topics[ci]}" konusunda kontrol bekleyen ${n} hücre "Yaptı" olarak işaretlensin mi?`)) return;
      for (const [hid, us] of Object.entries(byHw)) await setHomeworkCheck(hid, us, "complete");
      renderKonuCheck();
    }
    function kcGive(ci) {
      const d = window._kcLast; kcClosePop(); if (!d) return;
      const cls = kcState.mode === "branch" ? kcState.branch : (d.students[0]?.branch || "");
      if (!cls) return;
      assignTopicToClass(cls, kcState.subject, d.topics[ci]);
    }


    function kcAddTopicPop(ev, afterIdx) {
      ev.stopPropagation(); kcClosePop();
      if (!canTeachSubject(kcState.subject)) return alert("Bu derse konu ekleme yetkiniz yok.");
      const d = window._kcLast; const students = d?.students || kcStudents();
      const g = kcCurGrade(students);
      const topics = kcYearTopics(kcState.subject, g);
      const sel = afterIdx !== undefined && d ? d.topics[afterIdx] : topics[topics.length - 1];
      const el = document.createElement("div");
      el.className = "kc-pop";
      el.innerHTML = `<b><img class="si" src="img/si-ekle.webp?v=2" alt="" /> ${escapeHtml(kcState.subject)} • ${escapeHtml(gradeLabel(g))}</b>
        <input id="kcNewTopic" maxlength="80" placeholder="Yeni konu adı" />
        <label style="margin:0; font-size:.8rem;">Yeri</label>
        <select id="kcAfter" style="margin:0;"><option value="^">En başa</option>${topics.map(t => `<option value="${escapeHtml(t)}" ${kcTopicKey(t) === kcTopicKey(sel) ? "selected" : ""}>${escapeHtml(kcClean(t))} — arkasına</option>`).join("")}</select>
        <button type="button" class="primary" onclick="kcSaveTopic()">Ekle</button>
        <small>Bu kademedeki tüm sınıflar için geçerli olur.</small>`;
      el._ctx = { g };
      kcPop = el; kcPlace(el, ev);
      setTimeout(() => document.getElementById("kcNewTopic")?.focus(), 30);
    }
    async function kcSaveTopic() {
      const name = kcClean(document.getElementById("kcNewTopic")?.value || "").slice(0, 80);
      const after = document.getElementById("kcAfter")?.value || "";
      const g = kcPop?._ctx?.g || 0;
      if (!name) return alert("Konu adını yazın.");
      if (kcYearTopics(kcState.subject, g).some(t => kcTopicKey(t) === kcTopicKey(name))) return alert("Bu konu zaten var.");
      const row = { id: newUuid(), subject: kcState.subject, grade: g, name, after_topic: after, created_by: currentUser.username || "" };
      if (usingCloudData()) {
        const { error } = await supaClient.from("subject_topics_extra").insert(row);
        if (error) return alert("Konu eklenemedi: " + error.message);
      }
      state.topicExtras = [...(state.topicExtras || []), { ...row, created_at: new Date().toISOString() }];
      saveState(); kcClosePop(); renderKonuCheck();
      showNotice(`"${name}" konusu eklendi.`);
    }
    async function kcRemoveTopic(ci) {
      const d = window._kcLast; kcClosePop(); if (!d) return;
      const g = kcCurGrade(d.students), name = d.topics[ci];
      const x = kcExtrasFor(kcState.subject, g).find(e => kcTopicKey(e.name) === kcTopicKey(name));
      if (!x || !confirm(`"${name}" konusu listeden kaldırılsın mı? (Verilmiş ödevler silinmez.)`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("subject_topics_extra").delete().eq("id", x.id);
        if (error) return alert(error.message);
      }
      state.topicExtras = (state.topicExtras || []).filter(e => e.id !== x.id);
      saveState(); renderKonuCheck();
    }

    // ---------- 👪 Veli: tüm derslerin ödev tablosu ----------
    const pkState = { filter: "all" };
    function renderParentKonuGrid(stu) {
      const box = document.getElementById("parentKonuBox");
      if (!box || !stu) return;
      const g = studentGrade(stu);
      const subjects = getDailySubjectsForTrack(inferStudentTrack(stu)).filter(sub => kcBooksFor(stu, sub).length);
      if (!subjects.length) { box.innerHTML = emptyStateHtml("📚", "Henüz ödev tablosu yok", "Öğretmenler kaynak kitap tanımlayıp ödev verdikçe burada ders ders görünecek."); return; }
      const tot = { complete: 0, assigned: 0, partial: 0, missing: 0 };
      const blocks = subjects.map(sub => {
        const books = kcBooksFor(stu, sub);
        const topics = kcTopicsFor(sub, g, [stu]);
        const grid = books.map(b => topics.map(t => { const h = kcHwFor(stu, b, t); return { h, st: kcCellStatus(stu, h) }; }));
        grid.forEach(r => r.forEach(c => { if (tot[c.st] !== undefined) tot[c.st]++; }));
        let cols = topics.map((t, i) => ({ t, i, asg: grid.some(r => r[i].h), bad: grid.some(r => ["partial", "missing"].includes(r[i].st)) }));
        if (pkState.filter === "assigned") cols = cols.filter(c => c.asg);
        if (pkState.filter === "missing") cols = cols.filter(c => c.bad);
        const asg = grid.flat().filter(c => c.h).length, ok = grid.flat().filter(c => c.st === "complete").length;
        const p = kcPct(ok, asg);
        if (!cols.length) return pkState.filter === "all" ? "" : `<div class="pk-block"><div class="pk-head"><b>${escapeHtml(sub)}</b><small class="muted">Bu filtreye uyan konu yok</small></div></div>`;
        return `<div class="pk-block"><div class="pk-head"><b>${escapeHtml(sub)}</b>${p !== null ? `<span class="kc-pill ${kcPctCls(p)}">%${p} tamam</span>` : `<small class="muted">henüz ödev yok</small>`}</div>
          <div class="kc-scroll" style="max-height:none;"><table class="kc-table"><thead><tr><th class="kc-stu">Kaynak</th>${cols.map(c => `<th class="kc-t" style="cursor:default;" title="${escapeHtml(c.t)}"><span class="kc-v">${escapeHtml(kcClean(c.t))}</span></th>`).join("")}<th class="kc-tot">Tamam</th></tr></thead>
          <tbody>${books.map((b, bi) => { const r = grid[bi]; const ba = r.filter(c => c.h).length, bo = r.filter(c => c.st === "complete").length, bp = kcPct(bo, ba);
            return `<tr><td class="kc-stu"><b>${escapeHtml(b.title || "")}</b><small>${escapeHtml(b.publisher || "")}</small></td>${cols.map(c => { const cell = r[c.i]; const [lbl, cls] = KC_LBL[cell.st]; const sd = cell.h && cell.st === "assigned" && hwDone(cell.h, stu.username);
              return `<td class="kc-c" ${cell.h ? `title="${escapeHtml(cell.h.title || "")}${cell.h.due_date ? " • son gün " + ddmm(cell.h.due_date) : ""}${hwStatusRow(cell.h, stu.username)?.teacher_note ? " • Not: " + escapeHtml(hwStatusRow(cell.h, stu.username).teacher_note) : ""}"` : ""}><span class="${cls}">${lbl}</span>${sd ? `<i class="kc-sdot"></i>` : ""}</td>`; }).join("")}<td class="kc-tot"><span class="${kcPctCls(bp)}">${bp === null ? "—" : "%" + bp}</span></td></tr>`; }).join("")}</tbody></table></div></div>`;
      }).join("");
      box.innerHTML = `<div class="kc-toolbar">${[["all", "Tüm konular"], ["assigned", "Yalnız ödev verilenler"], ["missing", "Yalnız eksikler"]].map(([k, l]) => `<button type="button" class="kc-chip ${pkState.filter === k ? "on" : ""}" onclick="pkState.filter='${k}'; renderParentKonuGrid(getLinkedStudentForParent())">${l}</button>`).join("")}
        <span class="kc-sum"><span class="kc-ok">✓ ${tot.complete}</span><span class="kc-at">At ${tot.assigned}</span><span class="kc-eks">Eks ${tot.partial}</span><span class="kc-yok">Yok ${tot.missing}</span></span></div>
        ${blocks || `<div class="muted">Gösterilecek konu yok.</div>`}
        <div class="kc-legend"><span><span class="kc-ok">✓</span> Yaptı (öğretmen kontrol etti)</span><span><span class="kc-at">At</span> Ödev verildi, kontrol bekliyor</span><span><span class="kc-eks">Eks</span> Eksik yaptı</span><span><span class="kc-yok">Yok</span> Yapmadı</span><span><span class="kc-none">·</span> Bu konudan ödev yok</span><span><i class="kc-sdot" style="display:inline-block;"></i> Çocuğunuz "yaptım" dedi</span></div>`;
    }

    // =========================================================
    // ÖĞRENCİ: GİRİŞTE GÜNLÜK SORU PENCERESİ
    // =========================================================
    let dailyPromptHome = null;
    function studentHasTodayEntry(stu) {
      const t = logActiveDate();
      const log = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === t);
      return Boolean(log && (sumCounts(log.counts) > 0));
    }
    function maybeShowDailyEntryPrompt(stu) {
      if (!currentUser || currentUser.role !== "student" || !stu || studentHasTodayEntry(stu)) return;
      if (logLocked()) return;
      const panel = document.getElementById("subjectInputs")?.closest(".sub-panel");
      if (!panel) return;
      let modal = document.getElementById("dailyEntryModal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "dailyEntryModal";
        modal.className = "modal-backdrop";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.innerHTML = `<div class="modal-card daily-prompt-card">
          <div class="daily-prompt-head"><img src="img/mascot-astronaut.webp" alt="" /><div><h3>📝 Bugünkü sorularını girmedin</h3><small id="dailyPromptSub" class="muted"></small></div></div>
          <div id="dailyPromptBody"></div>
          <div class="row-actions" style="justify-content:flex-end;">
            <button type="button" onclick="closeDailyEntryPrompt()">Daha sonra</button>
            <button type="button" class="primary" onclick="saveDailyEntryPrompt()"><img class="si" src="img/si-kaydet.webp?v=2" alt="" /> Kaydet</button>
          </div></div>`;
        document.body.appendChild(modal);
      }
      const goal = typeof getStudentDailyTarget === "function" ? getStudentDailyTarget(stu) : 0;
      document.getElementById("dailyPromptSub").textContent = `${formatTurkishLongDate ? formatTurkishLongDate(todayStr(0)) : todayStr(0)}${goal ? ` • Günlük hedefin: ${goal} soru` : ""}`;
      dailyPromptHome = document.createComment("dailyPromptHome");
      panel.parentNode.insertBefore(dailyPromptHome, panel);
      document.getElementById("dailyPromptBody").appendChild(panel);
      modal.classList.remove("hidden");
      setTimeout(() => panel.querySelector("#subjectInputs input")?.focus(), 80);
    }
    function closeDailyEntryPrompt() {
      const modal = document.getElementById("dailyEntryModal");
      const panel = document.querySelector("#dailyPromptBody > .sub-panel");
      if (panel && dailyPromptHome?.parentNode) { dailyPromptHome.parentNode.insertBefore(panel, dailyPromptHome); dailyPromptHome.remove(); }
      dailyPromptHome = null;
      modal?.classList.add("hidden");
    }
    async function saveDailyEntryPrompt() {
      let total = 0;
      document.querySelectorAll("#subjectInputs input").forEach(inp => { total += Math.max(0, parseInt(inp.value, 10) || 0); });
      if (!total) return alert("En az bir derse soru sayısı gir.");
      await saveStudentLogs();
      if (studentHasTodayEntry(currentUser)) closeDailyEntryPrompt();
    }

    // ---------- Rehberlik: Bugün önce bunlar ----------
    function renderTodayActionStrip(missingToday, risky, studentsList) {
      const el = document.getElementById("todayActionStrip");
      if (!el) return;
      const chip = (s, extra) => `<button type="button" class="chip-btn" onclick="openStudentDetailModal('${escapeHtml(s.id)}')">${escapeHtml(s.name)}${extra ? ` <small>${extra}</small>` : ""}</button>`;
      const more = (n, k) => n > 6 ? `<div class="ta-more"><button type="button" class="link-btn" onclick="setGuidanceQuickFilter('${k}')">+${n - 6} öğrenci daha → listele</button></div>` : "";
      const pending = studentsList.filter(s => (s.actionTask && s.actionTask.trim() && !s.actionCompleted) || (s.studentFeedback && s.studentFeedback.trim()) || (s.parentNoteToTeacher && s.parentNoteToTeacher.trim()));
      const mine = new Set(state.students.map(s => s.username));
      const helpN = (state.helpRequests || []).filter(h => mine.has(h.student_username) && h.status === "open").length;
      const badge = (n, cls) => `<span class="pill ${n ? cls : "pill-green"}">${n}</span>`;
      el.innerHTML = `
        <div class="ta-card ta-miss"><h4>⏱️ Bugün giriş yapmayan ${badge(missingToday.length, "pill-amber")}</h4>
          <div class="ta-chips">${missingToday.length ? missingToday.slice(0, 6).map(s => chip(s, escapeHtml(s.branch || ""))).join("") : `<small class="muted">Herkes bugün kayıt girdi 🎉</small>`}</div>${more(missingToday.length, "MISSING")}</div>
        <div class="ta-card ta-risk"><h4><img class="si" src="img/si-uyari.webp?v=2" alt="" /> Risk skoru yüksek ${badge(risky.length, "pill-red")}</h4>
          <div class="ta-chips">${risky.length ? risky.slice(0, 6).map(p => chip(p.student, String(p.risk.score))).join("") : `<small class="muted">Kritik uyarı yok</small>`}</div>${more(risky.length, "RISK")}</div>
        <div class="ta-card ta-task"><h4>📌 Bekleyen not / adım ${badge(pending.length + helpN, "pill-blue")}</h4>
          <div class="ta-chips">${pending.length ? pending.slice(0, 6).map(s => chip(s, s.studentFeedback || s.parentNoteToTeacher ? "💬" : "🎯")).join("") : `<small class="muted">Bekleyen yok</small>`}</div>
          ${helpN ? `<div class="ta-more"><button type="button" class="link-btn" onclick="document.getElementById('teacherHelpPanel').open=true; document.getElementById('teacherHelpPanel').scrollIntoView({behavior:'smooth'})">🆘 ${helpN} takıldım sorusu bekliyor →</button></div>` : ""}${more(pending.length, "PENDING_TASK")}</div>`;
    }

    // =========================================================
    // 📊 KADEMEYE GÖRE DERS DAĞILIMI (öğretmen/admin ana sayfa)
    // =========================================================
    const dgState = { scope: "ALL", period: "week", tab: "", date: "", sort: "name" };
    function dgDate() { return dgState.date || todayStr(0); }
    function dgShiftDay(n) { const d = new Date(dgDate() + "T12:00:00"); d.setDate(d.getDate() + n); const v = d.toISOString().slice(0, 10); if (v > todayStr(0)) return; dgState.date = v; renderDagilim(); }
    const DG_FIELD_SUBJ = {
      SAY: ["TYT Türkçe", "Paragraf", "TYT Matematik", "TYT Fen", "TYT Sosyal", "AYT Matematik", "AYT Fizik", "AYT Kimya", "AYT Biyoloji"],
      EA: ["TYT Türkçe", "Paragraf", "TYT Matematik", "TYT Fen", "TYT Sosyal", "AYT Matematik", "AYT Edebiyat-Sosyal"],
      SOZ: ["TYT Türkçe", "Paragraf", "TYT Matematik", "TYT Fen", "TYT Sosyal", "AYT Edebiyat-Sosyal"]
    };
    const DG_SHORT_EXTRA = { "Sosyal Bilgiler": "Sos", "Fizik": "Fiz", "Kimya": "Kim", "Biyoloji": "Biy", "Türk Dili ve Edebiyatı": "TDE", "Tarih": "Tar", "Coğrafya": "Coğ", "Felsefe": "Fel" };
    function dgShort(s) { return SUBJECT_SHORT[s] || DG_SHORT_EXTRA[s] || s; }
    function dgGroupOf(stu) {
      const t = inferStudentTrack(stu);
      if (t === "ORTA" || t === "LGS") return "orta";
      if (t === "LISE") return "lise";
      const f = inferStudentFieldType(stu);
      return f === "EA" ? "ea" : (f === "SOZ" ? "soz" : "say");
    }
    const DG_GROUPS = [
      { k: "orta", tab: "Orta Okul", title: "Orta Okul Kademesi (5-6-7-LGS) Öğrencileri", subs: () => Array.from(new Set([...LGS_SUBJECTS, ...ORTA_SUBJECTS])) },
      { k: "lise", tab: "Lise — 9-11. Sınıf", title: "Lise Kademesi — 9, 10 ve 11. Sınıf Öğrencileri — Sınıf Dersleri", subs: () => LISE_SUBJECTS },
      { k: "say", tab: "Lise — Sayısal", title: "Lise Kademesi — SAYISAL (MF) Öğrencileri — Sayısal / YKS Dersleri", subs: () => DG_FIELD_SUBJ.SAY },
      { k: "ea", tab: "Lise — Eşit Ağırlık", title: "Lise Kademesi — EŞİT AĞIRLIK (EA) Öğrencileri — Eşit Ağırlık / YKS Dersleri", subs: () => DG_FIELD_SUBJ.EA },
      { k: "soz", tab: "Lise — Sözel", title: "Lise Kademesi — SÖZEL Öğrencileri — Sözel / YKS Dersleri", subs: () => DG_FIELD_SUBJ.SOZ }
    ];
    function dgKademeLabel(stu) {
      const g = studentGrade(stu), t = inferStudentTrack(stu);
      if (t === "LGS") return ["LGS", "dg-k-lgs"];
      if (t === "ORTA") return [`${g || ""}. SINIF`, "dg-k-lgs"];
      if (t === "LISE") return [`${g || ""}. SINIF`, "dg-k-lise"];
      const f = inferStudentFieldType(stu);
      return f === "EA" ? ["EŞİT AĞIRLIK", "dg-k-ea"] : (f === "SOZ" ? ["SÖZEL", "dg-k-ea"] : ["SAYISAL", "dg-k-say"]);
    }
    function dgScopeStudents() {
      let list = (state.students || []).slice();
      const sc = currentUser?.superAdmin ? dgState.scope : "ALL";
      if (sc === "MENTOR") list = list.filter(s => lowerU(s.mentorUsername) === lowerU(currentUser?.username));
      else if (sc !== "ALL") list = list.filter(s => inferStudentTrack(s) === sc);
      return list;
    }
    function dgPeriodLogs() {
      const p = dgState.period;
      if (p === "day") return state.logs.filter(l => l.date === dgDate());
      if (p === "week") return getLogsInRange(6, 0);
      if (p === "month") return getLogsInRange(29, 0);
      return state.logs;
    }
    const DG_PERIOD_LABEL = { day: "Bugün", week: "Son 7 gün", month: "Son 30 gün", all: "Tüm zamanlar" };

    function dgBuild() {
      const studs = dgScopeStudents();
      const logs = dgPeriodLogs();
      const sums = {};
      logs.forEach(l => {
        const stu = studs.find(s => s.id === l.studentId || s.username === l.username);
        if (!stu) return;
        const o = sums[stu.id] = sums[stu.id] || {};
        Object.entries(l.counts || {}).forEach(([k, v]) => { o[k] = (o[k] || 0) + (Number(v) || 0); });
      });
      return DG_GROUPS.map(g => {
        const members = studs.filter(s => dgGroupOf(s) === g.k);
        if (!members.length) return null;
        let subs = g.subs();
        const extra = new Set();
        members.forEach(s => Object.entries(sums[s.id] || {}).forEach(([k, v]) => { if (v > 0 && !subs.includes(k)) extra.add(k); }));
        subs = [...subs, ...extra];
        if (g.k === "orta") {
          const tracks = new Set(members.map(inferStudentTrack));
          if (!tracks.has("ORTA")) subs = subs.filter(x => x !== "Sosyal Bilgiler" || extra.has(x));
          if (!tracks.has("LGS")) subs = subs.filter(x => x !== "İnkılap Tarihi" || extra.has(x));
        }
        const rows = members.map(s => {
          const c = sums[s.id] || {};
          const total = Object.values(c).reduce((a, b) => a + b, 0);
          return { s, c, total, streak: computeStudentStreak(s.id) };
        }).sort((a, b) => b.total - a.total || String(a.s.name).localeCompare(String(b.s.name), "tr"));
        rows.forEach((r, i) => { r.rank = i + 1; });
        if (dgState.sort !== "total") rows.sort((a, b) => String(a.s.name).localeCompare(String(b.s.name), "tr"));
        const mx = {}; subs.forEach(x => { mx[x] = Math.max(0, ...rows.map(r => r.c[x] || 0)); });
        return { ...g, subs, rows, mx };
      }).filter(Boolean);
    }

    function renderDagilim() {
      const box = document.getElementById("dagilimWrap");
      if (!box || currentUser?.role !== "teacher") return;
      const groups = dgBuild();
      if (dgState.tab && !groups.some(g => g.k === dgState.tab)) dgState.tab = "";
      const isMentor = (state.students || []).some(s => lowerU(s.mentorUsername) === lowerU(currentUser.username));
      const scopeOpts = [["ALL", "Tüm öğrencilerim"], ...(isMentor && currentUser.superAdmin ? [["MENTOR", "Mentör öğrencilerim"]] : []), ["ORTA", "Ortaokul (5–7)"], ["LGS", "LGS (8. sınıf)"], ["LISE", "Lise (9–11)"], ["YKS", "YKS (12 / mezun)"]];
      const shown = dgState.tab ? groups.filter(g => g.k === dgState.tab) : groups;
      box.innerHTML = `
        <div class="dg-head">
          <div><h3 class="dg-title h-with-ico"><img class="h-ico" src="img/nv-dagilim.webp?v=3" alt="" width="30" height="30" />Ders Dağılımı</h3>
            <small class="section-desc">Kademeye göre ders ders soru sayıları • ${escapeHtml(dgState.period === "day" ? (dgDate() === todayStr(0) ? "Bugün" : formatTurkishLongDate(dgDate())) : DG_PERIOD_LABEL[dgState.period])}</small></div>
          <div class="dg-actions">
            <label class="dg-filter"><select aria-label="Dönem" onchange="dgState.period=this.value; renderDagilim()">${[["day", "Günlük"], ["week", "Haftalık"], ["month", "Aylık"], ["all", "Tüm zamanlar"]].map(([v, l]) => `<option value="${v}" ${dgState.period === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            ${dgState.period === "day" ? `<span class="dg-date"><button type="button" class="dg-btn" title="Önceki gün" onclick="dgShiftDay(-1)">◀</button><input type="date" value="${dgDate()}" max="${todayStr(0)}" onchange="dgState.date=this.value; renderDagilim()" aria-label="Tarih" /><button type="button" class="dg-btn" title="Sonraki gün" onclick="dgShiftDay(1)" ${dgDate() >= todayStr(0) ? "disabled" : ""}>▶</button></span>` : ""}
            ${currentUser.superAdmin ? `<label class="dg-filter"><select aria-label="Öğrenciler" onchange="dgState.scope=this.value; dgState.tab=''; renderDagilim()">${scopeOpts.map(([v, l]) => `<option value="${v}" ${dgState.scope === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>` : ""}
            <label class="dg-filter"><select aria-label="Sıralama" onchange="dgState.sort=this.value; renderDagilim()"><option value="name" ${dgState.sort !== "total" ? "selected" : ""}>Ada göre (A→Z)</option><option value="total" ${dgState.sort === "total" ? "selected" : ""}>Soru sayısına göre</option></select></label>
            <button type="button" class="dg-btn" onclick="exportDagilimExcel()">⤓ Excel İndir</button>
            <button type="button" class="dg-btn" onclick="printSection('dg', 'Ders Dağılımı')"><img class="si" src="img/si-yazdir.webp?v=2" alt="" /> Yazdır</button>
            <button type="button" class="dg-btn" onclick="syncFromSupabase(true).then(renderDagilim)">⟳ Yenile</button>
          </div>
        </div>
        <div class="dg-tabs" role="tablist">
          <button type="button" role="tab" class="${!dgState.tab ? "on" : ""}" onclick="dgState.tab=''; renderDagilim()">Tümü (${groups.reduce((a, g) => a + g.rows.length, 0)} Öğrenci)</button>
          ${groups.map(g => `<button type="button" role="tab" class="${dgState.tab === g.k ? "on" : ""}" onclick="dgState.tab='${g.k}'; renderDagilim()">${escapeHtml(g.tab)} (${g.rows.length} Öğrenci)</button>`).join("")}
        </div>
        ${shown.length ? shown.map(g => `
          <div class="dg-card">
            <div class="dg-card-title">${escapeHtml(g.title)}</div>
            <div class="dg-scroll"><table class="dg-table">
              <thead><tr><th>Sıra</th><th>Kademe</th><th class="dg-name dg-sortable" onclick="dgState.sort=dgState.sort==='total'?'name':'total'; renderDagilim()" title="Sıralamayı değiştir">Öğrenci ${dgState.sort === "total" ? "↓ toplam" : "A→Z"}</th><th>Şube</th><th>Seri</th>${g.subs.map(s => `<th title="${escapeHtml(s)}">${escapeHtml(dgShort(s))}</th>`).join("")}<th>Toplam</th></tr></thead>
              <tbody>${g.rows.map((r, i) => { const [kl, kc] = dgKademeLabel(r.s); return `<tr onclick="openStudentDetailModal('${escapeHtml(r.s.id)}')">
                <td class="dg-muted dg-rank">${r.total > 0 && r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</td><td><span class="dg-k ${kc}">${escapeHtml(kl)}</span></td><td class="dg-name">${escapeHtml(r.s.name)}</td><td>${escapeHtml(r.s.branch || "")}</td>
                <td>${r.streak ? `<span class="dg-seri">${r.streak}g</span>` : `<span class="dg-muted">-</span>`}</td>
                ${g.subs.map(s => { const v = r.c[s] || 0; return v ? `<td class="dg-num" style="--h:${(g.mx[s] ? v / g.mx[s] : 0).toFixed(2)}">${v}</td>` : `<td class="dg-zero">0</td>`; }).join("")}<td><b>${r.total}</b></td></tr>`; }).join("")}</tbody>
            </table></div>
          </div>`).join("") : emptyStateHtml("🔎", "Bu filtrede öğrenci yok", "Üstteki filtrelerden başka bir kademe ya da dönem seçin.")}`;
    }

    function exportDagilimExcel(...a) { return withXLSX(() => exportDagilimExcel__x(...a)); }
    function exportDagilimExcel__x() {
      const groups = dgBuild().filter(g => !dgState.tab || g.k === dgState.tab);
      if (!groups.length) return showNotice("Dışa aktarılacak öğrenci yok.");
      const name = `Ders_Dagilimi_${dgState.period === "day" ? dgDate() : DG_PERIOD_LABEL[dgState.period].replace(/\s+/g, "_") + "_" + todayStr(0)}`;
      const sheetRows = g => [["Sıra", "Kademe", "Öğrenci", "Şube", "Seri (gün)", ...g.subs, "Toplam"], ...g.rows.map((r, i) => [r.rank || i + 1, dgKademeLabel(r.s)[0], r.s.name, r.s.branch || "", r.streak, ...g.subs.map(s => r.c[s] || 0), r.total])];
      if (window.XLSX) {
        const wb = XLSX.utils.book_new();
        groups.forEach(g => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetRows(g)), g.tab.replace(/[\\/?*[\]:]/g, "").slice(0, 28)));
        XLSX.writeFile(wb, name + ".xlsx");
      } else {
        const esc = v => `"${String(v).replace(/"/g, '""')}"`;
        const csv = "﻿" + groups.map(g => [[g.title], ...sheetRows(g)].map(r => r.map(esc).join(";")).join("\r\n")).join("\r\n\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = name + ".csv"; a.click();
      }
    }

    // =========================================================
    // 📲 ÜST ÇUBUK: TELEGRAM'A BAĞLAN (tüm kullanıcılar)
    // =========================================================
    function headerTgRole() { return currentUser?.role === "teacher" ? "teacher" : (currentUser?.role === "parent" ? "parent" : "student"); }
    function headerTgLabels(role) {
      if (role === "parent") { const n = getLinkedStudentForParent()?.name || "Öğrenciniz"; return { connected: `Bildirimler açık: ${n} kayıt girmediğinde size mesaj gelir.`, pitch: `${n} soru kaydı girmezse ya da hedefin altında kalırsa Telegram'dan kısa mesaj gelsin.` }; }
      if (role === "teacher") return { connected: "Akşam özeti bu sohbete gelir.", pitch: "Kayıt girmeyenler ve hedefin altında kalanlar her akşam Telegram'a özet olarak gelsin." };
      return { connected: "Hatırlatmalar açık.", pitch: "Kaydını girmeyi unuttuğun günlerde Telegram'dan kısa hatırlatma gelsin; bota yazarak soru da kaydedebilirsin." };
    }
    function renderHeaderTg() {
      syncProfileHeader();
      const btn = document.getElementById("headerTgBtn");
      if (!btn) return;
      document.getElementById("headerPwBtn")?.classList.toggle("hidden", currentUser?.role !== "teacher");
      if (!currentUser) { btn.classList.add("hidden"); return; }
      btn.classList.remove("hidden");
      const linked = authState.active && typeof myTelegramLinks === "function" && myTelegramLinks(headerTgRole()).length > 0;
      btn.textContent = linked ? "✅ Bildirimler açık" : "🔔 Bildirimleri aç";
      btn.classList.toggle("tg-linked", linked);
      const dlgBody = document.getElementById("headerTgDlgBody");
      if (dlgBody) {
        const r = headerTgRole();
        const ex = ({ YKS: "tr 20 par 30 mat 40 aytmat 25 kitap 15", LISE: "mat 40 fiz 20 kim 15 edb 20 kitap 15", ORTA: "mat 30 fen 20 tr 20 sos 10 kitap 15" })[inferStudentTrack(currentUser)] || "mat 30 fen 20 tr 25 par 20 kitap 15";
        dlgBody.innerHTML = telegramConnectBoxHtml(r, headerTgLabels(r))
          + (r === "student" && authState.active ? `<div class="info-box" style="margin:10px 0 0;"><strong>✍️ Telegram'dan hızlı kayıt</strong><div style="font-size:.84rem; margin-top:4px;">Bağlandıktan sonra bota şöyle yaz: <code>${escapeHtml(ex)}</code></div></div>` : "")
          + `<div style="margin-top:12px;">${typeof pushBoxHtml === "function" ? pushBoxHtml(r) : ""}</div>`;
      }
      syncParentTabBadge();
      syncMoreTabBadge();
    }
    function openHeaderTg() {
      hwDialog("🔔 Bildirimler — Telegram &amp; telefon", `<div id="headerTgDlgBody"></div>`);
      renderHeaderTg();
    }

    // =========================================================
    // 👩‍🏫 ÖĞRETMEN HESABI: DÜZENLE / ŞİFRE / SİL  •  KENDİ ŞİFREM
    // =========================================================
    async function editTeacherAccount(username) {
      if (!currentUser?.superAdmin) return;
      const t = state.teachers.find(x => x.username === username);
      if (!t) return;
      hwDialog(`✏️ ${escapeHtml(t.name)} — Güncelle`, `
        <label for="etName">Ad Soyad</label><input id="etName" value="${escapeHtml(t.name || "")}" maxlength="80" />
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveTeacherEdit('${escapeHtml(username)}')"><img class="si" src="img/si-kaydet.webp?v=2" alt="" /> Kaydet</button>
          ${username !== currentUser.username ? `<button type="button" onclick="resetTeacherPassword('${escapeHtml(username)}')">🔑 Yeni şifre oluştur</button>` : ""}
        </div>
        <small class="muted">Kullanıcı adı değiştirilemez (girişte kullanılır).</small>`);
    }
    async function saveTeacherEdit(username) {
      const t = state.teachers.find(x => x.username === username);
      const name = (document.getElementById("etName")?.value || "").trim();
      if (!t || !name) return alert("Ad soyad boş olamaz.");
      if (usingCloudData()) {
        const { error } = await supaClient.from("profiles").update({ full_name: name }).eq("username", username).eq("role", "teacher");
        if (error) return alert("Güncellenemedi: " + error.message);
      }
      t.name = name;
      if (currentUser.username === username) currentUser.name = name;
      saveState(); closeHwDialog(); renderSuperAdminLists(); populateTeacherSelectors();
      showNotice(`${name} güncellendi.`);
    }
    async function resetTeacherPassword(username) {
      const t = state.teachers.find(x => x.username === username);
      if (!t || !confirm(`${t.name} için yeni geçici şifre oluşturulsun mu? Eski şifre geçersiz olur.`)) return;
      if (authState.active) {
        try {
          const res = await callAdminUsers("reset_password", { username });
          closeHwDialog();
          showCredentialsModal(res.credentials, `🔑 ${t.name} için yeni şifre`);
        } catch (err) { alert(err.message); }
        return;
      }
      const p = Math.random().toString(36).slice(2, 8);
      t.password = p; saveState(); closeHwDialog();
      showCredentialsModal([{ username, full_name: t.name, role: "teacher", password: p }], `🔑 ${t.name} için yeni şifre`);
    }
    async function deleteTeacherAccount(username) {
      if (!currentUser?.superAdmin) return;
      if (username === currentUser.username) return alert("Kendi hesabınızı silemezsiniz.");
      const t = state.teachers.find(x => x.username === username);
      if (!t) return;
      const mentees = state.students.filter(s => lowerU(s.mentorUsername) === lowerU(username));
      if (mentees.length) return alert(`${t.name} ${mentees.length} öğrencinin mentörü. Önce Öğrenci Listesi'nden bu öğrencileri başka bir mentöre aktarın.`);
      const ct = (state.classTeachers || []).filter(r => lowerU(r.teacher_username) === lowerU(username));
      if (!confirm(`${t.name} (${username}) öğretmen hesabı kalıcı olarak silinsin mi?${ct.length ? `\n\n${ct.length} sınıf-ders ataması da kaldırılır.` : ""}\nBu işlem geri alınamaz.`)) return;
      if (authState.active) {
        try {
          if (ct.length) { const { error } = await supaClient.from("class_teachers").delete().eq("teacher_username", username); if (error) throw new Error(error.message); }
          await callAdminUsers("delete_user", { username });
        } catch (err) { return alert("Silinemedi: " + err.message); }
      }
      state.teachers = state.teachers.filter(x => x.username !== username);
      state.classTeachers = (state.classTeachers || []).filter(r => lowerU(r.teacher_username) !== lowerU(username));
      saveState(); renderSuperAdminLists(); populateTeacherSelectors();
      showNotice(`${t.name} silindi.`);
    }
    function openOwnPasswordDialog() {
      if (currentUser?.role !== "teacher") return;
      hwDialog(`🔐 Şifremi Değiştir — ${escapeHtml(currentUser.name || currentUser.username)}`, `
        <label for="dlgNewPw">Yeni Şifre</label><input id="dlgNewPw" type="password" autocomplete="new-password" />
        <label for="dlgNewPw2">Yeni Şifre (Tekrar)</label><input id="dlgNewPw2" type="password" autocomplete="new-password" />
        <div class="row-actions"><button type="button" class="primary" onclick="updateOwnTeacherPassword('dlgNewPw', 'dlgNewPw2')"><img class="si" src="img/si-kaydet.webp?v=2" alt="" /> Şifremi Güncelle</button></div>
        <small class="muted">En az 6 karakter. Bir sonraki girişte yeni şifreyi kullanın.</small>`);
      setTimeout(() => document.getElementById("dlgNewPw")?.focus(), 30);
    }
    async function updateOwnTeacherPassword(id1 = "tchNewPassword", id2 = "tchNewPassword2") {
      if (currentUser?.role !== "teacher") return;
      const p1 = document.getElementById(id1)?.value || "";
      const p2 = document.getElementById(id2)?.value || "";
      const minLen = authState.active ? 6 : 3;
      if (p1.length < minLen) return alert(`Şifre en az ${minLen} karakter olmalı.`);
      if (p1 !== p2) return alert("Şifre tekrarı eşleşmiyor.");
      if (authState.active) {
        const { error } = await supaClient.auth.updateUser({ password: p1 });
        if (error) return alert("Şifre güncellenemedi: " + (error.message || ""));
      } else {
        const t = state.teachers.find(x => x.username === currentUser.username);
        if (t) t.password = p1; currentUser.password = p1; saveState();
      }
      [id1, id2].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
      if (id1 === "dlgNewPw") closeHwDialog();
      showNotice("Şifreniz güncellendi. Bir sonraki girişte yeni şifreyi kullanın.");
    }

    // =========================================================
    // 📵 BİLDİRİM CİHAZLARI (Süper Admin): Telegram + telefon bildirimi
    // =========================================================
    const ndState = { rows: null, q: "", err: "" };
    async function loadNotifyDevices() {
      if (!currentUser?.superAdmin) return;
      if (!usingCloudData()) { ndState.rows = (tgState.links || []).map(l => ({ ...l, kind: isPushChatId(l.chat_id) ? "push" : "telegram" })); return renderNotifyDevices(); }
      const { data, error } = await supaClient.rpc("admin_list_notify_devices");
      if (error) { ndState.err = /function|does not exist|schema cache/i.test(error.message) ? "Sunucu kurulumu eksik: 20261215090000_bildirim_cihazlari.sql dosyasını Supabase › SQL Editor'de bir kez çalıştırın." : error.message; ndState.rows = []; }
      else { ndState.err = ""; ndState.rows = data || []; }
      renderNotifyDevices();
    }
    function ndWho(r) {
      if (r.role === "teacher") return (state.teachers.find(t => t.username === r.username)?.name || r.username) + " • Öğretmen";
      const s = state.students.find(x => x.username === r.username);
      return (s?.name || r.username) + (r.role === "parent" ? " • Velisi" : " • Öğrenci") + (s?.branch ? ` (${s.branch})` : "");
    }
    function ndDevice(r) {
      if (r.kind !== "push") return `✈️ Telegram${r.chat_name ? " — " + escapeHtml(r.chat_name) : ""}`;
      const ua = String(r.device || "");
      const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : (/Android/.test(ua) ? "Android" : (/Mac/.test(ua) ? "Mac" : (/Windows/.test(ua) ? "Windows" : "Tarayıcı")));
      return `📱 Telefon bildirimi — ${os}`;
    }
    function renderNotifyDevices() {
      const box = document.getElementById("notifyDevicesBox");
      if (!box) return;
      if (ndState.rows === null) { box.innerHTML = `<small class="muted">Yükleniyor…</small>`; loadNotifyDevices(); return; }
      const q = lowerU(ndState.q);
      const rows = ndState.rows.filter(r => !q || lowerU(ndWho(r) + " " + r.username).includes(q));
      const byUser = {};
      rows.forEach(r => (byUser[r.username + "|" + r.role] = byUser[r.username + "|" + r.role] || []).push(r));
      box.innerHTML = `${ndState.err ? `<div class="alert-box">${escapeHtml(ndState.err)}</div>` : ""}
        <div class="row-actions" style="margin-top:0;"><input placeholder="🔍 Ad, kullanıcı adı…" value="${escapeHtml(ndState.q)}" oninput="ndState.q=this.value; renderNotifyDevices()" style="max-width:260px; margin:0;" />
          <span class="pill pill-blue">${rows.length} cihaz</span><button type="button" class="chip-btn" onclick="ndState.rows=null; renderNotifyDevices()">⟳</button></div>
        ${Object.keys(byUser).length ? `<div class="table-wrap"><table><thead><tr><th>Kullanıcı</th><th>Cihaz</th><th>Bağlandı</th><th>Durum</th><th></th></tr></thead><tbody>
          ${Object.entries(byUser).map(([k, list]) => list.map((r, i) => `<tr>
            <td>${i === 0 ? `<b>${escapeHtml(ndWho(r))}</b>${list.length > 1 ? `<br/><button type="button" class="link-btn" style="color:var(--danger);" onclick="removeNotifyDevice(null, '${escapeHtml(r.username)}', '${escapeHtml(r.role)}')">Tümünü kaldır (${list.length})</button>` : ""}` : ""}</td>
            <td>${ndDevice(r)}</td><td><small>${escapeHtml(r.linked_at ? fmtDateTimeTr(r.linked_at) : "—")}</small></td>
            <td>${r.active === false ? `<span class="pill pill-amber">kapalı</span>` : `<span class="pill pill-green">aktif</span>`}</td>
            <td><button type="button" class="chip-btn" style="color:var(--danger);" onclick="removeNotifyDevice('${String(r.chat_id)}', '${escapeHtml(r.username)}', '${escapeHtml(r.role)}')"><img class="si" src="img/si-sil.webp?v=2" alt="" /> Kaldır</button></td></tr>`).join("")).join("")}
        </tbody></table></div>` : `<small class="muted">Bağlı cihaz yok.</small>`}`;
    }
    async function removeNotifyDevice(chatId, username, role) {
      if (!currentUser?.superAdmin) return;
      const who = ndWho({ username, role });
      if (!confirm(chatId ? `${who} için bu cihaz bildirim listesinden tamamen kaldırılsın mı?` : `${who} için TÜM bağlı cihazlar kaldırılsın mı?`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.rpc("admin_remove_notify_device", { p_chat_id: chatId ? Number(chatId) : null, p_username: username, p_role: role });
        if (error) return alert("Kaldırılamadı: " + error.message);
      }
      tgState.links = (tgState.links || []).filter(l => !(l.username === username && l.role === role && (!chatId || String(l.chat_id) === String(chatId))));
      ndState.rows = (ndState.rows || []).filter(l => !(l.username === username && l.role === role && (!chatId || String(l.chat_id) === String(chatId))));
      renderNotifyDevices(); renderHeaderTg();
      if (typeof renderLinkStatusPanel === "function") renderLinkStatusPanel();
      showNotice("Cihaz kaldırıldı; bu cihaza artık bildirim gitmez.");
    }

    // ---------- Kullanım kolaylığı: veli sekmeleri, Diğer menüsü, ayar grupları ----------
    function switchParentTab(k) {
      state.activeParentTab = k; saveState();
      ["ozet", "odev", "mesaj"].forEach(x => {
        document.getElementById("pTab_" + x)?.classList.toggle("hidden", x !== k);
        document.getElementById("pTabBtn_" + x)?.classList.toggle("active", x === k);
      });
      if (k === "ozet") renderDashboard();
      window.scrollTo({ top: 0 });
    }
    function applyParentTab() {
      const k = state.activeParentTab || "ozet";
      ["ozet", "odev", "mesaj"].forEach(x => {
        document.getElementById("pTab_" + x)?.classList.toggle("hidden", x !== k);
        document.getElementById("pTabBtn_" + x)?.classList.toggle("active", x === k);
      });
    }
    function syncParentTabBadge() {
      const src = document.getElementById("parentCommBadge"), dst = document.getElementById("pTabMsgBadge");
      if (!src || !dst) return;
      const on = !src.classList.contains("hidden") && src.textContent.trim();
      dst.textContent = on ? src.textContent.trim().replace(/\D+/g, "") || "•" : "";
      dst.classList.toggle("hidden", !on);
    }
    const MORE_TABS = [["guidance", "rehberlik", "Rehberlik & Risk"], ["comm", "iletisim", "İletişim"], ["att", "yoklama", "Yoklama & Etüt"], ["reports", "rapor", "Rapor & Excel"], ["admin", "ayarlar", "Kullanıcı & Ayarlar"]];
    function commUnread() { const b = document.getElementById("commTabBadge"); return b && !b.classList.contains("hidden") ? (Number(String(b.textContent).replace(/\D+/g, "")) || 1) : 0; }
    function moreBadgeCount() {
      if (!currentUser?.superAdmin) return commUnread();
      const pw = Number((document.getElementById("pwReqBadge")?.classList.contains("hidden") ? 0 : document.getElementById("pwReqBadge")?.textContent) || 0) || 0;
      const kr = (typeof mrState !== "undefined" && (mrState.batches || []).filter(b => b.status === "pending").length) || 0;
      return pw + kr + commUnread();
    }
    function syncMoreTabBadge() {
      const b = document.getElementById("moreTabBadge"); if (!b) return;
      const n = moreBadgeCount(); b.textContent = n ? String(n) : ""; b.classList.toggle("hidden", !n);
    }
    function openMoreTabs() {
      const cur = state.activeTeacherTab;
      const pw = Number(document.getElementById("pwReqBadge")?.textContent || 0) || 0;
      const kr = (typeof mrState !== "undefined" && (mrState.batches || []).filter(b => b.status === "pending").length) || 0;
      hwDialog("⋯ Diğer bölümler", `<div class="more-grid">${MORE_TABS.map(([k, ic, l]) => `<button type="button" class="more-tile ${k === cur ? "on" : ""}" onclick="closeHwDialog(); switchSectionTab('${k}')"><img src="img/nv-${ic}.webp" alt="" width="40" height="40" /><span>${l}</span>${k === "admin" && currentUser?.superAdmin && (pw + kr) ? `<i class="more-badge">${pw + kr}</i>` : (k === "comm" && commUnread() ? `<i class="more-badge">${commUnread()}</i>` : "")}</button>`).join("")}</div>
        ${currentUser?.superAdmin && (pw || kr) ? `<div class="hint-link" style="margin-top:10px;">${pw ? `🔑 ${pw} şifre talebi ` : ""}${kr ? `📄 ${kr} karne onayı ` : ""}bekliyor.</div>` : ""}`);
    }
    function updateSettingsDividers() {
      document.querySelectorAll("#teacherAdminCard .set-group").forEach(d => {
        let n = d.nextElementSibling, any = false;
        while (n && !n.classList.contains("settings-divider")) { if (n.tagName === "DETAILS" && !n.classList.contains("hidden")) { any = true; break; } n = n.nextElementSibling; }
        d.classList.toggle("hidden", !any);
      });
    }

    // ---------- Kurulum kontrol listesi (Süper Admin) ----------
    function renderSetupChecklist() {
      const box = document.getElementById("setupChecklist");
      if (!box) return;
      if (!currentUser?.superAdmin) { box.classList.add("hidden"); return; }
      const studs = state.students || [];
      const n = studs.length || 1;
      const links = (typeof tgState !== "undefined" && tgState.links) || [];
      const parentLinked = new Set(links.filter(l => l.role === "parent" && l.active !== false).map(l => l.username)).size;
      const kvkk = studs.filter(s => typeof consentRow === "function" && consentRow(s.username, "parent")).length;
      const branchesNoTeacher = Array.from(new Set(studs.map(s => s.branch).filter(Boolean))).filter(b => !(state.classTeachers || []).some(r => r.branch === b));
      const items = [
        { ok: studs.length > 0, t: "Öğrenciler eklendi", d: `${studs.length} öğrenci`, go: "studentImportPanel" },
        { ok: (state.teachers || []).length > 1, t: "Öğretmen hesapları açıldı", d: `${(state.teachers || []).length} hesap`, go: "superAdminControls" },
        { ok: branchesNoTeacher.length === 0 && (state.classTeachers || []).length > 0, t: "Sınıflara branş öğretmeni atandı", d: branchesNoTeacher.length ? `Atanmamış: ${branchesNoTeacher.slice(0, 4).join(", ")}${branchesNoTeacher.length > 4 ? "…" : ""}` : `${(state.classTeachers || []).length} atama`, go: "branchTeacherPanel" },
        { ok: (state.books || []).length > 0, t: "Kaynak kitaplar tanımlandı", d: `${(state.books || []).length} kitap`, tab: "homework" },
        { ok: Boolean(state.examDates && Object.values(state.examDates).some(Boolean)), t: "Sınav tarihleri girildi", d: "LGS / YKS geri sayımı", go: "examDatesPanel" },
        ...(usingCloudData() ? [] : [null]).filter(Boolean),
        { ok: usingCloudData() ? parentLinked >= n * 0.6 : true, t: "Velilerin çoğu bildirime bağlandı", d: `${parentLinked}/${studs.length} veli (%${Math.round(parentLinked * 100 / n)})`, go: "linkStatusPanel", soft: true },
        { ok: usingCloudData() ? kvkk >= n * 0.8 : true, t: "Veli KVKK onayları alındı", d: `${kvkk}/${studs.length} onay`, go: "linkStatusPanel", soft: true }
      ];
      if (!usingCloudData()) items.splice(items.length - 2, 2);
      const done = items.filter(i => i.ok).length;
      const pct = Math.round(done * 100 / items.length);
      if (pct === 100 && state.setupHide) { box.classList.add("hidden"); return; }
      box.classList.remove("hidden");
      box.innerHTML = `<div class="setup-card">
        <div class="setup-head"><b>🚀 Okul Kurulumu %${pct}</b><small>${done}/${items.length} adım tamam</small>${pct === 100 ? `<button type="button" class="link-btn" onclick="state.setupHide=true; saveState(); renderSetupChecklist()">Gizle</button>` : ""}</div>
        <div class="progress-wrap"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="setup-list">${items.map(i => `<div class="setup-item ${i.ok ? "ok" : (i.soft ? "soft" : "todo")}"><span>${i.ok ? "✅" : (i.soft ? "🟡" : "⬜")}</span><div><b>${escapeHtml(i.t)}</b><small>${escapeHtml(i.d)}</small></div>${i.ok ? "" : `<button type="button" class="chip-btn" onclick="${i.tab ? `switchSectionTab('${i.tab}')` : `focusTarget('${i.go}')`}">Aç →</button>`}</div>`).join("")}</div>
      </div>`;
    }

    // =========================================================
    // GÖRSEL & KULLANIM: profil menüsü, hızlı arama, açılış ekranı
    // =========================================================
    function greetWord() { const h = new Date().getHours(); return h < 5 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar"; }
    function roleLabel() { return currentUser?.role === "teacher" ? (currentUser.superAdmin ? "Süper Admin" : "Öğretmen") : currentUser?.role === "parent" ? "Veli" : "Öğrenci"; }
    function syncProfileHeader() {
      const on = Boolean(currentUser);
      applySideCollapse();
      document.body.classList.toggle("logged-in", on);
      document.getElementById("profileBtn")?.classList.toggle("hidden", !on);
      document.getElementById("quickSearchBtn")?.classList.toggle("hidden", currentUser?.role !== "teacher");
      if (!on) return;
      const name = currentUser.role === "parent" ? (getLinkedStudentForParent()?.name || "Veli") : (currentUser.name || "?");
      const ini = String(name).trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr-TR");
      const av = document.getElementById("profileAvatar"); if (av) av.textContent = currentUser.role === "parent" ? "👪" : ini;
      const linked = authState.active && typeof myTelegramLinks === "function" && myTelegramLinks(headerTgRole()).length > 0;
      document.getElementById("profileDot")?.classList.toggle("hidden", !authState.active || linked);
    }
    function closeProfileMenu() { document.getElementById("profileMenu")?.remove(); }
    function toggleProfileMenu(ev) {
      ev?.stopPropagation();
      if (document.getElementById("profileMenu")) return closeProfileMenu();
      const isT = currentUser?.role === "teacher", isS = currentUser?.role === "student";
      const dark = state.theme === "dark";
      const linked = authState.active && typeof myTelegramLinks === "function" && myTelegramLinks(headerTgRole()).length > 0;
      const canInstall = !document.getElementById("installAppBtn")?.classList.contains("hidden");
      const who = currentUser.role === "parent" ? `Veli • ${escapeHtml(getLinkedStudentForParent()?.name || "")}` : escapeHtml(currentUser.name || "");
      const item = (ic, t, fn, extra = "") => `<button type="button" role="menuitem" onclick="closeProfileMenu(); ${fn}"><span>${siFor(ic) || ic}</span>${t}${extra}</button>`;
      const m = document.createElement("div");
      m.id = "profileMenu"; m.className = "profile-menu"; m.setAttribute("role", "menu");
      m.innerHTML = `<div class="pm-head"><b>${who}</b><small>${roleLabel()}${currentUser.branch ? " • " + escapeHtml(currentUser.branch) : ""}</small><small class="pm-sync">${escapeHtml(document.getElementById("dbStatusBadge")?.textContent || "")} • ${escapeHtml(document.getElementById("lastSyncBadge")?.textContent || "")}</small></div>
        ${realSA() ? item(state.adminMode === "teacher" ? "🛡️" : "👤", state.adminMode === "teacher" ? "Yönetici görünümüne geç" : "Öğretmen görünümüne geç (derslerim)", "setAdminMode(state.adminMode === 'teacher' ? 'admin' : 'teacher')") : ""}
        ${item("🔔", linked ? "Bildirimler (açık)" : "Bildirimleri aç", "openHeaderTg()", !linked && authState.active ? `<i class="pm-dot"></i>` : "")}
        ${isT ? item("🔐", "Şifremi değiştir", "openOwnPasswordDialog()") : ""}
        ${isS ? item("🔐", "Şifremi değiştir", "switchSectionTab('stu_entry', 'stuPwSummary')") : ""}
        ${isT ? item("🔍", "Hızlı arama <kbd>Ctrl K</kbd>", "openQuickSearch()") : ""}
        ${item(dark ? "☀️" : "🌙", dark ? "Açık tema" : "Koyu tema", "toggleThemeMode(); syncProfileHeader()")}
        ${isT ? `<label class="pm-check" onclick="event.stopPropagation()"><input type="checkbox" ${state.openLastTab ? "checked" : ""} onchange="state.openLastTab=this.checked; saveState(); showNotice(this.checked ? 'Girişte son kaldığınız sekme açılacak.' : 'Girişte Ders Dağılımı açılacak.')" /> Girişte son kaldığım sekmeyi aç</label>` : ""}
        ${item("❓", "Yardım", "openHelpGuide()")}
        ${item("🔄", "Verileri yenile", "syncFromSupabase(true)")}
        ${canInstall ? item("📲", "Uygulamayı yükle", "installApp()") : ""}
        <div class="pm-sep"></div>
        ${item("🚪", "Çıkış yap", "logout()")}`;
      document.body.appendChild(m);
      const r = document.getElementById("profileBtn").getBoundingClientRect();
      m.style.top = (r.bottom + window.scrollY + 8) + "px";
      m.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + "px";
      setTimeout(() => document.addEventListener("click", function off(e) { if (!m.contains(e.target)) { closeProfileMenu(); document.removeEventListener("click", off); } }), 0);
    }

    // ---------- Hızlı arama (öğretmen/admin) ----------
    const QS_TABS = [["dagilim", "Ders Dağılımı", "grafik"], ["guidance", "Rehberlik & Risk", "rehberlik"], ["homework", "Ödev Merkezi (ver & kontrol)", "odev"], ["comm", "İletişim", "iletisim"], ["att", "Yoklama & Etüt", "yoklama"], ["entry", "Soru & Deneme Girişi", "soru"], ["reports", "Rapor & Excel", "rapor"], ["analytics", "Grafik & Deneme", "deneme"], ["admin", "Kullanıcı & Ayarlar", "ayarlar"]];
    function openQuickSearch() {
      if (currentUser?.role !== "teacher") return;
      hwDialog("🔍 Hızlı arama", `<input id="qsInput" placeholder="Öğrenci adı, numarası, şube ya da bölüm adı…" autocomplete="off" oninput="renderQuickSearch()" onkeydown="if(event.key==='Enter'){document.querySelector('#qsList .qs-item')?.click()}" /><div id="qsList" class="qs-list"></div>`);
      renderQuickSearch();
      setTimeout(() => document.getElementById("qsInput")?.focus(), 30);
    }
    function renderQuickSearch() {
      const box = document.getElementById("qsList"); if (!box) return;
      const q = lowerU(document.getElementById("qsInput")?.value || "").trim();
      const tabs = QS_TABS.filter(([, l]) => !q || lowerU(l).includes(q));
      const studs = q ? (state.students || []).filter(s => lowerU(`${s.name} ${s.studentNo} ${s.branch} ${s.username}`).includes(q)).slice(0, 8) : [];
      box.innerHTML = (studs.length ? `<div class="qs-h">Öğrenciler</div>` + studs.map(s => `<button type="button" class="qs-item" onclick="closeHwDialog(); openStudentDetailModal('${escapeHtml(s.id)}')"><span class="qs-av">${escapeHtml(String(s.name || "?").split(" ").map(w => w[0]).slice(0, 2).join(""))}</span><span><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.branch || "")} • No ${escapeHtml(s.studentNo || "")}</small></span></button>`).join("") : "")
        + (tabs.length ? `<div class="qs-h">Bölümler</div>` + tabs.map(([k, l, ic]) => `<button type="button" class="qs-item" onclick="closeHwDialog(); switchSectionTab('${k}')"><img src="img/nv-${ic}.webp" alt="" width="28" height="28" /><span><b>${l}</b></span></button>`).join("") : "")
        || emptyStateHtml("🔎", "Sonuç yok", "Farklı bir ad ya da numara deneyin.");
    }
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && currentUser?.role === "teacher") { e.preventDefault(); openQuickSearch(); }
    });
    // ---------- Açılış ekranı ----------
    function hideSplash() { const sp = document.getElementById("appSplash"); if (!sp) return; sp.classList.add("gone"); setTimeout(() => sp.remove(), 450); }
    window.addEventListener("load", () => setTimeout(hideSplash, 250));
    setTimeout(hideSplash, 4000);

    // ---------- Görsel 2: halka, konfeti, yan menü, yazdırma ----------
    function renderStuRing(val, goal, pct) {
      const el = document.getElementById("stuRing"); if (!el) return;
      const r = 26, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, pct) / 100);
      el.innerHTML = `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg ${pct >= 100 ? "done" : ""}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg><span><b>${val}</b><small>/ ${goal}</small></span>`;
      const today = todayStr(0);
      if (pct >= 100 && state.confettiDay !== today && currentUser?.role === "student") { state.confettiDay = today; saveState(); fireConfetti(); }
    }
    function fireConfetti() {
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = document.createElement("div"); box.className = "confetti";
      const colors = ["#2563eb", "#7c3aed", "#16a34a", "#f59e0b", "#ef4444", "#06b6d4"];
      box.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 0.4).toFixed(2)}s;animation-duration:${(1.6 + Math.random()).toFixed(2)}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join("");
      document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
      showNotice("🎉 Günlük hedefini tamamladın, harika!");
    }
    function toggleSideCollapse() { state.sideCollapsed = !state.sideCollapsed; saveState(); applySideCollapse(); }
    function applySideCollapse() { document.body.classList.toggle("side-collapsed", Boolean(state.sideCollapsed)); const b = document.querySelector(".side-collapse"); if (b) b.textContent = state.sideCollapsed ? "»" : "«"; }
    function printSection(kind, title) {
      document.getElementById("printHeaderTitle").textContent = title;
      document.getElementById("printHeaderDate").textContent = formatTurkishLongDate(todayStr(0)) + (currentUser?.name ? " • " + currentUser.name : "");
      document.body.classList.add("print-" + kind);
      const done = () => { document.body.classList.remove("print-" + kind); window.removeEventListener("afterprint", done); };
      window.addEventListener("afterprint", done);
      try { window.print(); } catch (_) { showNotice("Bu ekranda yazdırma desteklenmiyor."); }
      setTimeout(done, 60000);
    }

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
          <button type="button" class="primary" ${!books.length || !sel.length ? "disabled" : ""} onclick="saveIndividualHw()"><img class="si" src="img/si-yildiz.webp?v=2" alt="" /> ${sel.length > 1 ? sel.length + " öğrenciye" : "Öğrenciye"} ödev ver</button>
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
    function ihSaveTpl() {
      ihReadForm();
      const name = prompt("Şablon adı:", ihState.topic ? `${ihState.topic} tekrarı` : "Telafi ödevi");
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
    function ihDelTpl(i) { if (!confirm("Şablon silinsin mi?")) return; state.indivTemplates = ihTemplates().filter((_, j) => j !== i); saveState(); renderIndividualHw(); }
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
        <div class="ih-detail-head"><b><img class="si" src="img/si-yildiz.webp?v=2" alt="" /> Kişiye özel ödev</b>${mine.length ? `<small>Tamamlama: ${done}/${mine.length}</small>` : ""}<button type="button" class="primary" onclick="openIndividualHw('${escapeHtml(stu.id)}')"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Bu öğrenciye ödev ver</button></div>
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
          bar.innerHTML = `<img src="img/nv-rol.webp?v=3" alt="" /><i>👤</i><span class="atb-tip">Yöneticiye dön</span>`;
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
            <button type="button" class="primary bcx-add" onclick="bcAddColumn()"><img class="si" src="img/si-ekle.webp?v=2" alt="" /> Ödev sütunu</button>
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
      if (!cols.length) { wrap.innerHTML = toolbar + emptyStateHtml("📗", "Bu dönemde ödev yok", "➕ Ödev sütunu ile kitap ve konu seçip öğrencilere tek tıkla ödev verebilirsiniz.", `<button type="button" class="primary" onclick="bcAddColumn()"><img class="si" src="img/si-ekle.webp?v=2" alt="" /> Ödev sütunu ekle</button>`); return; }
      const bookTitle = id => (state.books || []).find(b => b.id === id)?.title || "Kitap";
      const head = `<tr><th class="bc-stu bc-sorth" onclick="state.stuOrder = state.stuOrder === 'branch' ? 'name' : 'branch'; saveState(); renderKonuCheck()" title="Sıralamayı değiştir">Öğrenci / Şube <span class="bc-sortpill">${state.stuOrder === "branch" ? "Şube + ad" : "A→Z"} ⇅</span></th>${cols.map((c, ci) => `<th class="bc-col" data-ci="${ci}">
          <div class="bc-ct" title="${escapeHtml(bookTitle(c.book_id) + " • " + c.title)}"><b>${escapeHtml(bookTitle(c.book_id))}</b> • ${escapeHtml(kcClean(c.title))}</div>
          <small class="bc-due">${c.pending ? "yeni sütun" : (c.due ? "son gün " + ddmm(c.due) : "")}</small>
          <div class="bc-cbtns"><button type="button" class="bc-give" onclick="bcGiveAll(${ci})" title="Ödevi olmayan tüm öğrencilere ver">Tümüne Ver</button><button type="button" class="bc-allok" onclick="bcColStatus(${ci}, 'complete')" title="Ödevi olan herkesi Yaptı yap">✓ Hepsi</button><button type="button" class="bc-clear" onclick="bcColStatus(${ci}, '')" title="Bu sütundaki işaretleri temizle (Atandı'ya döner)">Temizle</button></div>
        </th>`).join("")}</tr>`;
      const body = studs.map((s, ri) => `<tr><td class="bc-stu"><b>${escapeHtml(s.name || s.username)}</b><span class="bc-br">${escapeHtml(s.branch || "")}</span></td>${grid[ri].map(({ h, st }, ci) => {
          const [l, cls] = BC_LBL[st]; const row = h ? hwStatusRow(h, s.username) : null;
          return `<td class="bc-c" data-ci="${ci}"><button type="button" class="bc-cell ${cls}" data-ri="${ri}" data-ci="${ci}" onclick="bcCycle(${ri}, ${ci})" title="${h ? (h.student_username ? "Kişiye özel ödev" : "Sınıf ödevi") + (h.due_date ? " • son gün " + ddmm(h.due_date) : "") : "Tıkla: bu öğrenciye ödev ver"}">${l}${h?.student_username ? `<i class="bc-star">${si("yildiz")}</i>` : ""}${row?.photo_path ? `<i class="bc-ico">${si("goster")}</i>` : ""}${h && hwLate(h, s.username) ? `<i class="bc-late" title="Öğrenci son giriş saatinden sonra işaretledi">${si("bekliyor")}</i>` : ""}${h && st === "assigned" && hwDone(h, s.username) ? `<i class="bc-sdot" title="Öğrenci yaptım dedi"></i>` : ""}</button></td>`;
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
    async function bcColStatus(ci, status) {
      const d = window._bcLast; const col = d?.cols[ci]; if (!col) return;
      const groups = {};
      d.studs.forEach(s => { const h = bcHwFor(s, col); if (!h) return; const st = bcState_of(s, h); if (status === "complete" ? st === "assigned" : st !== "assigned") (groups[h.id] = groups[h.id] || []).push(s.username); });
      const ids = Object.keys(groups);
      if (!ids.length) return showNotice(status === "complete" ? "İşaretlenecek (Atandı durumunda) öğrenci yok." : "Temizlenecek işaret yok.");
      if (status === "" && !confirm("Bu sütundaki ✓/Eksik/Yok işaretleri temizlensin mi? (Ödevler silinmez, Atandı'ya döner.)")) return;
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
    function subjOwl(sub, size = 22) { const m = SUBJ_OWL.find(([re]) => re.test(String(sub || ""))); return `<img class="sub-owl" src="img/sub-${m ? m[1] : "genel"}.webp?v=3" alt="" width="${size}" height="${size}" />`; }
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
                <button type="button" class="primary" onclick="bkGiveFrom('${id}')"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Bu kitaptan ödev ver</button>
                <button type="button" onclick="bkCheckFrom('${id}')"><img class="si" src="img/si-onay.webp?v=2" alt="" /> Kontrol et</button>
                <button type="button" class="chip-btn" onclick="this.closest('.bk-body').querySelector('.bk-edit').classList.toggle('hidden')"><img class="si" src="img/si-duzenle.webp?v=2" alt="" /> Üniteleri düzenle</button>
                <button type="button" class="chip-btn bk-del" onclick="deleteBook('${id}')"><img class="si" src="img/si-sil.webp?v=2" alt="" /> Kitabı sil</button>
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
      btn.innerHTML = `<img src="img/si-bildirim.webp?v=2" alt="" />${badgeN ? `<i class="brief-badge">${badgeN > 99 ? "99+" : badgeN}</i>` : ""}`;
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
    function openPhotoCheck() {
      pcState.list = pendingPhotoChecks(); pcState.i = 0; pcState.done = 0;
      if (!pcState.list.length) return showNotice("📷 Onay bekleyen fotoğraflı ödev yok. 👏");
      const dlg = hwDialog("📷 Hızlı fotoğraf kontrolü", `<div id="pcBody"></div>`);
      dlg.querySelector(".hw-dlg").classList.add("pc-dlg");
      document.addEventListener("keydown", pcKey);
      renderPhotoCheck();
    }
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
      const b = document.getElementById("parHeatBox"); if (b) b.innerHTML = par ? `<b class="hm-title"><img class="si" src="img/si-takvim.webp?v=2" alt="" /> Çalışma takvimi</b>${weekHeatHtml(par)}` : "";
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
      if (!confirm(`${h.name}, ${n.name}'e "${topic}" konusunda yardım etsin mi? İkisine de uygulama içi mesaj (ve Telegram bildirimi) gider.`)) return;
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
    function trNowHM() { return new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false }); }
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
        <h4 class="cut-h"><img class="si" src="img/si-kopyala.webp?v=2" alt="" /> Ödev "yaptım" işareti</h4>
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
    function owlIcoSrc(name) { return name === "owl" ? "img/owl-motivasyon.webp?v=3" : `img/${name}.webp?v=${name.startsWith("si-") ? 2 : 3}`; }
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
      }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
      document.addEventListener("DOMContentLoaded", () => iconizeEmojis(document.body));
      setTimeout(() => iconizeEmojis(document.body), 0);
    }

    // ---------- Ortak bildirim penceresi (alert yerine) ----------
    (function () {
      const nativeAlert = window.alert.bind(window);
      window.alert = function (msg) {
        try {
          if (typeof hwDialog !== "function" || !document.body) return nativeAlert(msg);
          const t = String(msg ?? "");
          const bad = /hata|başarısız|yapılamadı|kaydedilemedi|yüklenemedi|gönderilemedi|silinemedi|okunamadı|eşleşmiyor|yetki|geçersiz|olamaz|bulunamadı|⏰|🔒/i.test(t);
          const ov = hwDialog(bad ? "⚠️ Dikkat" : "ℹ️ Bilgi", `<div class="app-alert">${escapeHtml(t).replace(/\n/g, "<br>")}</div><div class="row-actions" style="justify-content:flex-end"><button type="button" class="primary" onclick="closeHwDialog()">Tamam</button></div>`);
          ov.querySelector(".hw-dlg").style.maxWidth = "460px";
          setTimeout(() => ov.querySelector(".row-actions .primary")?.focus(), 30);
        } catch (_) { nativeAlert(msg); }
      };
    })();

