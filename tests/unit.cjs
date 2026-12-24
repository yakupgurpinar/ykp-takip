// Birim testleri: saf yardımcı fonksiyonlar sayfa içinde denenir.
const { chromium } = require("playwright");
(async () => {
  const url = process.argv[2] || "http://localhost:8080/index.html";
  const b = await chromium.launch(); const p = await b.newPage(); const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(800);
  const results = await p.evaluate(() => {
    const out = [];
    const eq = (name, got, exp) => out.push({ name, ok: JSON.stringify(got) === JSON.stringify(exp), got, exp });
    eq("gradeFromBranch 8-A", gradeFromBranch("8-A"), 8);
    eq("gradeFromBranch 12 Say", gradeFromBranch("12-SAY"), 12);
    eq("gradeFromBranch mezun", gradeFromBranch("Mezun"), 13);
    eq("gradeFromBranch geçersiz", gradeFromBranch("4-A"), 0);
    eq("trackForGrade 6", trackForGrade(6), "ORTA");
    eq("trackForGrade 8", trackForGrade(8), "LGS");
    eq("trackForGrade 10", trackForGrade(10), "LISE");
    eq("trackForGrade 12", trackForGrade(12), "YKS");
    eq("calcNet LGS 3 yanlış 1 doğru götürür", calcNet(10, 3, "LGS"), 9);
    eq("calcNet YKS 4 yanlış 1 doğru götürür", calcNet(10, 4, "YKS"), 9);
    eq("calcNet negatif olmaz", calcNet(0, 9, "LGS"), 0);
    eq("escapeHtml", escapeHtml('<a href="x">&</a>'), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
    eq("todayStrFrom +7", todayStrFrom("2026-12-28", 7), "2027-01-04");
    eq("nextReviewStage ilk aşama", nextReviewStage({ addedAt: "2026-12-01" }).key, "d1");
    eq("nextReviewStage 7. gün", nextReviewStage({ addedAt: "2026-12-01", d1: "x" }).due, "2026-12-08");
    eq("nextReviewStage bitti", nextReviewStage({ addedAt: "2026-12-01", d1: 1, d7: 1, d21: 1 }), null);
    eq("schoolSlugify", schoolSlugify("Başarı Kurs Merkezi!"), "basari-kurs-merkezi");
    const oldToday = off => { const t = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Istanbul" })); t.setDate(t.getDate() + off); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
    eq("todayStr hızlı sürüm eskisiyle aynı (-400…+400 gün)", [-400, -366, -31, -1, 0, 1, 29, 365, 400].map(o => todayStr(o) === oldToday(o)).every(Boolean), true);
    eq("trNowHM biçimi SS:DD", /^\d{2}:\d{2}$/.test(trNowHM()), true);
    eq("formatTurkishLongDate", formatTurkishLongDate("2026-12-24"), "24 Aralık 2026 Perşembe");
    eq("SKINS sayısı", Object.keys(SKINS).length, 10);
    eq("tek dosya sürümü küçültülmemiş olarak işaretli", APP_BUILD.minified, false);
    eq("ölü kod temizlendi: openPhotoCheckOld yok", typeof window.openPhotoCheckOld, "undefined");
    return out;
  });
  await b.close();
  const bad = results.filter(r => !r.ok);
  results.forEach(r => console.log((r.ok ? "✔ " : "✘ ") + r.name + (r.ok ? "" : `  (beklenen ${JSON.stringify(r.exp)}, gelen ${JSON.stringify(r.got)})`)));
  if (errors.length) console.error("Sayfa hataları:", errors);
  if (bad.length || errors.length) { console.error(`BİRİM TESTLERİ BAŞARISIZ (${bad.length})`); process.exit(1); }
  console.log(`Birim testleri başarılı ✔ (${results.length})`);
})();
