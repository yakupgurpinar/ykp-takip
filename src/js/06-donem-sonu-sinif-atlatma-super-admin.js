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
      if (!await uiConfirm(`${act.length} öğrenci bir üst sınıfa geçirilecek.\n\nÖnce tam yedek alınacak. Devam edilsin mi?`)) return;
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
          <button type="button" id="impGoBtn" class="primary" onclick="commitExamImport()"><img class="si" src="img/si-onay.webp?v=5" alt="" /> Onayla ve <span>0</span> denemeyi aktar</button>
          <button type="button" class="chip-btn" onclick="impDownloadBackup('exam')"><img class="si" src="img/si-indir.webp?v=5" alt="" /> Mevcut kayıtları yedekle (.json)</button>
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
                  <td>${canTeachIn(t.subject, cls) ? `<button type="button" class="chip-btn" data-s="${escapeHtml(t.subject)}" data-t="${escapeHtml(t.topic)}" onclick="assignTopicToClass('${escapeHtml(cls)}', this.dataset.s, this.dataset.t)"><img class="si" src="img/si-kopyala.webp?v=5" alt="" /> Ödev ver</button>` : ""}</td></tr>`; }).join("")}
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
      try { await loadChat(); } catch (_) {}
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
      if (!await uiConfirm("Duyuru silinsin mi?")) return;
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
            <div class="row-actions"><button type="button" class="primary" onclick="createMeetingSlots()"><img class="si" src="img/si-takvim.webp?v=5" alt="" /> Uygun saatleri aç</button></div>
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
      if (s.status === "booked" && !await uiConfirm("Bu randevu alınmış. İptal edilsin mi? (Veliye mesajla haber vermeyi unutmayın.)")) return;
      if (usingCloudData()) {
        const { error } = s.status === "booked" ? await supaClient.from("meeting_slots").update({ status: "cancelled" }).eq("id", id) : await supaClient.from("meeting_slots").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      if (s.status === "booked") s.status = "cancelled"; else commState().slots = commState().slots.filter(x => x.id !== id);
      saveState(); renderCommAll();
    }
    async function bookSlot(id) {
      const s = commState().slots.find(x => x.id === id); if (!s) return;
      const note = await uiPrompt(`${teacherName(s.teacher_username)} • ${fmtDayLong(s.starts_at)} ${fmtHM(s.starts_at)} için randevu alınacak.\n\nGörüşmek istediğiniz konu (isteğe bağlı):`, "");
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
      if (!await uiConfirm("Randevunuz iptal edilsin mi?")) return;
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
          <button type="button" class="chip-btn ${tab === "msg" ? "hw-tab-on" : ""}" onclick="state.commTab='msg'; renderCommAll();"><img class="si" src="img/si-mesaj.webp?v=5" alt="" /> Mesajlar ${um ? `<span class="pill pill-red">${um}</span>` : ""}</button>
          <button type="button" class="chip-btn ${tab === "grp" ? "hw-tab-on" : ""}" onclick="state.commTab='grp'; renderCommAll();">👥 Gruplar ${chatUnreadTotal() ? `<span class="pill pill-red">${chatUnreadTotal()}</span>` : ""}</button>
          <button type="button" class="chip-btn ${tab === "meet" ? "hw-tab-on" : ""}" onclick="state.commTab='meet'; renderCommAll();"><img class="si" src="img/si-takvim.webp?v=5" alt="" /> Görüşmeler ${myBooked ? `<span class="pill pill-blue">${myBooked}</span>` : ""}</button>
        </div>
        <div class="comm-pane">${tab === "grp" ? renderGroupsPane(isTeacher) : tab === "msg" ? renderMsgPane(isTeacher) : (tab === "meet" ? renderMeetPane(isTeacher) : renderAnnPane(isTeacher))}</div>`;
    }
    function updateCommBadges() {
      const n = (currentUser?.role === "teacher" ? 0 : annUnreadCount()) + msgUnreadCount() + (typeof chatUnreadTotal === "function" ? chatUnreadTotal() : 0);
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
