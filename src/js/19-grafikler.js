    // =========================================================
    // GRAFİKLER
    // =========================================================
    function getVisibleStudents() {
      const q = (state.studentSearchQuery || "").trim().toLowerCase();
      let list = state.students.filter(s => {
        if (state.activeTrackFilter !== "ALL" && inferStudentTrack(s) !== state.activeTrackFilter) return false;
        if (!q) return true;
        return (
          String(s.name || "").toLowerCase().includes(q) ||
          String(s.studentNo || "").toLowerCase().includes(q) ||
          String(s.branch || "").toLowerCase().includes(q) ||
          String(s.mentorUsername || "").toLowerCase().includes(q)
        );
      });

      if (currentUser?.role === "student") {
        const stuTrack = inferStudentTrack(currentUser);
        return state.students.filter(s => inferStudentTrack(s) === stuTrack);
      }

      if (currentUser?.role === "parent") {
        const linked = getLinkedStudentForParent();
        const pTrack = inferStudentTrack(linked);
        return state.students.filter(s => inferStudentTrack(s) === pTrack);
      }

      const branch = document.getElementById("branchFilter")?.value || "ALL";
      const scope = document.getElementById("teacherScopeSelect")?.value || "ALL";
      if (scope === "MENTOR_ONLY" && currentUser?.username) {
        list = list.filter(s => String(s.mentorUsername || "").toLowerCase() === String(currentUser.username).toLowerCase());
      }
      if (branch !== "ALL") list = list.filter(s => s.branch === branch);

      // Rehberlik panosundaki "Hızlı Durum Filtresi"
      const qf = state.guidanceQuickFilter || "ALL";
      if (qf === "MISSING") {
        const todayTr = todayStr(0);
        list = list.filter(s => {
          const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
          return sumCounts(log?.counts) === 0;
        });
      } else if (qf === "RISK") {
        list = list.filter(s => computeStudentRiskProfile(s).score >= 25);
      } else if (qf === "PENDING_TASK") {
        list = list.filter(s => s.actionTask && s.actionTask.trim() && !s.actionCompleted);
      } else if (qf === "HAS_FEEDBACK") {
        list = list.filter(s => (s.studentFeedback && s.studentFeedback.trim()) || (s.parentNoteToTeacher && s.parentNoteToTeacher.trim()));
      }
      return list;
    }

    function getChartDaysCount() {
      const period = document.getElementById("periodSelect")?.value || "week";
      if (period === "week") return 7;
      if (period === "14") return 14;
      if (period === "month") return 30;
      const n = parseInt(document.getElementById("customDaysInput")?.value, 10);
      return Math.min(120, Math.max(1, Number.isNaN(n) ? 10 : n));
    }

    function computeDailySeriesForStudent(student, daysCount) {
      const arr = [];
      for (let i = daysCount - 1; i >= 0; i--) {
        const dStr = todayStr(-i);
        const log = state.logs.find(l => l.studentId === student.id && l.date === dStr);
        const count = log
          ? sumCounts(log.counts)
          : 0;
        arr.push({
          date: dStr,
          label: formatShortDate(dStr),
          weekday: getWeekdayShortTr(dStr),
          isWeekend: isWeekendIsoDate(dStr),
          count,
          bookTitle: log?.bookTitle || "",
          bookPages: Number(log?.bookPages) || 0
        });
      }
      return arr;
    }

    function computeDailySeriesForCohort(studentsList, daysCount) {
      const stuIds = new Set(studentsList.map(s => s.id));
      const arr = [];
      for (let i = daysCount - 1; i >= 0; i--) {
        const dStr = todayStr(-i);
        const dayLogs = state.logs.filter(l => stuIds.has(l.studentId) && l.date === dStr);
        const totalQ = dayLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);
        const avg = studentsList.length ? Number((totalQ / studentsList.length).toFixed(1)) : 0;
        arr.push({
          date: dStr,
          label: formatShortDate(dStr),
          weekday: getWeekdayShortTr(dStr),
          isWeekend: isWeekendIsoDate(dStr),
          count: avg,
          totalQ
        });
      }
      return arr;
    }

    function buildChartRhythmBarHtml(series, contextLabel = "") {
      if (!series || !series.length) return "";
      const n = series.length;
      const sumAll = series.reduce((a, b) => a + b.count, 0);
      const overallAvg = Number((sumAll / n).toFixed(1));

      const recentSlice = series.slice(-Math.min(7, n));
      const prevSlice = series.slice(-Math.min(14, n), -Math.min(7, n));
      const recentAvg = recentSlice.length
        ? Number((recentSlice.reduce((a, b) => a + b.count, 0) / recentSlice.length).toFixed(1))
        : overallAvg;
      const prevAvg = prevSlice.length
        ? Number((prevSlice.reduce((a, b) => a + b.count, 0) / prevSlice.length).toFixed(1))
        : overallAvg;

      const deltaAvg = Number((recentAvg - prevAvg).toFixed(1));
      const deltaBadge = prevSlice.length
        ? (deltaAvg >= 0
          ? `<span class="pill pill-green">▲ ${deltaAvg >= 0 ? "+" + deltaAvg : deltaAvg}</span>`
          : `<span class="pill pill-red">▼ ${deltaAvg}</span>`)
        : `<span class="pill pill-blue">Ort: ${overallAvg}</span>`;

      let bestStreak = 0;
      let curStreak = 0;
      series.forEach(pt => {
        if (pt.count > 0) {
          curStreak++;
          if (curStreak > bestStreak) bestStreak = curStreak;
        } else {
          curStreak = 0;
        }
      });

      const activeCount = series.filter(pt => pt.count > 0).length;

      return `
        <div class="chart-rhythm-bar">
          <div>
            <strong>${escapeHtml(contextLabel || "Tempo Özeti")}:</strong>
            Son ${recentSlice.length} Gün Ort. <strong>${recentAvg}</strong> ${deltaBadge}
          </div>
          <div>
            Aktif Gün: <strong>${activeCount}/${n}</strong> • En Uzun Seri: <strong>${bestStreak} gün</strong> • Dönem Ort.: <strong>${overallAvg}</strong>
          </div>
        </div>
      `;
    }

    function showChartTooltip(event, htmlContent) {
      const tip = document.getElementById("floatingChartTooltip");
      if (!tip) return;
      tip.innerHTML = htmlContent;
      tip.style.display = "block";
      moveChartTooltip(event);
    }

    function moveChartTooltip(event) {
      const tip = document.getElementById("floatingChartTooltip");
      if (!tip || tip.style.display === "none") return;
      const pad = 14;
      const w = tip.offsetWidth || 220;
      const h = tip.offsetHeight || 70;
      let left = event.clientX + pad;
      let top = event.clientY - h - 10;
      if (left + w > window.innerWidth - 10) left = Math.max(10, event.clientX - w - pad);
      if (top < 10) top = Math.min(window.innerHeight - h - 10, event.clientY + pad);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    }

    function hideChartTooltip() {
      const tip = document.getElementById("floatingChartTooltip");
      if (tip) tip.style.display = "none";
    }

    // ----- Dokunmatik ekran: 1. dokunuş ayrıntıyı gösterir, 2. dokunuş o güne geçer -----
    const isTouchScreen = () => window.matchMedia?.("(hover: none)").matches;
    let lastTappedEl = null;

    function showTipForElement(el, html) {
      if (!el || !html) return;
      const r = el.getBoundingClientRect();
      showChartTooltip({ clientX: r.left + r.width / 2, clientY: r.top + 6 }, html);
    }

    function handleChartColumnTap(event, el, dateStr, isParentView = false) {
      if (isTouchScreen() && lastTappedEl !== el) {
        event.stopPropagation();
        document.querySelectorAll(".vcol-item.tapped").forEach(x => x.classList.remove("tapped"));
        el.classList.add("tapped");
        lastTappedEl = el;
        showTipForElement(el, el.dataset.tip + "<br/><em style='opacity:.8'>O günün ders dağılımı için tekrar dokunun</em>");
        return;
      }
      lastTappedEl = null;
      hideChartTooltip();
      handleChartColumnClick(dateStr, isParentView);
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest?.(".vcol-item, .net-pt")) {
        lastTappedEl = null;
        document.querySelectorAll(".vcol-item.tapped").forEach(x => x.classList.remove("tapped"));
        hideChartTooltip();
      }
    });
    window.addEventListener("scroll", () => { if (isTouchScreen()) hideChartTooltip(); }, { passive: true });

    function handleChartColumnClick(dateStr, isParentView = false) {
      if (isParentView) {
        const pInp = document.getElementById("parentBreakdownDate");
        if (pInp) {
          pInp.value = dateStr;
          renderParentDashboard();
        }
        return;
      }
      const bdInp = document.getElementById("breakdownDateInput");
      if (bdInp) {
        bdInp.value = dateStr;
        renderDashboard();
      }
    }

    /**
     * Günlük soru sütun grafiği.
     * Renkler hedefe yakınlığı anlatır (hedef yoksa döneme ortalamasına göre):
     *   ★ %125+ • ✓ hedef • koyu mavi %80+ • açık mavi %50–80 • turuncu %50 altı • çizgili = boş gün
     * opts.compareSeries → öğretmen görünümünde aynı kademenin günlük ortalaması (gri kesikli çizgi)
     */
    function buildVerticalColumnChartHtml(series, goalLineValue = "", isParentView = false, opts = {}) {
      if (!series.length) return "<p>Veri yok.</p>";
      const numericGoal = Number(goalLineValue) || 0;
      const stretchGoal = numericGoal > 0 ? Math.round(numericGoal * 1.25) : 0;
      const compare = Array.isArray(opts.compareSeries) && opts.compareSeries.length === series.length ? opts.compareSeries : null;
      const maxVal = Math.max(10, numericGoal, ...series.map(d => d.count), ...(compare ? compare.map(c => c.count) : []));
      const niceMax = Math.ceil(maxVal / 10) * 10;
      const midVal = Math.round(niceMax / 2);

      const n = series.length;
      const ma7Values = series.map((_, idx) => {
        const start = Math.max(0, idx - 6);
        const slice = series.slice(start, idx + 1);
        const avg = slice.reduce((acc, item) => acc + item.count, 0) / slice.length;
        return Number(avg.toFixed(1));
      });

      const avgOfPeriod = series.reduce((a, b) => a + b.count, 0) / n;
      const avgPct = Math.min(100, Math.round((avgOfPeriod / niceMax) * 100));

      // Sütunlar kart genişliğine yayılır; dar ekranda en az 48px/sütun ile yatay kaydırılır.
      const unitW = 100;
      const minPlotWidth = n * 48;
      const trackHeight = 180;

      const ma7Points = ma7Values.map((val, idx) => {
        const x = (idx + 0.5) * unitW;
        const pct = Math.min(1, Math.max(0, val / niceMax));
        const y = trackHeight - pct * trackHeight;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");

      const comparePoints = compare ? compare.map((c, idx) => {
        const pct = Math.min(1, Math.max(0, c.count / niceMax));
        return `${((idx + 0.5) * unitW).toFixed(1)},${(trackHeight - pct * trackHeight).toFixed(1)}`;
      }).join(" ") : "";

      const goalLineHtml = numericGoal > 0 ? (() => {
        const goalPct = Math.min(100, Math.max(0, (numericGoal / niceMax) * 100));
        const bottomPx = (goalPct / 100) * trackHeight;
        return `
          <div class="vchart-goal-line" style="bottom:${(36 + bottomPx).toFixed(1)}px;">
            <span class="vchart-goal-tag">Hedef: ${numericGoal}</span>
          </div>
        `;
      })() : "";

      const colsHtml = series.map((pt, idx) => {
        const valPct = Math.min(100, Math.round((pt.count / niceMax) * 100));
        const isStretch = stretchGoal > 0 && pt.count >= stretchGoal;
        const isGoalMet = numericGoal > 0 && pt.count >= numericGoal;
        const ref = numericGoal > 0 ? numericGoal : (avgOfPeriod || 1);
        const ratio = pt.count / ref;

        let colorClass = "low";
        if (isStretch) colorClass = "stretch-met";
        else if (isGoalMet) colorClass = "goal-met";
        else if (numericGoal > 0 ? ratio >= 0.8 : ratio >= 1) colorClass = "near";
        else if (ratio >= 0.5) colorClass = "near-low";

        const isZeroGap = pt.count === 0;
        const topBadgeHtml = isStretch
          ? `<span class="vcol-stretch-badge">★${pt.count}</span>`
          : (isGoalMet ? `<span class="vcol-check">✓</span>${pt.count}` : (pt.count > 0 ? pt.count : "–"));
        const ratioLine = numericGoal > 0 ? `<br/>Hedefin %${Math.round(ratio * 100)}'i` : "";
        const compareLine = compare ? `<br/>Kademe ortalaması: ${compare[idx].count}` : "";

        const bookLine = pt.bookPages > 0
          ? `<br/>Kitap: ${escapeHtml(pt.bookTitle || "Kitap")} (${pt.bookPages} sf)`
          : "";
        const totalLine = typeof pt.totalQ === "number"
          ? `<br/>Toplam: ${pt.totalQ} soru`
          : "";
        const safeTooltipHtml = escapeHtml(
          `<strong>${pt.date} (${pt.weekday || ""})</strong><br/>Soru: <strong>${pt.count}</strong> • 7G Ort: ${ma7Values[idx]}${ratioLine}${compareLine}${totalLine}${bookLine}`
        );

        return `
          <div class="vcol-item ${pt.isWeekend ? "weekend-col" : ""}"
               data-tip="${safeTooltipHtml}"
               onclick="handleChartColumnTap(event, this, '${escapeHtml(pt.date)}', ${Boolean(isParentView)})"
               onmouseenter="showChartTooltip(event, this.dataset.tip)"
               onmousemove="moveChartTooltip(event)"
               onmouseleave="if (!isTouchScreen()) hideChartTooltip()">
            <div class="vcol-val-top">${topBadgeHtml}</div>
            <div class="vcol-track ${isZeroGap ? "gap-day" : ""}">
              <div class="vcol-avg" style="height:${avgPct}%;"></div>
              <div class="vcol-val ${colorClass}" style="height:${valPct}%;"></div>
            </div>
            <div class="vcol-date">
              ${escapeHtml(pt.label)}<br/>
              <span class="${pt.isWeekend ? "weekend-tag-text" : ""}">${escapeHtml(pt.weekday || "")}</span>
            </div>
          </div>
        `;
      }).join("");

      return `
        <div class="vchart-outer">
          <div class="vchart-yaxis">
            <span>${niceMax}</span>
            <span>${midVal}</span>
            <span>0</span>
          </div>
          <div class="vchart-scroll">
            <div class="vchart-plot-area" style="width:100%; min-width:${minPlotWidth}px;">
              ${goalLineHtml}
              <svg width="100%" height="${trackHeight}" viewBox="0 0 ${n * unitW} ${trackHeight}" preserveAspectRatio="none"
                   style="position:absolute; top:24px; left:0; pointer-events:none; z-index:3; overflow:visible;">
                ${compare ? `<polyline fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" points="${comparePoints}" />` : ""}
                <polyline fill="none" stroke="#f59e0b" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" points="${ma7Points}" />
              </svg>
              <div class="vchart-cols" style="grid-template-columns:repeat(${n}, minmax(0, 1fr));">${colsHtml}</div>
            </div>
          </div>
        </div>
        <div class="vchart-legend">
          ${numericGoal > 0 ? `
            <span><span class="legend-dot" style="background:#10b981;"></span>★ %125+ süper gün</span>
            <span><span class="legend-dot" style="background:#16a34a;"></span>✓ Hedef tamam</span>
            <span><span class="legend-dot" style="background:#2563eb;"></span>Hedefe yakın (%80+)</span>
            <span><span class="legend-dot" style="background:#93c5fd;"></span>Hedefin %50–80'i</span>
            <span><span class="legend-dot" style="background:#f97316;"></span>Hedefin yarısından az</span>` : `
            <span><span class="legend-dot" style="background:#2563eb;"></span>Ortalama ve üstü</span>
            <span><span class="legend-dot" style="background:#93c5fd;"></span>Ortalamaya yakın</span>
            <span><span class="legend-dot" style="background:#f97316;"></span>Ortalamanın yarısından az</span>`}
          <span><span class="legend-dot legend-gap"></span>Çalışılmayan gün (çizgili)</span>
          <span><span class="legend-line-ma7"></span>7 günlük ortalama</span>
          ${numericGoal > 0 ? `<span><span class="legend-dash"></span>Günlük hedef (${numericGoal})</span>` : ""}
          ${compare ? `<span><span class="legend-dash" style="border-top-color:#94a3b8;"></span>${escapeHtml(opts.compareLabel || "Kademe ortalaması")}</span>` : ""}
        </div>
      `;
    }

    function renderMainChart(studentsList) {
      const daysCount = getChartDaysCount();
      const chartTitleEl = document.getElementById("dailyChartTitle");

      if (currentUser.role === "student") {
        const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
        const series = computeDailySeriesForStudent(freshStu, daysCount);
        const goal = getStudentDailyTarget(freshStu);
        if (chartTitleEl) chartTitleEl.textContent = `Günlük Soru Grafiğin — ${daysCount} gün`;
        document.getElementById("chartContainer").innerHTML =
          buildChartRhythmBarHtml(series, `${freshStu.name} (${inferStudentTrack(freshStu)})`) +
          buildVerticalColumnChartHtml(series, goal, false);
        return;
      }

      syncChartStudentSelector(studentsList);
      const selectedStuId = document.getElementById("chartStudentSelect")?.value;
      const pickedStu = studentsList.find(s => s.id === selectedStuId);

      if (pickedStu) {
        const series = computeDailySeriesForStudent(pickedStu, daysCount);
        const pickedTrack = inferStudentTrack(pickedStu);
        const goal = getStudentDailyTarget(pickedStu);
        const peers = studentsList.filter(s => inferStudentTrack(s) === pickedTrack);
        const compareSeries = peers.length > 1 ? computeDailySeriesForCohort(peers, daysCount) : null;
        if (chartTitleEl) chartTitleEl.textContent = `${pickedStu.name} (${pickedStu.branch}) — ${daysCount} gün`;
        document.getElementById("chartContainer").innerHTML =
          buildChartRhythmBarHtml(series, `${pickedStu.name} (${pickedTrack})`) +
          buildVerticalColumnChartHtml(series, goal, false, { compareSeries, compareLabel: `${pickedTrack} ortalaması (${peers.length} öğrenci)` });
      } else {
        const series = computeDailySeriesForCohort(studentsList, daysCount);
        if (chartTitleEl) chartTitleEl.textContent = `Öğrenci başına ortalama soru — ${daysCount} gün`;
        document.getElementById("chartContainer").innerHTML =
          buildChartRhythmBarHtml(series, `Grup Ortalaması (${studentsList.length} öğrenci)`) +
          buildVerticalColumnChartHtml(series, "", false);
      }
    }

    // =========================================================
    // SIRALAMA & DENEME ANALİZİ
    // =========================================================
    function renderRankingAndBreakdown(studentsList) {
      const dateVal = document.getElementById("breakdownDateInput")?.value || todayStr(-1);
      const dayLogs = state.logs.filter(l => l.date === dateVal);
      const weekLogs = getLogsInRange(6, 0);
      const monthLogs = getLogsInRange(29, 0);

      const hasLgs = studentsList.some(s => inferStudentTrack(s) === "LGS");
      const hasYks = studentsList.some(s => isYksFam(inferStudentTrack(s)));
      const subjectsToShow = (hasLgs && !hasYks)
        ? LGS_SUBJECTS
        : (!hasLgs && hasYks ? YKS_SUBJECTS : ALL_SUBJECTS_COMBINED);

      const hintEl = document.getElementById("rankingHint");
      if (hintEl) {
        hintEl.textContent = currentUser.role === "student"
          ? `Kendi ${dateVal} tarihli ders dağılımın ve kademendeki dilimin. Diğer öğrencilerin adları gizlidir.`
          : `Satıra tıklayarak öğrenci detay grafiğini ve özel koçluk notunu açabilirsiniz • Tarih: ${dateVal}`;
      }

      const rows = studentsList.map(s => {
        const track = inferStudentTrack(s);
        const log = dayLogs.find(l => l.studentId === s.id);
        const counts = log?.counts || {};
        const dayTotal = sumCounts(counts);
        const weekTotal = weekLogs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0);
        const monthTotal = monthLogs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0);
        const streak = computeStudentStreak(s.id);
        const reward = getRewardSymbolsForStudent(s.id);
        return {
          student: s,
          track,
          counts,
          dayTotal,
          weekTotal,
          monthTotal,
          streak,
          bookPages: log?.bookPages || 0,
          rewardSymbols: reward.symbolsHtml
        };
      });

      rows.sort((a, b) => b.weekTotal - a.weekTotal || b.dayTotal - a.dayTotal);
      rows.forEach((r, i) => { r.rank = i + 1; });
      rows.sort((a, b) => String(a.student.name).localeCompare(String(b.student.name), "tr"));

      const isTeacher = currentUser.role === "teacher";
      const hideOthers = currentUser.role === "student";
      const myPct = hideOthers ? myCohortPercentile(state.students.find(s => s.id === currentUser.id) || currentUser, "week") : null;
      if (hideOthers) {
        const mine = rows.filter(r => r.student.id === currentUser.id);
        rows.length = 0; rows.push(...mine);
      }
      const html = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sıra</th>
                <th>Kademe</th>
                <th>Öğrenci</th>
                <th>Şube</th>
                <th>Seri</th>
                ${subjectsToShow.map(sub => `<th>${escapeHtml(SUBJECT_SHORT[sub] || sub)}</th>`).join("")}
                <th>${escapeHtml(formatShortDate(dateVal))} Top.</th>
                <th>Kitap</th>
                <th>Son 7 Gün</th>
                <th>Son 30 Gün</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => {
                const isMe = currentUser.role === "student" && r.student.id === currentUser.id;
                const canClick = isTeacher;
                return `
                  <tr class="${canClick ? "clickable-row" : ""}" ${canClick ? `onclick="openStudentDetailModal('${escapeHtml(r.student.id)}')"` : ""} style="${isMe ? "background:rgba(37,99,235,0.1);" : ""}">
                    <td><strong>${hideOthers ? (myPct && myPct.pct !== null && myPct.n >= 3 ? `İlk %${myPct.pct}` : "–") : r.rank}</strong></td>
                    <td><span class="pill ${isYksFam(r.track) ? "pill-purple" : "pill-blue"}">${escapeHtml(r.track)}</span></td>
                    <td><strong>${escapeHtml(r.student.name)}</strong> ${r.rewardSymbols}</td>
                    <td>${escapeHtml(r.student.branch)}</td>
                    <td>${r.streak > 0 ? `<span class="pill pill-green">${r.streak}g</span>` : "-"}</td>
                    ${subjectsToShow.map(sub => `<td>${r.counts[sub] || 0}</td>`).join("")}
                    <td><strong>${r.dayTotal}</strong></td>
                    <td>${r.bookPages} sf</td>
                    <td><strong>${r.weekTotal}</strong></td>
                    <td><strong>${r.monthTotal}</strong></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById("rankingBox").innerHTML = (hideOthers ? percentileCardHtml(state.students.find(s => s.id === currentUser.id) || currentUser) : "") + html;
    }

    function computeLastNStatsForStudents(studentsList, n) {
      return studentsList.map(s => {
        const track = inferStudentTrack(s);
        const stuExams = state.exams
          .filter(e => e.studentId === s.id || e.username === s.username)
          .sort((a, b) => String(a.date).localeCompare(String(b.date)));

        const lastN = stuExams.slice(-n);
        const avgNet = lastN.length
          ? Number((lastN.reduce((sum, e) => sum + Number(e.net || 0), 0) / lastN.length).toFixed(2))
          : null;
        const avgScore = lastN.length
          ? Number((lastN.reduce((sum, e) => sum + Number(e.score || 0), 0) / lastN.length).toFixed(2))
          : null;

        const latestExam = stuExams[stuExams.length - 1] || null;
        const prevExam = stuExams.length >= 2 ? stuExams[stuExams.length - 2] : null;
        const lastNet = latestExam ? Number(latestExam.net) : null;
        const prevNet = prevExam ? Number(prevExam.net) : null;
        const deltaNet = (lastNet !== null && prevNet !== null)
          ? Number((lastNet - prevNet).toFixed(2))
          : null;

        const subAvgs = {};
        const subLoss = {};
        const subDefs = getExamSubjectsForConfig(track, latestExam?.examType || (isYksFam(track) ? "TYT" : "LGS"), inferStudentFieldType(s));

        subDefs.forEach(sd => {
          const vals = lastN.map(e => e.subjects?.[sd.key]?.net).filter(v => typeof v === "number" && !Number.isNaN(v));
          if (vals.length) {
            const avgS = vals.reduce((a, b) => a + b, 0) / vals.length;
            subAvgs[sd.key] = avgS;
            subLoss[sd.key] = Math.max(0, Number((sd.max - avgS).toFixed(2)));
          } else {
            subAvgs[sd.key] = null;
            subLoss[sd.key] = 0;
          }
        });

        let weakestSubject = null;
        Object.entries(subLoss).forEach(([k, loss]) => {
          if (!weakestSubject || loss > weakestSubject.loss) {
            weakestSubject = { key: k, loss, avg: subAvgs[k] };
          }
        });

        return {
          studentId: s.id,
          studentNo: s.studentNo,
          name: s.name,
          branch: s.branch,
          mentorUsername: s.mentorUsername,
          track,
          examCount: stuExams.length,
          lastExamName: latestExam ? latestExam.name : "",
          lastNet,
          prevNet,
          deltaNet,
          avgNet,
          avgScore,
          lastRank: latestExam?.institutionRank || "-",
          subAvgs,
          subLoss,
          weakestSubject
        };
      });
    }

    function switchExamTab(tabNum) {
      state.activeExamTab = tabNum;
      [1, 2, 3].forEach(idx => {
        document.getElementById(`exTab${idx}Btn`)?.classList.toggle("active", idx === tabNum);
      });
      renderDashboard();
    }

    /** Öğrenci: kendi net grafiği • Öğretmen: grafikte seçili öğrencinin net grafiği + sınıf ortalaması */
    function renderPersonalNetTrend(studentsList) {
      const box = document.getElementById("studentNetTrendBox");
      if (!box) return;
      let stu = null;
      if (currentUser?.role === "student") {
        stu = state.students.find(s => s.id === currentUser.id) || null;
      } else if (currentUser?.role === "teacher") {
        const pickedId = document.getElementById("chartStudentSelect")?.value;
        stu = studentsList.find(s => s.id === pickedId) || null;
      }
      if (!stu) {
        box.classList.add("hidden");
        box.innerHTML = "";
        return;
      }
      const exams = state.exams.filter(e => e.studentId === stu.id || e.username === stu.username);
      const isTeacher = currentUser.role === "teacher";
      box.classList.remove("hidden");
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
          <h4 style="margin:0;"><img class="si" src="img/si-yukselis.webp?v=8" alt="" /> ${escapeHtml(isTeacher ? stu.name : "Net Gelişimim")}${isTeacher ? " — Net Gelişimi" : ""}</h4>
          ${isTeacher ? `<small class="muted">Öğrenciyi "Grafik" kartındaki öğrenci seçiminden değiştirebilirsiniz.</small>` : (Number(stu.targetNet) > 0 ? "" : `<button type="button" class="link-btn" onclick="switchSectionTab('stu_coach')">🎯 Hedef netimi belirle</button>`)}
        </div>
        ${buildNetTrendHtml(stu, exams, { idSuffix: isTeacher ? "Tch" : "Stu", compare: isTeacher })}`;
    }

    function renderExamVisualAnalytics(studentsList, stats, n) {
      const box = document.getElementById("examVisualAnalyticsBox");
      if (!box) return;

      const lossMap = {};
      stats.forEach(st => {
        Object.entries(st.subLoss || {}).forEach(([subKey, lossVal]) => {
          if (!lossMap[subKey]) lossMap[subKey] = { sum: 0, count: 0 };
          lossMap[subKey].sum += lossVal;
          lossMap[subKey].count += 1;
        });
      });

      const rankedLosses = Object.entries(lossMap)
        .map(([sub, obj]) => ({ sub, avgLoss: obj.count ? Number((obj.sum / obj.count).toFixed(2)) : 0 }))
        .sort((a, b) => b.avgLoss - a.avgLoss)
        .slice(0, 6);

      const maxLoss = Math.max(1, ...rankedLosses.map(x => x.avgLoss));
      const lossBarsHtml = rankedLosses.length && rankedLosses[0].avgLoss > 0
        ? rankedLosses.map((item, idx) => {
            const pct = Math.min(100, Math.round((item.avgLoss / maxLoss) * 100));
            const tierClass = idx === 0 ? "tier-1" : (idx === 1 ? "tier-2" : (idx === 2 ? "tier-3" : "tier-4"));
            return `
              <div class="loss-bar-row">
                <div class="loss-bar-label" title="${escapeHtml(item.sub)}">${escapeHtml(SUBJECT_SHORT[item.sub] || item.sub)}</div>
                <div class="loss-bar-track"><div class="loss-bar-fill ${tierClass}" style="width:${pct}%;"></div></div>
                <div class="loss-bar-val">-${item.avgLoss.toFixed(1)} net</div>
              </div>
            `;
          }).join("")
        : `<small style="color:var(--muted);">Seçili grupta henüz net kaybı verisi bulunmuyor.</small>`;

      const deltaItems = stats
        .filter(st => st.deltaNet !== null)
        .sort((a, b) => b.deltaNet - a.deltaNet);
      const maxAbsDelta = Math.max(1, ...deltaItems.map(x => Math.abs(x.deltaNet)));

      const deltaBarsHtml = deltaItems.length
        ? deltaItems.slice(0, 6).map(item => {
            const pct = Math.min(100, Math.round((Math.abs(item.deltaNet) / maxAbsDelta) * 100));
            const isPos = item.deltaNet >= 0;
            return `
              <div class="loss-bar-row">
                <div class="loss-bar-label" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
                <div class="loss-bar-track">
                  <div class="loss-bar-fill" style="width:${pct}%; background:${isPos ? "#16a34a" : "#dc2626"};"></div>
                </div>
                <div class="loss-bar-val" style="color:${isPos ? "#16a34a" : "#dc2626"};">${isPos ? "▲ +" + item.deltaNet.toFixed(2) : "▼ " + item.deltaNet.toFixed(2)}</div>
              </div>
            `;
          }).join("")
        : `<small style="color:var(--muted);">En az 2 denemeye giren öğrenci bulunduğunda ΔNet değişim çubukları görünür.</small>`;

      box.innerHTML = `
        <div class="exam-visual-grid">
          <div class="exam-visual-box">
            <h4 style="margin-bottom:8px; font-size:0.92rem;"><img class="si" src="img/si-dusus.webp?v=8" alt="" /> Son ${n} Deneme Ortalama Net Kaybı (Ders Bazlı)</h4>
            ${lossBarsHtml}
          </div>
          <div class="exam-visual-box">
            <h4 style="margin-bottom:8px; font-size:0.92rem;">📊 Son İki Deneme Arası Net Değişimi (ΔNet)</h4>
            ${deltaBarsHtml}
          </div>
        </div>
      `;
    }

    function renderExamsSection(studentsListAll) {
      const hideOthers = currentUser?.role === "student";
      const studentsList = hideOthers ? studentsListAll.filter(s => s.id === currentUser.id) : studentsListAll;
      const myExamPct = hideOthers ? myCohortPercentile(state.students.find(s => s.id === currentUser.id) || currentUser, "exam") : null;
      const n = Math.max(1, parseInt(document.getElementById("lastNExamsInput")?.value, 10) || 3);
      const activeTab = state.activeExamTab || 1;
      [1, 2, 3].forEach(idx => {
        document.getElementById(`exTab${idx}Btn`)?.classList.toggle("active", idx === activeTab);
      });

      const stats = computeLastNStatsForStudents(studentsList, n);
      renderExamVisualAnalytics(studentsList, stats, n);
      renderPersonalNetTrend(studentsList);
      renderStudentExamReflections();

      const isTeacher = currentUser.role === "teacher";
      const box = document.getElementById("examsBox");
      if (isTeacher && box) {
        const withEx = stats.filter(x => x.avgNet !== null);
        const avg = withEx.length ? withEx.reduce((a, x) => a + x.avgNet, 0) / withEx.length : 0;
        const best = withEx.slice().sort((a, b) => b.avgNet - a.avgNet)[0];
        const up = stats.filter(x => x.deltaNet > 0).length, down = stats.filter(x => x.deltaNet < 0).length;
        const ids = new Set(studentsList.map(s => s.id));
        const recentEx = state.exams.filter(e => ids.has(e.studentId)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const byDate = {}; recentEx.forEach(e => { (byDate[e.date] = byDate[e.date] || []).push(Number(e.net) || 0); });
        const trend = Object.keys(byDate).sort().slice(-8).map(d => byDate[d].reduce((a, b) => a + b, 0) / byDate[d].length);
        ferahMount("examsKpi", box, withEx.length ? ferahKpis([
          { ico: "📝", k: 1, label: `Son ${n} deneme ort.`, value: avg.toLocaleString("tr-TR", { maximumFractionDigits: 1 }), unit: "net", extra: ferahSpark(trend, "Deneme tarihlerine göre ortalama net") },
          { ico: "🏆", k: 2, label: "En yüksek ortalama", value: best ? escapeHtml(String(best.name || best.studentName || "").split(/\s+/)[0] || "—") : "—", unit: best ? best.avgNet.toLocaleString("tr-TR") + " net" : "" },
          { ico: "📈", k: 4, label: "Netini artıran", value: up, unit: "/ " + (up + down) + " öğrenci", extra: ferahDonut(up + down ? up / (up + down) * 100 : 0, up + "↑", "Yükselen oranı") }
        ]) : "");
      }

      if (activeTab === 1) {
        const sortedStats = [...stats].sort((a, b) => (b.avgNet ?? -1) - (a.avgNet ?? -1));
        box.innerHTML = `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sıra</th>
                  <th>Kademe</th>
                  <th>Öğrenci</th>
                  <th>Şube</th>
                  <th>Deneme Sayısı</th>
                  <th>Son Deneme</th>
                  <th>Son Net</th>
                  <th>ΔNet</th>
                  <th>Son ${n} Ort. Net</th>
                  <th>Son ${n} Ort. Puan</th>
                  <th>Son Kurum Sırası</th>
                </tr>
              </thead>
              <tbody>
                ${sortedStats.map((st, idx) => {
                  const deltaBadge = st.deltaNet === null
                    ? "-"
                    : (st.deltaNet >= 0
                      ? `<span class="pill pill-green">▲ +${st.deltaNet.toFixed(2)}</span>`
                      : `<span class="pill pill-red">▼ ${st.deltaNet.toFixed(2)}</span>`);
                  return `
                    <tr class="${isTeacher ? "clickable-row" : ""}" ${isTeacher ? `onclick="openStudentDetailModal('${escapeHtml(st.studentId)}')"` : ""}>
                      <td><strong>${hideOthers ? (myExamPct && myExamPct.pct !== null && myExamPct.n >= 3 ? `İlk %${myExamPct.pct}` : "–") : idx + 1}</strong></td>
                      <td><span class="pill ${isYksFam(st.track) ? "pill-purple" : "pill-blue"}">${escapeHtml(st.track)}</span></td>
                      <td><strong>${escapeHtml(st.name)}</strong></td>
                      <td>${escapeHtml(st.branch)}</td>
                      <td>${st.examCount}</td>
                      <td>${escapeHtml(st.lastExamName || "-")}</td>
                      <td><strong>${st.lastNet !== null ? st.lastNet.toFixed(2) : "-"}</strong></td>
                      <td>${deltaBadge}</td>
                      <td><strong>${st.avgNet !== null ? st.avgNet.toFixed(2) : "-"}</strong></td>
                      <td>${st.avgScore !== null ? st.avgScore.toFixed(2) : "-"}</td>
                      <td>${escapeHtml(st.lastRank)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `;
        return;
      }

      if (activeTab === 2) {
        const keysOf = k => {
          if (/^g[567]$/.test(k) || k === "orta") return ORTA_EXAM_SUBJECTS.map(x => x.key);
          if (k === "g8") return LGS_EXAM_SUBJECTS.map(x => x.key);
          const tyt = TYT_EXAM_SUBJECTS.map(x => x.key);
          const fld = k === "say" ? "SAY" : k === "ea" ? "EA" : k === "soz" ? "SOZ" : "";
          return [...tyt, ...AYT_EXAM_SUBJECTS.filter(x => !fld || x.fields.includes(fld)).map(x => x.key)];
        };
        const thName = key => { const m = String(key).match(/^(TYT|AYT)\s+(.+)$/); return m ? `<span class="ex-th"><b>${m[1]}</b><small>${escapeHtml(m[2])}</small></span>` : `<span class="ex-th"><b>${escapeHtml(key)}</b></span>`; };
        const fmt = v => typeof v === "number" ? v.toFixed(2) : "–";
        const groups = DG_GROUPS.map(g => {
          const rows = stats.filter(st => { const s = state.students.find(x => x.id === st.studentId); return s && dgGroupOf(s) === g.k; });
          if (!rows.length) return null;
          const keys = keysOf(g.k);
          return { g, rows, keys };
        }).filter(Boolean);
        box.innerHTML = groups.length ? groups.map(({ g, rows, keys }) => {
          const withEx = rows.filter(r => r.avgNet !== null);
          const avg = withEx.length ? (withEx.reduce((a, r) => a + r.avgNet, 0) / withEx.length).toFixed(1) : "–";
          return `<div class="ex-card">
            <div class="dg-card-title dg-ct2"><span class="dg-ct-n">${escapeHtml(g.title)}</span><span class="dg-ct-sub">${escapeHtml(g.sub || "")}</span><span class="dg-ct-st"><span>👥 <b>${rows.length}</b> öğrenci</span><span>📝 <b>${withEx.length}</b> deneme giren</span><span>⌀ <b>${avg}</b> net</span></span></div>
            <div class="table-wrap ex-wrap"><table class="ex-table">
              <thead><tr><th>Öğrenci</th><th>Şube</th>${keys.map(k => `<th>${thName(k)}</th>`).join("")}<th class="ex-tot"><span class="ex-th"><b>Genel</b><small>son ${n} deneme</small></span></th></tr></thead>
              <tbody>${rows.map(st => `<tr class="${isTeacher ? "clickable-row" : ""}" ${isTeacher ? `onclick="openStudentDetailModal('${escapeHtml(st.studentId)}')"` : ""}>
                <td class="ex-name"><strong>${escapeHtml(st.name)}</strong></td><td>${escapeHtml(st.branch)}</td>
                ${keys.map(k => `<td>${fmt(st.subAvgs?.[k])}</td>`).join("")}
                <td class="ex-tot"><strong>${fmt(st.avgNet)}</strong></td></tr>`).join("")}</tbody>
            </table></div>
          </div>`;
        }).join("") : emptyStateHtml("📝", "Deneme sonucu yok", "Öğrenciler deneme girdikçe burada sınıf sınıf görünür.");
        return;
      }

      const ids = new Set(studentsList.map(s => s.id));
      const unames = new Set(studentsList.map(s => s.username));
      const allExams = state.exams
        .filter(e => ids.has(e.studentId) || unames.has(e.username))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));

      if (!allExams.length) {
        box.innerHTML = emptyStateHtml("📝", "Henüz deneme kaydı yok", isTeacher ? "Soru & Deneme Girişi sekmesinden ilk denemeyi ekleyebilirsiniz." : "Öğretmenin deneme sonucunu girdiğinde burada görünecek.",
          isTeacher ? `<button type="button" class="link-btn" onclick="switchSectionTab('entry')">+ Deneme ekle</button>` : "");
        return;
      }
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Kademe / Tür</th>
                <th>Öğrenci</th>
                <th>Şube</th>
                <th>Deneme Adı</th>
                <th>D / Y</th>
                <th>Net</th>
                <th>Puan</th>
                <th>Kurum Sırası</th>
                <th>Hata / Not</th>
                ${isTeacher ? "<th>İşlem</th>" : ""}
              </tr>
            </thead>
            <tbody>
              ${allExams.map(ex => {
                const canDel = isTeacher && canTeacherEditStudent(state.students.find(s => s.id === ex.studentId || s.username === ex.username));
                return `
                  <tr>
                    <td>${escapeHtml(ex.date)}</td>
                    <td><span class="pill ${isYksFam(ex.track) ? "pill-purple" : "pill-blue"}">${escapeHtml(ex.examType || ex.track || "LGS")}${ex.fieldType && ex.fieldType !== "LGS" ? " (" + escapeHtml(ex.fieldType) + ")" : ""}</span></td>
                    <td><strong>${escapeHtml(ex.studentName)}</strong></td>
                    <td>${escapeHtml(ex.branch)}</td>
                    <td>${escapeHtml(ex.name)}</td>
                    <td>${ex.correct}D / ${ex.wrong}Y</td>
                    <td><strong>${Number(ex.net).toFixed(2)}</strong></td>
                    <td>${Number(ex.score).toFixed(2)}</td>
                    <td>${escapeHtml(ex.institutionRank || "-")}</td>
                    <td><span class="pill pill-amber">${escapeHtml(ex.errorTag || "Genel")}</span>${ex.topicNote ? `<div style="font-size:0.78rem; color:var(--muted); margin-top:2px;">${escapeHtml(ex.topicNote)}</div>` : ""}</td>
                    ${isTeacher ? `<td>${canDel ? `<button type="button" class="danger" style="padding:4px 9px; min-height:28px;" onclick="deleteExamResult('${escapeHtml(ex.id)}')">Sil</button>` : "-"}</td>` : ""}
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    }
