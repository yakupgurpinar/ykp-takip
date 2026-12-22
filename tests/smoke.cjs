// Uygulama açılıyor mu, giriş ekranı görünüyor mu, temel işlevler yüklü mü?
const { chromium } = require("playwright");
(async () => {
const url = process.argv[2] || "http://localhost:8080/index.html";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [], broken = [];
page.on("pageerror", e => errors.push(e.message));
page.on("response", r => { if (r.url().startsWith(new URL(url).origin) && r.status() >= 400) broken.push(r.status() + " " + r.url()); });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const res = await page.evaluate(() => {
  const need = ["renderDashboard", "afterLogin", "switchSectionTab", "openQuickSearch", "renderFeatureStatus", "reportClientError", "openTermReport", "kbOpen", "uiConfirm", "routeHash"];
  const missing = need.filter(n => typeof window[n] !== "function");
  const loginVisible = !!document.querySelector("input[type=password]");
  const imgs = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src.includes("/img/")).map(i => i.src);
  return { missing, loginVisible, brokenImgs: imgs, title: document.title };
});
console.log(JSON.stringify({ ...res, errors, broken }, null, 2));
await browser.close();
const fail = res.missing.length || !res.loginVisible || res.brokenImgs.length || errors.length || broken.length;
if (fail) { console.error("DUMAN TESTİ BAŞARISIZ"); process.exit(1); }
console.log("Duman testi başarılı ✔");
})();
