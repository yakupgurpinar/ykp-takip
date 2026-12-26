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
        theme: (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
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
    //@@demo
        branches: ["8-A", "8-B", "YKS-12A", "YKS-Mezun"],
        students: [s1, s2, s3, s4, y1, y2],
        teachers: [
          { id: "t1", username: "yakup", password: "1q2w3e", name: "Yakup Gürpınar", superAdmin: true },
          { id: "t2", username: "ayse", password: "123", name: "Ayşe Demir", superAdmin: false, subjects: ["Fen Bilimleri"], teachBranches: ["8-A", "8-B"] }
        ],
    //@@end
    //@@prod
        branches: [], students: [], teachers: [], // canlı sürümde örnek hesap yok: veriler buluttan gelir
    //@@end
        supabase: { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_KEY },
        telegram: { teacherChatId: "", history: [] },
    //@@demo
        logs: sampleLogs,
        exams: [e0, e1, e2, ye1, ye2]
    //@@end
    //@@prod
        logs: [], exams: []
    //@@end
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
          theme: parsed.theme || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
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
      state.theme = document.body.classList.contains("dark-theme") ? "light" : "dark"; state.themeSet = true;
      applyThemeMode(state.theme);
      try { if (currentUser && typeof applyRoleSkin === "function") applyRoleSkin(); } catch (_) {}
      saveState();
      try { if (typeof renderDashboard === "function" && currentUser) { /* grafik renkleri için */ } } catch (_) {}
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
        if (state.activeTeacherTab === "konu") { state.activeTeacherTab = "homework"; state.hwSubTab = "kontrol"; }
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
        document.getElementById("stuMoreTabBtn")?.classList.toggle("active", sTab === "stu_analytics" || sTab === "stu_exams");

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
      if (tabKey === "konu") { state.hwSubTab = "kontrol"; tabKey = "homework"; }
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
