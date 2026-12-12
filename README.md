# Ykp's Takip — Öğrenci Takip Sistemi

Yakup Gürpınar — Fen ve Matematik Öğretmeni & Bilgisayar Mühendisliği Öğrencisi

Öğrencilerin günlük soru ve kitap kayıtlarını, deneme sonuçlarını, öğretmen koçluğunu ve veli iletişimini tek sayfada toplayan web uygulaması. Veriler Supabase'de, satır düzeyi güvenlikle (RLS) korunur.

## Girişler

| Kim | Nasıl girer |
|---|---|
| Öğrenci | Öğrenci numarası + şifre |
| Veli | Çocuğunun öğrenci numarası + aynı şifre (izleyici modu) |
| Öğretmen / Süper Admin | Kullanıcı adı + şifre |

Şifresini unutan öğrenci/veli giriş ekranındaki **"Şifremi unuttum"** bağlantısıyla Süper Admin'den yeni şifre talep eder.

## Depo yapısı

```
index.html                                   Uygulamanın tamamı (tek dosya)
manifest.webmanifest, sw.js, icons/          Telefona kurulum (PWA) ve çevrimdışı çalışma
supabase/migrations/…_guvenlik_kurulumu.sql  Tablolar için sütunlar, RLS kuralları, giriş fonksiyonları
supabase/functions/admin-users/index.ts      Hesap açma / şifre sıfırlama / silme (sunucu tarafı)
supabase/migrations/…_telegram_bildirimleri.sql  Telegram tabloları, gece görevi (pg_cron), mesaj gönderimi (pg_net)
supabase/functions/telegram-webhook/index.ts Telegram botu: /start bağlantı, /durum, /iptal
supabase/migrations/…_yanlis_foto_ve_tekrar.sql  Yanlış soru fotoğraf deposu (gizli) + 1/7/21. gün Telegram tekrar hatırlatması
```

## Yayın (GitHub Pages)

1. Depo **Settings › Pages › Build and deployment**: Source = **Deploy from a branch**, Branch = **main**, klasör = **/ (root)** › **Save**.
2. `index.html` her güncellendiğinde site 1–2 dakika içinde kendiliğinden yenilenir: `https://yakupgurpinar.github.io/ykp-takip/`
3. Supabase › **Authentication › URL Configuration › Site URL** alanına bu adresi yazın.

## Supabase

Mevcut proje (`ykp-takip`) kurulu durumdadır. Yeni bir projeye kurmak için:

1. SQL Editor'de `supabase/migrations/` klasöründeki dosyaları ad sırasıyla çalıştırın.
2. `admin-users` Edge Function'ını yükleyin (Verify JWT açık).
3. **Authentication › Users › Add user**: `yakup@lgs-yks-takip.example`, güçlü şifre, *Auto Confirm* açık.
4. **Authentication › Sign In / Providers › Email**: *Allow new users to sign up* **kapalı**.
5. `index.html` içindeki `DEFAULT_SUPABASE_URL` ve `DEFAULT_SUPABASE_KEY` değerlerini yeni projeninkilerle değiştirin.

> `DEFAULT_SUPABASE_KEY` bir *publishable* (herkese açık) anahtardır; tarayıcıda görünmesi normaldir. Güvenliği RLS kuralları sağlar. **service_role** anahtarı asla bu depoya eklenmemelidir.

## İlk kullanım

1. Süper Admin olarak girin. Tarayıcınızda daha önce yerel kaydedilmiş veriler varsa buluta aktarmayı önerir (önce otomatik yedek alır).
2. **Kullanıcı & Ayarlar › Süper Admin › "Hesabı Olmayanlara Hesap Aç"** ile tüm öğrenci/öğretmen hesaplarını oluşturun ve giriş bilgilerini Excel olarak indirin.

## Telegram otomatik bildirimleri

Her akşam (varsayılan 21:00 TSİ) kayıt girmeyen ya da günlük hedefin yarısının altında kalan öğrencinin **velisine** ve **kendisine** kişisel mesaj, **öğretmene** akşam özeti gönderilir. Veli/öğrenci, panelindeki **"Telegram'a Bağlan"** düğmesiyle kendisi katılır; `/iptal` ile ayrılır.

Kurulum (bir kez):
1. Telegram'da **@BotFather** › `/newbot` › bot adı → size bir **token** verir.
2. Supabase › **Integrations › Vault › Add new secret**: ad `telegram_bot_token`, değer = token.
3. Uygulamada Süper Admin › **Rapor & Telegram › Otomatik Telegram Bildirimleri › "🤖 Botu Kur"**.
4. Aynı yerde **"Telegram'a Bağlan"** ile kendi sohbetinizi ekleyin, **"Şimdi test özeti gönder"** ile deneyin.

Gönderim saati ve hangi gruplara gideceği aynı panelden değiştirilir.

## Telefona kurulum ve çevrimdışı çalışma

- **Android (Chrome):** Siteyi açınca "📲 Uygulamayı Yükle" düğmesi çıkar.
- **iPhone (Safari):** Paylaş › Ana Ekrana Ekle.
- Güvenli girişten sonra oturum hatırlanır; uygulama her açılışta şifre istemez (Çıkış Yap'a basılana kadar).
- İnternet yokken girilen soru, deneme, koçluk ve yanlış fotoğrafları cihazda sıraya alınır; bağlantı gelince otomatik gönderilir.
- `index.html` güncellendiğinde kullanıcılar yeni sürümü bir sonraki açılışta alır. Simge veya `sw.js` değişirse `sw.js` içindeki `CACHE_VERSION` değerini artırın.
