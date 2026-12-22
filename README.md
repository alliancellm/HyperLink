# HyperLink

Next.js 16 (App Router) ve yerel SQLite (`better-sqlite3`) tabanlı, harici API anahtarı veya bulut bağımlılığı gerektirmeyen, tamamen kendi sunucunuzda (self-hosted) çalışabilen URL kısaltıcı ve analitik uygulaması.

## Özellikler

- **Tamamen Yerel & Self-Hosted:** Harici veritabanı, bulut servisi veya API anahtarı gerekmez. Tüm veriler yerel SQLite (`hyperlink.db`) dosyasında saklanır.
- **URL Kısaltma:** Kriptografik rastgele 8 karakterlik kısa kod üretimi ve güvenli protokol doğrulaması (`http:` / `https:`).
- **Yerel Kimlik Doğrulama:** `bcryptjs` şifre hash'leme ve `jose` ile `HttpOnly` JWT oturum çerezleri.
- **Analitik Dashboard:**
  - **Coğrafi Yoğunluk Haritası:** Highcharts Maps + yerel `@highcharts/map-collection` TopoJSON verisi (harici CDN çağrısı olmadan).
  - **Cihaz, Tarayıcı ve İşletim Sistemi Dağılımları:** Detaylı User-Agent ayrıştırma ve görselleştirme.
  - **Canlı Bağlantı Günlüğü:** IP, konum (reverse proxy başlıkları varsa otomatik okunur) ve ağ bilgisi kaydı.

## Mimari

### Rotalar
- `/` - Ana sayfa (misafir veya giriş yapmış kullanıcılar için link kısaltma)
- `/login` & `/register` - Yerel oturum açma ve kayıt
- `/dashboard` - Oturum korumalı link yönetim ve analitik paneli
- `/[code]` - Kısa kod yönlendirme ve analitik kayıt katmanı

### Veritabanı Şeması (SQLite)
Uygulama ilk çalıştırıldığında `lib/db.js` üzerinden `users`, `links` ve `analytics` tablolarını WAL modu ve yabancı anahtar (foreign key) desteğiyle otomatik oluşturur.

## Çevre Değişkenleri

Örnek dosya için `.env.example` dosyasını `.env.local` olarak kopyalayabilirsiniz:

```bash
cp .env.example .env.local
```

- `JWT_SECRET`: JWT imzalama anahtarı. Tanımlanmazsa ilk çalıştırmada proje kökünde `.jwt-secret` dosyası otomatik üretilir.
- `DATABASE_PATH`: SQLite dosya yolu (varsayılan: `./hyperlink.db`).
- `COOKIE_SECURE`: HTTPS reverse proxy (Nginx/Caddy) arkasında çalışırken `true` yapın (yerel HTTP için `false`).

## Kurulum ve Çalıştırma

```bash
npm install

# Geliştirme sunucusu
npm run dev

# Production build & başlatma
npm run build
npm run start

# Linter kontrolü
npm run lint
```
