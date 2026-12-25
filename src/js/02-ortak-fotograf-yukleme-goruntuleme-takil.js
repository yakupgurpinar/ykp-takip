    // =========================================================
    // ORTAK: FOTOĞRAF YÜKLEME & GÖRÜNTÜLEME (Takıldım / cevaplar)
    // =========================================================
    async function uploadAppPhoto(ownerUsername, prefix, file) {
      if (useCloudPhotos() && navigator.onLine !== false) {
        const { blob } = await compressImageFile(file, 1280, 0.72);
        const path = `${ownerUsername}/${prefix}_${Date.now()}.jpg`;
        const { error } = await supaClient.storage.from(MISTAKE_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) throw new Error(error.message || "Fotoğraf yüklenemedi.");
        return { path, data: null };
      }
      if (useCloudPhotos()) throw new Error("İnternet yokken fotoğraflı soru gönderilemiyor. Bağlantı gelince tekrar deneyin.");
      const { dataUrl } = await compressImageFile(file, 720, 0.6);
      return { path: null, data: dataUrl };
    }

    const BLANK_GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
    function appThumbHtml(path, data, caption, cls = "help-thumb") {
      if (!path && !data) return "";
      const cap = escapeHtml(caption || "");
      return data
        ? `<img class="${cls}" alt="Fotoğraf" src="${escapeHtml(data)}" data-cap="${cap}" onclick="openImageLightbox(this.src, this.dataset.cap)" />`
        : `<img class="${cls}" alt="Fotoğraf" src="${BLANK_GIF}" data-ph-path="${escapeHtml(path)}" data-cap="${cap}" onclick="openImageLightbox(this.src, this.dataset.cap)" />`;
    }

    async function hydratePathThumbs(root) {
      for (const img of (root || document).querySelectorAll("img[data-ph-path]")) {
        const url = await getMistakePhotoUrl({ photoPath: img.dataset.phPath });
        if (url) { img.src = url; img.removeAttribute("data-ph-path"); }
      }
    }

    function openImageLightbox(src, caption) {
      if (!src || src === BLANK_GIF) return;
      document.getElementById("photoLightbox")?.remove();
      const box = document.createElement("div");
      box.id = "photoLightbox";
      box.className = "photo-lightbox";
      box.setAttribute("role", "dialog");
      box.innerHTML = `<img src="${escapeHtml(src)}" alt="Fotoğraf" /><div class="cap">${escapeHtml(caption || "")}</div>
        <button type="button" onclick="document.getElementById('photoLightbox')?.remove()">✕ Kapat</button>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
    }

    function fmtDateTimeTr(iso) {
      if (!iso) return "";
      const d = new Date(iso);
      if (isNaN(d)) return String(iso);
      return d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    }

    function usingCloudData() { return Boolean(supaClient && authState.active); }

    async function loadExtrasFromCloud() {
      if (!usingCloudData()) return;
      try {
        const [h, a, s] = await Promise.all([
          supaClient.from("help_requests").select("*").order("created_at", { ascending: false }).limit(300),
          supaClient.from("assignments").select("id, title, track, branch, subject, topic, question_count, due_date, active, created_by, created_at").order("created_at", { ascending: false }).limit(200),
          supaClient.from("assignment_submissions").select("*").order("submitted_at", { ascending: false }).limit(3000)
        ]);
        if (!h.error) state.helpRequests = h.data || [];
        if (!a.error) state.assignments = (a.data || []).map(x => ({ ...x, answer_key: (state.assignments || []).find(o => o.id === x.id)?.answer_key || "" }));
        if (!s.error) state.submissions = s.data || [];
        saveState();
      } catch (err) { cloudLoadFail("ek veriler", err); }
    }

    // =========================================================
    // TAKILDIM KUTUSU
    // =========================================================
    function myHelpRequests(stu) {
      return (state.helpRequests || []).filter(h => h.student_username === stu.username)
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    }

    function renderStudentHelp() {
      const box = document.getElementById("stuHelpBox");
      if (!box || currentUser?.role !== "student") return;
      const keepNote = document.getElementById("helpNote")?.value || "";
      setTimeout(() => { const n = document.getElementById("helpNote"); if (n && !n.value && keepNote) n.value = keepNote; }, 0);
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subjects = getDailySubjectsForTrack(inferStudentTrack(stu));
      const list = myHelpRequests(stu).filter(h => h.status !== "closed").slice(0, 10);
      const answered = list.filter(h => h.status === "answered").length;
      const badge = document.getElementById("stuHelpBadge");
      if (badge) { badge.textContent = answered ? `${answered} cevap` : ""; badge.classList.toggle("hidden", !answered); }
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Çözemediğin sorunun fotoğrafını çek ya da kısaca yaz; öğretmenin cevabı buraya (ve bağlıysan Telegram'a) gelir.</small>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items:end;">
          <div><label for="helpSubject">Ders</label><select id="helpSubject" onchange="refreshHelpTopicList()">${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
          <div><label for="helpTopic">Konu</label><input id="helpTopic" list="helpTopicList" autocomplete="off" placeholder="Örn: Üslü İfadeler" /><datalist id="helpTopicList"></datalist></div>
          <div><label for="helpPhoto">📷 Soru fotoğrafı</label><input id="helpPhoto" type="file" accept="image/*" capture="environment" /></div>
        </div>
        <label for="helpNote" style="margin-top:8px;">Nerede takıldın?</label>
        <textarea id="helpNote" rows="2" maxlength="600" placeholder="Örn: 2. adımda üsleri nasıl topladığımı anlamadım"></textarea>
        <div class="row-actions"><button type="button" class="primary" id="helpSendBtn" onclick="submitHelpRequest()">🆘 Öğretmene Gönder</button></div>
        ${list.length ? list.map(h => `
          <div class="help-card ${h.status}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <strong>${escapeHtml(h.subject)}${h.topic ? " – " + escapeHtml(h.topic) : ""}</strong>
              <span class="pill ${h.status === "answered" ? "pill-green" : "pill-amber"}">${h.status === "answered" ? "Cevaplandı" : "Bekliyor"}</span>
            </div>
            <div style="display:flex; gap:10px; margin-top:6px; align-items:flex-start;">
              ${appThumbHtml(h.photo_path, h.photo_data, "Sorum")}
              <div style="font-size:0.86rem;">${escapeHtml(h.note || "")}<div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(fmtDateTimeTr(h.created_at))}</div></div>
            </div>
            ${h.status === "answered" ? `
              <div style="margin-top:8px; padding:8px; border-radius:8px; background:var(--pill-green-bg);">
                <div style="font-size:0.78rem; font-weight:700;">🧑‍🏫 ${escapeHtml(h.answered_by || "Öğretmen")} • ${escapeHtml(fmtDateTimeTr(h.answered_at))}</div>
                <div style="display:flex; gap:10px; margin-top:4px; align-items:flex-start;">
                  ${appThumbHtml(h.answer_photo_path, h.answer_photo_data, "Öğretmenin cevabı")}
                  <div style="font-size:0.88rem;">${escapeHtml(h.answer_text || "")}</div>
                </div>
              </div>
              <div class="row-actions" style="margin-top:6px;"><button type="button" class="chip-btn" onclick="closeHelpRequest('${escapeHtml(h.id)}')"><img class="si" src="img/si-onay.webp?v=8" alt="" /> Anladım, kapat</button></div>` : ""}
          </div>`).join("") : ""}`;
      refreshHelpTopicList();
      hydratePathThumbs(box);
    }

    function refreshHelpTopicList() {
      const sub = document.getElementById("helpSubject")?.value;
      const dl = document.getElementById("helpTopicList");
      if (dl) dl.innerHTML = getTopicsForSubject(sub).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    async function submitHelpRequest() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subject = document.getElementById("helpSubject")?.value || "";
      const topicRaw = (document.getElementById("helpTopic")?.value || "").trim();
      const note = (document.getElementById("helpNote")?.value || "").trim();
      const file = document.getElementById("helpPhoto")?.files?.[0];
      if (!note && !file) return alert("Lütfen sorunun fotoğrafını ekleyin ya da nerede takıldığınızı yazın.");
      const btn = document.getElementById("helpSendBtn");
      if (btn) btn.disabled = true;
      try {
        let photo = { path: null, data: null };
        if (file) photo = await uploadAppPhoto(stu.username || stu.studentNo, "help", file);
        const row = { student_username: stu.username, subject, topic: topicRaw ? matchCatalogTopic(subject, topicRaw) : "", note: note.slice(0, 600), photo_path: photo.path, status: "open" };
        if (usingCloudData()) {
          if (navigator.onLine === false) throw new Error("İnternet bağlantısı yok; soruyu bağlantı gelince gönderebilirsin.");
          const { data, error } = await supaClient.from("help_requests").insert(row).select().single();
          if (error) throw new Error(error.message);
          state.helpRequests = [data, ...(state.helpRequests || [])];
        } else {
          state.helpRequests = [{ ...row, id: "h_" + Date.now(), photo_data: photo.data, created_at: new Date().toISOString() }, ...(state.helpRequests || [])];
        }
        saveState();
        ["helpNote", "helpTopic", "helpPhoto"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        renderStudentHelp();
        showNotice("Sorun öğretmenine gönderildi. Cevap gelince burada göreceksin.");
      } catch (err) {
        alert(err.message || "Gönderilemedi.");
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async function closeHelpRequest(id) {
      const h = (state.helpRequests || []).find(x => x.id === id);
      if (!h) return;
      if (currentUser?.role !== "teacher" && h.student_username !== currentUser?.username) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("help_requests").update({ status: "closed" }).eq("id", id);
        if (error) return alert(error.message);
      }
      h.status = "closed";
      saveState();
      currentUser?.role === "teacher" ? renderTeacherHelp() : renderStudentHelp();
    }

    function renderTeacherHelp() {
      const box = document.getElementById("teacherHelpBox");
      if (!box || currentUser?.role !== "teacher") return;
      const drafts = {};
      box.querySelectorAll("textarea[id^=ans_]").forEach(t => { if (t.value) drafts[t.id] = t.value; });
      setTimeout(() => Object.entries(drafts).forEach(([k, v]) => { const t = document.getElementById(k); if (t && !t.value) t.value = v; }), 0);
      const mine = new Map(state.students.map(s => [s.username, s]));
      const list = (state.helpRequests || []).filter(h => mine.has(h.student_username) && h.status !== "closed")
        .sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, 30);
      const open = list.filter(h => h.status === "open").length;
      const badge = document.getElementById("tchHelpBadge");
      if (badge) { badge.textContent = open ? `${open} yeni` : ""; badge.classList.toggle("hidden", !open); }
      if (open) document.getElementById("teacherHelpPanel")?.setAttribute("open", "");
      const kbBar = `<button type="button" class="kb-open-bar" onclick="kbOpen('help')">${si("mesaj", "si-lg")}<span><b>Soru panosunu aç</b><small>Fotoğrafın üzerine işaretleyerek cevapla • ${open} yeni soru</small></span><em>→</em></button>`;
      if (!list.length) {
        box.innerHTML = kbBar + emptyStateHtml("🆘", "Bekleyen soru yok", "Öğrenciler 'Takıldım' bölümünden soru gönderdiğinde burada ve Telegram'da görünür.");
        return;
      }
      box.innerHTML = kbBar + list.map(h => {
        const s = mine.get(h.student_username);
        return `
          <div class="help-card ${h.status}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(s?.name || h.student_username)}</strong> <small style="color:var(--muted);">${escapeHtml(s?.branch || "")} • ${escapeHtml(fmtDateTimeTr(h.created_at))}</small></span>
              <span class="pill ${h.status === "open" ? "pill-red" : "pill-green"}">${h.status === "open" ? "Cevap bekliyor" : "Cevaplandı"}</span>
            </div>
            <div style="font-weight:700; margin-top:4px;">${escapeHtml(h.subject)}${h.topic ? " – " + escapeHtml(h.topic) : ""}</div>
            <div style="display:flex; gap:10px; margin-top:6px; align-items:flex-start;">
              ${appThumbHtml(h.photo_path, h.photo_data, `${s?.name || ""} • ${h.subject}`)}
              <div style="font-size:0.88rem;">${escapeHtml(h.note || "")}</div>
            </div>
            ${h.status === "open" ? `
              <label for="ans_${escapeHtml(h.id)}" style="margin-top:8px;">Cevabınız</label>
              <textarea id="ans_${escapeHtml(h.id)}" rows="2" maxlength="1500" placeholder="Kısa açıklama ya da ipucu..."></textarea>
              <div class="grid" style="grid-template-columns: 1fr auto auto; align-items:end; gap:8px;">
                <div><label for="ansp_${escapeHtml(h.id)}">📷 Çözüm fotoğrafı (isteğe bağlı)</label><input id="ansp_${escapeHtml(h.id)}" type="file" accept="image/*" capture="environment" /></div>
                <button type="button" class="success" onclick="answerHelpRequest('${escapeHtml(h.id)}')">Cevapla</button>
                <button type="button" class="chip-btn" onclick="closeHelpRequest('${escapeHtml(h.id)}')">Kapat</button>
              </div>` : `
              <div style="margin-top:6px; font-size:0.84rem; color:var(--muted);">Cevap: ${escapeHtml(h.answer_text || "(fotoğraflı)")}</div>`}
          </div>`;
      }).join("");
      hydratePathThumbs(box);
    }

    async function answerHelpRequest(id) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const h = (state.helpRequests || []).find(x => x.id === id);
      if (!h) return;
      const text = (document.getElementById("ans_" + id)?.value || "").trim();
      const file = document.getElementById("ansp_" + id)?.files?.[0];
      if (!text && !file) return alert("Lütfen bir açıklama yazın ya da çözüm fotoğrafı ekleyin.");
      try {
        let photo = { path: null, data: null };
        if (file) photo = await uploadAppPhoto(h.student_username, "cevap", file);
        const patch = { status: "answered", answer_text: text, answer_photo_path: photo.path, answered_by: currentUser.name || currentUser.username, answered_at: new Date().toISOString() };
        if (usingCloudData()) {
          const { error } = await supaClient.from("help_requests").update(patch).eq("id", id);
          if (error) throw new Error(error.message);
        }
        Object.assign(h, patch, photo.data ? { answer_photo_data: photo.data } : {});
        saveState();
        renderTeacherHelp();
        showNotice("Cevap gönderildi; öğrenci Telegram'a bağlıysa bildirim de aldı.");
      } catch (err) {
        alert(err.message || "Cevap gönderilemedi.");
      }
    }

    // =========================================================
    // ÖDEV & TEST DAĞITIMI
    // =========================================================
    const asgOptions = track => isYksFam(track) ? ["A", "B", "C", "D", "E"] : ["A", "B", "C", "D"];
    let asgDraftAnswers = {};

    function eligibleStudentsFor(a) {
      return state.students.filter(s => inferStudentTrack(s) === a.track && (!a.branch || s.branch === a.branch));
    }
    function submissionOf(a, username) {
      return (state.submissions || []).find(x => x.assignment_id === a.id && x.student_username === username);
    }
    function cleanKey(k) { return String(k || "").toUpperCase().replace(/[^A-EX]/g, ""); }

    function renderStudentAssignments() {
      const box = document.getElementById("stuAssignmentsBox");
      if (!box || currentUser?.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const track = inferStudentTrack(stu);
      const today = todayStr(0);
      const list = (state.assignments || []).filter(a => a.active !== false && a.track === track && (!a.branch || a.branch === stu.branch))
        .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));
      const pending = list.filter(a => !submissionOf(a, stu.username));
      const badge = document.getElementById("stuAsgBadge");
      if (badge) { badge.textContent = pending.length ? `${pending.length} bekliyor` : ""; badge.classList.toggle("hidden", !pending.length); }
      if (!list.length) {
        box.innerHTML = emptyStateHtml("📚", "Atanmış ödev yok", "Öğretmenin test atadığında burada görünür; cevaplarını işaretleyip anında puanını görürsün.");
        return;
      }
      const opts = asgOptions(track);
      box.innerHTML = list.map(a => {
        const sub = submissionOf(a, stu.username);
        const late = a.due_date && a.due_date < today;
        const soon = a.due_date && !late && diffDaysFromTodayTr(a.due_date) <= 1;
        const head = `<div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span><strong>${escapeHtml(a.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(a.subject)}${a.topic ? " – " + escapeHtml(a.topic) : ""} • ${a.question_count} soru</small></span>
            ${sub ? `<span class="pill pill-green">${Number(sub.net).toFixed(2)} net</span>` : `<span class="pill ${late ? "pill-red" : (soon ? "pill-amber" : "pill-blue")}">${a.due_date ? (late ? "Süresi geçti: " : "Son gün: ") + escapeHtml(a.due_date.slice(8) + "." + a.due_date.slice(5, 7)) : "Süre yok"}</span>`}
          </div>`;
        if (sub) {
          const key = cleanKey(sub.key_revealed || a.answer_key || "");
          return `<div class="asg-card done">${head}
            <div style="font-size:0.84rem; margin-top:4px;">✅ ${sub.correct} doğru • ❌ ${sub.wrong} yanlış • ⬜ ${sub.blank} boş</div>
            ${key ? `<details style="margin-top:6px;"><summary style="font-size:0.8rem; cursor:pointer;">Cevaplarımı anahtarla karşılaştır</summary><div class="bubble-grid">${[...Array(a.question_count)].map((_, i) => {
              const my = (sub.answers || "")[i] || "-"; const k = key[i] || "";
              return `<div class="bubble-row"><span class="qn">${i + 1}</span>${opts.map(o => `<span class="bubble ${my === o ? (o === k || k === "X" ? "ok" : "bad") : (o === k ? "key" : "")}" style="display:inline-flex; align-items:center; justify-content:center;">${o}</span>`).join("")}</div>`;
            }).join("")}</div></details>` : ""}
          </div>`;
        }
        const draft = asgDraftAnswers[a.id] || "";
        return `<div class="asg-card ${soon || late ? "due-soon" : ""}">${head}
          <div class="bubble-grid" role="group" aria-label="${escapeHtml(a.title)} cevap kâğıdı">${[...Array(a.question_count)].map((_, i) =>
            `<div class="bubble-row"><span class="qn">${i + 1}</span>${opts.map(o => `<button type="button" class="bubble ${draft[i] === o ? "on" : ""}" onclick="pickAsgAnswer('${escapeHtml(a.id)}', ${i}, '${o}')" aria-label="Soru ${i + 1} ${o}">${o}</button>`).join("")}</div>`).join("")}</div>
          <div class="row-actions" style="margin-top:8px;">
            <button type="button" class="success" onclick="submitAssignmentAnswers('${escapeHtml(a.id)}')">Gönder ve Puanla</button>
            <small style="color:var(--muted); align-self:center;">Boş bıraktığın sorular boş sayılır. Gönderdikten sonra değiştirilemez.</small>
          </div>
        </div>`;
      }).join("");
    }

    function pickAsgAnswer(id, i, opt) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      const arr = (asgDraftAnswers[id] || "").padEnd(a.question_count, "-").split("");
      arr[i] = arr[i] === opt ? "-" : opt;
      asgDraftAnswers[id] = arr.join("");
      renderStudentAssignments();
    }

    function gradeLocally(a, answers) {
      const key = cleanKey(a.answer_key);
      let c = 0, w = 0, b = 0;
      for (let i = 0; i < a.question_count; i++) {
        const my = answers[i] || "-", k = key[i] || "";
        if (!/[A-E]/.test(my)) b++;
        else if (!k || k === "X" || my === k) c++;
        else w++;
      }
      const net = Number((c - w / (isYksFam(a.track) ? 4 : 3)).toFixed(2));
      return { correct: c, wrong: w, blank: b, net, key };
    }

    async function submitAssignmentAnswers(id) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      const a = (state.assignments || []).find(x => x.id === id);
      if (!stu || !a) return;
      const answers = (asgDraftAnswers[id] || "").padEnd(a.question_count, "-").slice(0, a.question_count);
      const blanks = answers.split("").filter(x => x === "-").length;
      if (blanks === a.question_count) return alert("Hiç cevap işaretlemedin.");
      if (blanks && !await uiConfirm(`${blanks} soru boş. Yine de gönderilsin mi?`)) return;
      try {
        let res;
        if (usingCloudData()) {
          if (navigator.onLine === false) throw new Error("İnternet yokken gönderilemiyor; bağlantı gelince tekrar dene.");
          const { data, error } = await supaClient.rpc("submit_assignment", { p_id: id, p_answers: answers });
          if (error) throw new Error(error.message);
          res = data;
        } else {
          res = gradeLocally(a, answers);
        }
        state.submissions = [{ id: "sub_" + Date.now(), assignment_id: id, student_username: stu.username, answers, correct: res.correct, wrong: res.wrong, blank: res.blank, net: res.net, key_revealed: res.key, submitted_at: new Date().toISOString() }, ...(state.submissions || [])];
        delete asgDraftAnswers[id];
        // Yanlış + boşları yanlış defterine ekle
        const lost = (Number(res.wrong) || 0) + (Number(res.blank) || 0);
        if (lost > 0 && a.subject) {
          stu.mistakeReviews = stu.mistakeReviews || [];
          stu.mistakeReviews.unshift({ id: "mr_" + Date.now(), subject: a.subject, reason: "Konu Eksikliği", topic: a.topic || a.title, wrongCount: Math.min(50, lost), source: a.title, addedAt: todayStr(0), d1: false, d7: false, d21: false });
          upsertCoachingToCloud(stu, ["studentGrowth"]);
        }
        saveState();
        renderStudentAssignments();
        showNotice(`Puanın: ${Number(res.net).toFixed(2)} net (${res.correct} D • ${res.wrong} Y • ${res.blank} B)${lost && a.subject ? ". Kaçan sorular yanlış defterine eklendi." : ""}`);
      } catch (err) {
        alert(err.message || "Gönderilemedi.");
      }
    }

    function refreshAsgTopicList() {
      const dl = document.getElementById("asgTopicList");
      if (dl) dl.innerHTML = getTopicsForSubject(document.getElementById("asgSubject")?.value).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    let asgFormTrack = null;
    function renderTeacherAssignments(forceForm = false) {
      const box = document.getElementById("teacherAssignBox");
      if (!box || currentUser?.role !== "teacher") return;
      if (!document.getElementById("asgFormWrap")) box.innerHTML = `<div id="asgFormWrap"></div><div id="asgListWrap"></div>`;
      const tracks = TRACKS;
      const selTrack = document.getElementById("asgTrack")?.value || "LGS";
      const branches = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === selTrack).map(s => s.branch).filter(Boolean))).sort();
      const subjects = getDailySubjectsForTrack(selTrack);
      const list = (state.assignments || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 30);
      if (forceForm || asgFormTrack !== selTrack || !document.getElementById("asgTitle")) {
        const keep = { title: document.getElementById("asgTitle")?.value || "" };
        asgFormTrack = selTrack;
        document.getElementById("asgFormWrap").innerHTML = `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end;">
          <div><label for="asgTitle">Başlık</label><input id="asgTitle" placeholder="Örn: Üslü İfadeler Tarama-1" /></div>
          <div><label for="asgTrack">Kademe</label><select id="asgTrack" onchange="renderTeacherAssignments(true)">${tracks.map(t => `<option ${t === selTrack ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div><label for="asgBranch">Şube</label><select id="asgBranch"><option value="">Tüm ${selTrack} öğrencileri</option>${branches.map(b => `<option>${escapeHtml(b)}</option>`).join("")}</select></div>
          <div><label for="asgSubject">Ders</label><select id="asgSubject" onchange="refreshAsgTopicList()">${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
          <div><label for="asgTopic">Konu</label><input id="asgTopic" list="asgTopicList" autocomplete="off" /><datalist id="asgTopicList">${getTopicsForSubject(subjects[0]).map(t => `<option value="${escapeHtml(t)}"></option>`).join("")}</datalist></div>
          <div><label for="asgCount">Soru sayısı</label><input id="asgCount" type="number" min="1" max="200" value="20" inputmode="numeric" /></div>
          <div><label for="asgDue">Son gün</label><input id="asgDue" type="date" value="${todayStr(3)}" /></div>
        </div>
        <label for="asgKey" style="margin-top:8px;">Cevap anahtarı <small style="color:var(--muted);">(${isYksFam(selTrack) ? "A–E" : "A–D"}; boşluklar önemsiz; iptal edilen soru için X)</small></label>
        <input id="asgKey" placeholder="Örn: ABCDA BBCDA CDABA DCBAB" autocomplete="off" style="font-family:ui-monospace, Menlo, monospace; letter-spacing:0.08em;" oninput="this.nextElementSibling.textContent = cleanKey(this.value).length + ' / ' + (document.getElementById('asgCount').value || 0) + ' cevap'" />
        <small style="color:var(--muted);">0 / 20 cevap</small>
        <div class="row-actions"><button type="button" class="primary" onclick="createAssignment()"><img class="si" src="img/si-paylas.webp?v=8" alt="" /> Ödevi Ata</button></div>`;
        const t = document.getElementById("asgTitle"); if (t) t.value = keep.title;
      }
      document.getElementById("asgListWrap").innerHTML = `
        <h4 style="margin:14px 0 6px;">Atanan ödevler</h4>
        ${list.length ? list.map(a => {
          const el = eligibleStudentsFor(a);
          const subs = el.map(s => submissionOf(a, s.username)).filter(Boolean);
          const avg = subs.length ? subs.reduce((x, y) => x + Number(y.net), 0) / subs.length : null;
          const missing = el.filter(s => !submissionOf(a, s.username));
          return `<div class="asg-card ${a.active === false ? "" : "due-soon"}" style="${a.active === false ? "opacity:0.6;" : ""}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(a.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(a.track)}${a.branch ? " / " + escapeHtml(a.branch) : ""} • ${escapeHtml(a.subject)}${a.topic ? " – " + escapeHtml(a.topic) : ""} • ${a.question_count} soru${a.due_date ? " • son gün " + escapeHtml(a.due_date) : ""}</small></span>
              <span class="pill ${subs.length === el.length && el.length ? "pill-green" : "pill-amber"}">${subs.length}/${el.length} teslim${avg !== null ? ` • ort. ${avg.toFixed(2)} net` : ""}</span>
            </div>
            <details style="margin-top:6px;"><summary style="font-size:0.82rem; cursor:pointer;">Sonuçlar</summary>
              <div class="table-wrap"><table><thead><tr><th>Öğrenci</th><th>Net</th><th>D/Y/B</th><th>Zaman</th></tr></thead><tbody>
                ${el.map(s => { const sb = submissionOf(a, s.username); return `<tr><td>${escapeHtml(s.name)}</td><td>${sb ? `<b>${Number(sb.net).toFixed(2)}</b>` : `<span class="pill pill-red">Teslim yok</span>`}</td><td>${sb ? `${sb.correct}/${sb.wrong}/${sb.blank}` : "-"}</td><td>${sb ? escapeHtml(fmtDateTimeTr(sb.submitted_at)) : "-"}</td></tr>`; }).join("")}
              </tbody></table></div>
              ${missing.length ? `<div style="font-size:0.8rem; margin-top:4px;">Teslim etmeyen: ${missing.map(s => escapeHtml(s.name)).join(", ")}</div>` : ""}
            </details>
            <div class="row-actions" style="margin-top:6px;">
              <button type="button" class="chip-btn" onclick="toggleAssignmentActive('${escapeHtml(a.id)}')">${a.active === false ? "Teslimi yeniden aç" : "Teslimi kapat"}</button>
              <button type="button" class="chip-btn" onclick="deleteAssignment('${escapeHtml(a.id)}')"><img class="si" src="img/si-sil.webp?v=8" alt="" /> Sil</button>
            </div>
          </div>`;
        }).join("") : `<div style="color:var(--muted); font-size:0.86rem;">Henüz ödev atanmadı.</div>`}`;
    }

    async function createAssignment() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const v = id => (document.getElementById(id)?.value || "").trim();
      const title = v("asgTitle"), track = v("asgTrack") || "LGS", branch = v("asgBranch"), subject = v("asgSubject");
      const topicRaw = v("asgTopic");
      const count = Math.round(Number(v("asgCount")) || 0);
      const key = cleanKey(v("asgKey"));
      const due = v("asgDue");
      if (!title) return alert("Ödev başlığını yazın.");
      if (count < 1 || count > 200) return alert("Soru sayısı 1–200 arasında olmalı.");
      if (key.length !== count) return alert(`Cevap anahtarında ${key.length} cevap var, soru sayısı ${count}. Lütfen eşitleyin.`);
      if (track === "LGS" && /E/.test(key)) return alert("LGS testlerinde E şıkkı yok; anahtarı kontrol edin.");
      const row = { title, track, branch, subject, topic: topicRaw ? matchCatalogTopic(subject, topicRaw) : "", question_count: count, answer_key: key, due_date: due || null, active: true, created_by: currentUser.username || "" };
      try {
        if (usingCloudData()) {
          const newId = (crypto.randomUUID ? crypto.randomUUID() : null);
          const ins = newId ? { ...row, id: newId } : row;
          const { error } = await supaClient.from("assignments").insert(ins);
          if (error) throw new Error(error.message);
          row.id = newId;
          if (!newId) await loadExtrasFromCloud();
        } else {
          row.id = "asg_" + Date.now();
        }
        if (row.id) state.assignments = [{ ...row, created_at: new Date().toISOString() }, ...(state.assignments || [])];
        saveState();
        ["asgTitle", "asgTopic", "asgKey"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        const kc = document.getElementById("asgKey")?.nextElementSibling; if (kc) kc.textContent = "0 cevap";
        renderTeacherAssignments();
        showNotice(`Ödev atandı: ${eligibleStudentsFor(row).length} öğrenci. Telegram'a bağlı öğrencilere bildirim gitti.`);
      } catch (err) {
        alert("Ödev atanamadı: " + (err.message || ""));
      }
    }

    async function toggleAssignmentActive(id) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      const next = a.active === false;
      if (usingCloudData()) {
        const { error } = await supaClient.from("assignments").update({ active: next }).eq("id", id);
        if (error) return alert(error.message);
      }
      a.active = next;
      saveState();
      renderTeacherAssignments();
    }

    async function deleteAssignment(id) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      if (!await uiConfirm(`"${a.title}" ödevi ve tüm öğrenci sonuçları kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("assignments").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.assignments = (state.assignments || []).filter(x => x.id !== id);
      state.submissions = (state.submissions || []).filter(x => x.assignment_id !== id);
      saveState();
      renderTeacherAssignments();
    }

    // =========================================================
    // OTOMATİK HAFTALIK YEDEKLER (Süper Admin)
    // =========================================================
    let backupsCache = [];
    async function renderBackups() {
      const box = document.getElementById("backupsBox");
      if (!box || !currentUser?.superAdmin) return;
      if (!usingCloudData()) {
        box.innerHTML = `<div class="info-box" style="margin:0;">Otomatik yedekler güvenli girişte (Supabase) çalışır. Yerel modda "Tam Sistem Yedeği İndir (.json)" düğmesini kullanın.</div>`;
        return;
      }
      box.innerHTML = `<div class="skel-lines" aria-label="Yedekler yükleniyor"><i></i><i></i><i></i></div>`;
      const { data, error } = await supaClient.from("backups").select("id, created_at, kind, counts").order("created_at", { ascending: false }).limit(12);
      if (error) { box.innerHTML = `<div class="alert-box">Yedek listesi okunamadı: ${escapeHtml(error.message)}</div>`; return; }
      backupsCache = data || [];
      const students = state.students.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Her pazar 03:00'te tüm veriler (öğrenciler, günlük kayıtlar, denemeler, koçluk notları, ödevler) otomatik yedeklenir; son 8 yedek saklanır. Yanlışlıkla silinen bir öğrencinin verisini buradan geri yükleyebilirsiniz.</small>
        <div class="row-actions" style="margin-top:0;"><button type="button" class="primary" onclick="makeBackupNow()"><img class="si" src="img/si-kaydet.webp?v=8" alt="" /> Şimdi yedek al</button></div>
        <div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Tür</th><th>İçerik</th><th></th></tr></thead><tbody>
          ${backupsCache.map(b => `<tr><td>${escapeHtml(fmtDateTimeTr(b.created_at))}</td><td>${b.kind === "auto" ? "Otomatik" : "Elle"}</td><td style="font-size:0.78rem;">${escapeHtml(Object.entries(b.counts || {}).map(([k, v]) => `${k}: ${v}`).join(" • ") || "—")}</td>
            <td style="white-space:nowrap;"><button type="button" class="chip-btn" onclick="downloadBackup(${b.id})"><img class="si" src="img/si-indir.webp?v=8" alt="" /> JSON</button> <button type="button" class="chip-btn" onclick="runBackupRestoreTest(${b.id})" title="Canlı veriye dokunmadan geri yüklenebilirliği dener">🧪 Prova</button></td></tr>`).join("") || `<tr><td colspan="4" style="color:var(--muted);">Henüz yedek yok.</td></tr>`}
        </tbody></table></div>
        ${backupsCache.length ? `
        <h4 style="margin:12px 0 6px;">Bir öğrencinin verisini geri yükle</h4>
        <div class="grid" style="grid-template-columns: 1fr 1fr auto; align-items:end;">
          <div><label for="restoreBackupSel">Yedek</label><select id="restoreBackupSel">${backupsCache.map(b => `<option value="${b.id}">${escapeHtml(fmtDateTimeTr(b.created_at))}</option>`).join("")}</select></div>
          <div><label for="restoreStudentSel">Öğrenci</label><select id="restoreStudentSel">${students.map(s => `<option value="${escapeHtml(s.username)}">${escapeHtml(s.name)} (${escapeHtml(s.studentNo || "")})</option>`).join("")}</select></div>
          <button type="button" class="success" onclick="restoreStudentFromBackup()">♻️ Geri yükle</button>
        </div>
        <small style="color:var(--muted);">Günlük kayıtlar, denemeler ve koçluk verisi yedekteki hâliyle yeniden yazılır; yedekte olmayan yeni kayıtlar silinmez.</small>` : ""}`;
    }

    async function makeBackupNow() {
      const { error } = await supaClient.rpc("make_backup", { p_kind: "manual" });
      if (error) return alert("Yedek alınamadı: " + error.message);
      showNotice("Yedek alındı.");
      renderBackups();
    }

    async function fetchBackupPayload(id) {
      const { data, error } = await supaClient.from("backups").select("payload, created_at").eq("id", id).single();
      if (error) throw new Error(error.message);
      return data;
    }

    async function downloadBackup(id) {
      try {
        const d = await fetchBackupPayload(id);
        const blob = new Blob([JSON.stringify(d.payload, null, 1)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `LGS_YKS_Yedek_${String(d.created_at).slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } catch (err) { alert("İndirilemedi: " + err.message); }
    }

    async function restoreStudentFromBackup() {
      if (!currentUser?.superAdmin) return alert("Yedekten geri yüklemeyi yalnızca Süper Admin yapabilir.");
      const id = Number(document.getElementById("restoreBackupSel")?.value);
      const username = document.getElementById("restoreStudentSel")?.value;
      if (!id || !username) return;
      try {
        const d = await fetchBackupPayload(id);
        const p = d.payload || {};
        const logs = (p.daily_logs || []).filter(r => r.student_username === username);
        const exams = (p.exam_results || []).filter(r => r.student_username === username);
        const coach = (p.student_coaching || []).filter(r => r.student_username === username);
        if (!logs.length && !exams.length && !coach.length) return alert("Bu yedekte bu öğrenciye ait veri yok.");
        if (!await uiConfirm(`${fmtDateTimeTr(d.created_at)} yedeğinden geri yüklenecek: ${logs.length} günlük kayıt, ${exams.length} deneme, ${coach.length ? "koçluk notları" : "koçluk notu yok"}. Bu öğrencinin aynı günlere ait mevcut kayıtlarının üzerine yazılacak. Devam edilsin mi?`)) return;
        const strip = r => { const { id: _i, ...rest } = r; return rest; };
        if (logs.length) { const { error } = await supaClient.from("daily_logs").upsert(logs.map(strip), { onConflict: "student_username,log_date" }); if (error) throw error; }
        if (exams.length) { const { error } = await supaClient.from("exam_results").upsert(exams, { onConflict: "id" }); if (error) throw error; }
        if (coach.length) { const { error } = await supaClient.from("student_coaching").upsert(coach, { onConflict: "student_username" }); if (error) throw error; }
        await syncFromSupabase(false, "Öğrencinin verisi yedekten geri yüklendi.");
      } catch (err) {
        alert("Geri yüklenemedi: " + (err.message || ""));
      }
    }
