    // =========================================================
    // ÖĞRETMEN: GEÇMİŞ GÜN & DENEME GİRİŞİ
    // =========================================================
    function loadTeacherDateEditor() {
      const stuId = document.getElementById("tchEditStudent")?.value;
      const dateVal = document.getElementById("tchEditDate")?.value;
      if (!stuId || !dateVal) return;
      const stu = state.students.find(s => s.id === stuId);
      const track = inferStudentTrack(stu);
      const subjectList = getDailySubjectsForTrack(track);
      const existing = state.logs.find(l => l.studentId === stuId && l.date === dateVal);

      document.getElementById("tchSubjectInputs").innerHTML = subjectList.map(sub => {
        const val = existing?.counts?.[sub] ?? 0;
        return `
          <div class="sub-box" style="padding:10px;">
            <label>${escapeHtml(sub)}</label>
            <input type="number" min="0" max="500" data-tch-sub="${escapeHtml(sub)}" value="${val}" />
          </div>
        `;
      }).join("");

      document.getElementById("tchBookTitle").value = existing?.bookTitle || "";
      document.getElementById("tchBookPages").value = existing?.bookPages ?? 0;
    }

    async function saveTeacherDateLog() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stuId = document.getElementById("tchEditStudent").value;
      const dateVal = document.getElementById("tchEditDate").value;
      if (!stuId || !dateVal) return alert("Öğrenci ve tarih seçin.");
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return alert("Öğrenci bulunamadı.");
      if (!canTeacherEditStudent(stu)) {
        return alert(`Yetki kısıtı: ${stu.name} öğrencisinin mentörü ${stu.mentorUsername || "-"}. Yalnızca kendi mentör öğrencilerinizde veya Süper Admin olarak kayıt düzenleyebilirsiniz.`);
      }

      const counts = {};
      let total = 0;
      document.querySelectorAll("#tchSubjectInputs input").forEach(inp => {
        const n = Math.max(0, parseInt(inp.value, 10) || 0);
        counts[inp.dataset.tchSub] = n;
        total += n;
      });
      const bookTitle = document.getElementById("tchBookTitle").value.trim();
      const bookPages = Math.max(0, parseInt(document.getElementById("tchBookPages").value, 10) || 0);
      const track = inferStudentTrack(stu);

      const idx = state.logs.findIndex(l => l.studentId === stu.id && l.date === dateVal);
      const rec = {
        studentId: stu.id,
        track,
        studentNo: stu.studentNo,
        username: stu.username,
        studentName: stu.name,
        branch: stu.branch,
        date: dateVal,
        counts,
        bookTitle,
        bookPages
      };
      if (idx >= 0) state.logs[idx] = rec;
      else state.logs.push(rec);

      saveState();
      await upsertLogToCloud(stu, dateVal, counts, bookTitle, bookPages);
      renderDashboard();
      showNotice(`${stu.name} (${dateVal}) kaydı ${total} soru olarak güncellendi.`);
    }

    function onExamStudentChange() {
      const stuId = document.getElementById("examStudentSelect")?.value;
      const stu = state.students.find(s => s.id === stuId);
      const track = inferStudentTrack(stu);
      const isYks = isYksFam(track);

      document.getElementById("yksExamTypeWrap")?.classList.toggle("hidden", !isYks);
      document.getElementById("yksExamFieldWrap")?.classList.toggle("hidden", !isYks);

      if (isYks && stu) {
        const fieldSel = document.getElementById("yksExamFieldSelect");
        if (fieldSel) fieldSel.value = inferStudentFieldType(stu);
      }
      initExamSubjectForm();
    }

    function initExamSubjectForm() {
      const stuId = document.getElementById("examStudentSelect")?.value;
      const stu = state.students.find(s => s.id === stuId);
      const track = inferStudentTrack(stu);
      const examType = isYksFam(track) ? (document.getElementById("yksExamTypeSelect")?.value || "TYT") : "LGS";
      const fieldType = track === "YKS" ? (document.getElementById("yksExamFieldSelect")?.value || inferStudentFieldType(stu)) : "LGS";
      const subDefs = getExamSubjectsForConfig(track, examType, fieldType);

      document.getElementById("examSubjectInputs").innerHTML = subDefs.map(s => `
        <div class="sub-box" data-exam-box="${escapeHtml(s.key)}" data-max="${s.max}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <strong style="font-size:0.86rem;">${escapeHtml(s.key)}</strong>
            <span class="pill pill-blue">Max ${s.max}</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px;">
            <div>
              <label style="font-size:0.75rem;">Doğru</label>
              <input type="number" min="0" max="${s.max}" data-exam-c="${escapeHtml(s.key)}" value="0" oninput="updateExamDraftSummary()" />
            </div>
            <div>
              <label style="font-size:0.75rem;">Yanlış</label>
              <input type="number" min="0" max="${s.max}" data-exam-w="${escapeHtml(s.key)}" value="0" oninput="updateExamDraftSummary()" />
            </div>
            <div>
              <label style="font-size:0.75rem;">Net</label>
              <input type="text" readonly data-exam-n="${escapeHtml(s.key)}" value="0.00" />
            </div>
          </div>
          <div class="sub-limit-warn hidden" data-exam-warn="${escapeHtml(s.key)}"></div>
        </div>
      `).join("");
      updateExamDraftSummary();
    }

    function updateExamDraftSummary() {
      const stuId = document.getElementById("examStudentSelect")?.value;
      const stu = state.students.find(s => s.id === stuId);
      const track = inferStudentTrack(stu);
      const examType = isYksFam(track) ? (document.getElementById("yksExamTypeSelect")?.value || "TYT") : "LGS";
      const fieldType = track === "YKS" ? (document.getElementById("yksExamFieldSelect")?.value || inferStudentFieldType(stu)) : "LGS";
      const subDefs = getExamSubjectsForConfig(track, examType, fieldType);

      let totalC = 0, totalW = 0, totalNet = 0, maxSum = 0;
      let hasLimitError = false;

      subDefs.forEach(s => {
        maxSum += s.max;
        const cInp = document.querySelector(`input[data-exam-c="${CSS.escape(s.key)}"]`);
        const wInp = document.querySelector(`input[data-exam-w="${CSS.escape(s.key)}"]`);
        const nInp = document.querySelector(`input[data-exam-n="${CSS.escape(s.key)}"]`);
        const box = document.querySelector(`[data-exam-box="${CSS.escape(s.key)}"]`);
        const warnEl = document.querySelector(`[data-exam-warn="${CSS.escape(s.key)}"]`);

        const rawC = parseInt(cInp?.value, 10) || 0;
        const rawW = parseInt(wInp?.value, 10) || 0;
        const c = Math.max(0, rawC);
        const w = Math.max(0, rawW);
        const overMax = (c + w) > s.max;
        if (overMax) hasLimitError = true;

        if (box) box.classList.toggle("limit-exceeded", overMax);
        if (warnEl) {
          if (overMax) {
            warnEl.textContent = `Doğru + Yanlış (${c + w}) bu dersin soru sınırını (${s.max}) aşıyor!`;
            warnEl.classList.remove("hidden");
          } else {
            warnEl.textContent = "";
            warnEl.classList.add("hidden");
          }
        }

        const net = calcNet(c, w, track);
        if (nInp) nInp.value = net.toFixed(2);
        totalC += c;
        totalW += w;
        totalNet = Number((totalNet + net).toFixed(2));
      });

      const estScore = calcEstimatedScoreFromNet(totalNet, track, examType, maxSum);
      const sumEl = document.getElementById("examDraftSummary");
      if (sumEl) {
        sumEl.innerHTML = `
          <div class="stat-box"><small>Oturum / Kural</small><div class="stat-num" style="font-size:1rem;">${escapeHtml(examType)} (${isYksFam(track) ? "4Y=1D" : "3Y=1D"})</div></div>
          <div class="stat-box"><small>Toplam Doğru</small><div class="stat-num">${totalC}</div></div>
          <div class="stat-box"><small>Toplam Yanlış</small><div class="stat-num">${totalW}</div></div>
          <div class="stat-box"><small>Toplam Net</small><div class="stat-num">${totalNet.toFixed(2)}</div></div>
          <div class="stat-box"><small>Tahmini Puan</small><div class="stat-num">${estScore.toFixed(2)}</div></div>
          <div class="stat-box"><small>Sınır Kontrolü</small><div class="stat-num" style="font-size:0.95rem; color:${hasLimitError ? "#dc2626" : "#16a34a"};">${hasLimitError ? "Sınır Aşımı!" : "Uygun"}</div></div>
        `;
      }
      return { hasLimitError, totalC, totalW, totalNet, estScore };
    }

    async function addExamResult() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stuId = document.getElementById("examStudentSelect").value;
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return alert("Öğrenci seçin.");
      if (!canTeacherEditStudent(stu)) {
        return alert(`Yetki kısıtı: ${stu.name} öğrencisinin mentörü ${stu.mentorUsername || "-"}. Yalnızca kendi mentör öğrencilerinizde veya Süper Admin olarak deneme girebilirsiniz.`);
      }

      const name = document.getElementById("examName").value.trim();
      const date = document.getElementById("examDateInput").value || todayStr(0);
      const errorTag = document.getElementById("examErrorTag")?.value || "Genel Değerlendirme";
      const topicNote = document.getElementById("examTopicNote")?.value.trim() || "";
      if (!name) return alert("Lütfen deneme adını girin.");

      const track = inferStudentTrack(stu);
      const examType = isYksFam(track) ? (document.getElementById("yksExamTypeSelect")?.value || "TYT") : "LGS";
      const fieldType = track === "YKS" ? (document.getElementById("yksExamFieldSelect")?.value || inferStudentFieldType(stu)) : "LGS";
      const subDefs = getExamSubjectsForConfig(track, examType, fieldType);

      const subjectMap = {};
      for (const s of subDefs) {
        const c = parseInt(document.querySelector(`input[data-exam-c="${CSS.escape(s.key)}"]`)?.value, 10) || 0;
        const w = parseInt(document.querySelector(`input[data-exam-w="${CSS.escape(s.key)}"]`)?.value, 10) || 0;
        if (c < 0 || w < 0) return alert(`${s.key} için negatif değer girilemez.`);
        if (c + w > s.max) {
          return alert(`${s.key} dersinde Doğru (${c}) + Yanlış (${w}) toplamı dersin soru sayısını (${s.max}) geçemez.`);
        }
        subjectMap[s.key] = { correct: c, wrong: w };
      }

      const payload = buildExamPayload(stu, name, date, subjectMap, null, errorTag, topicNote, examType, fieldType);
      const newExam = { id: "ex_" + Date.now(), ...payload };

      const dupIdx = state.exams.findIndex(e => e.username === newExam.username && e.name === newExam.name && e.date === newExam.date && (e.examType || "LGS") === newExam.examType);
      if (dupIdx >= 0) {
        newExam.id = state.exams[dupIdx].id;
        state.exams[dupIdx] = newExam;
      } else {
        state.exams.push(newExam);
      }

      saveState();
      await upsertExamToCloud(newExam);
      document.getElementById("examName").value = "";
      if (document.getElementById("examTopicNote")) document.getElementById("examTopicNote").value = "";
      initExamSubjectForm();
      renderDashboard();
      showNotice(`${stu.name} (${examType}) için "${name}" denemesi (${newExam.net.toFixed(2)} Net) kaydedildi.`);
    }

    async function deleteExamResult(examId) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const ex = state.exams.find(e => e.id === examId);
      const stu = state.students.find(s => s.id === ex?.studentId || s.username === ex?.username);
      if (stu && !canTeacherEditStudent(stu)) {
        return alert("Bu deneme kaydını yalnızca öğrencinin mentör öğretmeni veya Süper Admin silebilir.");
      }
      if (!await uiConfirm("Bu deneme kaydını silmek istediğinize emin misiniz?")) return;
      state.exams = state.exams.filter(e => e.id !== examId);
      saveState();
      await deleteExamFromCloud(examId);
      renderDashboard();
    }

    // =========================================================
    // EXCEL ÇIKTI / İÇE AKTARMA
    // =========================================================
    function applyAutoColumnWidths(ws, rows) {
      if (!rows || !rows.length) return;
      const headers = Object.keys(rows[0]);
      ws["!cols"] = headers.map(h => {
        let maxLen = String(h).length;
        rows.forEach(r => {
          const val = r[h] === null || r[h] === undefined ? "" : String(r[h]);
          if (val.length > maxLen) maxLen = val.length;
        });
        return { wch: Math.min(46, Math.max(10, maxLen + 3)) };
      });
    }

    function getStudentsForExport() {
      const scope = document.getElementById("exportStudentScopeSelect")?.value || "VISIBLE";
      if (scope === "ALL_STUDENTS") {
        return state.students.filter(s => state.activeTrackFilter === "ALL" || inferStudentTrack(s) === state.activeTrackFilter);
      }
      return getVisibleStudents();
    }

    function buildQuestionSummaryRowsForWindow(studentsList, daysBackStart, daysBackEnd, periodLabel) {
      const rangeLogs = getLogsInRange(daysBackStart, daysBackEnd);
      const allSubs = ALL_SUBJECTS_COMBINED;

      return studentsList.map(s => {
        const track = inferStudentTrack(s);
        const sLogs = rangeLogs.filter(l => l.studentId === s.id || l.username === s.username);
        const subTotals = {};
        allSubs.forEach(sub => { subTotals[sub] = 0; });

        let totalQuestions = 0;
        let totalBookPages = 0;
        const activeDaysSet = new Set();

        sLogs.forEach(l => {
          let dayQ = 0;
          Object.entries(l.counts || {}).forEach(([sub, cnt]) => {
            const n = Number(cnt) || 0;
            dayQ += n;
            subTotals[sub] = (subTotals[sub] || 0) + n;
          });
          totalQuestions += dayQ;
          totalBookPages += Number(l.bookPages) || 0;
          if (dayQ > 0) activeDaysSet.add(l.date);
        });

        const activeDays = activeDaysSet.size;
        const avgPerActiveDay = activeDays > 0 ? Number((totalQuestions / activeDays).toFixed(1)) : 0;

        const row = {
          "Dönem": periodLabel,
          "Kademe": track,
          "Alan": track === "YKS" ? inferStudentFieldType(s) : "LGS",
          "Öğrenci No": s.studentNo || "",
          "Ad Soyad": s.name,
          "Şube": s.branch,
          "Mentör": s.mentorUsername || "",
          "Aktif Gün": activeDays,
          "Toplam Soru": totalQuestions,
          "Aktif Gün Ort.": avgPerActiveDay,
          "Okunan Sayfa": totalBookPages
        };
        allSubs.forEach(sub => {
          row[sub] = subTotals[sub] || 0;
        });
        return row;
      });
    }

    function buildExamDetailRowsForWindow(studentsList, daysBackStart, daysBackEnd, periodLabel) {
      const studentIds = new Set(studentsList.map(s => s.id));
      const studentUsernames = new Set(studentsList.map(s => s.username));
      const minDateStr = daysBackStart !== null ? todayStr(-daysBackStart) : null;
      const maxDateStr = daysBackEnd !== null ? todayStr(-daysBackEnd) : null;

      const filteredExams = state.exams
        .filter(e => studentIds.has(e.studentId) || studentUsernames.has(e.username))
        .filter(e => {
          if (!minDateStr || !maxDateStr) return true;
          return e.date >= minDateStr && e.date <= maxDateStr;
        })
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));

      const allExamSubKeys = Array.from(new Set([
        ...LGS_EXAM_SUBJECTS.map(x => x.key),
        ...TYT_EXAM_SUBJECTS.map(x => x.key),
        ...AYT_EXAM_SUBJECTS.map(x => x.key)
      ]));

      return filteredExams.map(ex => {
        const stu = studentsList.find(s => s.id === ex.studentId || s.username === ex.username);
        const track = ex.track || inferStudentTrack(stu);
        const row = {
          "Dönem": periodLabel,
          "Tarih": ex.date,
          "Kademe": track,
          "Oturum/Alan": ex.examType === "AYT" ? `AYT-${ex.fieldType || ""}` : (ex.examType || track),
          "Öğrenci No": stu?.studentNo || ex.studentNo || "",
          "Ad Soyad": ex.studentName,
          "Şube": ex.branch,
          "Deneme Adı": ex.name,
          "Doğru": ex.correct,
          "Yanlış": ex.wrong,
          "Toplam Net": Number(ex.net).toFixed(2),
          "Tahmini Puan": Number(ex.score).toFixed(2),
          "Kurum Sırası": ex.institutionRank || "-",
          "Hata Etiketi": ex.errorTag || "Genel Değerlendirme",
          "Konu Notu": ex.topicNote || ""
        };
        allExamSubKeys.forEach(k => {
          const d = ex.subjects?.[k];
          row[`${k} (Net)`] = d ? Number(d.net).toFixed(2) : "";
          row[`${k} (D/Y)`] = d ? `${d.correct}D/${d.wrong}Y` : "";
        });
        return row;
      });
    }

    function exportComprehensiveMasterReport(...a) { return withXLSX(() => exportComprehensiveMasterReport__x(...a)); }
    function exportComprehensiveMasterReport__x(mode = "ALL") {
      if (!window.XLSX) return alert("Excel dışa aktarma kütüphanesi yüklenemedi.");
      const targetStudents = getStudentsForExport();
      if (!targetStudents.length) return alert("Seçili kapsamda dışa aktarılacak öğrenci bulunamadı.");

      const wb = XLSX.utils.book_new();
      const stamp = todayStr(0);

      const addSheetSafe = (rows, sheetName, fallbackMsg) => {
        const finalRows = rows.length ? rows : [{ "Bilgi": fallbackMsg || "Bu dönemde kayıt bulunmuyor." }];
        const ws = XLSX.utils.json_to_sheet(finalRows);
        applyAutoColumnWidths(ws, finalRows);
        XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
      };

      if (mode === "ALL") {
        const weekQ = buildQuestionSummaryRowsForWindow(targetStudents, 6, 0, "Son 7 Gün (Haftalık)");
        const monthQ = buildQuestionSummaryRowsForWindow(targetStudents, 29, 0, "Son 30 Gün (Aylık)");
        const allTimeQ = buildQuestionSummaryRowsForWindow(targetStudents, 3650, 0, "Tüm Zamanlar");

        const weekEx = buildExamDetailRowsForWindow(targetStudents, 6, 0, "Son 7 Gün (Haftalık)");
        const monthEx = buildExamDetailRowsForWindow(targetStudents, 29, 0, "Son 30 Gün (Aylık)");
        const allTimeEx = buildExamDetailRowsForWindow(targetStudents, null, null, "Tüm Zamanlar");

        const combinedAllPeriodsQ = [...weekQ, ...monthQ, ...allTimeQ];
        addSheetSafe(combinedAllPeriodsQ, "Soru_Ozet_Haf_Ay_Tum", "Soru kaydı bulunmuyor.");
        addSheetSafe(weekQ, "Haftalik_Soru_Dersler", "Son 7 günde soru kaydı yok.");
        addSheetSafe(monthQ, "Aylik_Soru_Dersler", "Son 30 günde soru kaydı yok.");
        addSheetSafe(allTimeQ, "Tum_Zamanlar_Soru_Dersler", "Kayıtlı soru yok.");
        addSheetSafe(allTimeEx, "Tum_Denemeler_Detay", "Kayıtlı deneme yok.");
        addSheetSafe([...weekEx, ...monthEx], "Donem_Denemeleri_Haf_Ay", "Son 30 günde deneme yok.");

        XLSX.writeFile(wb, `LGS_YKS_Tam_Paket_Soru_Deneme_${stamp}.xlsx`);
        showNotice(`Tam Excel paketi (${targetStudents.length} öğrenci) indirildi.`);
        return;
      }

      if (mode === "WEEK") {
        const weekQ = buildQuestionSummaryRowsForWindow(targetStudents, 6, 0, "Son 7 Gün (Haftalık)");
        const weekEx = buildExamDetailRowsForWindow(targetStudents, 6, 0, "Son 7 Gün (Haftalık)");
        addSheetSafe(weekQ, "Haftalik_Soru_Dersler", "Son 7 günde soru kaydı yok.");
        addSheetSafe(weekEx, "Haftalik_Denemeler", "Son 7 günde deneme kaydı yok.");
        XLSX.writeFile(wb, `LGS_YKS_Haftalik_Soru_Deneme_${stamp}.xlsx`);
        showNotice(`Haftalık Soru & Deneme çıktısı (${targetStudents.length} öğrenci) indirildi.`);
        return;
      }

      if (mode === "MONTH") {
        const monthQ = buildQuestionSummaryRowsForWindow(targetStudents, 29, 0, "Son 30 Gün (Aylık)");
        const monthEx = buildExamDetailRowsForWindow(targetStudents, 29, 0, "Son 30 Gün (Aylık)");
        addSheetSafe(monthQ, "Aylik_Soru_Dersler", "Son 30 günde soru kaydı yok.");
        addSheetSafe(monthEx, "Aylik_Denemeler", "Son 30 günde deneme kaydı yok.");
        XLSX.writeFile(wb, `LGS_YKS_Aylik_Soru_Deneme_${stamp}.xlsx`);
        showNotice(`Aylık Soru & Deneme çıktısı (${targetStudents.length} öğrenci) indirildi.`);
        return;
      }

      const allTimeQ = buildQuestionSummaryRowsForWindow(targetStudents, 3650, 0, "Tüm Zamanlar");
      const allTimeEx = buildExamDetailRowsForWindow(targetStudents, null, null, "Tüm Zamanlar");
      addSheetSafe(allTimeQ, "Tum_Zamanlar_Soru", "Kayıtlı soru yok.");
      addSheetSafe(allTimeEx, "Tum_Zamanlar_Deneme", "Kayıtlı deneme yok.");
      XLSX.writeFile(wb, `LGS_YKS_Tum_Zamanlar_Soru_Deneme_${stamp}.xlsx`);
      showNotice(`Tüm Zamanlar Soru & Deneme arşivi (${targetStudents.length} öğrenci) indirildi.`);
    }

    function downloadSampleExcelTemplate(...a) { return withXLSX(() => downloadSampleExcelTemplate__x(...a)); }
    function downloadSampleExcelTemplate__x() {
      if (!window.XLSX) return alert("Excel kütüphanesi yüklenemedi.");
      const rows = [
        {
          "Öğrenci No": "101",
          "Ad Soyad": "Ahmet Yılmaz",
          "Şube": "8-A",
          "Deneme Adı": "Özdebir LGS Deneme 2",
          "Tarih": todayStr(0),
          "Türkçe D": 18, "Türkçe Y": 2,
          "İnkılap Tarihi D": 9, "İnkılap Tarihi Y": 1,
          "Din Kültürü D": 10, "Din Kültürü Y": 0,
          "İngilizce D": 9, "İngilizce Y": 1,
          "Matematik D": 17, "Matematik Y": 2,
          "Fen Bilimleri D": 18, "Fen Bilimleri Y": 1,
          "Hata Etiketi": "Dikkat / İşlem Hatası",
          "Konu Notu": "Matematik işlem kontrolü"
        }
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      applyAutoColumnWidths(ws, rows);
      XLSX.utils.book_append_sheet(wb, ws, "Deneme_Sablonu");
      XLSX.writeFile(wb, "lgs_deneme_sablonu.xlsx");
    }


    function exportExamReportExcel(...a) { return withXLSX(() => exportExamReportExcel__x(...a)); }
    function exportExamReportExcel__x() {
      if (!window.XLSX) return alert("Excel dışa aktarma kütüphanesi yüklenemedi.");
      const targetStudents = getStudentsForExport();
      const n = Math.max(1, parseInt(document.getElementById("lastNExamsInput")?.value, 10) || 3);
      const stats = computeLastNStatsForStudents(targetStudents, n);

      const rows = stats.map(st => ({
        "Kademe": st.track,
        "Öğrenci No": st.studentNo || "",
        "Ad Soyad": st.name,
        "Şube": st.branch,
        "Mentör": st.mentorUsername || "",
        "Deneme Sayısı": st.examCount,
        "Son Deneme": st.lastExamName || "-",
        "Son Net": st.lastNet !== null ? Number(st.lastNet).toFixed(2) : "",
        "Önceki Net": st.prevNet !== null ? Number(st.prevNet).toFixed(2) : "",
        "ΔNet (Değişim)": st.deltaNet !== null ? Number(st.deltaNet).toFixed(2) : "",
        [`Son ${n} Ort. Net`]: st.avgNet !== null ? Number(st.avgNet).toFixed(2) : "",
        [`Son ${n} Ort. Puan`]: st.avgScore !== null ? Number(st.avgScore).toFixed(2) : "",
        "Son Kurum Sırası": st.lastRank || "-"
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      applyAutoColumnWidths(ws, rows);
      XLSX.utils.book_append_sheet(wb, ws, `Son_${n}_Deneme_Ozeti`);
      XLSX.writeFile(wb, `LGS_YKS_Deneme_Raporu_Son_${n}_${todayStr(0)}.xlsx`);
    }

    // =========================================================
    // ÖĞRETMEN: ÖĞRENCİ DETAY PENCERESİ
    // =========================================================
    function openStudentDetailModal(studentId) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      detailTargetStudentId = studentId;

      const track = inferStudentTrack(stu);
      const fieldType = inferStudentFieldType(stu);
      document.getElementById("detailStudentTitle").textContent = stu.name;
      document.getElementById("detailStudentMeta").textContent =
        `${track}${track === "YKS" ? "/" + fieldType : ""} • No: ${stu.studentNo || "-"} • Şube: ${stu.branch} • Mentör: ${stu.mentorUsername || "-"}`;
      try { document.getElementById("detailStudentMeta").insertAdjacentHTML("beforeend", presenceInlineHtml(stu)); } catch (_) {}

      const risk = computeStudentRiskProfile(stu);
      const stat = computeLastNStatsForStudents([stu], 3)[0];
      const streak = computeStudentStreak(stu.id);
      const weakBox = document.getElementById("detailTopicWeaknessBox");
      if (weakBox) {
        detailTopicWeaknessCache = computeTopicWeakness(stu);
        weakBox.innerHTML = detailTopicWeaknessCache.length
          ? `<strong>🎯 Konu Bazlı Eksikler (öncelik sırasıyla)</strong>
             <div style="font-size:0.8rem; color:var(--muted); margin-top:2px;">"Ödev ver" konuya ve hata nedenine uygun görevi aşağıdaki forma yazar.</div>
             ${topicWeaknessListHtml(detailTopicWeaknessCache, { assignFor: stu.id })}${detailWeakHwSuggestHtml(stu)}`
          : `<strong>🎯 Konu Bazlı Eksikler:</strong> <span style="color:var(--muted);">Öğrenci henüz yanlış defterine konu eklemedi.</span>`;
      }
      renderDetailMistakePhotos(stu);
      const reflBox = document.getElementById("detailReflectionBox");
      const hwBox = document.getElementById("detailHomeworkBox");
      if (hwBox) hwBox.innerHTML = homeworkSummaryHtml(stu);
      renderScoreSimulator(stu, "detailScoreSim");
      try { renderTargetBoxes(); renderDetailGoalBox(); renderDetailIndivBox(); const pb = document.getElementById("detailPeerBox"); if (pb) { const st0 = state.students.find(x => x.id === detailTargetStudentId); pb.innerHTML = st0 ? `<div class="hm-detail">${weekHeatHtml(st0)}</div>` + peerBoxHtml(st0) : ""; } } catch (e) { console.error("targets", e); }
      if (reflBox) reflBox.innerHTML = `<strong>🧠 Deneme Sonrası Öz-Analiz</strong><div style="margin-top:6px;">${reflectionInsightHtml(stu, true)}</div>`;
      wpWeekOffset.det = 0;
      renderWeeklyPlan(stu, "detailWeeklyPlanBox", "det", true);
      const guideEl = document.getElementById("detailGuidanceSummary");
      if (guideEl) {
        const targetInfo = Number(stu.targetNet) > 0
          ? ` • Hedef: <strong>${Number(stu.targetNet)} Net</strong> (${escapeHtml(stu.targetGoalLabel || track)})`
          : "";
        const checkinInfo = stu.weeklyCheckin?.best || stu.weeklyCheckin?.hard
          ? `<div style="margin-top:6px;"><strong>Öz-Değerlendirme:</strong> En iyi: <em>${escapeHtml(stu.weeklyCheckin.best || "-")}</em> • Zorlanan: <em>${escapeHtml(stu.weeklyCheckin.hard || "-")}</em></div>`
          : "";
        const habitInfo = stu.habitContract
          ? `<div style="margin-top:4px;"><strong>Alışkanlık Sözü:</strong> ${escapeHtml(stu.habitContract)} (${(stu.habitDays || []).filter(Boolean).length}/7 gün)</div>`
          : "";
        guideEl.innerHTML = `<div class="sd-sum-h"><b>${risk.score >= 60 ? "⚠️ Dikkat edilecekler" : "✅ Genel durum"}</b>${targetInfo}</div>` +
          (risk.reasons.length ? `<div class="sd-chips">${risk.reasons.map(r => `<span class="sd-chip">${escapeHtml(r)}</span>`).join("")}</div>` : `<div class="muted">Düzenli tempoda, uyarı yok.</div>`) +
          checkinInfo + habitInfo;
      }

      try {
        const av = document.getElementById("sdAvatar"); if (av) av.textContent = String(stu.name || "?").split(/\s+/).map(w => w[0] || "").join("").slice(0, 2).toLocaleUpperCase("tr-TR");
        const lvl = risk.score >= 60 ? "bad" : risk.score >= 30 ? "mid" : "ok";
        const k = (v, l, c = "") => `<div class="sd-k ${c}"><b>${v}</b><small>${l}</small></div>`;
        document.getElementById("sdKpis").innerHTML =
          k(`${risk.score}<i>/100</i>`, "Risk", "r-" + lvl) + k(`🔥 ${streak}`, "Seri (gün)") + k(risk.weekTotal, "Son 7 gün soru") +
          k(stat.lastNet !== null ? stat.lastNet.toFixed(1) : "–", "Son net") +
          k(stu.habitContract ? `${(stu.habitDays || []).filter(Boolean).length}/7` : "–", "Alışkanlık");
        const ns = document.getElementById("sdNoteState");
        if (ns) ns.textContent = stu.specialNote ? (stu.noteReadAt ? `✓ Okundu ${stu.noteReadAt}` : "• Henüz okunmadı") : "";
        sdTab(window._sdTab || "ozet", true);
      } catch (e) { console.warn("sd", e); }

      const fbBox = document.getElementById("detailStudentFeedbackBox");
      if (fbBox) {
        const readStr = stu.noteReadAt ? `Not Okundu: ${stu.noteReadAt}` : "Not henüz okunmadı";
        const doneStr = stu.actionTask
          ? (stu.actionCompleted ? `Görev Tamamlandı (${stu.actionCompletedAt || "Onaylı"})` : "Görev Bekliyor")
          : "Görev atanmadı";
        fbBox.classList.remove("hidden");
        fbBox.innerHTML =
          `<strong>Öğrenci Etkileşimi:</strong> ${escapeHtml(readStr)} • ${escapeHtml(doneStr)}` +
          (stu.studentFeedback ? `<div style="margin-top:6px;"><strong>Öğrenci Notu:</strong> "${escapeHtml(stu.studentFeedback)}"</div>` : "");
      }

      const pNoteBox = document.getElementById("detailParentNoteBox");
      if (pNoteBox) {
        if (stu.parentNoteToTeacher || stu.parentNoteToStudent) {
          pNoteBox.classList.remove("hidden");
          pNoteBox.innerHTML =
            `<strong>👨‍👩‍👧 Veli İletişim Notları:</strong>` +
            (stu.parentNoteToTeacher ? `<div style="margin-top:4px;">• <strong>Öğretmene Veli Notu (${escapeHtml(stu.parentNoteToTeacherAt || "")}):</strong> ${escapeHtml(stu.parentNoteToTeacher)}</div>` : "") +
            (stu.parentNoteToStudent ? `<div style="margin-top:4px;">• <strong>Öğrenciye Veli Notu (${escapeHtml(stu.parentNoteToStudentAt || "")}):</strong> ${escapeHtml(stu.parentNoteToStudent)}</div>` : "");
        } else {
          pNoteBox.classList.add("hidden");
        }
      }

      document.getElementById("teacherSpecialNoteInput").value = stu.specialNote || "";
      document.getElementById("teacherActionTaskInput").value = stu.actionTask || "";
      document.getElementById("teacherActionDueInput").value = stu.actionDueDate || "";
      renderDetailCoachingMeetings(stu);

      document.getElementById("detailRangeMode").value = "7";
      document.getElementById("studentDetailModal").classList.remove("hidden");
      renderStudentDetailChart();
    }

    function applyCoachingTemplate(tplKey) {
      const tpl = COACHING_TEMPLATES[tplKey];
      if (!tpl) return;
      document.getElementById("teacherSpecialNoteInput").value = tpl.note;
      document.getElementById("teacherActionTaskInput").value = tpl.action;
      if (!document.getElementById("teacherActionDueInput").value) {
        document.getElementById("teacherActionDueInput").value = todayStr(5);
      }
    }

    function buildParentSummaryText(stu) {
      const risk = computeStudentRiskProfile(stu);
      const stat = computeLastNStatsForStudents([stu], 3)[0];
      const streak = computeStudentStreak(stu.id);
      const track = inferStudentTrack(stu);
      const lastNetStr = stat.lastNet !== null ? stat.lastNet.toFixed(2) : "-";
      const avgNetStr = stat.avgNet !== null ? stat.avgNet.toFixed(2) : "-";
      const taskStr = stu.actionTask
        ? `${stu.actionTask} (${stu.actionCompleted ? "Tamamlandı" : "Devam Ediyor"})`
        : "Belirlenmedi";
      return [
        `${stu.name} (${stu.branch} - ${track}) Haftalık Değerlendirme:`,
        `• Son 7 Gün Soru: ${risk.weekTotal} | Seri: ${streak} gün | Risk Skoru: ${risk.score}/100`,
        `• Son Deneme Net: ${lastNetStr} | Son 3 Ort. Net: ${avgNetStr}`,
        `• Haftalık Hedef Adım: ${taskStr}`,
        stu.specialNote ? `• Öğretmen Notu: ${stu.specialNote}` : ""
      ].filter(Boolean).join("\n");
    }

    function copyParentInfoMessage() {
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;
      const msg = buildParentSummaryText(stu);
      copyTextWithFeedback(msg, `${stu.name} için veli / görüşme notu panoya kopyalandı`);
    }

    function copyWhatsappParentMessage() {
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;
      const waText = `Sayın Veli,\n${buildParentSummaryText(stu)}\nİyi çalışmalar dileriz — Yakup Gürpınar`;
      copyTextWithFeedback(waText, `${stu.name} için WhatsApp veli mesajı panoya kopyalandı`);
    }

    function addCoachingMeetingLog() {
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;
      const action = (document.getElementById("meetingActionLogInput")?.value || "").trim();
      const followup = document.getElementById("meetingFollowupLogInput")?.value || todayStr(5);
      if (!action) return alert("Lütfen görüşme notunu yazın.");

      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const weekSum = weekLogs.reduce((acc, l) => acc + sumCounts(l.counts), 0);
      const currentAvg = Number((weekSum / 7).toFixed(1));
      const prevMeeting = (stu.coachingMeetings || [])[0];
      const baselineAvg = prevMeeting ? Number(prevMeeting.currentAvg ?? prevMeeting.baselineAvg ?? currentAvg) : currentAvg;

      stu.coachingMeetings = stu.coachingMeetings || [];
      stu.coachingMeetings.unshift({
        id: "cm_" + Date.now(),
        date: todayStr(0),
        action,
        followup,
        baselineAvg,
        currentAvg
      });
      document.getElementById("meetingActionLogInput").value = "";
      saveState();
      upsertCoachingToCloud(stu, ["meetings"]);
      renderDetailCoachingMeetings(stu);
      showNotice(`${stu.name} için görüşme kaydı eklendi.`);
    }

    function renderDetailCoachingMeetings(stu) {
      const listEl = document.getElementById("detailCoachingMeetingsList");
      if (!listEl || !stu) return;
      const meetings = stu.coachingMeetings || [];
      if (!meetings.length) {
        listEl.innerHTML = `<small style="color:var(--muted);">Henüz görüşme kaydı bulunmuyor.</small>`;
        return;
      }
      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const liveAvg = Number((weekLogs.reduce((acc, l) => acc + sumCounts(l.counts), 0) / 7).toFixed(1));

      listEl.innerHTML = meetings.map(m => {
        const base = Number(m.baselineAvg ?? liveAvg);
        const delta = Number((liveAvg - base).toFixed(1));
        const deltaBadge = delta >= 0
          ? `<span class="pill pill-green">▲ +${delta} soru/gün</span>`
          : `<span class="pill pill-red">▼ ${delta} soru/gün</span>`;
        return `
          <div class="info-box" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <strong>${escapeHtml(m.date)}</strong>
              <span>Kontrol: <strong>${escapeHtml(m.followup || "-")}</strong> • Müdahale Etkisi: ${deltaBadge} (İlk: ${base} → Güncel: ${liveAvg}/gün)</span>
            </div>
            <div style="margin-top:4px;">${escapeHtml(m.action)}</div>
          </div>
        `;
      }).join("");
    }

    function sdTab(t, silent) {
      window._sdTab = t;
      document.querySelectorAll("#studentDetailModal .sd-tab").forEach(b => b.classList.toggle("on", b.dataset.t === t));
      document.querySelectorAll("#studentDetailModal .sd-pane").forEach(p => p.classList.toggle("hidden", p.dataset.p !== t));
      if (t === "grafik" && !silent) { try { renderStudentDetailChart(); } catch (_) {} }
    }
    function closeStudentDetailModal() {
      hideChartTooltip();
      detailTargetStudentId = null;
      document.getElementById("studentDetailModal").classList.add("hidden");
    }

    async function saveStudentSpecialNote() {
      if (!detailTargetStudentId || !currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;

      const prevTask = stu.actionTask || "";
      const newTask = document.getElementById("teacherActionTaskInput").value.trim();
      stu.specialNote = document.getElementById("teacherSpecialNoteInput").value.trim();
      stu.actionTask = newTask;
      stu.actionDueDate = document.getElementById("teacherActionDueInput").value;
      if (newTask !== prevTask) {
        stu.actionCompleted = false;
        stu.actionCompletedAt = "";
      }
      stu.noteUpdatedAt = nowTrTimestamp();
      stu.noteAuthor = currentUser.name;

      saveState();
      await upsertCoachingToCloud(stu, ["teacher"]);
      renderDashboard();
      showNotice(`${stu.name} için öğretmen notu ve koçluk adımı kaydedildi.`);
    }

    async function clearStudentSpecialNote() {
      if (!detailTargetStudentId || !currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;
      stu.specialNote = "";
      stu.actionTask = "";
      stu.actionDueDate = "";
      stu.actionCompleted = false;
      stu.actionCompletedAt = "";
      stu.noteUpdatedAt = nowTrTimestamp();
      stu.noteAuthor = currentUser.name;
      document.getElementById("teacherSpecialNoteInput").value = "";
      document.getElementById("teacherActionTaskInput").value = "";
      document.getElementById("teacherActionDueInput").value = "";
      saveState();
      await upsertCoachingToCloud(stu, ["teacher"]);
      renderDashboard();
      showNotice(`${stu.name} için öğretmen notu ve koçluk adımı temizlendi.`);
    }

    function getDetailDaysCount() {
      const mode = document.getElementById("detailRangeMode")?.value || "7";
      if (mode === "14") return 14;
      if (mode === "30") return 30;
      if (mode === "custom") {
        const n = parseInt(document.getElementById("detailCustomDays")?.value, 10);
        return Math.min(120, Math.max(1, Number.isNaN(n) ? 10 : n));
      }
      return 7;
    }

    function renderStudentDetailChart() {
      if (!detailTargetStudentId) return;
      const stu = state.students.find(s => s.id === detailTargetStudentId);
      if (!stu) return;
      const daysCount = getDetailDaysCount();
      const series = computeDailySeriesForStudent(stu, daysCount);

      document.getElementById("detailChartContainer").innerHTML =
        buildChartRhythmBarHtml(series, `${stu.name} (${inferStudentTrack(stu)})`) +
        buildVerticalColumnChartHtml(series, getStudentDailyTarget(stu), false, (() => {
          const peers = state.students.filter(s => inferStudentTrack(s) === inferStudentTrack(stu));
          return peers.length > 1
            ? { compareSeries: computeDailySeriesForCohort(peers, daysCount), compareLabel: `${inferStudentTrack(stu)} ortalaması (${peers.length} öğrenci)` }
            : {};
        })());

      const avgVal = series.length
        ? (series.reduce((acc, item) => acc + item.count, 0) / series.length).toFixed(1)
        : "0.0";
      const totalVal = series.reduce((acc, item) => acc + item.count, 0);
      const goal = getStudentDailyTarget(stu);
      const metDays = series.filter(x => x.count >= goal).length;
      document.getElementById("detailChartSummary").innerHTML =
        `Seçili aralık (<strong>${daysCount} gün</strong>): Toplam <strong>${totalVal}</strong> soru • Günlük ortalama: <strong>${avgVal}</strong> soru • Hedef (${goal}) tutturulan gün: <strong>${metDays}/${daysCount}</strong>`;
    }
