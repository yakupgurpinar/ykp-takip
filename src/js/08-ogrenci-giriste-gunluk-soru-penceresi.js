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
          <div class="daily-prompt-head"><img src="img/mascot-astronaut-s.webp" decoding="async" alt="" /><div><h3>📝 Bugünkü sorularını girmedin</h3><small id="dailyPromptSub" class="muted"></small></div></div>
          <div id="dailyPromptBody"></div>
          <div class="row-actions" style="justify-content:flex-end;">
            <button type="button" onclick="closeDailyEntryPrompt()">Daha sonra</button>
            <button type="button" class="primary" onclick="saveDailyEntryPrompt()"><img class="si" src="img/si-kaydet.webp?v=8" alt="" /> Kaydet</button>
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
        <div class="ta-card ta-risk"><h4><img class="si" src="img/si-uyari.webp?v=8" alt="" /> Risk skoru yüksek ${badge(risky.length, "pill-red")}</h4>
          <div class="ta-chips">${risky.length ? risky.slice(0, 6).map(p => chip(p.student, String(p.risk.score))).join("") : `<small class="muted">Kritik uyarı yok</small>`}</div>${more(risky.length, "RISK")}</div>
        <div class="ta-card ta-task"><h4>📌 Bekleyen not / adım ${badge(pending.length + helpN, "pill-blue")}</h4>
          <div class="ta-chips">${pending.length ? pending.slice(0, 6).map(s => chip(s, s.studentFeedback || s.parentNoteToTeacher ? "💬" : "🎯")).join("") : `<small class="muted">Bekleyen yok</small>`}</div>
          ${helpN ? `<div class="ta-more"><button type="button" class="link-btn" onclick="document.getElementById('teacherHelpPanel').open=true; document.getElementById('teacherHelpPanel').scrollIntoView({behavior:'smooth'})">🆘 ${helpN} takıldım sorusu bekliyor →</button></div>` : ""}${more(pending.length, "PENDING_TASK")}</div>`;
    }

    // =========================================================
    // 📊 KADEMEYE GÖRE DERS DAĞILIMI (öğretmen/admin ana sayfa)
    // =========================================================
    const dgState = { scope: "ALL", period: "day", tab: "", date: "", sort: "name" };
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
      const t = inferStudentTrack(stu), g = studentGrade(stu);
      if (t === "ORTA" || t === "LGS") return g >= 5 && g <= 8 ? "g" + g : (t === "LGS" ? "g8" : "orta");
      if (t === "LISE") return g >= 9 && g <= 11 ? "g" + g : "lise";
      const f = inferStudentFieldType(stu);
      return f === "EA" ? "ea" : (f === "SOZ" ? "soz" : "say");
    }
    const DG_GROUPS = [
      ...[5, 6, 7].map(n => ({ k: "g" + n, tab: `${n}. Sınıf`, title: `${n}. Sınıf`, sub: "Ortaokul", subs: () => ORTA_SUBJECTS })),
      { k: "g8", tab: "8. Sınıf (LGS)", title: "8. Sınıf", sub: "LGS", subs: () => LGS_SUBJECTS },
      { k: "orta", tab: "Ortaokul (sınıfı girilmemiş)", title: "Ortaokul — sınıfı girilmemiş", sub: "Ortaokul", mixed: true, subs: () => Array.from(new Set([...LGS_SUBJECTS, ...ORTA_SUBJECTS])) },
      ...[9, 10, 11].map(n => ({ k: "g" + n, tab: `${n}. Sınıf`, title: `${n}. Sınıf`, sub: "Lise", subs: () => LISE_SUBJECTS })),
      { k: "lise", tab: "Lise (sınıfı girilmemiş)", title: "Lise — sınıfı girilmemiş", sub: "Lise", mixed: true, subs: () => LISE_SUBJECTS },
      { k: "say", tab: "12 • Sayısal", title: "12. Sınıf / Mezun — Sayısal", sub: "YKS", subs: () => DG_FIELD_SUBJ.SAY },
      { k: "ea", tab: "12 • Eşit Ağırlık", title: "12. Sınıf / Mezun — Eşit Ağırlık", sub: "YKS", subs: () => DG_FIELD_SUBJ.EA },
      { k: "soz", tab: "12 • Sözel", title: "12. Sınıf / Mezun — Sözel", sub: "YKS", subs: () => DG_FIELD_SUBJ.SOZ }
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
        if (g.k === "orta" || g.k === "g8" || /^g[567]$/.test(g.k)) {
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

    function dgNameHtml(n) {
      const p = String(n || "").trim().split(/\s+/).filter(Boolean);
      if (p.length < 2) return `<span class="dg-nm"><b>${escapeHtml(p[0] || "")}</b></span>`;
      const last = p.pop();
      return `<span class="dg-nm" title="${escapeHtml(String(n))}"><b>${escapeHtml(p.join(" "))}</b><small>${escapeHtml(last)}</small></span>`;
    }
    function dgInitials(n) { const p = String(n || "?").trim().split(/\s+/); return ((p[0] || "")[0] || "?").toLocaleUpperCase("tr-TR") + ((p.length > 1 ? p[p.length - 1][0] : "") || "").toLocaleUpperCase("tr-TR"); }
    function dgAvHue(n) { let h = 0; for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
    // ===== Ferah KPI kartları (tüm sayfalar) =====
    function ferahDonut(pct, top, label) {
      const C = 2 * Math.PI * 26, v = Math.max(0, Math.min(100, Math.round(pct || 0)));
      return `<svg class="dg-donut" viewBox="0 0 64 64" aria-label="${escapeHtml(label || "")}"><circle cx="32" cy="32" r="26" class="t"/><circle cx="32" cy="32" r="26" class="v" stroke-dasharray="${(C * v / 100).toFixed(1)} ${C.toFixed(1)}"/><text x="32" y="29">${escapeHtml(String(top))}</text><text x="32" y="41" class="p">%${v}</text></svg>`;
    }
    function ferahSpark(vals, label) {
      const a = (vals || []).map(v => Number(v) || 0); if (a.length < 2) return "";
      const mx = Math.max(1, ...a), mn = Math.min(0, ...a), step = 120 / (a.length - 1);
      const y = v => (34 - (v - mn) / (mx - mn || 1) * 30).toFixed(1);
      return `<svg class="dg-spark" viewBox="0 0 120 38" aria-label="${escapeHtml(label || "")}"><polyline points="${a.map((v, i) => `${(i * step).toFixed(0)},${y(v)}`).join(" ")}"/><circle cx="120" cy="${y(a[a.length - 1])}" r="3.5"/></svg>`;
    }
    // items: [{ ico, k: 1..5, label, value, unit, extra }]
    function ferahKpis(items) {
      const list = (items || []).filter(Boolean); if (!list.length) return "";
      return `<div class="dg-kpis no-ico" style="--kc:${list.length}">${list.map(it => `<div class="dg-kpi"><span class="dg-kpi-ico k${it.k || 1}">${it.ico}</span><div><small>${escapeHtml(it.label)}</small><b>${it.value}${it.unit ? ` <em>${escapeHtml(it.unit)}</em>` : ""}</b></div>${it.extra || ""}</div>`).join("")}</div>`;
    }
    function ferahMount(id, beforeEl, html) {
      if (!beforeEl) return; let el = document.getElementById(id);
      if (!el) { el = document.createElement("div"); el.id = id; beforeEl.parentNode.insertBefore(el, beforeEl); }
      el.innerHTML = html;
    }
    function dgKpiHtml(groups) {
      const rows = groups.flatMap(g => g.rows);
      if (!rows.length) return "";
      const total = rows.reduce((a, r) => a + r.total, 0);
      const active = rows.filter(r => r.total > 0).length;
      const pct = Math.round(active / rows.length * 100);
      const top = rows.slice().sort((a, b) => b.streak - a.streak)[0];
      const avg = Math.round(total / rows.length);
      // son 7 günün günlük toplamları (seçili öğrenciler)
      const ids = new Set(rows.map(r => r.s.id));
      const days = Array.from({ length: 7 }, (_, i) => todayStr(i - 6));
      const daily = days.map(d => state.logs.filter(l => l.date === d && ids.has(l.studentId)).reduce((a, l) => a + Object.values(l.counts || {}).reduce((x, y) => x + (Number(y) || 0), 0), 0));
      const mx = Math.max(1, ...daily);
      const pts = daily.map((v, i) => `${(i * 20).toFixed(0)},${(34 - v / mx * 30).toFixed(1)}`).join(" ");
      const C = 2 * Math.PI * 26;
      return `<div class="dg-kpis no-ico">
        <div class="dg-kpi"><span class="dg-kpi-ico k1">🎯</span><div><small>Toplam Çözülen Soru</small><b>${total.toLocaleString("tr-TR")} <em>Soru</em></b></div>
          <svg class="dg-donut" viewBox="0 0 64 64" aria-label="Aktif öğrenci oranı"><circle cx="32" cy="32" r="26" class="t"/><circle cx="32" cy="32" r="26" class="v" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}"/><text x="32" y="29">${active}/${rows.length}</text><text x="32" y="41" class="p">%${pct}</text></svg></div>
        <div class="dg-kpi"><span class="dg-kpi-ico k2">🔥</span><div><small>En Yüksek Seri</small><b>${top && top.streak ? escapeHtml(String(top.s.name).split(/\s+/)[0]) + ` <em>(${top.streak} gün)</em>` : "—"}</b></div><span class="dg-fire">🔥</span></div>
        <div class="dg-kpi"><span class="dg-kpi-ico k3">📈</span><div><small>Öğrenci Başına Ortalama</small><b>${avg.toLocaleString("tr-TR")} <em>Soru</em></b></div>
          <svg class="dg-spark" viewBox="0 0 120 38" aria-label="Son 7 gün"><polyline points="${pts}"/><circle cx="120" cy="${(34 - daily[6] / mx * 30).toFixed(1)}" r="3.5"/></svg></div>
      </div>`;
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
        <div class="dg-head dg2">
          <h3 class="dg-title h-with-ico"><img class="h-ico" src="img/nv-dagilim.webp?v=8" alt="" width="30" height="30" />Ders Dağılımı</h3>
          <div class="dg2-bar">
            <div class="dg2-seg" role="tablist" aria-label="Dönem">${[["day", "Gün"], ["week", "Hafta"], ["month", "Ay"], ["all", "Tümü"]].map(([v, l]) => `<button type="button" class="${dgState.period === v ? "on" : ""}" onclick="dgState.period='${v}'; renderDagilim()">${l}</button>`).join("")}</div>
            ${dgState.period === "day" ? `<div class="dg2-date"><button type="button" title="Önceki gün" onclick="dgShiftDay(-1)">‹</button><label><span>${escapeHtml(dgDate() === todayStr(0) ? "Bugün" : formatTurkishLongDate(dgDate()).split(" ").slice(0, 2).join(" "))}</span><input type="date" value="${dgDate()}" max="${todayStr(0)}" onchange="dgState.date=this.value; renderDagilim()" aria-label="Tarih" /></label><button type="button" title="Sonraki gün" onclick="dgShiftDay(1)" ${dgDate() >= todayStr(0) ? "disabled" : ""}>›</button></div>` : `<div class="dg2-date dg2-per"><label><span>${escapeHtml(DG_PERIOD_LABEL[dgState.period])}</span></label></div>`}
            ${currentUser.superAdmin ? `<label class="dg2-scope"><select aria-label="Öğrenciler" onchange="dgState.scope=this.value; dgState.tab=''; renderDagilim()">${scopeOpts.map(([v, l]) => `<option value="${v}" ${dgState.scope === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>` : ""}
            <div class="dg2-ic">
              <button type="button" onclick="exportDagilimExcel()" title="Excel indir">⤓</button>
              <button type="button" onclick="printSection('dg', 'Ders Dağılımı')" title="Yazdır">🖨</button>
              <button type="button" onclick="syncFromSupabase(true).then(renderDagilim)" title="Yenile">⟳</button>
            </div>
          </div>
        </div>
        <div class="dg-tabs" role="tablist">
          <button type="button" role="tab" class="${!dgState.tab ? "on" : ""}" onclick="dgState.tab=''; renderDagilim()">Tümü (${groups.reduce((a, g) => a + g.rows.length, 0)} Öğrenci)</button>
          ${groups.map(g => `<button type="button" role="tab" class="${dgState.tab === g.k ? "on" : ""}" onclick="dgState.tab='${g.k}'; renderDagilim()">${escapeHtml(g.tab)} (${g.rows.length} Öğrenci)</button>`).join("")}
        </div>
        ${shown.length ? shown.map(g => `
          <div class="dg-card">
            <div class="dg-card-title dg-ct2"><span class="dg-ct-n">${escapeHtml(g.title)}</span><span class="dg-ct-sub">${escapeHtml(g.sub || "")}</span>${(() => { const tot = g.rows.reduce((a, r) => a + r.total, 0), act = g.rows.filter(r => r.total > 0).length, avg = g.rows.length ? Math.round(tot / g.rows.length) : 0; return `<span class="dg-ct-st"><span>👥 <b>${g.rows.length}</b> öğrenci</span><span>✅ <b>${act}</b> aktif</span><span>📝 <b>${tot.toLocaleString("tr-TR")}</b> soru</span><span>⌀ <b>${avg}</b> / öğrenci</span></span>`; })()}</div>
            <div class="dg-scroll"><table class="dg-table">
              <thead><tr><th class="dg-sb">Sıra</th>${g.mixed ? '<th class="dg-kd">Kademe</th>' : ""}<th class="dg-name dg-sortable" onclick="dgState.sort=dgState.sort==='total'?'name':'total'; renderDagilim()" title="Sıralamayı değiştir">Öğrenci ${dgState.sort === "total" ? "↓ toplam" : "A→Z"}</th><th class="dg-sb">Şube</th>${g.subs.map(s => `<th title="${escapeHtml(s)}">${escapeHtml(dgShort(s))}</th>`).join("")}<th class="dg-tot-h">Toplam <span class="dg-tot-sum">(${g.rows.reduce((a, r) => a + r.total, 0).toLocaleString("tr-TR")})</span></th></tr></thead>
              <tbody>${g.rows.map((r, i) => { const [kl, kc] = dgKademeLabel(r.s); return `<tr onclick="openStudentDetailModal('${escapeHtml(r.s.id)}')">
                <td class="dg-muted dg-rank${r.total > 0 && r.rank <= 3 ? " dg-top dg-top" + r.rank : ""}">#${r.rank}</td>${g.mixed ? `<td class="dg-kd"><span class="dg-k ${kc}">${escapeHtml(kl)}</span></td>` : ""}<td class="dg-name"><span class="dg-who"><span class="dg-av" style="--av:${dgAvHue(r.s.name)}">${escapeHtml(dgInitials(r.s.name))}${r.streak ? `<i class="dg-av-seri no-ico" title="${r.streak} gün kesintisiz seri">🔥${r.streak}</i>` : ""}</span>${dgNameHtml(r.s.name)}</span></td><td class="dg-sb">${escapeHtml(r.s.branch || "")}</td>
                ${g.subs.map((s, si) => { const v = r.c[s] || 0; return v ? `<td class="dg-num"><span class="dg-chip dg-c${si % 8}" style="--h:${(g.mx[s] ? v / g.mx[s] : 0).toFixed(2)}">${v}</span></td>` : `<td class="dg-zero">0</td>`; }).join("")}<td class="dg-tot"><b>${r.total} <small>Soru</small></b><i class="dg-bar"><i style="width:${(g.rows[0] && Math.max(...g.rows.map(x => x.total)) ? Math.round(r.total / Math.max(...g.rows.map(x => x.total)) * 100) : 0)}%"></i></i></td></tr>`; }).join("")}</tbody>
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
          <button type="button" class="primary" onclick="saveTeacherEdit('${escapeHtml(username)}')"><img class="si" src="img/si-kaydet.webp?v=8" alt="" /> Kaydet</button>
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
      if (!t || !await uiConfirm(`${t.name} için yeni geçici şifre oluşturulsun mu? Eski şifre geçersiz olur.`)) return;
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
      if (!await uiConfirm(`${t.name} (${username}) öğretmen hesabı kalıcı olarak silinsin mi?${ct.length ? `\n\n${ct.length} sınıf-ders ataması da kaldırılır.` : ""}\nBu işlem geri alınamaz.`)) return;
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
        <div class="row-actions"><button type="button" class="primary" onclick="updateOwnTeacherPassword('dlgNewPw', 'dlgNewPw2')"><img class="si" src="img/si-kaydet.webp?v=8" alt="" /> Şifremi Güncelle</button></div>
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
      if (await pwLeakBlock(p1)) return;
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
      if (ndState.rows === null) { box.innerHTML = `<div class="skel-lines" aria-label="Yükleniyor"><i></i><i></i><i></i></div>`; loadNotifyDevices(); return; }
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
            <td><button type="button" class="chip-btn" style="color:var(--danger);" onclick="removeNotifyDevice('${String(r.chat_id)}', '${escapeHtml(r.username)}', '${escapeHtml(r.role)}')"><img class="si" src="img/si-sil.webp?v=8" alt="" /> Kaldır</button></td></tr>`).join("")).join("")}
        </tbody></table></div>` : `<small class="muted">Bağlı cihaz yok.</small>`}`;
    }
    async function removeNotifyDevice(chatId, username, role) {
      if (!currentUser?.superAdmin) return;
      const who = ndWho({ username, role });
      if (!await uiConfirm(chatId ? `${who} için bu cihaz bildirim listesinden tamamen kaldırılsın mı?` : `${who} için TÜM bağlı cihazlar kaldırılsın mı?`)) return;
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
    function openStudentMoreTabs() {
      const cur = state.activeStudentTab;
      const tile = (k, ic, l, fn) => `<button type="button" class="more-tile ${k === cur ? "on" : ""}" onclick="closeHwDialog(); ${fn}"><img src="img/${ic}.webp?v=8" alt="" width="40" height="40" /><span>${l}</span></button>`;
      hwDialog("⋯ Diğer bölümler", `<div class="more-grid">
        ${tile("stu_analytics", "nv-grafik", "Grafik & Sıralama", "switchSectionTab('stu_analytics')")}
        ${tile("stu_exams", "nv-deneme", "Denemelerim", "switchSectionTab('stu_exams')")}
        ${tile("", "sy-sifrem", "Şifremi değiştir", "switchSectionTab('stu_entry', 'stuPwSummary')")}
        ${tile("", "nv-profil", "Görünüm", "openSkinPicker()")}
      </div>`);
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
      document.getElementById("quickSearchBtn")?.classList.toggle("hidden", !currentUser);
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
      const dark = document.body.classList.contains("dark-theme");
      const linked = authState.active && typeof myTelegramLinks === "function" && myTelegramLinks(headerTgRole()).length > 0;
      const canInstall = !document.getElementById("installAppBtn")?.classList.contains("hidden");
      const who = currentUser.role === "parent" ? `Veli • ${escapeHtml(getLinkedStudentForParent()?.name || "")}` : escapeHtml(currentUser.name || "");
      // Sayfada zaten görünen bir kısayolu menüde tekrar gösterme
      const shownElsewhere = fn => [...document.querySelectorAll("[onclick]")].some(e => !e.closest("#profileMenu") && (e.getAttribute("onclick") || "").trim() === fn && (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null));
      const item = (ic, t, fn, extra = "") => shownElsewhere(fn) ? "" : `<button type="button" role="menuitem" onclick="closeProfileMenu(); ${fn}"><span>${siFor(ic) || ic}</span>${t}${extra}</button>`;
      const m = document.createElement("div");
      m.id = "profileMenu"; m.className = "profile-menu"; m.setAttribute("role", "menu");
      m.innerHTML = `<div class="pm-head"><b>${who}</b><small>${roleLabel()}${currentUser.branch ? " • " + escapeHtml(currentUser.branch) : ""}</small><small class="pm-sync">${escapeHtml(document.getElementById("dbStatusBadge")?.textContent || "")} • ${escapeHtml(document.getElementById("lastSyncBadge")?.textContent || "")}</small></div>
        ${realSA() ? item(state.adminMode === "teacher" ? "🛡️" : "👤", state.adminMode === "teacher" ? "Yönetici görünümüne geç" : "Öğretmen görünümüne geç (derslerim)", "setAdminMode(state.adminMode === 'teacher' ? 'admin' : 'teacher')") : ""}
        ${item("🔔", linked ? "Bildirimler (açık)" : "Bildirimleri aç", "openHeaderTg()", !linked && authState.active ? `<i class="pm-dot"></i>` : "")}
        ${isT ? item("🔐", "Şifremi değiştir", "openOwnPasswordDialog()") : ""}
        ${isS ? item("🔐", "Şifremi değiştir", "switchSectionTab('stu_entry', 'stuPwSummary')") : ""}
        ${typeof isPlatformAdmin === "function" && isPlatformAdmin() ? item("🛰️", "Platform Yönetimi" + (authState.schoolName ? " · " + escapeHtml(authState.schoolName) : ""), "openSchoolsPanel()") : ""}
        ${item("🔍", "Hızlı arama <kbd>Ctrl K</kbd>", "openQuickSearch()")}
        ${item(dark ? "☀️" : "🌙", dark ? "Açık tema" : "Koyu tema", "toggleThemeMode(); syncProfileHeader()")}
        ${item("🎨", "Görünüm: " + escapeHtml(skinLabel()), "openSkinPicker()")}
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
