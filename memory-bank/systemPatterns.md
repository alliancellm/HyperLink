# HyperLink Sistem Mimari

## Mimari Genel Bakış
Next.js App Router tabanlı full-stack uygulama. Supabase backend ve auth sağlayıcı olarak kullanılıyor.

## Temel Bileşenler

### 1. Route Yapısı
- `/` - Ana sayfa (misafir URL kısaltma)
- `/login` - Kullanıcı girişi
- `/register` - Kullanıcı kaydı
- `/dashboard` - Analitik paneli (korumalı)
- `/[code]` - Dinamik yönlendirme route'u

### 2. Veri Akışı
```
Kullanıcı → URL Kısaltma → Server Action → Supabase (links tablosu)
Tıklayan → /[code] → Analytics Kaydı → Yönlendirme
Dashboard → Supabase Query → Metrik Görselleştirme
```

### 3. Veritabanı Şeması

#### links Tablosu
- `id` (UUID, primary key)
- `original_url` (text)
- `short_code` (text, unique, indexed)
- `user_id` (UUID, nullable, foreign key → auth.users)
- `clicks` (integer, default 0)
- `created_at` (timestamp)

#### analytics Tablosu
- `id` (UUID, primary key)
- `link_id` (UUID, foreign key → links)
- `os` (text) - İşletim sistemi
- `os_version` (text) - OS versiyonu
- `browser` (text) - Tarayıcı adı
- `browser_version` (text) - Tarayıcı versiyonu
- `device_type` (text) - Masaüstü/Mobil/Tablet
- `ip` (text) - IP adresi
- `country` (text) - Ülke kodu
- `city` (text) - Şehir
- `isp` (text) - İnternet servis sağlayıcı
- `created_at` (timestamp)

### 4. Güvenlik Desenleri
- **Row Level Security (RLS)**: Supabase RLS ile kullanıcı veri izolasyonu
- **Environment Variables**: Supabase credentials `.env.local`'da saklanıyor
- **Auth Check**: Dashboard'da `useEffect` ile oturum kontrolü

### 5. State Management
- **Client Components**: React `useState` hooks
- **Server Actions**: `'use server'` directive ile backend logic
- **Auth State**: Supabase client-side auth

### 6. API İletişimi
- **Direct Supabase Client**: `lib/supabase.js` singleton
- **Server Actions**: `app/actions.js` - URL kısaltma logic'i
- **Dynamic Route**: `app/[code]/page.js` - Yönlendirme ve analytics

### 7. UI Component Yapısı
- **Layout**: `app/layout.js` - Global layout, font configuration
- **Styling**: TailwindCSS v4 utility classes
- **Theme**: Koyu tema (#060913, #090d16 base)
- **Components**: Inline component yapısı (no separate component library)

### 8. Özel Fonksiyonlar
- `generateShortCode()` - 6 karakterlik random string
- `parseAdvancedUserAgent()` - User-Agent parsing
- `getCountryColor()` - Choropleth map renk skalası
- `checkUser()` - Auth validation
