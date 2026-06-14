# HyperLink Teknik Bağlam

## Teknoloji Stack

### Frontend Framework
- **Next.js 16.2.9** - React framework (App Router)
- **React 19.2.4** - UI library
- **TailwindCSS v4** - Utility-first CSS framework
- **PostCSS** - CSS processing

### Backend & Database
- **Supabase** - Backend-as-a-Service
  - Auth: User authentication
  - Database: PostgreSQL
  - RLS: Row Level Security
- **@supabase/supabase-js v2.108.1** - Supabase client
- **@supabase/ssr v0.12.0** - Server-side rendering support

### Development Tools
- **ESLint 9** - Code linting
- **eslint-config-next 16.2.9** - Next.js ESLint config
- **jsconfig.json** - JavaScript configuration

## Geliştirme Ortamı

### Scripts
```bash
npm run dev    # Development server
npm run build  # Production build
npm start      # Production server
npm run lint   # Linting
```

### Environment Variables
`.env.local` dosyasında tanımlanmalı:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anon key

### Dosya Yapısı
```
app/
├── [code]/page.js          # Dynamic redirect route
├── actions.js              # Server actions
├── dashboard/page.js       # Analytics dashboard
├── globals.css             # Global styles
├── layout.js               # Root layout
├── login/page.js           # Login page
├── page.js                 # Home page
└── register/page.js        # Register page

lib/
└── supabase.js             # Supabase client initialization
```

## Teknik Kısıtlamalar

### Next.js 16 Breaking Changes
- Bu proje Next.js 16 kullanıyor, training data'dan farklı API'ler olabilir
- `node_modules/next/dist/docs/` içindeki dokümanları kontrol et

### Deployment
- Vercel öneriliyor (Next.js creators)
- Supabase environment variables'ı deploy ortamına eklenmeli

### Browser Headers
Analytics için Vercel-specific header'lar kullanılıyor:
- `x-vercel-ip-country` - Ülke
- `x-vercel-ip-country-region` - Şehir
- `x-vercel-ip-as-description` - ISP
- Diğer platformlarda farklı header'lar gerekebilir

## Bağımlılık Yönetimi
- `package-lock.json` ile locked dependencies
- Private project (`"private": true`)
- Minimum external dependencies (sadece Supabase ve styling)
