    // =========================================================
    // SINIF BAZINDA DERS ÖĞRETMENİ (şube × ders → öğretmen)
    // =========================================================
    function lowerU(x) { return String(x || "").toLocaleLowerCase("tr-TR"); }

    function classTeacherRows() {
      if (!Array.isArray(state.classTeachers)) {
        // Yerel/demo ya da ilk yükleme: öğretmen kayıtlarındaki ders × şube bilgisinden türet
        const rows = [];
        (state.teachers || []).forEach(t => (t.teachBranches || []).forEach(b => (t.subjects || []).forEach(s => {
          if (!rows.some(r => r.branch === b && r.subject === s)) rows.push({ branch: b, subject: s, teacher_username: t.username });
        })));
        state.classTeachers = rows;
      }
      return state.classTeachers;
    }
    function teacherOf(branch, subject) {
      return (classTeacherRows().find(r => r.branch === branch && r.subject === subject) || {}).teacher_username || "";
    }
    function myClassPairs() {
      const u = lowerU(currentUser?.username);
      return classTeacherRows().filter(r => lowerU(r.teacher_username) === u);
    }
    function mySubjectsList() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      if (saFull()) return ALL_SUBJECTS;
      return Array.from(new Set(myClassPairs().map(r => r.subject)));
    }
    function myTeachBranches() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      return Array.from(new Set(myClassPairs().map(r => r.branch))).sort((a, b) => a.localeCompare(b, "tr"));
    }
    function canTeachIn(subject, branch) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      if (saFull()) return true;
      return myClassPairs().some(r => r.subject === subject && r.branch === branch);
    }
    function teachesHw(h) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      if (currentUser.superAdmin) return true;
      if (h.student_username) return canTeachIn(h.subject, state.students.find(s => s.username === h.student_username)?.branch);
      if (h.branch) return canTeachIn(h.subject, h.branch);
      return false;
    }
    function teachesHwAny(h) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      return Boolean(currentUser.superAdmin || teachesHw(h) || hwAudience(h).some(s => canTeachIn(h.subject, s.branch)));
    }
    function hwCanCheckStudent(h, s) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      return Boolean(currentUser.superAdmin || canTeachIn(h.subject, s.branch) || lowerU(s.mentorUsername) === lowerU(currentUser.username));
    }

    function syncLocalTeacherSummary() {
      (state.teachers || []).forEach(t => {
        const mine = classTeacherRows().filter(r => lowerU(r.teacher_username) === lowerU(t.username));
        t.subjects = Array.from(new Set(mine.map(r => r.subject)));
        t.teachBranches = Array.from(new Set(mine.map(r => r.branch)));
      });
    }

    function allClassBranches() {
      return Array.from(new Set([...(state.branches || []), ...state.students.map(s => s.branch)].filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
    }

    // ---------- Süper Admin: sınıf × ders öğretmen tablosu ----------
    function renderBranchTeacherAdmin() {
      const box = document.getElementById("branchTeacherBox");
      if (!box || !currentUser?.superAdmin) return;
      const track = TRACKS.includes(state.ctTrack) ? state.ctTrack : "LGS";
      const brs = allClassBranches().filter(b => branchTrack(b) === track);
      const subs = getDailySubjectsForTrack(track);
      const teachers = state.teachers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const empty = brs.reduce((a, b) => a + subs.filter(s => !teacherOf(b, s)).length, 0);
      const tName = u => (state.teachers.find(t => lowerU(t.username) === lowerU(u)) || {}).name || u;
      const summary = teachers.map(t => {
        const mine = classTeacherRows().filter(r => lowerU(r.teacher_username) === lowerU(t.username));
        if (!mine.length) return `<div class="ct-sum-row"><b>${escapeHtml(t.name)}</b> <span style="color:var(--muted);">— atama yok</span></div>`;
        const bySub = {};
        mine.forEach(r => (bySub[r.subject] = bySub[r.subject] || []).push(r.branch));
        return `<div class="ct-sum-row"><b>${escapeHtml(t.name)}</b> — ${Object.entries(bySub).map(([s, b]) => `${escapeHtml(s)} <small>(${escapeHtml(b.sort((x, y) => x.localeCompare(y, "tr", { numeric: true })).join(", "))})</small>`).join(" • ")}</div>`;
      }).join("");
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Her sınıfın her dersine ayrı öğretmen seçin. Öğretmen yalnızca atandığı sınıfta o dersin kitabını kullanıp ödev verebilir, kontrol edebilir ve o sınıfın netlerini görür. Bir ders bütün kademelere tek öğretmene bağlanmaz. Mentörlük ayrıca öğrenci kaydından belirlenir.</small>
        <div class="chip-row" style="margin-bottom:8px;">
          ${TRACKS.map(t => `<button type="button" class="chip-btn ${t === track ? "hw-tab-on" : ""}" onclick="state.ctTrack='${t}'; renderBranchTeacherAdmin();">${trackShort(t)} sınıfları <small>${allClassBranches().filter(b => branchTrack(b) === t).length}</small></button>`).join("")}
          ${empty ? `<span class="pill pill-amber" style="align-self:center;">${empty} boş atama</span>` : (brs.length ? `<span class="pill pill-green" style="align-self:center;">Tüm dersler atanmış ✔</span>` : "")}
        </div>
        ${brs.length ? `<div class="g-wrap"><table class="ct-table">
          <thead><tr><th class="g-sticky">Sınıf</th>${subs.map(s => `<th>${escapeHtml(s)}</th>`).join("")}</tr></thead>
          <tbody>${brs.map(b => `<tr><th class="g-sticky">${escapeHtml(b)} <small>${state.students.filter(s => s.branch === b).length} öğr.</small></th>${subs.map(s => { const cur = teacherOf(b, s);
            return `<td class="${cur ? "" : "ct-empty"}"><select aria-label="${escapeHtml(b + " " + s)} öğretmeni" data-b="${escapeHtml(b)}" data-s="${escapeHtml(s)}" onchange="setClassTeacher(this.dataset.b, this.dataset.s, this.value)">
              <option value="">—</option>${teachers.map(t => `<option value="${escapeHtml(t.username)}" ${lowerU(t.username) === lowerU(cur) ? "selected" : ""}>${escapeHtml(t.name)}</option>`).join("")}
              ${cur && !teachers.some(t => lowerU(t.username) === lowerU(cur)) ? `<option value="${escapeHtml(cur)}" selected>${escapeHtml(tName(cur))}</option>` : ""}
            </select></td>`; }).join("")}</tr>`).join("")}</tbody>
        </table></div>` : `<div style="color:var(--muted);">${track} sınıfı yok.</div>`}
        <div class="ct-sum"><div class="hw-step-t" style="margin-bottom:4px;">Öğretmenlere göre özet</div>${summary}</div>`;
    }

    async function setClassTeacher(branch, subject, username) {
      if (!currentUser?.superAdmin) return;
      if (usingCloudData()) {
        const q = username
          ? supaClient.from("class_teachers").upsert({ branch, subject, teacher_username: username }, { onConflict: "school_id,branch,subject" })
          : supaClient.from("class_teachers").delete().eq("branch", branch).eq("subject", subject);
        const { error } = await q;
        if (error) { alert("Kaydedilemedi: " + error.message); return renderBranchTeacherAdmin(); }
      }
      const rows = classTeacherRows().filter(r => !(r.branch === branch && r.subject === subject));
      if (username) rows.push({ branch, subject, teacher_username: username });
      state.classTeachers = rows;
      syncLocalTeacherSummary();
      saveState();
      renderBranchTeacherAdmin();
      const t = state.teachers.find(x => x.username === username);
      showNotice(`${branch} • ${subject}: ${username ? (t?.name || username) : "atama kaldırıldı"}`);
    }

    // =========================================================
    // KVKK • KULLANIM REHBERİ • TELEGRAM/KVKK DURUMU • SİSTEM DURUMU • YEDEK PROVASI
    // =========================================================
    const KVKK_VERSION = "2026-12";
    const CRON_LABELS = {
      "telegram-risk-kontrol": "Risk uyarıları (mentöre)",
      "telegram-odev-takip": "Ödev hatırlatmaları ve kontrol özeti",
      "telegram-ilk-hatirlatma": "Kayıt girmeyenlere ilk hatırlatma",
      "telegram-ogretmen-ara-rapor": "Öğretmen ara raporu",
      "telegram-aksam-bildirimi": "Akşam veli/öğrenci bildirimi",
      "telegram-ogretmen-gun-sonu": "Öğretmen gün sonu raporu",
      "haftalik-yedek": "Haftalık otomatik yedek",
      "odev-sablonlari": "Tekrarlanan ödevleri oluşturma",
      "odev-foto-temizligi": "60 günlük fotoğraf temizliği"
    };

    function kvkkTextHtml() {
      return `
        <p><b>Veri sorumlusu:</b> Yakup Gürpınar (Ykp's Takip). Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) 10. maddesi uyarınca sizi bilgilendirmek için hazırlanmıştır.</p>
        <p><b>İşlenen veriler:</b> Öğrencinin adı soyadı, okul numarası, şubesi ve kademesi; günlük soru sayıları, deneme sonuçları, konu eksikleri ve yanlış soru kayıtları; kitap ödevlerinin durumu, doğru/yanlış sayıları ve öğrencinin yüklediği ödev fotoğrafları; öğretmen notları; veli ve öğrencinin Telegram'a bağlanması hâlinde Telegram sohbet kimliği.</p>
        <p><b>Amaç:</b> Öğrencinin çalışmasını ve ödevlerini takip etmek, öğretmen–öğrenci–veli arasında bilgilendirme ve hatırlatma yapmak, rehberlik ve veli görüşmesi raporları hazırlamak.</p>
        <p><b>Hukuki sebep:</b> Eğitim ve rehberlik hizmetinin yürütülmesi için veri sorumlusunun meşru menfaati (KVKK m. 5/2-f). Ödev fotoğrafları ve Telegram bildirimleri ise yalnızca <b>açık rızanız</b> ile işlenir (KVKK m. 5/1); rızanızı her zaman geri alabilirsiniz.</p>
        <p><b>Aktarım:</b> Veriler, sistemin altyapısını sağlayan Supabase (veritabanı ve dosya depolama; sunucuları yurt dışında olabilir) ve bildirimler için Telegram üzerinden işlenir. Yurt dışına aktarım açık rızanıza dayanır. Veriler reklam ya da ticari amaçla üçüncü kişilerle paylaşılmaz.</p>
        <p><b>Saklama süresi:</b> Ödev fotoğrafları ödevin son gününden <b>60 gün sonra otomatik silinir</b>. Diğer kayıtlar öğrencinin takip süresi boyunca ve sonrasında en fazla 1 yıl saklanır, ardından silinir.</p>
        <p><b>Haklarınız (KVKK m. 11):</b> Verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini ya da silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarınız vardır. Başvurularınızı öğretmeninize ya da veri sorumlusuna iletebilirsiniz.</p>
        <p style="color:var(--muted); font-size:0.78rem;">Sürüm ${KVKK_VERSION}</p>`;
    }

    function openKvkkText() {
      const ov = hwDialog("🔒 KVKK Aydınlatma Metni", `<div class="kvkk-text">${kvkkTextHtml()}</div>
        ${currentUser && currentUser.role !== "teacher" ? `<div class="row-actions"><button type="button" class="chip-btn" onclick="closeHwDialog(); maybeAskConsent(true);">Onaylarımı güncelle</button></div>` : ""}`);
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    function consentRow(username, role) {
      return (state.consents || []).find(c => c.username === username && c.role === role && c.version === KVKK_VERSION) || null;
    }
    function photoConsentOk(username) {
      return (state.consents || []).some(c => c.username === username && c.version === KVKK_VERSION && c.photo_ok);
    }

    async function loadConsents() {
      if (!usingCloudData() || !currentUser) return;
      try {
        let q = supaClient.from("consents").select("*").eq("version", KVKK_VERSION).limit(5000);
        if (currentUser.role !== "teacher") {
          const stu = currentUser.role === "parent" ? getLinkedStudentForParent() : state.students.find(s => s.id === currentUser.id);
          if (!stu) return;
          q = q.eq("username", stu.username);
        }
        const { data, error } = await q;
        if (!error) { state.consents = data || []; saveState(); }
      } catch (err) { cloudLoadFail("onaylar", err); }
    }

    function consentSubject() {
      if (!currentUser || currentUser.role === "teacher") return null;
      const stu = currentUser.role === "parent" ? getLinkedStudentForParent() : state.students.find(s => s.id === currentUser.id);
      return stu ? { stu, role: currentUser.role === "parent" ? "parent" : "student" } : null;
    }

    function maybeAskConsent(force = false) {
      const cs = consentSubject();
      if (!cs) return;
      const cur = consentRow(cs.stu.username, cs.role);
      if (cur && !force) return;
      const isParent = cs.role === "parent";
      const ov = hwDialog("🔒 Kişisel verilerin korunması", `
        <div style="font-size:0.86rem; margin-bottom:8px;">${isParent ? `Sayın veli, ${escapeHtml(cs.stu.name)} için` : "Sevgili öğrenci,"} sistemi kullanmaya devam etmeden önce lütfen aydınlatma metnini okuyun.</div>
        <div class="kvkk-text kvkk-scroll">${kvkkTextHtml()}</div>
        <label class="kvkk-check"><input type="checkbox" id="kvkkRead" ${cur ? "checked" : ""} /> <span>Aydınlatma metnini okudum ve anladım. <b>(zorunlu)</b></span></label>
        <label class="kvkk-check"><input type="checkbox" id="kvkkPhoto" ${cur?.photo_ok ? "checked" : ""} /> <span>Ödev fotoğraflarının yüklenmesine ve öğretmen${isParent ? "" : "im"} ile velinin görmesine açık rıza veriyorum. <small>(isteğe bağlı — vermezseniz fotoğraf yüklenemez, ödev yine işaretlenebilir)</small></span></label>
        <label class="kvkk-check"><input type="checkbox" id="kvkkNotify" ${cur?.notify_ok ? "checked" : ""} /> <span>Telegram bildirimleri ve yurt dışında barındırılan altyapı (Supabase, Telegram) üzerinden verilerin işlenmesine açık rıza veriyorum. <small>(isteğe bağlı)</small></span></label>
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveConsent()">Kaydet ve devam et</button>
          ${cur ? `<button type="button" onclick="closeHwDialog()">Vazgeç</button>` : `<button type="button" onclick="closeHwDialog(true); logout();">Çıkış yap</button>`}
        </div>`, { locked: !cur });
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    async function saveConsent() {
      const cs = consentSubject();
      if (!cs) return;
      if (!document.getElementById("kvkkRead")?.checked) return alert("Devam etmek için aydınlatma metnini okuduğunuzu onaylayın.");
      const row = {
        username: cs.stu.username, role: cs.role, version: KVKK_VERSION,
        photo_ok: Boolean(document.getElementById("kvkkPhoto")?.checked),
        notify_ok: Boolean(document.getElementById("kvkkNotify")?.checked),
        accepted_at: new Date().toISOString()
      };
      if (usingCloudData()) {
        const { error } = await supaClient.from("consents").upsert(row, { onConflict: "username,role,version" });
        if (error) return alert("Onay kaydedilemedi: " + error.message);
      }
      state.consents = [...(state.consents || []).filter(c => !(c.username === row.username && c.role === row.role && c.version === row.version)), row];
      saveState();
      closeHwDialog(true);
      if (currentUser.role === "student") renderStudentHomework();
      showNotice("Teşekkürler, tercihiniz kaydedildi.");
    }

    // ---------- Kullanım rehberi ----------
    const HELP_GUIDES = {
      student: { title: "🎒 Öğrenci", items: [
        ["Her akşam kaydını gir", "Giriş sekmesinde o gün çözdüğün soru sayılarını ders ders yaz ve kaydet. Öğretmenin anında görür."],
        ["Ödevlerin", "Ödev sekmesinde kitap ödevlerin ders ders listelenir. Bitirince sayfanın fotoğrafını ekle (📷) ya da kutucuğu işaretle; istersen doğru/yanlış sayını yaz."],
        ["Telafi ödevi", "Öğretmen eksik ya da yapılmamış ödev için sana özel \"Telafi\" ödevi verebilir; aynı yerden yaparsın."],
        ["Takıldığın yer", "Takıldığın soruyu \"Takıldım\" kutusuyla öğretmenine iletebilirsin."],
        ["Telegram", "Panelindeki \"Telegram'a Bağlan\" düğmesine bas, açılan Telegram'da Başlat'a dokun. Ödev ve kayıt hatırlatmaları gelir."]
      ]},
      parent: { title: "👪 Veli", items: [
        ["Giriş", "Veli sekmesinden çocuğunuzun öğrenci numarası ve şifresiyle girersiniz."],
        ["Ödev kontrolü", "Kitap ödevleri bölümünde çocuğunuzun eklediği fotoğrafı açıp \"Fotoğrafı gördüm, onaylıyorum\" düğmesine basın. Fotoğraf yoksa defterine bakıp \"Veli olarak kontrol ettim\"i kullanın. Öğretmen onayınızı görür."],
        ["Hatırlatmalar", "Teslimden 2 gün önce ve bir önceki akşam 20:30'da Telegram'dan hatırlatma gelir."],
        ["Telegram'a bağlanma", "1) Panelde \"Telegram'a Bağlan\" düğmesine basın. 2) Açılan Telegram'da \"Başlat\"a dokunun. 3) \"Bağlandınız\" mesajını görünce işlem tamamdır. Telegram yüklü değilse önce uygulamayı kurun."],
        ["Karne ve rapor", "Ödev karnesinde ders ders ödev yapma oranını görürsünüz."]
      ]},
      teacher: { title: "🧑‍🏫 Öğretmen", items: [
        ["Sınıflarınız", "Hangi sınıfta hangi derse girdiğinizi Süper Admin belirler (Sınıf Ders Öğretmenleri). Yalnızca atandığınız sınıfta ödev verip kontrol edebilirsiniz."],
        ["Ödev ver", "Ödev Planı › Ödev Ver: sınıf → kitap → ünite → son gün. 🎯 sınıfın zayıf konularını, takvim şeridi o günkü ödev yükünü gösterir. \"Her hafta tekrarla\" ile şablon kurabilirsiniz."],
        ["Kontrol et", "Kontrol Et › Sınıf listesi: hücreye dokundukça ? → ✔ → ½ → ✘. ⚡ \"yaptım\" diyenleri tam sayar. 📷 öğrencinin fotoğrafını açar. Telefonda Ödev ödev görünümünde satırı sağa/sola kaydırabilirsiniz."],
        ["Telafi ve notlar", "Eksik/Yapmadı olanlara 🔁 ile telafi ödevi verin; hazır notlarla hızlı not düşün."],
        ["Takip", "Takip sekmesinde üst üste ödev yapmayanlar ve şube karşılaştırması bulunur. Sınıf listesini Excel'e aktarabilir ya da yazdırabilirsiniz."],
        ["Telegram & KVKK durumu", "Kullanıcı & Ayarlar sekmesindeki tablo, öğrencilerinizin ve velilerinin Telegram'a bağlanıp bağlanmadığını ve KVKK onayını gösterir; eksiklere hatırlatma metni kopyalayabilirsiniz."]
      ]}
    };

    function openHelpGuide(which) {
      const role = which || (currentUser?.role === "teacher" ? "teacher" : (currentUser?.role || "all"));
      const keys = role === "all" ? ["student", "parent", "teacher"] : [role];
      const ov = hwDialog("❓ Nasıl kullanılır?", `
        <div class="help-sign"><img src="img/mascot-signature.webp" alt="Yakup Gürpınar — Fen • Matematik • Bilişim" /><div><b>Ykp's Takip</b><div>Yakup Gürpınar tarafından öğrencilerin günlük çalışmasını, ödevlerini ve sınav hazırlığını kolayca takip etmek için geliştirildi.</div></div></div>
        ${role === "all" ? "" : `<div class="chip-row" style="margin-bottom:8px;">${["student", "parent", "teacher"].map(k => `<button type="button" class="chip-btn ${k === role ? "hw-tab-on" : ""}" onclick="openHelpGuide('${k}')">${HELP_GUIDES[k].title}</button>`).join("")}</div>`}
        ${keys.map(k => `<div class="help-block"><h4>${HELP_GUIDES[k].title}</h4><ol>${HELP_GUIDES[k].items.map(([t, d]) => `<li><b>${escapeHtml(t)}:</b> ${escapeHtml(d)}</li>`).join("")}</ol></div>`).join("")}
        <div class="row-actions"><button type="button" class="chip-btn" onclick="openKvkkText()"><img class="si" src="img/si-kilit.webp?v=5" alt="" /> KVKK Aydınlatma Metni</button></div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    // ---------- Telegram & KVKK durumu (öğretmen) ----------
    function linkScopeStudents() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      if (currentUser.superAdmin) return state.students.slice();
      const mine = new Set(myTeachBranches());
      return state.students.filter(s => mine.has(s.branch) || lowerU(s.mentorUsername) === lowerU(currentUser.username));
    }

    function renderLinkStatusPanel() {
      const box = document.getElementById("linkStatusBox");
      if (!box || currentUser?.role !== "teacher") return;
      const links = (typeof tgState !== "undefined" && tgState.links) || [];
      const has = (u, r) => links.some(l => l.username === u && l.role === r && l.active !== false);
      const onlyMissing = Boolean(state.linkOnlyMissing);
      const br = state.linkBranch || "";
      let studs = linkScopeStudents().sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      const branches = Array.from(new Set(studs.map(s => s.branch).filter(Boolean)));
      if (br) studs = studs.filter(s => s.branch === br);
      const rows = studs.map(s => ({ s, st: has(s.username, "student"), pt: has(s.username, "parent"), sk: consentRow(s.username, "student"), pk: consentRow(s.username, "parent") }));
      const miss = r => !r.st || !r.pt || !r.sk || !r.pk;
      const shown = onlyMissing ? rows.filter(miss) : rows;
      const cnt = k => rows.filter(r => r[k]).length;
      const ok = v => v ? `<span class="ls-ok">✔</span>` : `<span class="ls-no">✘</span>`;
      const kv = c => c ? `<span class="ls-ok" title="${escapeHtml(fmtDateTimeTr(c.accepted_at))}">✔</span>${c.photo_ok ? " 📷" : ""}` : `<span class="ls-no">✘</span>`;
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Hatırlatmaların ulaşması için öğrencinin ve velinin Telegram'a bağlı olması gerekir. 📷: ödev fotoğrafı için açık rıza verildi.${usingCloudData() ? "" : " (Yerel modda Telegram bağlantısı görünmez.)"}</small>
        <div class="ls-kpis">
          <span class="pill ${cnt("st") === rows.length ? "pill-green" : "pill-amber"}">Öğrenci bildirim ${cnt("st")}/${rows.length}</span>
          <span class="pill ${cnt("pt") === rows.length ? "pill-green" : "pill-amber"}">Veli bildirim ${cnt("pt")}/${rows.length}</span>
          <span class="pill ${cnt("sk") === rows.length ? "pill-green" : "pill-amber"}">Öğrenci KVKK ${cnt("sk")}/${rows.length}</span>
          <span class="pill ${cnt("pk") === rows.length ? "pill-green" : "pill-amber"}">Veli KVKK ${cnt("pk")}/${rows.length}</span>
        </div>
        <div class="row-actions" style="margin-top:6px;">
          ${branches.length > 1 ? `<select style="max-width:160px;" onchange="state.linkBranch=this.value; renderLinkStatusPanel();"><option value="">Tüm sınıflar</option>${branches.map(b => `<option ${b === br ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>` : ""}
          <label style="display:flex; gap:6px; align-items:center; margin:0; font-weight:600;"><input type="checkbox" style="width:auto; min-height:0;" ${onlyMissing ? "checked" : ""} onchange="state.linkOnlyMissing=this.checked; renderLinkStatusPanel();" /> Yalnızca eksikler</label>
          <button type="button" class="chip-btn" onclick="copyLinkReminder()"><img class="si" src="img/si-kopyala.webp?v=5" alt="" /> Eksiklere hatırlatma metnini kopyala</button>
        </div>
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>Öğrenci</th><th>Şube</th><th>Öğrenci bildirim<br/><small>Telegram / 📱</small></th><th>Veli bildirim<br/><small>Telegram / 📱</small></th><th>Öğrenci KVKK</th><th>Veli KVKK</th></tr></thead>
          <tbody>${shown.map(r => `<tr><td><b>${escapeHtml(r.s.name)}</b> <small style="color:var(--muted);">${escapeHtml(r.s.studentNo || "")}</small></td><td>${escapeHtml(r.s.branch || "")}</td><td>${ok(r.st)}</td><td>${ok(r.pt)}</td><td>${kv(r.sk)}</td><td>${kv(r.pk)}</td></tr>`).join("") || `<tr><td colspan="6" style="color:var(--muted);">${onlyMissing ? "Eksik yok 👏" : "Öğrenci yok."}</td></tr>`}</tbody>
        </table></div>`;
    }

    async function copyLinkReminder() {
      const links = (typeof tgState !== "undefined" && tgState.links) || [];
      const has = (u, r) => links.some(l => l.username === u && l.role === r && l.active !== false);
      const studs = linkScopeStudents().filter(s => !state.linkBranch || s.branch === state.linkBranch);
      const missParent = studs.filter(s => !has(s.username, "parent") || !consentRow(s.username, "parent"));
      if (!missParent.length) return showNotice("Tüm veliler bağlı ve onaylı 👏");
      const text = `Sayın veliler,\n\nÖğrencimizin ödev ve çalışma takibi için Ykp's Takip'e veli girişi yaparak (öğrenci numarası ve şifresiyle) KVKK onayını vermenizi ve "Telegram'a Bağlan" düğmesiyle bildirimleri açmanızı rica ederim. Böylece ödev hatırlatmaları ve öğretmen kontrolleri size anında ulaşır.\n\nAdres: ${location.origin + location.pathname}\n\nHenüz tamamlamayan öğrencilerimiz: ${missParent.map(s => s.name).join(", ")}\n\nTeşekkürler.`;
      try { await navigator.clipboard.writeText(text); showNotice(`📋 ${missParent.length} öğrenci için hatırlatma metni kopyalandı; WhatsApp grubuna yapıştırabilirsiniz.`); }
      catch (_) { hwDialog("📋 Hatırlatma metni", `<textarea style="width:100%; min-height:220px;">${escapeHtml(text)}</textarea>`); }
    }

    // ---------- Sistem durumu (Süper Admin) ----------
    function cronToTr(expr) {
      const m = String(expr || "").match(/^(\d+)\s+(\d+)\s+\*\s+\*\s+(\*|\d)$/);
      if (!m) return expr || "";
      const h = (Number(m[2]) + 3) % 24;
      const day = m[3] === "*" ? "her gün" : ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][(Number(m[3]) + (Number(m[2]) + 3 >= 24 ? 1 : 0)) % 7];
      return `${day} ${String(h).padStart(2, "0")}:${String(m[1]).padStart(2, "0")}`;
    }

    async function renderSystemStatus() {
      const box = document.getElementById("systemStatusBox");
      if (!box || !currentUser?.superAdmin) return;
      if (!usingCloudData()) { box.innerHTML = `<div class="info-box" style="margin:0;">Sistem durumu güvenli girişte (Supabase) görünür.</div>`; return; }
      box.innerHTML = `<div style="color:var(--muted);">Durum okunuyor…</div>`;
      const { data, error } = await supaClient.rpc("admin_system_status");
      if (error) { box.innerHTML = `<div class="alert-box">Durum okunamadı: ${escapeHtml(error.message)}</div>`; return; }
      const d = data || {};
      const jobs = d.jobs || [];
      const bad = jobs.filter(j => j.status === "failed" || j.fails_7d > 0).length;
      const stale = j => j.last_start && (Date.now() - new Date(j.last_start).getTime()) > (String(j.schedule).match(/\*\s+\*\s+\d$/) ? 8 : 1.5) * 864e5;
      box.innerHTML = `
        <div class="ls-kpis">
          <span class="pill ${bad ? "pill-red" : "pill-green"}">${bad ? `${bad} işte hata var` : "Gece işleri sorunsuz ✔"}</span>
          <span class="pill ${d.bot_token_set && !d.bot_token_invalid ? "pill-green" : "pill-red"}" title="${d.telegram_last_ok ? "Son başarılı Telegram yanıtı: " + escapeHtml(fmtDateTimeTr(d.telegram_last_ok)) : ""}">Telegram bot anahtarı: ${!d.bot_token_set ? "YOK ✘" : (d.bot_token_invalid ? "GEÇERSİZ ✘ (Telegram reddediyor)" : "kayıtlı ve çalışıyor ✔")}</span>
          <span class="pill ${d.http_errors_24h ? "pill-amber" : "pill-green"}">Son 24 saat gönderim: ${d.http_24h ?? "?"} • hata: ${d.http_errors_24h ?? "?"}</span>
          <span class="pill ${d.last_backup && (Date.now() - new Date(d.last_backup).getTime()) < 8 * 864e5 ? "pill-green" : "pill-amber"}">Son yedek: ${d.last_backup ? escapeHtml(fmtDateTimeTr(d.last_backup)) : "yok"}</span>
        </div>
        ${d.bot_token_invalid ? `<div class="alert-box" style="margin:6px 0;">⚠️ Telegram bot anahtarı geçersiz: bildirimler gönderilemiyor ve "Telegram'a Bağlan" çalışmıyor. Aşağıdaki "Telegram bot anahtarını yenileme" adımlarıyla yeni anahtarı Vault'a girin.</div>` : ""}
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>İş</th><th>Zaman (TSİ)</th><th>Son çalışma</th><th>Durum</th><th>7 gün hata</th></tr></thead>
          <tbody>${jobs.map(j => `<tr><td><b>${escapeHtml(CRON_LABELS[j.job] || j.job)}</b><br><small style="color:var(--muted);">${escapeHtml(j.job)}</small></td><td>${escapeHtml(cronToTr(j.schedule))}</td>
            <td>${j.last_start ? escapeHtml(fmtDateTimeTr(j.last_start)) : "<span style='color:var(--muted);'>henüz çalışmadı</span>"}${stale(j) ? ` <span class="pill pill-amber">gecikmiş</span>` : ""}</td>
            <td>${!j.active ? `<span class="pill">Kapalı</span>` : (j.status === "succeeded" ? `<span class="ls-ok">✔ başarılı</span>` : (j.status === "failed" ? `<span class="ls-no" title="${escapeHtml(j.message || "")}">✘ hata</span>` : `<span style="color:var(--muted);">${escapeHtml(j.status || "—")}</span>`))}</td>
            <td>${j.fails_7d ? `<span class="ls-no">${j.fails_7d}</span>` : "0"}</td></tr>`).join("")}</tbody></table></div>
        <div class="ss-grid">
          <div class="ss-card">
            <b>🧹 Ödev fotoğrafları</b>
            <div style="font-size:0.84rem; margin:4px 0;">Şu an ${d.photos ?? 0} fotoğraf kayıtlı. Son günü 60 günden eski ödevlerin fotoğrafları her gece 03:20'de otomatik silinir.</div>
            <button type="button" class="chip-btn" onclick="runPhotoCleanupNow()">🧹 Şimdi temizle</button>
          </div>
          <div class="ss-card">
            <b>🔑 Telegram bot anahtarını yenileme</b>
            <ol style="font-size:0.82rem; margin:4px 0 0; padding-left:18px;">
              <li>Telegram'da <b>@BotFather</b> ile sohbeti açın, <code>/revoke</code> yazın ve botunuzu seçin.</li>
              <li>BotFather yeni anahtarı verir; eski anahtar o anda geçersiz olur.</li>
              <li>Supabase panelinde <b>Vault</b> (Integrations › Vault) bölümünde <code>telegram_bot_token</code> kaydını yeni anahtarla güncelleyin.</li>
              <li>Bu sayfayı yenileyin: "bot anahtarı kayıtlı ✔" görünmeli. Gerekirse Telegram ayarlarından webhook'u yeniden kurun.</li>
            </ol>
            <small style="color:var(--muted);">Anahtarı kimseyle (sohbet, e-posta) paylaşmayın; sistem anahtarı hiçbir zaman ekranda göstermez.</small>
          </div>
        </div>
        <div class="row-actions"><button type="button" class="chip-btn" onclick="renderSystemStatus()"><img class="si" src="img/si-yenile.webp?v=5" alt="" /> Yenile</button></div>`;
    }

    async function runPhotoCleanupNow() {
      if (!currentUser?.superAdmin || !usingCloudData()) return;
      if (!await uiConfirm("Son günü 60 günden eski ödevlerin fotoğrafları şimdi silinsin mi? (Bu işlem her gece zaten otomatik yapılır.)")) return;
      const { data, error } = await supaClient.functions.invoke("photo-cleanup", { body: {} });
      if (error || data?.ok === false) return alert("Temizlik yapılamadı: " + (error?.message || data?.error || ""));
      showNotice(`🧹 ${data?.removed_files ?? 0} fotoğraf silindi (sınır: ${data?.cutoff}).`);
      renderSystemStatus();
    }

    // ---------- Yedek geri yükleme provası ----------
    async function runBackupRestoreTest(id) {
      if (!currentUser?.superAdmin || !usingCloudData()) return;
      showNotice("🧪 Prova yapılıyor…");
      const { data, error } = await supaClient.rpc("backup_restore_test", { p_id: id });
      if (error) return alert("Prova yapılamadı: " + error.message);
      const d = data || {};
      const ov = hwDialog("🧪 Geri yükleme provası", `
        <div class="pill ${d.ok ? "pill-green" : "pill-red"}" style="margin-bottom:8px;">${d.ok ? "✔ Yedek bugünkü sisteme sorunsuz geri yüklenebilir" : "✘ Sorun bulundu"}</div>
        <div style="font-size:0.82rem; color:var(--muted); margin-bottom:6px;">Yedek: ${escapeHtml(fmtDateTimeTr(d.created_at))}. Canlı verilere dokunulmadı; yedekteki her tablo bugünkü yapıya okunarak denendi.${d.message ? " " + escapeHtml(d.message) : ""}</div>
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>Tablo</th><th>Yedekte</th><th>Şu an</th><th>Sonuç</th></tr></thead>
          <tbody>${(d.tables || []).map(t => `<tr><td>${escapeHtml(t.table)}</td><td>${t.backup ?? "—"}</td><td>${t.live ?? "—"}</td><td>${t.ok ? `<span class="ls-ok">✔</span>` : `<span class="ls-no" title="${escapeHtml(t.error || "")}">✘ ${escapeHtml(String(t.error || "").slice(0, 60))}</span>`}</td></tr>`).join("")}</tbody></table></div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "620px";
    }

    // =========================================================
    // SÜPER ADMİN: ÖĞRENCİ BİLGİ GÜNCELLEME (tekli + toplu)
    // =========================================================
    let stuListSel = new Set();
    const NEW_BRANCH = "__new__";

    function branchOptionsHtml(selected, withKeep = false) {
      const list = Array.from(new Set([...(state.branches || []), ...state.students.map(s => s.branch)].filter(Boolean)))
        .sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      return `${withKeep ? `<option value="">— değiştirme —</option>` : ""}${list.map(b => `<option value="${escapeHtml(b)}" ${b === selected ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}<option value="${NEW_BRANCH}">➕ Yeni şube…</option>`;
    }
    function mentorOptionsHtml(selected, withKeep = false) {
      return `${withKeep ? `<option value="">— değiştirme —</option>` : ""}${state.teachers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"))
        .map(t => `<option value="${escapeHtml(t.username)}" ${lowerU(t.username) === lowerU(selected) ? "selected" : ""}>${escapeHtml(t.name)} (${escapeHtml(t.username)})</option>`).join("")}`;
    }
    function teacherName(u) { return (state.teachers.find(t => lowerU(t.username) === lowerU(u)) || {}).name || u || "—"; }

    async function ensureBranchExists(name) {
      if (!name) return;
      if (!state.branches.includes(name)) state.branches.push(name);
      if (usingCloudData()) {
        const { error } = await supaClient.from("branches").upsert({ name }, { onConflict: "school_id,name" });
        if (error) throw new Error("Şube eklenemedi: " + error.message);
      }
    }

    function openStudentInfoEditor(id) {
      if (!currentUser?.superAdmin) return alert("Öğrenci bilgilerini yalnızca Süper Admin güncelleyebilir.");
      const s = state.students.find(x => x.id === id);
      if (!s) return;
      document.getElementById("studentInfoEditor")?.remove();
      const box = document.createElement("div");
      box.id = "studentInfoEditor";
      box.className = "modal-backdrop";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Öğrenci bilgisi düzenle");
      const trk = inferStudentTrack(s);
      box.innerHTML = `<div class="modal-card" style="max-width:640px;">
        <div class="section-head" style="margin-bottom:6px;"><h3 style="margin:0;">✏️ Öğrenci Bilgisi — ${escapeHtml(s.name)}</h3>
          <button type="button" onclick="document.getElementById('studentInfoEditor')?.remove()" aria-label="Kapat">✕</button></div>
        <div style="font-size:0.8rem; color:var(--muted); margin-bottom:8px;">Kullanıcı adı: <b>${escapeHtml(s.username || "-")}</b>${authState.active ? ` • ${s.hasAuth ? "🔒 Hesap aktif" : "Hesap açılmamış"}` : ""}</div>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));">
          <div><label for="sieName">Ad Soyad</label><input id="sieName" value="${escapeHtml(s.name)}" maxlength="80" /></div>
          <div><label for="sieNo">Öğrenci No</label><input id="sieNo" value="${escapeHtml(s.studentNo || "")}" inputmode="numeric" maxlength="12" /></div>
          <div><label for="sieBranch">Sınıf / Şube</label><select id="sieBranch" onchange="document.getElementById('sieNewBranchWrap').classList.toggle('hidden', this.value !== '${NEW_BRANCH}'); sieRefreshSummary('${escapeHtml(s.id)}');">${branchOptionsHtml(s.branch)}</select></div>
          <div id="sieNewBranchWrap" class="hidden"><label for="sieNewBranch">Yeni şube adı</label><input id="sieNewBranch" placeholder="Örn: 8-C" maxlength="30" oninput="sieRefreshSummary('${escapeHtml(s.id)}')" /></div>
          <div><label for="sieGrade">Sınıf düzeyi</label><select id="sieGrade" onchange="const t = trackForGrade(this.value); const ts = document.getElementById('sieTrack'); if (t && ts) ts.value = t; document.getElementById('sieFieldWrap').classList.toggle('hidden', ts.value !== 'YKS'); sieRefreshSummary('${escapeHtml(s.id)}');">${gradeOptionsHtml(studentGrade(s))}</select></div>
          <div><label for="sieTrack">Kademe</label><select id="sieTrack" onchange="document.getElementById('sieFieldWrap').classList.toggle('hidden', this.value !== 'YKS'); sieRefreshSummary('${escapeHtml(s.id)}');">${trackOptionsHtml(trk)}</select></div>
          <div id="sieFieldWrap" class="${trk === "YKS" ? "" : "hidden"}"><label for="sieField">YKS Alanı</label><select id="sieField" onchange="sieRefreshSummary('${escapeHtml(s.id)}')">${[["SAY", "Sayısal"], ["EA", "Eşit Ağırlık"], ["SOZ", "Sözel"]].map(([f, l]) => `<option value="${f}" ${inferStudentFieldType(s) === f ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div><label for="sieMentor">Mentör (rehber) öğretmen</label><select id="sieMentor" onchange="sieRefreshSummary('${escapeHtml(s.id)}')">${mentorOptionsHtml(s.mentorUsername)}</select></div>
        </div>
        <div id="sieSummary" class="sie-summary"></div>
        <small style="color:var(--muted); display:block; margin-top:6px;">Sınıf değişince öğrenci yeni sınıfın ödevlerini görür ve yeni sınıfın ders öğretmenlerine bağlanır; eski ödev geçmişi ve tüm kayıtları korunur. Mentör değişince öğrenciyi yeni mentör takip eder. Öğrenci numarası değişirse öğrenci ve veli yeni numarayla giriş yapar; şifre değişmez.</small>
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveStudentInfo('${escapeHtml(s.id)}')"><img class="si" src="img/si-kaydet.webp?v=5" alt="" /> Kaydet</button>
          ${canTeacherEditStudent(s) ? `<button type="button" class="chip-btn" onclick="resetStudentPassword('${escapeHtml(s.id)}')">🔑 ${authState.active && !s.hasAuth ? "Hesap aç" : "Şifre sıfırla"}</button>` : ""}
          <button type="button" class="chip-btn" onclick="openStudentWeeklyReport('${escapeHtml(s.id)}')">📄 Rapor</button>
          <button type="button" onclick="document.getElementById('studentInfoEditor')?.remove()">Vazgeç</button>
        </div>
      </div>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
      sieRefreshSummary(s.id);
    }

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
      if (!await uiConfirm(`${s.name} için şu değişiklikler kaydedilsin mi?\n\n• ${ch.join("\n• ")}`)) return;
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
                    ${isSA ? `<button type="button" class="link-btn" onclick="openStudentInfoEditor('${sid}')"><img class="si" src="img/si-duzenle.webp?v=5" alt="" /> Düzenle</button>` : ""}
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
      if (!await uiConfirm(`${studs.length} öğrenci için: ${desc.join(", ")}\n\n${studs.slice(0, 12).map(s => "• " + s.name + " (" + s.branch + ")").join("\n")}${studs.length > 12 ? `\n… ve ${studs.length - 12} öğrenci daha` : ""}\n\nUygulansın mı?`)) return;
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
