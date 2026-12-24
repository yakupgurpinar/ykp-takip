# Ykp's Takip — kaynak kod

Uygulamanın düzenlenen kaynağı burasıdır. Kökteki `index.html`, `app.css` ve `app-1..4.js` dosyaları buradan **üretilir**; elle düzenlenmez.

| Klasör | İçerik |
|---|---|
| `index.html` | Sayfa iskeleti (`<!--@@css-->` ve `<!--@@js-->` yer tutucuları) |
| `css/` | Stil modülleri (sırası `manifest.json`'da) |
| `js/` | Kod modülleri — bölüm başlıklarına göre ayrılmış (sırası `manifest.json`'da) |

Canlı / demo farkı satır işaretleriyle tutulur: `//@@prod` … `//@@end`, `<!--@@demo-->` … `<!--@@end-->`.

## Derleme

```bash
python3 tools/build.py            # dist/  → canlı sürüm (küçültülmüş, 4 parça)
python3 tools/build.py --demo     # dist-demo/index.html → demo (tek dosya)
```

## Testler

```bash
npm i --no-save playwright@1.49 && npx playwright install chromium
python3 -m http.server 8080 &
node tests/smoke.cjs http://localhost:8080/index.html          # canlı açılış
node tests/unit.cjs  http://localhost:8080/dist-demo/index.html # saf fonksiyonlar
node tests/roles.cjs http://localhost:8080/dist-demo/index.html # öğrenci/veli/öğretmen/yönetici
```

GitHub Actions her yüklemede bunları ve "kök dosyalar kaynakla aynı mı" kontrolünü çalıştırır.
