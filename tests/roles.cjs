// Rol testleri (demo sürümü): öğrenci, veli, öğretmen ve yönetici giriş yapar; temel ekranlar hatasız açılır.
const { chromium } = require("playwright");
(async () => {
  const url = process.argv[2] || "http://localhost:8080/index.html";
  const b = await chromium.launch(); const fails = [];
  const cases = [
    { role: "student", vp: [390, 844], skin: "ogrenci", must: ["#studentTodayFocusStrip .bento", "#studentSectionTabs"], tabs: 5 },
    { role: "parent", vp: [390, 844], skin: "veli", must: [] },
    { role: "teacher", vp: [1280, 800], skin: "fen", must: ["#teacherSectionTabs"] },
    { role: "admin", vp: [1280, 800], skin: "admin", must: ["#teacherSectionTabs"] },
    { role: "teacher", vp: [834, 1112], skin: "fen", must: ["#teacherSectionTabs"], rail: true }
  ];
  for (const c of cases) {
    const p = await b.newPage({ viewport: { width: c.vp[0], height: c.vp[1] } }); const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(800);
    await p.evaluate(r => { localStorage.removeItem("ykp_skin"); demoLogin(r); }, c.role);
    await p.waitForTimeout(2500);
    const r = await p.evaluate(must => ({
      skin: document.body.dataset.skin || "",
      loggedIn: document.body.classList.contains("logged-in"),
      missing: must.filter(sel => !document.querySelector(sel)),
      visTabs: [...document.querySelectorAll(".section-tabs:not(.hidden) .section-tab-btn")].filter(b => b.offsetParent).length,
      sideW: Math.round(document.querySelector(".app-sidebar")?.getBoundingClientRect().width || 0)
    }), c.must);
    if (process.argv.includes("--lazy")) {
      const lz = await p.evaluate(() => typeof __lzDone === "undefined" ? "yok" : __lzDone);
      const want = c.role === "teacher" || c.role === "admin";
      if (lz !== want) r.missing.push("tembel yükleme " + lz + " (beklenen " + want + ")");
    }
    if (c.tabs && r.visTabs !== c.tabs) r.missing.push("alt menü " + r.visTabs + " sekme (beklenen " + c.tabs + ")");
    if (c.rail && !(r.sideW > 60 && r.sideW <= 110)) r.missing.push("tablet yan ray (genişlik " + r.sideW + ")");
    // sekmeleri gez
    const tabErr = await p.evaluate(async () => {
      const btns = [...document.querySelectorAll(".section-tabs:not(.hidden) .section-tab-btn[onclick*=switchSectionTab]")];
      const errs = [];
      for (const bt of btns) { try { bt.click(); await new Promise(r => setTimeout(r, 250)); } catch (e) { errs.push(bt.id + ": " + e.message); } }
      return { n: btns.length, errs };
    });
    const ok = !errors.length && r.loggedIn && r.skin === c.skin && !r.missing.length && !tabErr.errs.length;
    console.log(`${ok ? "✔" : "✘"} ${c.role}: tema=${r.skin} giriş=${r.loggedIn} sekme=${tabErr.n} eksik=${r.missing.join(",") || "-"} hata=${errors.length + tabErr.errs.length}`);
    if (!ok) fails.push({ role: c.role, errors: errors.concat(tabErr.errs).slice(0, 5), r });
    await p.close();
  }
  await b.close();
  if (fails.length) { console.error(JSON.stringify(fails, null, 2)); console.error("ROL TESTLERİ BAŞARISIZ"); process.exit(1); }
  console.log("Rol testleri başarılı ✔");
})();
