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
        <div class="p3-badge-head"><img class="badge-mascot" src="img/mascot-flat-s.webp" decoding="async" alt="" /><b>🏅 Rozetler</b> <span class="pill ${earned ? "pill-green" : "pill-blue"}">${earned}/${list.length} kazanıldı</span></div>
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
          <div class="row-actions"><button type="button" class="chip-btn" onclick="testPush()"><img class="si" src="img/si-bildirim.webp?v=5" alt="" /> Deneme gönder</button><button type="button" onclick="disablePush('${role}')">🔕 Bu cihazda kapat</button></div></div>`;
      }
      const note = pushState.permission === "denied"
        ? `<small class="muted" style="display:block; margin-top:4px;">⚠️ Bu tarayıcıda bildirimler engellenmiş. Adres çubuğundaki kilit simgesinden "Bildirimler: İzin ver" seçip tekrar deneyin.</small>`
        : (env.ios && !env.standalone ? `<small class="muted" style="display:block; margin-top:4px;">iPhone'da önce "Ana Ekrana Ekle" gerekir; düğme adımları gösterir.</small>` : "");
      return `<div class="push-box">${head}
        <button type="button" class="primary" onclick="enablePush('${role}')"><img class="si" src="img/si-bildirim.webp?v=5" alt="" /> Bu cihazda bildirimleri aç</button>${otherDevices ? ` <small class="muted">Başka ${otherDevices} cihazda açık.</small>` : ""}${note}</div>`;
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
      const lvlOf = b => isYksFam(branchTrack(b)) ? "lise" : "orta";
      const groups = [["orta", "Ortaokul", "5–8. sınıf (LGS dahil)", "sub-lgs"], ["lise", "Lise", "9–12. sınıf (YKS dahil)", "sub-yks"]]
        .map(([k, t, d, ic]) => ({ k, t, d, ic, brs: branches.filter(b => lvlOf(b) === k) })).filter(g => g.brs.length);
      let sel = state.curLevel || "all"; if (sel !== "all" && !groups.some(g => g.k === sel)) sel = "all";
      const cls = p => p >= 60 ? "good" : (p >= 30 ? "mid" : "bad");
      const cell = (b, s) => {
        if (!curSubjectsFor(b).includes(s)) return `<td class="cv-na">—</td>`;
        const p = curProgress(b, s);
        return `<td class="cv-c cv-${cls(p.pct)}" title="${escapeHtml(b + " • " + s)}: ${p.done}/${p.total} konu" onclick="state.curBranch='${escapeHtml(b)}'; state.curSubject=${escapeHtml(JSON.stringify(s))}; renderCurriculumPane(); document.getElementById('hwFormWrap')?.scrollIntoView?.();">
          <b>%${p.pct}</b><i><span style="width:${p.pct}%"></span></i></td>`;
      };
      const table = g => {
        const subs = Array.from(new Set(g.brs.flatMap(curSubjectsFor)));
        const avg = arr => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
        const rowAvg = b => avg(subs.filter(s => curSubjectsFor(b).includes(s)).map(s => curProgress(b, s).pct));
        const colAvg = s => avg(g.brs.filter(b => curSubjectsFor(b).includes(s)).map(b => curProgress(b, s).pct));
        const all = avg(g.brs.map(rowAvg).filter(x => x !== null)) ?? 0;
        return `<section class="cv-card">
          <div class="cv-head"><img src="img/${g.ic}.webp?v=6" alt="" width="40" height="40" /><div><b>${g.t}</b><small>${g.d} • ${g.brs.length} sınıf • ${subs.length} ders</small></div>
            <div class="cv-ring cv-${cls(all)}" style="--p:${all}"><span>%${all}</span></div></div>
          <div class="table-wrap"><table class="cv-table"><thead><tr><th class="cv-st">Sınıf</th>${subs.map(s => `<th title="${escapeHtml(s)}">${escapeHtml(SUBJECT_SHORT[s] || s)}</th>`).join("")}<th>Ort.</th></tr></thead>
          <tbody>${g.brs.map(b => { const ra = rowAvg(b); return `<tr><td class="cv-st"><b>${escapeHtml(b)}</b><small>${state.students.filter(x => x.branch === b).length} öğr.</small></td>${subs.map(s => cell(b, s)).join("")}<td class="cv-avg cv-${cls(ra ?? 0)}">${ra === null ? "—" : "%" + ra}</td></tr>`; }).join("")}</tbody>
          <tfoot><tr><td class="cv-st">Ortalama</td>${subs.map(s => { const a = colAvg(s); return `<td class="cv-avg cv-${cls(a ?? 0)}">${a === null ? "—" : "%" + a}</td>`; }).join("")}<td class="cv-avg cv-${cls(all)}">%${all}</td></tr></tfoot></table></div>
        </section>`;
      };
      return `<div class="cv-top"><h4>🏫 Okul geneli müfredat ilerlemesi</h4>
          ${groups.length > 1 ? `<div class="bcx-segs">${[["all", "Tümü"], ...groups.map(g => [g.k, g.t])].map(([k, l]) => `<button type="button" class="bcx-seg ${sel === k ? "on" : ""}" onclick="state.curLevel='${k}'; saveState(); renderCurriculumPane()">${l}</button>`).join("")}</div>` : ""}</div>
        <small class="cv-legend"><span class="cv-dot cv-good"></span>%60+ <span class="cv-dot cv-mid"></span>%30–59 <span class="cv-dot cv-bad"></span>%30 altı • Hücreye dokununca o sınıfın konu listesi açılır.</small>
        ${groups.filter(g => sel === "all" || g.k === sel).map(table).join("")}`;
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
      if (topic === "__other") { topic = (await uiPrompt("Konu adı:") || "").trim(); if (!topic) return; }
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
      if (!await uiConfirm("Bu soru havuzdan silinsin mi?")) return;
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
      const lastSess = recent.slice(0, 7).reverse();
      const absTrend = lastSess.map(x => attMarksOf(x.id).filter(m => m.status === "absent" || m.status === "late").length);
      const abs30 = summary.reduce((a, x) => a + (x.st.absent || 0), 0), late30 = summary.reduce((a, x) => a + (x.st.late || 0), 0);
      const attKpi = ferahKpis([
        { ico: "✅", k: 4, label: "Mevcut", value: cnt.present + cnt.late, unit: "/ " + studs.length, extra: ferahDonut(studs.length ? (cnt.present + cnt.late) / studs.length * 100 : 0, cnt.present + cnt.late, "Mevcut oranı") },
        { ico: "🚫", k: 5, label: "30 günde devamsızlık", value: abs30, unit: late30 ? "yok • " + late30 + " geç" : "yok" },
        { ico: "📋", k: 3, label: "Son yoklamalar", value: recent.length, unit: "kayıt", extra: ferahSpark(absTrend, "Son yoklamalarda yok/geç sayısı") }
      ]);
      box.innerHTML = attKpi + `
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
        if (!await uiConfirm("Bu sınıf için aynı gün, aynı ders/etüt adıyla bir yoklama zaten var. Yine de yeni yoklama olarak kaydedilsin mi?")) return;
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
      if (!s || !await uiConfirm(`${formatShortDate(String(s.session_date).slice(0, 10))} • ${attSessionTitle(s)} yoklaması silinsin mi? Bu işlem geri alınamaz.`)) return;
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
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=5" alt="" /> Yazdır / PDF</button>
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
      if (!await uiConfirm(send ? `${label} karnesi ${b.recipients} öğrencinin velisine Telegram / telefon bildirimiyle gönderilecek. Onaylıyor musunuz?` : `${label} karnesi velilere GÖNDERİLMEYECEK. Emin misiniz?`)) return;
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
            <button type="button" class="chip-btn" onclick="loadMonthlyPreview('${escapeHtml(b.month)}')"><img class="si" src="img/si-goster.webp?v=5" alt="" /> Mesajları önizle</button>
            <button type="button" class="primary" onclick="decideMonthly('${escapeHtml(b.month)}', true)"><img class="si" src="img/si-onay.webp?v=5" alt="" /> Onayla ve gönder</button>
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
          <details style="margin-top:8px;"><summary style="cursor:pointer; font-weight:700;"><img class="si" src="img/si-kopyala.webp?v=5" alt="" /> Toplu ekle (Excel'den kopyala-yapıştır)</summary>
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
      if (!p || !await uiConfirm(`${p.name} listeden silinsin mi? Bunu hedefleyen öğrencilerin hedefinden de çıkar.`)) return;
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
        <button type="button" class="chip-btn" onclick="kcAddTopicPop(event)"><img class="si" src="img/si-ekle.webp?v=5" alt="" /> Konu ekle</button>
        <button type="button" class="chip-btn kc-print" onclick="printSection('konu', 'Konu Bazlı Ödev Kontrolü')"><img class="si" src="img/si-yazdir.webp?v=5" alt="" /> Yazdır</button>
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
          <button type="button" onclick="kcGive(${ci})"><img class="si" src="img/si-kopyala.webp?v=5" alt="" /> Bu konudan ödev ver</button>
          <button type="button" onclick="kcAddTopicPop(event, ${ci})"><img class="si" src="img/si-ekle.webp?v=5" alt="" /> Arkasına konu ekle</button>
          ${kcIsExtra(kcState.subject, kcCurGrade(d.students), d.topics[ci]) && canTeachSubject(kcState.subject) ? `<button type="button" class="kc-b-yok" onclick="kcRemoveTopic(${ci})"><img class="si" src="img/si-sil.webp?v=5" alt="" /> Eklenen konuyu kaldır</button>` : ""}
        </div>`;
      kcPop = el; kcPlace(el, ev);
    }
    async function kcColAll(ci) {
      const d = window._kcLast; kcClosePop(); if (!d) return;
      const byHw = {};
      d.rows.forEach(r => r.bRows.forEach(br => { const c = br.cells[ci]; if (c.h && c.canCheck && c.st === "assigned") (byHw[c.h.id] = byHw[c.h.id] || []).push(r.stu.username); }));
      const n = Object.values(byHw).reduce((a, x) => a + x.length, 0);
      if (!n || !await uiConfirm(`"${d.topics[ci]}" konusunda kontrol bekleyen ${n} hücre "Yaptı" olarak işaretlensin mi?`)) return;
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
      el.innerHTML = `<b><img class="si" src="img/si-ekle.webp?v=5" alt="" /> ${escapeHtml(kcState.subject)} • ${escapeHtml(gradeLabel(g))}</b>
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
      if (!x || !await uiConfirm(`"${name}" konusu listeden kaldırılsın mı? (Verilmiş ödevler silinmez.)`)) return;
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
