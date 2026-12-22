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

    function renderParentNetTrend(stu, stuExams) {
      const box = document.getElementById("parentNetTrendBox");
      if (!box) return;
      box.innerHTML = buildNetTrendHtml(stu, stuExams, { idSuffix: "Parent", compare: false });
    }

    /** Öğretmen görevine göre veliye somut destek önerisi */
    function getParentSupportTip(task) {
      const t = String(task || "").toLocaleLowerCase("tr-TR");
      if (t.includes("paragraf")) return "Akşam paragraf çözerken süre tutmasına yardım edebilir, bitince en çok hangi soruda zorlandığını sorabilirsiniz.";
      if (t.includes("yanlış") || t.includes("analiz")) return "Yanlış defterini birlikte açıp bu hafta kaç soruyu yeniden çözdüğünü sorabilirsiniz; suçlamadan, merakla.";
      if (t.includes("deneme")) return "Deneme gününde sessiz bir ortam ve gerçek sınav süresi sağlayın; sonuçtan çok yaptığı analize ilgi gösterin.";
      if (t.includes("kitap") || t.includes("okuma")) return "Akşamları 15 dakikalık ortak okuma saati belirleyebilirsiniz.";
      if (t.includes("%") || t.includes("hedef") || t.includes("gün")) return "Her akşam kısa bir “bugün nasıl geçti?” sohbeti ve küçük bir takdir, düzeni korumasına çok yardımcı olur.";
      return "Çalışma saatlerinde telefonsuz ve sessiz bir ortam sağlamak ve emeğini düzenli takdir etmek en etkili desteklerdir.";
    }

    function renderParentTaskAction(stu) {
      const box = document.getElementById("parentTaskActionBox");
      if (!box) return;
      const w = computeParentWeekInsights(stu);
      const habitCount = (stu.habitDays || []).filter(Boolean).length;
      let taskHtml;
      if (stu.actionTask && stu.actionTask.trim()) {
        const dd = diffDaysFromTodayTr(stu.actionDueDate);
        const dueTxt = dd === null ? "" : (dd > 0 ? `${dd} gün kaldı` : (dd === 0 ? "Kontrol günü bugün" : `Kontrol tarihi ${Math.abs(dd)} gün geçti`));
        taskHtml = `
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
            <small class="muted">Görev • ${escapeHtml(stu.noteAuthor || "Mentör öğretmen")}</small>
            <span class="pill ${stu.actionCompleted ? "pill-green" : "pill-amber"}">${stu.actionCompleted ? "Tamamlandı ✓" : "Devam ediyor"}</span>
          </div>
          <div style="font-size:1.02rem; font-weight:700; margin:6px 0 4px;">${escapeHtml(stu.actionTask)}</div>
          ${stu.actionDueDate ? `<small class="muted">Kontrol tarihi: ${escapeHtml(stu.actionDueDate)}${dueTxt ? " • " + escapeHtml(dueTxt) : ""}</small>` : ""}`;
      } else {
        taskHtml = `<div style="font-weight:700;">Bu hafta tanımlı bir öğretmen görevi yok.</div><small class="muted">Öğretmen görev atadığında burada ilerlemesiyle birlikte görünür.</small>`;
      }
      box.innerHTML = `
        <div class="task-action">
          <div class="task-box">
            ${taskHtml}
            <div style="margin-top:12px; font-size:0.84rem;">
              <div style="display:flex; justify-content:space-between;"><span>Günlük hedefi tutturduğu gün (son 7)</span><strong>${w.metDays}/7</strong></div>
              <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round(w.metDays / 7 * 100)}%;"></div></div>
              <div style="display:flex; justify-content:space-between; margin-top:8px;"><span>Alışkanlık sözünü işaretlediği gün</span><strong>${habitCount}/7</strong></div>
              <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round(habitCount / 7 * 100)}%;"></div></div>
              ${stu.habitContract ? `<small class="muted">Söz: ${escapeHtml(stu.habitContract)}</small>` : ""}
            </div>
          </div>
          <div class="tip-box">
            <strong>💡 Size düşen</strong>
            <p style="margin:6px 0 0; font-size:0.9rem;">${escapeHtml(getParentSupportTip(stu.actionTask))}</p>
          </div>
        </div>`;
    }

    /** Öğrenci: velinin notuna tepki (💙 👍 🙏 💪) */
    function reactToParentNote(emoji) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.parentNoteReaction = emoji;
      stu.parentNoteReactionAt = nowTrTimestamp();
      stu.parentNoteReadAt = stu.parentNoteReadAt || nowTrTimestamp();
      saveState();
      upsertCoachingToCloud(stu, ["parentReaction"]);
      loadStudentTodayForm();
      showNotice(`Tepkin (${emoji}) velinize iletildi.`);
    }

    // =========================================================
    // ÖĞRENCİ: KOÇLUK NOTU PENCERESİ
    // =========================================================
    function openStudentLoginNoteModal(stu) {
      document.getElementById("loginNoteMeta").textContent =
        `Gönderen: ${stu.noteAuthor || "Öğretmen"} • Tarih: ${stu.noteUpdatedAt || todayStr(0)}`;
      document.getElementById("loginNoteBody").textContent = stu.specialNote || "Öğretmeniniz size haftalık bir koçluk hedefi tanımladı.";
      const actBox = document.getElementById("loginActionBox");
      if (stu.actionTask && stu.actionTask.trim()) {
        actBox.classList.remove("hidden");
        const statusTxt = stu.actionCompleted ? ` [Tamamlandı${stu.actionCompletedAt ? " • " + stu.actionCompletedAt : ""}]` : " [Devam Ediyor]";
        actBox.innerHTML = `<strong>🎯 Haftalık Koçluk Adımı${escapeHtml(statusTxt)}:</strong> ${escapeHtml(stu.actionTask)}${stu.actionDueDate ? ` (Hedef Tarih: ${escapeHtml(stu.actionDueDate)})` : ""}`;
      } else {
        actBox.classList.add("hidden");
      }
      const fbInp = document.getElementById("modalStudentFeedbackInput");
      if (fbInp) fbInp.value = stu.studentFeedback || "";
      document.getElementById("studentLoginNoteModal").classList.remove("hidden");
    }

    async function markStudentActionCompleted(closeAfter = false, inlineFeedback = null) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const modalFb = document.getElementById("modalStudentFeedbackInput")?.value.trim();
      const resolvedFb = inlineFeedback !== null ? inlineFeedback : modalFb;
      if (resolvedFb) stu.studentFeedback = resolvedFb;
      stu.noteReadAt = stu.noteReadAt || nowTrTimestamp();
      stu.actionCompleted = true;
      stu.actionCompletedAt = nowTrTimestamp();
      saveState();
      await upsertCoachingToCloud(stu, ["studentAction"]);
      loadStudentTodayForm();
      showNotice("Haftalık koçluk adımı 'Tamamlandı' olarak işaretlendi ve öğretmeninize iletildi.");
      if (closeAfter) closeStudentLoginNoteModal(false);
    }

    async function sendInlineStudentFeedback() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const fb = (document.getElementById("inlineStudentFeedbackInput")?.value || "").trim();
      if (!fb) return alert("Lütfen öğretmeninize iletilecek kısa notu yazın.");
      stu.studentFeedback = fb;
      stu.noteReadAt = stu.noteReadAt || nowTrTimestamp();
      saveState();
      await upsertCoachingToCloud(stu, ["studentAction"]);
      loadStudentTodayForm();
      showNotice("Kısa geri bildiriminiz öğretmeninize kaydedildi.");
    }

    function closeStudentLoginNoteModal(markRead = true) {
      if (markRead && currentUser?.role === "student") {
        const stu = state.students.find(s => s.id === currentUser.id);
        if (stu) {
          const modalFb = document.getElementById("modalStudentFeedbackInput")?.value.trim();
          if (modalFb) stu.studentFeedback = modalFb;
          stu.noteReadAt = nowTrTimestamp();
          saveState();
          upsertCoachingToCloud(stu, ["studentAction"]);
          loadStudentTodayForm();
        }
      }
      document.getElementById("studentLoginNoteModal").classList.add("hidden");
      if (currentUser?.role === "student") {
        checkAndShowTop3Modal(currentUser.id);
      }
    }

    // =========================================================
    // İSTATİSTİK, SERİ, ROZET & ODAK SAYACI
    // =========================================================
    function getLogsInRange(daysAgoStart, daysAgoEnd = 0) {
      const start = todayStr(-daysAgoStart);
      const end = todayStr(-daysAgoEnd);
      return state.logs.filter(l => l.date >= start && l.date <= end);
    }

    function computeStudentStreak(studentId) {
      let streak = 0;
      for (let offset = 0; offset <= 180; offset++) {
        const dStr = todayStr(-offset);
        const log = state.logs.find(l => l.studentId === studentId && l.date === dStr);
        const total = log ? sumCounts(log.counts) : 0;
        if (total > 0) {
          streak++;
        } else if (offset === 0) {
          continue;
        } else {
          break;
        }
      }
      return streak;
    }

    function getPersonalBadgesForStudent(stu) {
      if (!stu) return [];
      const badges = [];
      const streak = computeStudentStreak(stu.id);
      if (streak >= 3) badges.push(`🔥 ${streak} Günlük Seri`);
      const completedRepeats = (stu.mistakeReviews || []).filter(m => m.d1 || m.d7 || m.d21).length;
      if (completedRepeats >= 1) badges.push(`🔁 Tekrar Sadakati (${completedRepeats})`);
      const totalPages = state.logs
        .filter(l => l.studentId === stu.id || l.username === stu.username)
        .reduce((sum, l) => sum + (Number(l.bookPages) || 0), 0);
      if (totalPages >= 50) badges.push(`📚 Okuma Dostu (${totalPages} sf)`);
      const habitDoneCount = (stu.habitDays || []).filter(Boolean).length;
      if (habitDoneCount >= 3) badges.push(`✅ Haftalık Söz (${habitDoneCount}/7 Gün)`);
      return badges;
    }

    function renderPersonalMilestonesStrip() {
      const strip = document.getElementById("personalMilestonesStrip");
      if (!strip) return;
      const targetStu = currentUser?.role === "student"
        ? (state.students.find(s => s.id === currentUser.id) || currentUser)
        : (currentUser?.role === "parent" ? getLinkedStudentForParent() : null);

      if (!targetStu) {
        strip.innerHTML = "";
        return;
      }
      const badges = getPersonalBadgesForStudent(targetStu);
      strip.innerHTML = badges.map(b => `<span class="personal-badge-pill">${escapeHtml(b)}</span>`).join("");
    }

    function renderFocusClockBadge() {
      const badge = document.getElementById("focusTimerClockBadge");
      if (!badge) return;
      const mins = String(Math.floor(focusRemainingSeconds / 60)).padStart(2, "0");
      const secs = String(focusRemainingSeconds % 60).padStart(2, "0");
      badge.textContent = `⏱️ Odak: ${mins}:${secs}`;
    }

    function toggleFocusTimerPanel() {
      document.getElementById("focusTimerPanel")?.classList.toggle("hidden");
      renderFocusClockBadge();
    }

    function setFocusPresetMinutes(mins, btnEl) {
      pauseFocusCountdown();
      focusPresetMinutes = mins;
      focusRemainingSeconds = mins * 60;
      document.querySelectorAll("#focusTimerPanel .chip-btn").forEach(b => b.classList.remove("active"));
      if (btnEl) btnEl.classList.add("active");
      renderFocusClockBadge();
    }

    function startFocusCountdown() {
      if (focusTimerInterval) return;
      focusTimerInterval = setInterval(() => {
        if (focusRemainingSeconds > 0) {
          focusRemainingSeconds--;
          renderFocusClockBadge();
        } else {
          completeFocusCountdown(true);
        }
      }, 1000);
    }

    function pauseFocusCountdown() {
      if (focusTimerInterval) {
        clearInterval(focusTimerInterval);
        focusTimerInterval = null;
      }
    }

    function completeFocusCountdown(showMsg = true) {
      pauseFocusCountdown();
      if (currentUser?.role === "student") {
        const stu = state.students.find(s => s.id === currentUser.id);
        if (stu) {
          stu.focusMinutesToday = getFocusMinutesToday(stu) + focusPresetMinutes;
          stu.focusDate = todayStr(0);
          saveState();
          upsertCoachingToCloud(stu, ["studentGrowth"]);
          updateStudentStats();
          if (showMsg) showNotice(`${focusPresetMinutes} dakikalık odak seansı kaydedildi (Bugün toplam: ${stu.focusMinutesToday} dk).`);
        }
      }
      focusRemainingSeconds = focusPresetMinutes * 60;
      renderFocusClockBadge();
    }

    function computeStudentPeriodRankings(studentId) {
      const targetStu = state.students.find(s => s.id === studentId);
      const stuTrack = inferStudentTrack(targetStu);
      const cohort = state.students.filter(s => inferStudentTrack(s) === stuTrack);

      const periods = [
        { key: "yesterday", label: "Dün", logs: getLogsInRange(1, 1) },
        { key: "week", label: "Son 1 Hafta", logs: getLogsInRange(6, 0) },
        { key: "month", label: "Son 1 Ay", logs: getLogsInRange(29, 0) }
      ];
      const out = {};
      periods.forEach(p => {
        const totals = cohort.map(s => ({
          id: s.id,
          total: p.logs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0)
        })).sort((a, b) => b.total - a.total);
        const rank = totals.findIndex(x => x.id === studentId) + 1;
        out[p.key] = { rank: rank || cohort.length, totalStudents: cohort.length, label: p.label, track: stuTrack };
      });
      return out;
    }

    function getRewardSymbolsForStudent(studentId) {
      const stu = state.students.find(s => s.id === studentId);
      const track = inferStudentTrack(stu);
      const cohort = state.students.filter(s => inferStudentTrack(s) === track);
      const weekLogs = getLogsInRange(6, 0);
      const allTotals = cohort.map(s => ({
        id: s.id,
        total: weekLogs.filter(l => l.studentId === s.id).reduce((sum, l) => sum + sumCounts(l.counts), 0)
      })).sort((a, b) => b.total - a.total);

      const rankIndex = allTotals.findIndex(x => x.id === studentId);
      const isTop10 = rankIndex >= 0 && rankIndex < 10 && (allTotals[rankIndex]?.total || 0) > 0;

      const avgTotal = allTotals.length ? allTotals.reduce((a, b) => a + b.total, 0) / allTotals.length : 0;
      const myTotal = allTotals[rankIndex]?.total || 0;
      const weeklyTarget = getStudentDailyTarget(stu) * 7;
      const isAboveAvgAndTarget = myTotal > avgTotal && myTotal >= weeklyTarget;

      let symbols = "";
      if (isTop10) symbols += '<span class="reward-symbol" title="İlk 10">🫰</span>';
      if (isAboveAvgAndTarget) symbols += '<span class="reward-symbol" title="Ortalama ve Hedef Üstü">👏🌟</span>';
      return { symbolsHtml: symbols, isTop10, isAboveAvgAndTarget, rankNum: rankIndex + 1 };
    }

    function checkAndShowTop3Modal(studentId) {
      const ranks = computeStudentPeriodRankings(studentId);
      const topEntries = Object.values(ranks).filter(r => r.rank >= 1 && r.rank <= 3);
      if (!topEntries.length) return;
      document.getElementById("top3Title").textContent = "🏆 Tebrikler! İlk 3'tesiniz";
      document.getElementById("top3Ranks").textContent =
        topEntries.map(t => `${t.label} (${t.track}): ${t.rank}. sıra (${t.totalStudents} öğrenci arasında)`).join(" • ");
      document.getElementById("top3Modal").classList.remove("hidden");
    }

    function closeTop3Modal() {
      document.getElementById("top3Modal").classList.add("hidden");
    }

    // =========================================================
    // GİRİŞ SONRASI KURULUM
    // =========================================================
    function renderRoleCapabilities() {
      const stuBox = document.getElementById("studentCapabilitiesBox");
      if (stuBox) {
        const trackLabel = inferStudentTrack(currentUser);
        const fieldLabel = trackLabel === "YKS" ? ` (${inferStudentFieldType(currentUser)})` : "";
        stuBox.innerHTML =
          `<strong>${escapeHtml(trackLabel)}${escapeHtml(fieldLabel)} Öğrenci Yetkileri:</strong> Türkiye saati ile yalnızca mevcut gün (${escapeHtml(todayStr(0))}) için doğrudan sayı girişi yapabilir, hızlı ekleme butonlarını kullanabilir veya dünkü dağılımı şablon alarak giriş yapabilir, odak sayacını kullanabilir ve <strong>Hedef, Tekrar &amp; Check-in</strong> sekmesinden yanlış tekrar döngünüzü yönetebilirsiniz.`;
      }

      const tchBox = document.getElementById("teacherCapabilitiesBox");
      if (tchBox) {
        tchBox.innerHTML = currentUser?.superAdmin
          ? `<strong>Süper Admin Yetkileri:</strong> LGS ve YKS sınav tarihlerini ayarlayabilir, kademeleri birlikte veya ayrı filtreleyerek yönetebilir, tekli veya toplu öğrenci ekleyebilir/silebilir, şifre sıfırlayabilir ve rehberlik/risk panosunu kullanabilirsiniz.`
          : `<strong>Öğretmen Yetkileri:</strong> LGS ve YKS öğrencilerinizin erken uyarılarını izleyebilir, kendi mentör öğrencilerinizde soru/deneme düzenleyebilir ve öğrenciye tıklayarak koçluk aksiyonu ve görüşme notu atayabilirsiniz.`;
      }

      const entryBox = document.getElementById("teacherEntryCapabilitiesBox");
      if (entryBox) {
        entryBox.innerHTML =
          `<strong>Kayıt &amp; Deneme Girişi:</strong> Seçtiğiniz öğrencinin kademesine (LGS veya YKS — TYT/AYT ve SAY/EA/SÖZ alanına) göre ders ve net hesaplama otomatik ayarlanır.`;
      }
    }

    async function afterLogin(alreadySynced = false) {
      applyAdminModeFlag();
      rememberLogin();
      renderNetStatus();
      if (authState.active && supaClient) setupRealtimeSubscription();
      document.getElementById("loginSection").classList.add("hidden");
      document.getElementById("appSection").classList.remove("hidden");
      const badge = document.getElementById("userBadge");
      badge.classList.remove("hidden");

      if (currentUser.role === "parent") {
        const linkedStu = getLinkedStudentForParent();
        badge.innerHTML = `Veli • ${escapeHtml(linkedStu?.name || currentUser.name)} (No: ${escapeHtml(linkedStu?.studentNo || currentUser.linkedStudentNo || "-")})`;
        document.getElementById("welcomeTitle").textContent = `Veli İzleme Paneli — ${linkedStu?.name || currentUser.name}`;
        document.getElementById("welcomeSub").textContent =
          `Öğrenci No: ${linkedStu?.studentNo || currentUser.linkedStudentNo || "-"} • Şube: ${linkedStu?.branch || "-"} • ${gradeLabel(studentGrade(linkedStu))} • ${trackShort(inferStudentTrack(linkedStu))} • Bugün (TSİ): ${todayStr(0)}`;
      } else {
        const rewardInfo = currentUser.role === "student" ? getRewardSymbolsForStudent(currentUser.id) : { symbolsHtml: "" };
        const trackTag = currentUser.role === "student"
          ? ` • ${trackShort(inferStudentTrack(currentUser))}${inferStudentTrack(currentUser) === "YKS" ? "/" + inferStudentFieldType(currentUser) : ""}`
          : "";
        const roleLabel = currentUser.role === "student"
          ? `Öğrenci${trackTag}`
          : (currentUser.superAdmin ? "Süper Admin" : (currentUser._realSA ? "Öğretmen görünümü" : "Öğretmen"));
        badge.innerHTML = `${escapeHtml(currentUser.name)} (${escapeHtml(roleLabel)}) ${rewardInfo.symbolsHtml}`;

        document.getElementById("welcomeTitle").innerHTML = `${greetWord()}, ${escapeHtml(String(currentUser.name || "").split(" ")[0])}${currentUser.role === "teacher" ? " Hoca" : ""} ${rewardInfo.symbolsHtml} <small class="welcome-date">${escapeHtml(formatTurkishLongDate(todayStr(0)))}</small>`;
        document.getElementById("welcomeSub").textContent = currentUser.role === "student"
          ? `${gradeLabel(studentGrade(currentUser))} • ${trackShort(inferStudentTrack(currentUser))}${inferStudentTrack(currentUser) === "YKS" ? " • Alan: " + inferStudentFieldType(currentUser) : ""} • No: ${currentUser.studentNo || "-"} • Şube: ${currentUser.branch} • Bugün (TSİ): ${todayStr(0)}`
          : `${roleLabel} Paneli • 5–12. sınıf rehberlik, mentör takibi ve deneme analizi (öncelik LGS & YKS)`;
      }

      renderPersonalMilestonesStrip();
      renderStudentExamCountdownBanner();

      const isTeacher = currentUser.role === "teacher";
      const isSuperAdmin = isTeacher && !!currentUser.superAdmin;
      document.getElementById("chartStudentPickerWrap")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("analyticsTrackWrap")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("analyticsSearchInput")?.classList.toggle("hidden", !isTeacher);
      document.getElementById("superAdminSettingsTab").classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("superAdminBackupsPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("branchTeacherPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("systemStatusPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("sysSetupHeader")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("notifyDevicesPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("teacherTelegramAutoCard")?.classList.toggle("hidden", !isSuperAdmin);
      setTimeout(updateSettingsDividers, 0);
      setTimeout(renderSetupChecklist, 0);
      document.getElementById("schoolDashPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("monthlyApprovalPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("targetProgramPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("teacherActivityPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("termPanel")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("hwCutoffPanel")?.classList.toggle("hidden", !isSuperAdmin);
      if (isSuperAdmin) setTimeout(renderHwCutoffAdmin, 0);
      if (currentUser.role === "student") { clearInterval(window._logCutT); window._logCutT = setInterval(() => { try { renderLogCutInfo(); } catch (_) {} }, 60000); }
      document.getElementById("linkStatusPanel")?.classList.toggle("hidden", !isTeacher);
      ["examDatesPanel", "studentAddPanel", "studentImportPanel", "studentListPanel"].forEach(id => document.getElementById(id)?.classList.toggle("hidden", !isSuperAdmin));
      document.getElementById("srReportBtn")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("sieOpenBtn")?.classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("superAdminControls").classList.toggle("hidden", !isSuperAdmin);
      document.getElementById("passwordRequestsPanel")?.classList.toggle("hidden", !(isSuperAdmin && authState.active));
      passwordRequests = [];
      renderPasswordRequests();

      applyActiveSectionTabs();

      const bdInp = document.getElementById("breakdownDateInput");
      if (bdInp && !bdInp.value) bdInp.value = todayStr(-1);
      const pBdInp = document.getElementById("parentBreakdownDate");
      if (pBdInp && !pBdInp.value) pBdInp.value = todayStr(-1);

      renderRoleCapabilities();

      if (currentUser.role === "student") {
        loadStudentTodayForm();
        loadStudentCoachTab();
      } else if (currentUser.role === "teacher") {
        {
          const lgsInp = document.getElementById("cfgLgsExamDate");
          const yksInp = document.getElementById("cfgYksExamDate");
          if (lgsInp) lgsInp.value = state.examDates?.LGS || "";
          if (yksInp) yksInp.value = state.examDates?.YKS || "";
          renderExamDatesStatus();
          renderNextExamEditor();
        }
        if (isSuperAdmin) {
          document.getElementById("cfgSupaUrl").value = state.supabase?.url || DEFAULT_SUPABASE_URL;
          document.getElementById("cfgSupaKey").value = state.supabase?.anonKey || DEFAULT_SUPABASE_KEY;
          document.getElementById("cfgChatId").value = state.telegram?.teacherChatId || "";
          renderCoachingSyncStatus();
          renderSecurityStatus();
          renderBackups();
          renderBranchTeacherAdmin();
          renderTermPanel();
        }
        document.getElementById("cfgDailyTarget").value = state.dailyTarget || 80;
        document.getElementById("cfgYksDailyTarget").value = state.yksDailyTarget || 150;
        if (document.getElementById("cfgOrtaDailyTarget")) document.getElementById("cfgOrtaDailyTarget").value = state.ortaDailyTarget || 50;
        if (document.getElementById("cfgLiseDailyTarget")) document.getElementById("cfgLiseDailyTarget").value = state.liseDailyTarget || 100;
        fillGoalInputs();
        toggleNewStudentFieldSelector();
        setGuidanceQuickFilter(state.guidanceQuickFilter || "ALL");
        syncTrackFilter(state.activeTrackFilter || "ALL");
        populateTeacherSelectors();
        loadTeacherDateEditor();
        onExamStudentChange();
        renderTelegramHistoryBox();
      }

      if (supaClient && !alreadySynced) await syncFromSupabase(false);
      else renderDashboard();
      tgState.pendingLink = {};
      await refreshPushState().catch(() => {});
      await loadGoalSettings();
      renderDashboard();
      await loadTelegramState();
      await loadConsents();
      await loadCommFromCloud();
      renderCommAll();
      await loadPhase4FromCloud();
      renderPhase4Student();
      await loadAttendanceFromCloud();
      renderAttendanceViews();
      await loadTargetsFromCloud();
      renderTargetBoxes();
      if (isSuperAdmin) renderTargetProgramAdmin();
      if (isTeacher && state.activeTeacherTab === "att") renderAttendance();
      checkKarneLink();
      if (isSuperAdmin) loadMonthlyBatches().catch(e => console.error("karne onay", e));
      if (isTeacher) renderLinkStatusPanel();
      if (isSuperAdmin) renderSystemStatus();
      if (!isTeacher) setTimeout(() => maybeAskConsent(), 300);
      if (isSuperAdmin && authState.active) {
        await loadPasswordRequests();
        const n = passwordRequests.filter(r => r.status === "pending").length;
        if (n) showNotice(`${n} bekleyen şifre talebi var. Rehberlik panosundan veya Kullanıcı & Ayarlar sekmesinden yanıtlayabilirsiniz.`);
      }
    }

    function updateDailyTarget() {
      const val = parseInt(document.getElementById("cfgDailyTarget").value, 10);
      const yksVal = parseInt(document.getElementById("cfgYksDailyTarget")?.value, 10);
      state.dailyTarget = Number.isNaN(val) || val < 1 ? 80 : val;
      state.yksDailyTarget = Number.isNaN(yksVal) || yksVal < 1 ? 150 : yksVal;
      const ortaVal = parseInt(document.getElementById("cfgOrtaDailyTarget")?.value, 10);
      const liseVal = parseInt(document.getElementById("cfgLiseDailyTarget")?.value, 10);
      state.ortaDailyTarget = Number.isNaN(ortaVal) || ortaVal < 1 ? 50 : ortaVal;
      state.liseDailyTarget = Number.isNaN(liseVal) || liseVal < 1 ? 100 : liseVal;
      saveState();
      saveGoalSettings();
      renderDashboard();
    }
    async function saveGoalSettings() {
      if (!usingCloudData()) { showNotice("✅ Günlük hedefler kaydedildi."); return; }
      if (!currentUser?.superAdmin) { showNotice("Genel hedefleri yalnızca Süper Admin değiştirebilir."); return loadGoalSettings().then(renderDashboard); }
      const { error } = await supaClient.rpc("set_goal_settings", { p_lgs: state.dailyTarget, p_yks: state.yksDailyTarget, p_orta: state.ortaDailyTarget, p_lise: state.liseDailyTarget });
      if (error) { alert("Hedefler kaydedilemedi: " + error.message); return loadGoalSettings().then(renderDashboard); }
      showNotice(`✅ Günlük hedefler kaydedildi: LGS ${state.dailyTarget} • YKS ${state.yksDailyTarget} • Ortaokul ${state.ortaDailyTarget} • Lise ${state.liseDailyTarget}. Tüm öğrenci ve veli ekranlarında ve Telegram hatırlatmalarında geçerli.`);
    }

    // =========================================================
    // ÖĞRENCİ: GÜNLÜK GİRİŞ, HEDEF & TEKRAR
    // =========================================================
    function enforceStudentTodayLock() {
      const todayTr = logActiveDate();
      try { renderLogCutInfo(); } catch (_) {}
      const dateInp = document.getElementById("stuLogDate");
      if (dateInp) {
        dateInp.value = todayTr;
        dateInp.min = todayTr;
        dateInp.max = todayTr;
        dateInp.readOnly = true;
      }
      return todayTr;
    }

    function copyYesterdayDistributionToToday() {
      if (!currentUser || currentUser.role !== "student") return;
      const yesterdayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(-1));
      if (!yesterdayLog) {
        return alert("Dün tarihine ait kayıtlı bir soru dağılımı bulunamadı.");
      }
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        const sub = inp.dataset.sub;
        inp.value = yesterdayLog.counts?.[sub] ?? 0;
      });
      if (yesterdayLog.bookTitle && !document.getElementById("bookTitle").value.trim()) {
        document.getElementById("bookTitle").value = yesterdayLog.bookTitle;
      }
      updateStudentStats();
      showNotice("Dünkü soru dağılımınız bugünkü kutulara yüklendi. Kaydetmek için 'Bugünün Kaydını Kaydet' butonuna basın.");
    }

    function quickIncrementSubject(delta) {
      const subName = document.getElementById("quickAddSubjectSelect")?.value;
      if (!subName) return;
      const inp = document.querySelector(`#subjectInputs input[data-sub="${CSS.escape(subName)}"]`);
      if (!inp) return;
      const cur = Math.max(0, parseInt(inp.value, 10) || 0);
      inp.value = Math.min(500, cur + delta);
      updateStudentStats();
    }

    function clearDraftSubjectInputs() {
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        inp.value = 0;
      });
      updateStudentStats();
    }

    function renderStudentTodayFocusStrip(freshStu, draftTotal) {
      const strip = document.getElementById("studentTodayFocusStrip");
      if (!strip || !freshStu) return;
      const track = inferStudentTrack(freshStu);
      const goal = getStudentDailyTarget(freshStu);
      const remaining = Math.max(0, goal - draftTotal);
      const stat = computeLastNStatsForStudents([freshStu], 3)[0];
      const weakLabel = stat.weakestSubject ? `${stat.weakestSubject.key} (-${stat.weakestSubject.loss.toFixed(1)} net)` : "Henüz deneme kaydı yok";
      const taskText = freshStu.actionTask
        ? `${freshStu.actionTask}${freshStu.actionCompleted ? " (Tamamlandı ✅)" : " (Bekliyor)"}`
        : "Haftalık koçluk adımı yok";

      strip.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <strong style="color:var(--primary); font-size:0.95rem;">⚡ Bugün Ne Yapmalıyım? (Tek Bakışta Planım)</strong>
          <span class="pill ${remaining === 0 ? "pill-green" : "pill-blue"}">${remaining === 0 ? "Günlük Hedef Tamamlandı 🎉" : `Hedefe Kalan: ${remaining} Soru`}</span>
        </div>
        <div style="font-size:0.86rem; color:var(--text);">
          <div>• <strong>Haftalık Koçluk Adımı:</strong> ${escapeHtml(taskText)}</div>
          <div>• <strong>Deneme Öncelikli Odak Dersi:</strong> ${escapeHtml(weakLabel)}</div>
          ${(() => { const t = todayStr(0); const hw = (typeof myHomeworks === "function" ? myHomeworks(freshStu) : []).filter(h => !hwDone(h, freshStu.username) && !hwStatusRow(h, freshStu.username)?.teacher_status && (!h.due_date || h.due_date >= todayStr(-3))).sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"))); if (!hw.length) return `<div>• <strong>Ödev:</strong> Bekleyen ödevin yok 👏</div>`; const h = hw[0]; const late = h.due_date && h.due_date < t; return `<div>• <strong>Sıradaki Ödevin:</strong> ${escapeHtml(h.subject)} • ${escapeHtml(h.title || h.unit || "")}${h.due_date ? ` <span class="pill ${late ? "pill-red" : (h.due_date === t ? "pill-amber" : "pill-blue")}">${late ? "gecikti" : (h.due_date === t ? "bugün" : "son gün " + ddmm(h.due_date))}</span>` : ""}${hw.length > 1 ? ` <small class="muted">(+${hw.length - 1} ödev daha)</small>` : ""} <button type="button" class="link-btn" onclick="switchSectionTab('stu_homework')">Aç →</button></div>`; })()}
          ${(() => { const its = todayPlanItems(freshStu); if (!its.length) return ""; const ok = its.filter(it => planItemDone(freshStu, it)).length; return `<div>• <strong>Bugünkü Planım (${ok}/${its.length}):</strong> ${its.map(it => `${escapeHtml(it.subject)}${it.topic ? " – " + escapeHtml(it.topic) : ""}${Number(it.target) ? " " + Number(it.target) + " soru" : ""}${planItemDone(freshStu, it) ? " ✅" : ""}`).join(" • ")}</div>`; })()}
          ${(() => { const n = computeDueReviews(freshStu).length; return n ? `<div>• <strong>Yanlış Tekrarı:</strong> Bugün ${n} soru tekrarını bekliyor <button type="button" class="link-btn" onclick="switchSectionTab('stu_coach')">Aç →</button></div>` : ""; })()}
          ${freshStu.habitContract ? `<div>• <strong>Haftalık Kişisel Sözüm:</strong> ${escapeHtml(freshStu.habitContract)} (${(freshStu.habitDays || []).filter(Boolean).length}/7 gün)</div>` : ""}
        </div>
      `;
    }

    function loadStudentTodayForm() {
      if (!currentUser || currentUser.role !== "student") return;
      renderStudentExamCountdownBanner();
      renderStudentAssignments();
      renderStudentHelp();
      renderStudentHomework();
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      const track = inferStudentTrack(freshStu);
      const subjectList = getDailySubjectsForTrack(track);

      const quickSel = document.getElementById("quickAddSubjectSelect");
      if (quickSel) {
        const prevSub = quickSel.value;
        quickSel.innerHTML = subjectList.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
        if (subjectList.includes(prevSub)) quickSel.value = prevSub;
      }

      const pNoteBanner = document.getElementById("studentParentNoteBanner");
      if (pNoteBanner) {
        if (freshStu.parentNoteToStudent && freshStu.parentNoteToStudent.trim()) {
          pNoteBanner.classList.remove("hidden");
          if (!freshStu.parentNoteReadAt && state.students.includes(freshStu)) {
            freshStu.parentNoteReadAt = nowTrTimestamp();
            saveState();
            upsertCoachingToCloud(freshStu, ["parentReaction"]);
          }
          const reacted = freshStu.parentNoteReaction || "";
          pNoteBanner.innerHTML = `<strong>💙 Velinden Not (${escapeHtml(freshStu.parentNoteToStudentAt || "")}):</strong> ${escapeHtml(freshStu.parentNoteToStudent)}
            <div class="reaction-row">
              <small class="muted">Velime tepki gönder:</small>
              ${["💙", "👍", "🙏", "💪"].map(e => `<button type="button" class="chip-btn reaction-btn ${reacted === e ? "active" : ""}" onclick="reactToParentNote('${e}')" aria-label="Tepki ${e}">${e}</button>`).join("")}
              ${reacted ? `<small class="muted">Gönderildi ✓</small>` : ""}
            </div>`;
        } else {
          pNoteBanner.classList.add("hidden");
        }
      }

      const headerEl = document.getElementById("studentEntryHeader");
      if (headerEl) headerEl.textContent = `${track} Günlük Soru ve Kitap Girişi`;

      const actionBanner = document.getElementById("studentWeeklyActionBanner");
      if (actionBanner) {
        if ((freshStu.actionTask && freshStu.actionTask.trim()) || (freshStu.specialNote && freshStu.specialNote.trim())) {
          actionBanner.classList.remove("hidden");
          const doneBtnHtml = freshStu.actionTask
            ? (freshStu.actionCompleted
              ? `<span class="pill pill-green" style="margin-left:8px;">Tamamlandı (${escapeHtml(freshStu.actionCompletedAt || "Onaylı")})</span>`
              : `<button type="button" class="success" style="padding:5px 11px; font-size:0.8rem; margin-left:8px;" onclick="markStudentActionCompleted(false, document.getElementById('inlineStudentFeedbackInput')?.value?.trim() || '')"><img class="si" src="img/si-onay.webp?v=2" alt="" /> Tamamladım</button>`)
            : "";
          actionBanner.innerHTML = `
            <div><strong>🎯 Haftalık Koçluk Adımın:</strong> ${escapeHtml(freshStu.actionTask || freshStu.specialNote)}${freshStu.actionDueDate ? ` <em>(Hedef Tarih: ${escapeHtml(freshStu.actionDueDate)})</em>` : ""} ${doneBtnHtml}</div>
            <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
              <input id="inlineStudentFeedbackInput" value="${escapeHtml(freshStu.studentFeedback || "")}" placeholder="Öğretmene tek satırlık geri bildirim / takıldığım yer..." style="max-width:440px; margin-top:0;" />
              <button type="button" class="link-btn" onclick="sendInlineStudentFeedback()"><img class="si" src="img/si-mesaj.webp?v=2" alt="" /> Öğretmene Not İlet</button>
            </div>
          `;
        } else {
          actionBanner.classList.add("hidden");
        }
      }

      const todayTr = enforceStudentTodayLock();
      const existing = state.logs.find(l => l.studentId === currentUser.id && l.date === todayTr);

      document.getElementById("subjectInputs").innerHTML = subjectList.map(sub => {
        const val = existing?.counts?.[sub] ?? 0;
        return `
          <div class="sub-box" style="padding:10px;">
            <label>${escapeHtml(sub)}</label>
            <input type="number" min="0" max="500" data-sub="${escapeHtml(sub)}" value="${val}" oninput="updateStudentStats()" />
          </div>
        `;
      }).join("");

      document.getElementById("bookTitle").value = existing?.bookTitle || "";
      document.getElementById("bookPages").value = existing?.bookPages ?? 0;
      renderFocusClockBadge();
      updateStudentStats();
    }

    function renderStudentHabitDayChips(stu) {
      const row = document.getElementById("stuHabitDaysRow");
      if (!row || !stu) return;
      const days = stu.habitDays || [false, false, false, false, false, false, false];
      row.innerHTML = HABIT_DAY_LABELS.map((lbl, idx) =>
        `<button type="button" class="day-chip ${days[idx] ? "done" : ""}" onclick="toggleStudentHabitDay(${idx})">${escapeHtml(lbl)}</button>`
      ).join("");
    }

    function toggleStudentHabitDay(dayIdx) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.habitDays = stu.habitDays || [false, false, false, false, false, false, false];
      stu.habitDays[dayIdx] = !stu.habitDays[dayIdx];
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentHabitDayChips(stu);
      renderPersonalMilestonesStrip();
    }

    function loadStudentCoachTab() {
      if (!currentUser || currentUser.role !== "student") return;
      renderStudentExamCountdownBanner();
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      renderWeeklyPlan(freshStu, "stuWeeklyPlanBox", "stu", true);
      const track = inferStudentTrack(freshStu);

      document.getElementById("stuTargetGoalLabel").value = freshStu.targetGoalLabel || "";
      document.getElementById("stuTargetNetInput").value = freshStu.targetNet || "";
      document.getElementById("stuCheckinBestInput").value = freshStu.weeklyCheckin?.best || "";
      document.getElementById("stuCheckinHardInput").value = freshStu.weeklyCheckin?.hard || "";
      document.getElementById("stuHabitContractInput").value = freshStu.habitContract || "";
      document.getElementById("stuFeedbackSelfInput").value = freshStu.studentFeedback || "";
      renderStudentHabitDayChips(freshStu);

      const stat = computeLastNStatsForStudents([freshStu], 3)[0];
      const targetNet = Number(freshStu.targetNet) || 0;
      const gapBox = document.getElementById("stuTargetGapSummary");
      if (gapBox) {
        if (targetNet > 0 && stat.lastNet !== null) {
          const diff = Number((Number(stat.lastNet) - targetNet).toFixed(2));
          const needed = Math.max(0, Number((targetNet - Number(stat.lastNet)).toFixed(2)));
          const halfNeed = (needed / 2).toFixed(2);
          gapBox.innerHTML = (diff >= 0
            ? `<strong>Harika!</strong> Son deneme netiniz (<strong>${Number(stat.lastNet).toFixed(2)}</strong>) hedef netinizin (<strong>${targetNet}</strong>) <strong>+${diff} net</strong> üzerinde.`
            : `<strong>Hedef Fark Analizi:</strong> Son deneme netiniz <strong>${Number(stat.lastNet).toFixed(2)}</strong> • Hedef netiniz <strong>${targetNet}</strong> (Kalan fark: <strong>${needed} net</strong>).`)
            + targetPlanHtml(freshStu, stat, targetNet);
        } else if (targetNet > 0) {
          gapBox.innerHTML = `Hedefiniz <strong>${escapeHtml(freshStu.targetGoalLabel || track)}</strong> için <strong>${targetNet} Net</strong> olarak kaydedildi. Deneme girdikçe fark ve senaryo otomatik hesaplanır.`;
        } else {
          gapBox.innerHTML = `Hedef okul/bölüm ve hedef netinizi kaydederek her denemede hedefinize kaç net kaldığını ve simülasyon önerisini görebilirsiniz.`;
        }
      }

      const subSel = document.getElementById("stuMistakeSubjectSelect");
      if (subSel) {
        const prevSub = subSel.value;
        subSel.innerHTML = getDailySubjectsForTrack(track).map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
        if (prevSub && getDailySubjectsForTrack(track).includes(prevSub)) subSel.value = prevSub;
        refreshMistakeTopicDatalist();
      }
      renderStudentMistakeReviewsTable(freshStu);
      renderScoreSimulator(freshStu, "stuScoreSim");
      try { renderTargetBoxes(); } catch (e) { console.error("targets", e); }
    }

    function saveStudentSelfGrowth() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;

      stu.targetGoalLabel = document.getElementById("stuTargetGoalLabel").value.trim();
      stu.targetNet = Math.max(0, Number(document.getElementById("stuTargetNetInput").value) || 0);
      stu.habitContract = document.getElementById("stuHabitContractInput")?.value.trim() || stu.habitContract || "";
      stu.weeklyCheckin = {
        best: document.getElementById("stuCheckinBestInput").value.trim(),
        hard: document.getElementById("stuCheckinHardInput").value.trim(),
        updatedAt: todayStr(0)
      };
      const fb = document.getElementById("stuFeedbackSelfInput").value.trim();
      if (fb) stu.studentFeedback = fb;

      saveState();
      upsertCoachingToCloud(stu, ["studentAction", "studentGrowth"]);
      loadStudentCoachTab();
      renderPersonalMilestonesStrip();
      showNotice("Kişisel hedef netiniz, haftalık alışkanlık sözünüz ve öz-değerlendirmeniz kaydedildi.");
    }

    async function addStudentMistakeReviewItem() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subject = document.getElementById("stuMistakeSubjectSelect").value;
      const reason = document.getElementById("stuMistakeReasonSelect")?.value || "Konu Eksikliği";
      const rawTopic = document.getElementById("stuMistakeTopicInput").value.trim();
      if (!rawTopic) return alert("Lütfen yanlış/boş kalan konuyu yazın veya listeden seçin.");
      const topic = matchCatalogTopic(subject, rawTopic);
      const wrongCount = Math.min(50, Math.max(1, Math.round(Number(document.getElementById("stuMistakeCountInput")?.value) || 1)));
      const source = (document.getElementById("stuMistakeSourceInput")?.value || "").trim();

      stu.mistakeReviews = stu.mistakeReviews || [];
      const newItem = {
        id: "mr_" + Date.now(),
        subject,
        reason,
        topic,
        wrongCount,
        source,
        addedAt: todayStr(0),
        d1: false,
        d7: false,
        d21: false
      };
      const photoInput = document.getElementById("stuMistakePhotoInput");
      const photoFile = photoInput?.files && photoInput.files[0];
      if (photoFile) {
        try {
          showNotice("Fotoğraf yükleniyor…");
          await attachPhotoToMistake(stu, newItem, photoFile);
        } catch (e) {
          if (!await uiConfirm((e.message || "Fotoğraf yüklenemedi.") + "\n\nYanlışı fotoğrafsız kaydedeyim mi?")) return;
        }
        photoInput.value = "";
      }
      stu.mistakeReviews.unshift(newItem);
      document.getElementById("stuMistakeTopicInput").value = "";
      const cntEl = document.getElementById("stuMistakeCountInput"); if (cntEl) cntEl.value = 1;
      const srcEl = document.getElementById("stuMistakeSourceInput"); if (srcEl) srcEl.value = "";
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
      showNotice("Konu ve hata nedeni 24 Saat – 7 Gün – 21 Gün tekrar döngüsüne eklendi.");
    }

    function toggleMistakeReviewCheck(itemId, stageKey) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      const item = stu?.mistakeReviews?.find(m => m.id === itemId);
      if (!item) return;
      item[stageKey] = !item[stageKey];
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
      renderPersonalMilestonesStrip();
    }

    function deleteMistakeReviewItem(itemId) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const gone = (stu.mistakeReviews || []).find(m => m.id === itemId);
      if (gone?.photoPath && useCloudPhotos()) {
        supaClient.storage.from(MISTAKE_PHOTO_BUCKET).remove([gone.photoPath]).catch(() => {});
      }
      stu.mistakeReviews = (stu.mistakeReviews || []).filter(m => m.id !== itemId);
      saveState();
      upsertCoachingToCloud(stu, ["studentGrowth"]);
      renderStudentMistakeReviewsTable(stu);
    }

    function renderStudentMistakeReviewsTable(stu) {
      const box = document.getElementById("stuMistakeReviewTable");
      const summaryEl = document.getElementById("stuMistakeReasonSummary");
      const list = stu.mistakeReviews || [];
      renderStudentTopicWeakness(stu);
      renderStudentDueReviews(stu);

      if (summaryEl) {
        if (!list.length) {
          summaryEl.innerHTML = `<strong>Hata Dağılımım:</strong> Henüz tekrar kaydı eklenmedi.`;
        } else {
          const counts = {};
          list.forEach(m => {
            const r = m.reason || "Konu Eksikliği";
            counts[r] = (counts[r] || 0) + 1;
          });
          summaryEl.innerHTML = `<strong>Hata Dağılımım (${list.length} Kayıt):</strong> ` +
            Object.entries(counts).map(([r, c]) => `<span class="pill pill-amber" style="margin-left:6px;">${escapeHtml(r)}: %${Math.round((c / list.length) * 100)} (${c})</span>`).join("");
        }
      }

      if (!box) return;
      if (!list.length) {
        box.innerHTML = emptyStateHtml("🔁", "Tekrar listen boş", "Denemede yanlış yaptığın konuları yukarıdan ekle; 1., 7. ve 21. günde tekrar edip işaretle.", `<button type="button" class="link-btn" onclick="document.getElementById('stuMistakeTopicInput')?.focus()">+ İlk konuyu ekle</button>`);
        return;
      }
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ders</th>
                <th>Hata Nedeni</th>
                <th>Foto</th>
                <th>Konu</th>
                <th>Soru</th>
                <th>Eklenme</th>
                <th>1. Gün (24s)</th>
                <th>7. Gün (1 Hf)</th>
                <th>21. Gün (3 Hf)</th>
                <th>Durum</th>
                <th>Sil</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(m => {
                const doneAll = m.d1 && m.d7 && m.d21;
                const st = nextReviewStage(m);
                const dueNow = st && st.due && st.due <= todayStr(0);
                const hl = key => (dueNow && st.key === key) ? ' class="due-stage-today" title="Tekrar zamanı geldi"' : "";
                return `
                  <tr>
                    <td><strong>${escapeHtml(m.subject)}</strong></td>
                    <td><span class="pill pill-blue">${escapeHtml(m.reason || "Konu Eksikliği")}</span></td>
                    <td>${mistakeHasPhoto(m) ? mistakeThumbHtml(stu.id, m) : `<button type="button" class="mr-photo-btn" onclick="pickPhotoForMistake('${escapeHtml(m.id)}')" title="Fotoğraf ekle">📷 Ekle</button>`}</td>
                    <td>${escapeHtml(m.topic)}${m.source ? `<div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(m.source)}</div>` : ""}</td>
                    <td>${Math.max(1, Number(m.wrongCount) || 1)}</td>
                    <td>${escapeHtml(m.addedAt)}</td>
                    <td><input type="checkbox"${hl("d1")} ${m.d1 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd1')" /></td>
                    <td><input type="checkbox"${hl("d7")} ${m.d7 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd7')" /></td>
                    <td><input type="checkbox"${hl("d21")} ${m.d21 ? "checked" : ""} onchange="toggleMistakeReviewCheck('${escapeHtml(m.id)}', 'd21')" /></td>
                    <td>${doneAll ? '<span class="pill pill-green">Pekiştirildi</span>' : (dueNow ? '<span class="pill pill-red">Bugün tekrar!</span>' : `<span class="pill pill-amber" title="Sıradaki: ${st ? escapeHtml(st.label + " • " + st.due) : ""}">Sıradaki: ${st ? escapeHtml(st.due) : "-"}</span>`)}</td>
                    <td><button type="button" class="danger" style="padding:4px 9px; min-height:28px;" onclick="deleteMistakeReviewItem('${escapeHtml(m.id)}')">Sil</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
      hydrateMistakeThumbs(box);
    }

    async function updateOwnStudentPassword() {
      if (!currentUser || currentUser.role !== "student") return;
      const p1 = document.getElementById("stuNewPassword").value;
      const p2 = document.getElementById("stuNewPasswordConfirm").value;
      const minLen = authState.active ? 6 : 3;
      if (!p1 || p1.length < minLen) return alert(`Lütfen en az ${minLen} karakterli yeni şifre girin.`);
      if (p1 !== p2) return alert("Şifre tekrarı eşleşmiyor.");

      if (authState.active) {
        const { error } = await supaClient.auth.updateUser({ password: p1 });
        if (error) return alert("Şifre güncellenemedi: " + (error.message || ""));
        document.getElementById("stuNewPassword").value = "";
        document.getElementById("stuNewPasswordConfirm").value = "";
        return showNotice("Hesap şifreniz güncellendi. Veliniz de bundan sonra yeni şifreyle giriş yapmalı.");
      }

      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      stu.password = p1;
      currentUser.password = p1;
      saveState();
      document.getElementById("stuNewPassword").value = "";
      document.getElementById("stuNewPasswordConfirm").value = "";
      showNotice("Hesap şifreniz güncellendi.");
    }

    async function saveStudentLogs() {
      if (!currentUser || currentUser.role !== "student") return;
      const todayTr = enforceStudentTodayLock();
      const submittedDate = document.getElementById("stuLogDate").value;
      if (submittedDate !== todayTr) {
        return alert(`Kayıt yalnızca ${ddmm(todayTr)} tarihi için girilebilir; geçmiş günlere güncelleme yapılamaz.`);
      }
      if (logLocked()) { renderLogCutInfo(); return alert(`🔒 Bugünkü soru kaydı için son giriş saati (${logCutoff().time}) geçti. Yarın tekrar girebilirsin.`); }

      const counts = {};
      let total = 0;
      document.querySelectorAll("#subjectInputs input").forEach(inp => {
        const n = Math.max(0, parseInt(inp.value, 10) || 0);
        counts[inp.dataset.sub] = n;
        total += n;
      });

      const bookTitle = document.getElementById("bookTitle").value.trim();
      const bookPages = Math.max(0, parseInt(document.getElementById("bookPages").value, 10) || 0);
      const track = inferStudentTrack(currentUser);

      const idx = state.logs.findIndex(l => l.studentId === currentUser.id && l.date === todayTr);
      const isUpdate = idx >= 0;

      const record = {
        studentId: currentUser.id,
        track,
        studentNo: currentUser.studentNo,
        username: currentUser.username,
        studentName: currentUser.name,
        branch: currentUser.branch,
        date: todayTr,
        counts,
        bookTitle,
        bookPages
      };

      if (isUpdate) state.logs[idx] = record;
      else state.logs.push(record);

      saveState();
      await upsertLogToCloud(currentUser, todayTr, counts, bookTitle, bookPages);
      updateStudentStats();
      renderPersonalMilestonesStrip();
      renderDashboard();
      showNotice(`${currentUser.name} (${todayTr}) için ${total} soru ${isUpdate ? "güncellendi" : "kaydedildi"}${authState.active && navigator.onLine !== false ? "; öğretmenin ve velinin ekranına anında yansıdı" : ""}.`);
    }

    function updateStudentStats() {
      if (!currentUser || currentUser.role !== "student") return;
      const freshStu = state.students.find(s => s.id === currentUser.id) || currentUser;
      const track = inferStudentTrack(freshStu);
      let draftTotal = 0;
      const inputs = document.querySelectorAll("#subjectInputs input");
      if (inputs.length) {
        inputs.forEach(inp => { draftTotal += Math.max(0, parseInt(inp.value, 10) || 0); });
      } else {
        const dayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(0));
        draftTotal = dayLog ? sumCounts(dayLog.counts) : 0;
      }

      renderStudentTodayFocusStrip(freshStu, draftTotal);

      const dailyGoal = getStudentDailyTarget(freshStu);
      const pct = Math.min(100, Math.round((draftTotal / dailyGoal) * 100));
      const streak = computeStudentStreak(currentUser.id);
      const focusMins = getFocusMinutesToday(freshStu);

      const progLabel = document.getElementById("studentGoalProgressLabel");
      const progBar = document.getElementById("studentGoalProgressBar");
      const streakBadge = document.getElementById("studentStreakBadge");
      const focusBadge = document.getElementById("studentFocusBadge");
      if (progLabel) progLabel.textContent = `Bugünkü ${track} Hedef İlerlemesi: ${draftTotal} / ${dailyGoal} Soru (%${pct})`;
      if (progBar) progBar.style.width = `${pct}%`;
      renderStuRing(draftTotal, dailyGoal, pct);
      if (streakBadge) streakBadge.textContent = `🔥 Seri: ${streak} Gün`;
      if (focusBadge) focusBadge.textContent = `⏱️ Bugün Odak: ${focusMins} dk`;

      const weeklyGoal = dailyGoal * 7;
      const past6Logs = getLogsInRange(6, 1).filter(l => l.studentId === currentUser.id);
      const past6Sum = past6Logs.reduce((acc, l) => acc + sumCounts(l.counts), 0);
      const rolling7Total = past6Sum + draftTotal;
      const weeklyRem = Math.max(0, weeklyGoal - rolling7Total);
      const tempoEl = document.getElementById("studentWeeklyTempoHint");
      if (tempoEl) {
        tempoEl.innerHTML = weeklyRem === 0
          ? `🌟 <strong>Son 7 Günlük Haftalık Hedef (${weeklyGoal} soru) Tamamlandı!</strong> Toplam: <strong>${rolling7Total}</strong> soru.`
          : `📅 <strong>7 Günlük Tempo:</strong> Son 7 günde <strong>${rolling7Total} / ${weeklyGoal}</strong> soru (Haftalık hedefe kalan: <strong>${weeklyRem}</strong> soru).`;
      }

      const todayLog = state.logs.find(l => l.studentId === currentUser.id && l.date === todayStr(0));
      const pages = parseInt(document.getElementById("bookPages")?.value, 10) || todayLog?.bookPages || 0;
      const pRanks = computeStudentPeriodRankings(currentUser.id);

      document.getElementById("studentStats").innerHTML = `
        <div class="stat-box hero"><small>Bugün Soru / Günlük Hedef</small><div class="stat-num">${draftTotal} <span class="stat-of">/ ${dailyGoal}</span></div></div>
        <div class="stat-box"><small>Günlük Seri</small><div class="stat-num">${streak} gün</div></div>
        <div class="stat-box"><small>Bugün Kitap</small><div class="stat-num">${pages} sf</div></div>
        <div class="stat-box"><small>Bugün Odak</small><div class="stat-num">${focusMins} dk</div></div>
        <div class="stat-box"><small>${track} Dün Sırası</small><div class="stat-num">${pRanks.yesterday.rank}/${pRanks.yesterday.totalStudents}</div></div>
        <div class="stat-box"><small>${track} Hafta Sırası</small><div class="stat-num">${pRanks.week.rank}/${pRanks.week.totalStudents}</div></div>
        <div class="stat-box"><small>${track} Ay Sırası</small><div class="stat-num">${pRanks.month.rank}/${pRanks.month.totalStudents}</div></div>
      `;
    }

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
        await supaClient.from("branches").upsert(state.branches.map(name => ({ name })), { onConflict: "name" });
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
          <button type="button" id="impGoBtn" class="primary" onclick="commitStudentImport()"><img class="si" src="img/si-onay.webp?v=2" alt="" /> Onayla ve <span>0</span> öğrenciyi ekle/güncelle</button>
          <button type="button" class="chip-btn" onclick="impDownloadBackup('student')"><img class="si" src="img/si-indir.webp?v=2" alt="" /> Mevcut listeyi yedekle (.json)</button>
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
                  return `<tr><td><strong>${escapeHtml(t.name)}</strong></td><td>${escapeHtml(t.username)}</td><td>${t.superAdmin ? '<span class="pill pill-blue">Süper Admin</span>' : '<span class="pill pill-green">Öğretmen</span>'}</td><td>${cnt}</td><td>${t.username === currentUser?.username ? '<small style="color:var(--muted);">Siz</small>' : (t.superAdmin ? `<button type="button" class="link-btn" style="color:var(--danger);" onclick="setTeacherAdmin('${escapeHtml(t.username)}', false)">Adminliği kaldır</button>` : `<button type="button" class="link-btn" onclick="setTeacherAdmin('${escapeHtml(t.username)}', true)"><img class="si" src="img/si-yildiz.webp?v=2" alt="" /> Admin yap</button>`)}</td><td style="white-space:nowrap;"><button type="button" class="chip-btn" onclick="editTeacherAccount('${escapeHtml(t.username)}')"><img class="si" src="img/si-duzenle.webp?v=2" alt="" /> Güncelle</button>${t.username === currentUser?.username ? "" : ` <button type="button" class="chip-btn" style="color:var(--danger);" onclick="deleteTeacherAccount('${escapeHtml(t.username)}')"><img class="si" src="img/si-sil.webp?v=2" alt="" /> Sil</button>`}</td></tr>`;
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
          try { await supaClient.from("branches").upsert({ name }, { onConflict: "name" }); } catch (err) { console.error(err); }
        }
      }
      document.getElementById("newBranchName").value = "";
      renderDashboard();
    }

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
      document.getElementById("detailStudentTitle").textContent = `${stu.name} — Rehberlik & Performans Detayı`;
      document.getElementById("detailStudentMeta").textContent =
        `${track}${track === "YKS" ? "/" + fieldType : ""} • No: ${stu.studentNo || "-"} • Şube: ${stu.branch} • Mentör: ${stu.mentorUsername || "-"}`;

      const risk = computeStudentRiskProfile(stu);
      const stat = computeLastNStatsForStudents([stu], 3)[0];
      const streak = computeStudentStreak(stu.id);
      const weakBox = document.getElementById("detailTopicWeaknessBox");
      if (weakBox) {
        detailTopicWeaknessCache = computeTopicWeakness(stu);
        weakBox.innerHTML = detailTopicWeaknessCache.length
          ? `<strong>🎯 Konu Bazlı Eksikler (öncelik sırasıyla)</strong>
             <div style="font-size:0.8rem; color:var(--muted); margin-top:2px;">"Ödev ver" konuya ve hata nedenine uygun görevi aşağıdaki forma yazar.</div>
             ${topicWeaknessListHtml(detailTopicWeaknessCache, { assignFor: stu.id })}`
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
        guideEl.innerHTML =
          `<strong>Risk Skoru: ${risk.score}/100</strong> (${risk.reasons.length ? escapeHtml(risk.reasons.join(" • ")) : "Düzenli tempoda"}) • <strong>Seri:</strong> ${streak} gün • <strong>Son 7 Gün:</strong> ${risk.weekTotal} soru • <strong>Son Net:</strong> ${stat.lastNet !== null ? stat.lastNet.toFixed(2) : "-"}${targetInfo}${checkinInfo}${habitInfo}`;
      }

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
          <h4 style="margin:0;"><img class="si" src="img/si-yukselis.webp?v=2" alt="" /> ${escapeHtml(isTeacher ? stu.name : "Net Gelişimim")}${isTeacher ? " — Net Gelişimi" : ""}</h4>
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
            <h4 style="margin-bottom:8px; font-size:0.92rem;"><img class="si" src="img/si-dusus.webp?v=2" alt="" /> Son ${n} Deneme Ortalama Net Kaybı (Ders Bazlı)</h4>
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
        const allSubKeys = Array.from(new Set([
          ...LGS_EXAM_SUBJECTS.map(x => x.key),
          ...TYT_EXAM_SUBJECTS.map(x => x.key),
          ...AYT_EXAM_SUBJECTS.map(x => x.key)
        ]));
        box.innerHTML = `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kademe</th>
                  <th>Öğrenci</th>
                  <th>Şube</th>
                  ${allSubKeys.map(k => `<th>${escapeHtml(SUBJECT_SHORT[k] || k)} Ort. Net</th>`).join("")}
                  <th>Son ${n} Ort. Net</th>
                </tr>
              </thead>
              <tbody>
                ${stats.map(st => `
                  <tr class="${isTeacher ? "clickable-row" : ""}" ${isTeacher ? `onclick="openStudentDetailModal('${escapeHtml(st.studentId)}')"` : ""}>
                    <td><span class="pill ${isYksFam(st.track) ? "pill-purple" : "pill-blue"}">${escapeHtml(st.track)}</span></td>
                    <td><strong>${escapeHtml(st.name)}</strong></td>
                    <td>${escapeHtml(st.branch)}</td>
                    ${allSubKeys.map(k => {
                      const v = st.subAvgs?.[k];
                      return `<td>${typeof v === "number" ? v.toFixed(2) : "-"}</td>`;
                    }).join("")}
                    <td><strong>${st.avgNet !== null ? st.avgNet.toFixed(2) : "-"}</strong></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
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

    // =========================================================
    // REHBERLİK: RİSK SKORU & PANO
    // =========================================================
    function computeStudentRiskProfile(stu) {
      const track = inferStudentTrack(stu);
      const todayTr = todayStr(0);
      const todayLog = state.logs.find(l => l.studentId === stu.id && l.date === todayTr);
      const todayQ = todayLog ? sumCounts(todayLog.counts) : 0;

      const weekLogs = getLogsInRange(6, 0).filter(l => l.studentId === stu.id || l.username === stu.username);
      const prevWeekLogs = getLogsInRange(13, 7).filter(l => l.studentId === stu.id || l.username === stu.username);

      const weekTotal = weekLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);
      const prevWeekTotal = prevWeekLogs.reduce((sum, l) => sum + sumCounts(l.counts), 0);

      let lastLogDaysAgo = 999;
      for (let off = 0; off <= 90; off++) {
        const dStr = todayStr(-off);
        const found = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === dStr);
        const q = found ? sumCounts(found.counts) : 0;
        if (q > 0) {
          lastLogDaysAgo = off;
          break;
        }
      }

      const goal = getStudentDailyTarget(stu);
      const weeklyGoal = goal * 7;
      const reasons = [];
      let score = 0;

      if (lastLogDaysAgo >= 3) {
        score += 40;
        reasons.push(`${lastLogDaysAgo} gündür kayıt yok`);
      } else if (lastLogDaysAgo === 2) {
        score += 22;
        reasons.push("2 gündür kayıt girmedi");
      }

      if (todayQ === 0) {
        score += 15;
        reasons.push("Bugün giriş yapmadı");
      }

      if (weekTotal < weeklyGoal * 0.45) {
        score += 20;
        reasons.push(`Haftalık soru düşük (${weekTotal}/${weeklyGoal})`);
      }

      if (prevWeekTotal > 0 && weekTotal < prevWeekTotal * 0.7) {
        score += 15;
        reasons.push(`Haftalık temposu düştü (${prevWeekTotal}→${weekTotal})`);
      }

      const stat = computeLastNStatsForStudents([stu], 3)[0];
      if (stat.deltaNet !== null && stat.deltaNet <= -2) {
        score += 15;
        reasons.push(`Son deneme neti düştü (${stat.deltaNet.toFixed(2)})`);
      }
      const hwStreak = typeof hwFailStreak === "function" ? hwFailStreak(stu) : { n: 0 };
      if (hwStreak.n >= 2) {
        score += 15;
        reasons.push(`Son ${hwStreak.n} ödevini üst üste yapmadı`);
      }

      return {
        score: Math.min(100, score),
        todayQ,
        weekTotal,
        lastLogDaysAgo,
        reasons
      };
    }

    function renderTeacherGuidanceBoard(studentsList) {
      const panel = document.getElementById("teacherGuidanceCard");
      if (!panel || currentUser?.role !== "teacher") {
        panel?.classList.add("hidden");
        return;
      }
      // Görünürlük sekme sistemi (applyActiveSectionTabs) tarafından yönetilir.
      renderTeacherHelp();
      renderTeacherAssignments();
      if (state.activeTeacherTab === "homework") renderTeacherHomework();

      const todayTr = todayStr(0);
      const missingToday = studentsList.filter(s => {
        const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
        const q = log ? sumCounts(log.counts) : 0;
        return q === 0;
      });

      const chipsEl = document.getElementById("missingTodayQuickChips");
      if (chipsEl) {
        chipsEl.innerHTML = missingToday.length
          ? missingToday.map(s =>
              `<button type="button" class="chip-btn" onclick="openStudentDetailModal('${escapeHtml(s.id)}')">${escapeHtml(s.name)} (${escapeHtml(s.branch)} • ${escapeHtml(inferStudentTrack(s))})</button>`
            ).join("")
          : `<span class="pill pill-green">Harika! Seçili listedeki tüm öğrenciler bugün kayıt girdi.</span>`;
      }

      const errorPatternEl = document.getElementById("examErrorPatternStrip");
      if (errorPatternEl) {
        const stuIds = new Set(studentsList.map(s => s.id));
        const groupExams = state.exams.filter(e => stuIds.has(e.studentId));
        const tagCounts = {};
        groupExams.forEach(e => {
          const t = e.errorTag || "Genel Değerlendirme";
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        });
        const totalEx = groupExams.length || 1;
        errorPatternEl.innerHTML =
          `<strong>🧪 Deneme Hata Etiketi Dağılımı (${groupExams.length} Deneme):</strong> ` +
          Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([tag, cnt]) => `<span class="pill pill-amber" style="margin-left:6px;">${escapeHtml(tag)}: %${Math.round((cnt / totalEx) * 100)} (${cnt})</span>`)
            .join("");
      }

      const profiles = studentsList.map(s => ({
        student: s,
        risk: computeStudentRiskProfile(s),
        stat: computeLastNStatsForStudents([s], 3)[0]
      }));

      const risky = profiles
        .filter(p => p.risk.score >= 25)
        .sort((a, b) => b.risk.score - a.risk.score);

      renderTodayActionStrip(missingToday, risky, studentsList);
      const warnEl = document.getElementById("earlyWarningList");
      if (warnEl) {
        warnEl.innerHTML = risky.length
          ? risky.slice(0, 8).map(p => {
              const badgeCls = p.risk.score >= 55 ? "pill-red" : "pill-amber";
              return `
                <div style="padding:7px 0; border-bottom:1px solid var(--border); cursor:pointer;" onclick="openStudentDetailModal('${escapeHtml(p.student.id)}')">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong>${escapeHtml(p.student.name)} (${escapeHtml(p.student.branch)})</strong>
                    <span class="pill ${badgeCls}">Risk: ${p.risk.score}/100</span>
                  </div>
                  <div style="color:var(--muted); font-size:0.8rem; margin-top:2px;">${escapeHtml(p.risk.reasons.join(" • "))}</div>
                </div>
              `;
            }).join("")
          : emptyStateHtml("🎉", "Kritik uyarı yok", "Seçili kapsamdaki öğrencilerde risk skoru 25'in üzerinde değil.");
      }

      const subLossAgg = {};
      profiles.forEach(p => {
        Object.entries(p.stat.subLoss || {}).forEach(([sub, loss]) => {
          if (!subLossAgg[sub]) subLossAgg[sub] = { sum: 0, count: 0 };
          subLossAgg[sub].sum += loss;
          subLossAgg[sub].count += 1;
        });
      });
      const weakSubs = Object.entries(subLossAgg)
        .map(([sub, obj]) => ({ sub, avgLoss: obj.count ? obj.sum / obj.count : 0 }))
        .filter(x => x.avgLoss > 0)
        .sort((a, b) => b.avgLoss - a.avgLoss)
        .slice(0, 5);

      const weakEl = document.getElementById("weakSubjectSummary");
      if (weakEl) {
        weakEl.innerHTML = weakSubs.length
          ? weakSubs.map(w => `
              <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border);">
                <span><strong>${escapeHtml(w.sub)}</strong></span>
                <span class="pill pill-red">Ort. -${w.avgLoss.toFixed(1)} net kayıp</span>
              </div>
            `).join("")
          : `<div style="color:var(--muted);">Henüz ders bazlı net kaybı verisi oluşmadı.</div>`;
      }

      const coached = studentsList.filter(s => (s.specialNote && s.specialNote.trim()) || (s.actionTask && s.actionTask.trim()) || s.studentFeedback || s.parentNoteToTeacher);
      const coachEl = document.getElementById("activeCoachingList");
      if (coachEl) {
        coachEl.innerHTML = coached.length
          ? coached.slice(0, 8).map(s => {
              const statusPill = s.actionTask
                ? (s.actionCompleted ? `<span class="pill pill-green">Görev Tamam</span>` : `<span class="pill pill-amber">Görev Bekliyor</span>`)
                : `<span class="pill pill-blue">Not Aktif</span>`;
              const fbLine = s.studentFeedback
                ? `<div style="font-size:0.78rem; color:var(--primary); margin-top:2px;">💬 Öğrenci: "${escapeHtml(s.studentFeedback)}"</div>`
                : "";
              const pLine = s.parentNoteToTeacher
                ? `<div style="font-size:0.78rem; color:var(--success); margin-top:2px;">👨‍👩‍👧 Veli: "${escapeHtml(s.parentNoteToTeacher)}"</div>`
                : "";
              return `
                <div style="padding:7px 0; border-bottom:1px solid var(--border); cursor:pointer;" onclick="openStudentDetailModal('${escapeHtml(s.id)}')">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong>${escapeHtml(s.name)} (${escapeHtml(s.branch)})</strong>
                    ${statusPill}
                  </div>
                  <div style="color:var(--muted); font-size:0.8rem; margin-top:2px;">${escapeHtml(s.actionTask || s.specialNote || s.parentNoteToTeacher || "")}</div>
                  ${fbLine}
                  ${pLine}
                </div>
              `;
            }).join("")
          : emptyStateHtml("🧭", "Aktif koçluk notu yok", "Bir öğrencinin adına tıklayıp not veya haftalık görev atayabilirsiniz.");
      }

      const heatEl = document.getElementById("guidanceTopicHeatmap");
      if (heatEl) {
        const agg = {};
        studentsList.forEach(s => {
          computeTopicWeakness(s).forEach(t => {
            const key = t.subject + "||" + normalizeTopicKey(t.topic);
            if (!agg[key]) agg[key] = { subject: t.subject, topic: t.topic, wrong: 0, names: [] };
            agg[key].wrong += t.wrong;
            agg[key].names.push(s.name);
          });
        });
        const sortedTopics = Object.values(agg)
          .sort((a, b) => b.names.length - a.names.length || b.wrong - a.wrong)
          .slice(0, 10);
        heatEl.innerHTML = sortedTopics.length
          ? sortedTopics.map(t =>
              `<span class="pill topic-heat-pill ${t.names.length >= 2 ? "pill-red" : "pill-amber"}" style="padding:5px 10px;" title="${escapeHtml(t.names.join(", "))}">${escapeHtml(t.subject)} • ${escapeHtml(t.topic)} — ${t.names.length} öğrenci, ${t.wrong} soru</span>`
            ).join("")
          : `<span style="color:var(--muted); font-size:0.84rem;">Öğrencilerin tekrar listesine eklediği konular burada ısı haritası olarak görünür.</span>`;
      }
    }

    function copyWeeklyMentorSummary() {
      const studentsList = getVisibleStudents();
      const profiles = studentsList.map(s => ({
        student: s,
        risk: computeStudentRiskProfile(s),
        stat: computeLastNStatsForStudents([s], 3)[0]
      }));
      const riskyNames = profiles.filter(p => p.risk.score >= 25).map(p => `${p.student.name} (${p.risk.score})`);
      const completedTasks = studentsList.filter(s => s.actionTask && s.actionCompleted).map(s => s.name);

      const summary = [
        `📊 Ykp's Takip — Haftalık Rehberlik Özeti (${todayStr(0)} • Kademe: ${state.activeTrackFilter})`,
        `• İncelenen Öğrenci Sayısı: ${studentsList.length}`,
        `• Erken Uyarı / Riskli (${riskyNames.length}): ${riskyNames.length ? riskyNames.join(", ") : "Yok"}`,
        `• Haftalık Koçluk Adımını Tamamlayanlar (${completedTasks.length}): ${completedTasks.length ? completedTasks.join(", ") : "Henüz yok"}`
      ].join("\n");

      copyTextWithFeedback(summary, "Haftalık mentör özeti panoya kopyalandı");
    }

    function copyBatchParentWeeklyDigest() {
      const studentsList = getStudentsForExport();
      if (!studentsList.length) return alert("Özet oluşturulacak öğrenci bulunamadı.");
      const digest = studentsList
        .slice(0, 15)
        .map(s => buildParentSummaryText(s))
        .join("\n----------------------------------------\n");
      copyTextWithFeedback(digest, `${Math.min(15, studentsList.length)} öğrenci için toplu veli haftalık özeti panoya kopyalandı`);
    }

    // =========================================================
    // TELEGRAM / ÖZET KONSOLU
    // =========================================================
    function buildTelegramBotReport(rawCmd = "/eksikler") {
      const cmd = (rawCmd || "/eksikler").trim().toLowerCase();
      const track = state.activeTrackFilter || "ALL";
      const studentsList = state.students.filter(s => track === "ALL" || inferStudentTrack(s) === track);
      const todayTr = todayStr(0);

      if (cmd === "/bugun") {
        const entered = [];
        const missing = [];
        studentsList.forEach(s => {
          const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
          const q = log ? sumCounts(log.counts) : 0;
          if (q > 0) entered.push(`${s.name} (${s.branch}): ${q} soru`);
          else missing.push(`${s.name} (${s.branch} • ${inferStudentTrack(s)})`);
        });
        return [
          `📅 /bugun Raporu (${todayTr} • Kademe: ${track})`,
          `✅ Giriş Yapan (${entered.length}): ${entered.length ? entered.join(", ") : "Kimse girmedi"}`,
          `⏳ Eksik (${missing.length}): ${missing.length ? missing.join(", ") : "Eksik yok"}`
        ].join("\n");
      }

      if (cmd === "/rapor") {
        const weekLogs = getLogsInRange(6, 0);
        const lines = studentsList.map(s => {
          const wQ = weekLogs.filter(l => l.studentId === s.id || l.username === s.username).reduce((sum, l) => sum + sumCounts(l.counts), 0);
          const st = computeLastNStatsForStudents([s], 3)[0];
          const netTxt = st.avgNet !== null ? `Son 3 Ort. Net: ${st.avgNet.toFixed(2)}` : "Deneme yok";
          return `• [${inferStudentTrack(s)}] ${s.name} (${s.branch}): 7G Soru=${wQ} | ${netTxt}`;
        });
        return [`📈 /rapor Haftalık Özet (${todayTr} • Kademe: ${track})`, ...lines].join("\n");
      }

      if (cmd === "/veli_ozeti") {
        const lines = studentsList.map(s => {
          const r = computeStudentRiskProfile(s);
          const st = computeLastNStatsForStudents([s], 3)[0];
          return `• ${s.name} (${s.branch}, ${inferStudentTrack(s)}): 7G Soru=${r.weekTotal}, Son Net=${st.lastNet !== null ? st.lastNet.toFixed(2) : "-"}, Risk=${r.score}/100`;
        });
        return [`👨‍👩‍👧 /veli_ozeti (${todayTr} • Kademe: ${track})`, ...lines].join("\n");
      }

      const missingToday = studentsList.filter(s => {
        const log = state.logs.find(l => (l.studentId === s.id || l.username === s.username) && l.date === todayTr);
        const q = log ? sumCounts(log.counts) : 0;
        return q === 0;
      });
      const risky = studentsList
        .map(s => ({ s, r: computeStudentRiskProfile(s) }))
        .filter(x => x.r.score >= 25)
        .sort((a, b) => b.r.score - a.r.score);

      return [
        `🚨 /eksikler & Erken Uyarı Raporu (${todayTr} • Kademe: ${track})`,
        `⏱️ Bugün Kayıt Girmeyen (${missingToday.length}): ${missingToday.length ? missingToday.map(s => `${s.name} (${s.branch})`).join(", ") : "Yok"}`,
        `⚠️ Risk Skoru ≥25 (${risky.length}): ${risky.length ? risky.map(x => `${x.s.name} [${x.r.score}/100: ${x.r.reasons.join(", ")}]`).join(" | ") : "Yok"}`
      ].join("\n");
    }

    function runTelegramBotCommand(presetCmd = null) {
      const inp = document.getElementById("telegramCmdInput");
      const cmd = presetCmd || inp?.value || "/eksikler";
      if (inp && presetCmd) inp.value = presetCmd;
      const out = buildTelegramBotReport(cmd);
      const consoleEl = document.getElementById("telegramBotConsole");
      if (consoleEl) consoleEl.textContent = out;
      return out;
    }

    function recordTelegramDigestDraft() {
      const text = document.getElementById("telegramBotConsole")?.textContent || buildTelegramBotReport("/eksikler");
      const chatId = state.telegram?.teacherChatId || "Tanımlanmadı";
      state.telegram = state.telegram || { teacherChatId: "", history: [] };
      state.telegram.history = state.telegram.history || [];
      state.telegram.history.unshift({
        id: "tg_" + Date.now(),
        at: nowTrTimestamp(),
        chatId,
        track: state.activeTrackFilter || "ALL",
        preview: text.slice(0, 140)
      });
      state.telegram.history = state.telegram.history.slice(0, 10);
      saveState();
      renderTelegramHistoryBox();
      showNotice(`Telegram gönderim taslağı kaydedildi (Hedef Chat ID: ${chatId}).`);
    }

    function renderTelegramHistoryBox() {
      const box = document.getElementById("telegramDispatchLogBox");
      if (!box) return;
      const hist = state.telegram?.history || [];
      const chatId = state.telegram?.teacherChatId || "Henüz girilmedi";
      if (!hist.length) {
        box.innerHTML = `<strong>Telegram Bildirim Hazırlığı (Chat ID: ${escapeHtml(chatId)}):</strong> Henüz kayıtlı gönderim taslağı yok.`;
        return;
      }
      box.innerHTML =
        `<strong>Telegram Bildirim Hazırlığı (Chat ID: ${escapeHtml(chatId)}):</strong> ` +
        hist.slice(0, 3).map(h => `<div style="margin-top:4px; font-size:0.82rem;">• <strong>${escapeHtml(h.at)}</strong> [${escapeHtml(h.track)}]: ${escapeHtml(h.preview)}...</div>`).join("");
    }

    function copyTelegramBotOutput() {
      const txt = document.getElementById("telegramBotConsole")?.textContent || "";
      if (!txt) return;
      copyTextWithFeedback(txt, "Bot çıktısı panoya kopyalandı");
    }

    // =========================================================
    // ANA ÇİZİM & BAŞLATMA
    // =========================================================
    function renderDashboard() {
      if (!currentUser) return;
      try { uiEnhanceTablists(); } catch (_) {}
      renderPersonalMilestonesStrip();
      renderStudentExamCountdownBanner();
      renderNextExamStrips();
      applyActiveSectionTabs();
      try { renderHeaderTg(); } catch (e) { console.error("tg", e); }
      if (currentUser.role === "teacher" && state.activeTeacherTab === "dagilim") { try { renderDagilim(); } catch (e) { console.error("dagilim", e); } }
      try { renderBadgeBoxes(); } catch (e) { console.error("badges", e); }
      try { renderPhase4Student(); } catch (e) { console.error("p4", e); }
      try { renderAttendanceViews(); } catch (e) { console.error("att", e); }
      try { renderTargetBoxes(); } catch (e) { console.error("targets", e); }
      try { renderMorningBrief(); renderEngagementBoxes(); } catch (e) { console.error("brief", e); }

      if (currentUser.role === "parent") {
        applyParentTab();
        renderParentDashboard();
        const ppb = document.getElementById("parentPercentileBox");
        if (ppb) ppb.innerHTML = percentileCardHtml(getLinkedStudentForParent(), true);
        return;
      }

      const studentsList = getVisibleStudents();
      if (currentUser.role === "teacher") {
        renderSuperAdminLists();
        renderTeacherGuidanceBoard(studentsList);
        if (currentUser.superAdmin) { try { renderSchoolDashboard(); renderTeacherActivity(); } catch (e) { console.error("p3", e); } }
      } else if (currentUser.role === "student") {
        updateStudentStats();
      }
      renderMainChart(studentsList);
      renderRankingAndBreakdown(studentsList);
      renderExamsSection(studentsList);
    }

    // Pencereler: Esc tuşu veya arka plana tıklama ile kapatma
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!document.getElementById("credentialsModal")?.classList.contains("hidden")) return closeCredentialsModal();
      if (!document.getElementById("studentDetailModal")?.classList.contains("hidden")) closeStudentDetailModal();
      else if (!document.getElementById("top3Modal")?.classList.contains("hidden")) closeTop3Modal();
      else if (!document.getElementById("studentLoginNoteModal")?.classList.contains("hidden")) closeStudentLoginNoteModal(true);
    });
    document.getElementById("studentDetailModal")?.addEventListener("click", (e) => {
      if (e.target.id === "studentDetailModal") closeStudentDetailModal();
    });
    document.getElementById("top3Modal")?.addEventListener("click", (e) => {
      if (e.target.id === "top3Modal") closeTop3Modal();
    });

    // =========================================================
    // 🧭 ADRES ÇUBUĞU YÖNLENDİRİCİSİ (#/ogretmen/odev/kontrol …) — Geri tuşu & yer imleri
    // =========================================================
    const RT = {
      teacher: { pre: "ogretmen", tabs: { guidance: "rehberlik", homework: "odev", entry: "giris", reports: "rapor", analytics: "analiz", admin: "ayarlar", comm: "iletisim", att: "yoklama", dagilim: "dagilim" } },
      student: { pre: "ogrenci", tabs: { stu_entry: "giris", stu_coach: "hedef", stu_homework: "odev", stu_analytics: "grafik", stu_exams: "deneme", stu_comm: "iletisim" } },
      parent: { pre: "veli", tabs: { ozet: "ozet", odev: "odev", mesaj: "mesaj" } }
    };
    const RT_HW = { kontrol: "kontrol", give: "ver", books: "kitaplar", test: "test", curr: "mufredat", pool: "havuz", students: "ogrenciler", check: "kontrol-liste", track: "takip" };
    const _rtInitHash = location.hash;
    let _rtBusy = false;
    const rtInv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
    function routeHash() {
      if (!currentUser) return "";
      const r = RT[currentUser.role]; if (!r) return "";
      const parts = [r.pre];
      if (currentUser.role === "parent") parts.push(r.tabs[state.activeParentTab || "ozet"] || "ozet");
      else if (currentUser.role === "student") parts.push(r.tabs[state.activeStudentTab || "stu_entry"] || "giris");
      else {
        if (document.getElementById("kbOv")) { parts.push("pano", kb.kind === "help" ? "sorular" : "odev"); return "#/" + parts.join("/"); }
        const t = state.activeTeacherTab || "guidance"; parts.push(r.tabs[t] || "rehberlik");
        if (t === "homework") parts.push(RT_HW[state.hwSubTab || "kontrol"] || "kontrol");
      }
      return "#/" + parts.join("/");
    }
    function syncHash(push = true) {
      if (_rtBusy || !currentUser) return;
      const h = routeHash(); if (!h || location.hash === h) return;
      try { history[push ? "pushState" : "replaceState"](null, "", location.pathname + location.search + h); } catch (_) {}
      document.title = "Ykp's Takip • " + h.slice(2).split("/").slice(1).join(" › ");
    }
    function routeValid(hash) { const p = String(hash || "").replace(/^#\/?/, "").split("/"); return currentUser && RT[currentUser.role] && p[0] === RT[currentUser.role].pre; }
    function applyRoute(hash) {
      if (!routeValid(hash)) return false;
      const p = String(hash).replace(/^#\/?/, "").split("/").map(decodeURIComponent);
      const r = RT[currentUser.role];
      _rtBusy = true;
      try {
        if (currentUser.role === "parent") { const k = rtInv(r.tabs)[p[1]]; if (k && k !== state.activeParentTab) _rt.switchParentTab(k); }
        else if (currentUser.role === "student") { const k = rtInv(r.tabs)[p[1]]; if (k && k !== state.activeStudentTab) _rt.switchSectionTab(k); }
        else {
          if (p[1] === "pano") { const kind = p[2] === "sorular" ? "help" : "hw"; if (!document.getElementById("kbOv") || kb.kind !== kind) _rt.kbOpen(kind); return true; }
          if (document.getElementById("kbOv")) _rt.kbClose();
          const k = rtInv(r.tabs)[p[1]];
          if (k && k !== state.activeTeacherTab) _rt.switchSectionTab(k);
          if (k === "homework" && p[2]) { const sk = rtInv(RT_HW)[p[2]]; if (sk && sk !== (state.hwSubTab || "kontrol")) _rt.switchHwSubTab(sk); }
        }
      } catch (e) { console.error("route", e); }
      finally { _rtBusy = false; }
      return true;
    }
    const _rt = { switchSectionTab, switchHwSubTab, switchParentTab, kbOpen, kbClose, afterLogin, logout };
    switchSectionTab = function (...a) { const r = _rt.switchSectionTab.apply(this, a); syncHash(); return r; };
    switchHwSubTab = function (...a) { const r = _rt.switchHwSubTab.apply(this, a); syncHash(); return r; };
    switchParentTab = function (...a) { const r = _rt.switchParentTab.apply(this, a); syncHash(); return r; };
    kbOpen = function (...a) { const wasOpen = !!document.getElementById("kbOv"); const r = _rt.kbOpen.apply(this, a); syncHash(!wasOpen); return r; };
    kbClose = function (...a) { const r = _rt.kbClose.apply(this, a); syncHash(); return r; };
    afterLogin = async function (...a) {
      const r = await _rt.afterLogin.apply(this, a);
      const want = location.hash || _rtInitHash;
      if (!(want && applyRoute(want))) syncHash(false); else syncHash(false);
      return r;
    };
    logout = async function (...a) {
      const r = await _rt.logout.apply(this, a);
      if (!currentUser) try { history.replaceState(null, "", location.pathname + location.search); document.title = "Ykp's Takip"; } catch (_) {}
      return r;
    };
    window.addEventListener("popstate", () => { if (currentUser && !applyRoute(location.hash)) syncHash(false); });

    initSupabaseClient();
    try { navigator.storage?.persist?.(); } catch (_) { /* desteklenmiyor */ }
    registerServiceWorker();
    renderInstallHint();
    renderNetStatus();
    (async () => {
      const resumed = await resumeSecureSession().catch(err => { console.error(err); return false; });
      if (navigator.onLine === false && supaClient) updateDbBadge(false, "Supabase: Çevrimdışı");
      if (!resumed && navigator.onLine !== false) detectAuthAvailability();
    })();
    setInterval(() => {
      if (currentUser?.role === "student") {
        renderStudentExamCountdownBanner();
      } else if (currentUser?.role === "parent") {
        const stu = getLinkedStudentForParent();
        if (stu) {
          const track = inferStudentTrack(stu);
          const targetDate = state.examDates?.[track] || "";
          const parts = getLiveCountdownPartsTr(targetDate);
          const cdStrip = document.getElementById("parentCountdownStrip");
          if (cdStrip && targetDate && parts && !parts.isPast) {
            const diffDays = diffDaysFromTodayTr(targetDate);
            cdStrip.innerHTML = `
              <div>
                <div class="exam-countdown-title">⏳ SINAVA KALAN SÜRE • ${escapeHtml(track)} GERİ SAYIM</div>
                <div class="exam-countdown-main">${escapeHtml(formatTurkishLongDate(targetDate))}</div>
                <div class="exam-countdown-sub">Öğrencinizin sınav hazırlık sürecini düzenli takip ediyorsunuz.</div>
              </div>
              <div class="exam-countdown-clock-row">
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.days}</div><div class="exam-clock-lbl">Gün</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.hours}</div><div class="exam-clock-lbl">Saat</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.minutes}</div><div class="exam-clock-lbl">Dakika</div></div>
                <div class="exam-clock-box"><div class="exam-clock-num">${parts.seconds}</div><div class="exam-clock-lbl">Saniye</div></div>
              </div>
              <div class="exam-countdown-pill">
                <div class="exam-countdown-days">${diffDays > 0 ? diffDays : (diffDays === 0 ? "BUGÜN" : Math.abs(diffDays))}</div>
                <div class="exam-countdown-days-lbl">${diffDays > 0 ? "GÜN KALDI" : (diffDays === 0 ? "SINAV GÜNÜ" : "GÜN GEÇTİ")}</div>
              </div>
            `;
          }
        }
      }
    }, 1000);
