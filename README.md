# HyperLink

An advanced URL shortening service equipped with a comprehensive real-time analytics dashboard, built using Next.js 16 and Supabase.


### Public Site
```text
https://hyper-link-five.vercel.app/
```




## Features

- **URL Shortening**: Generates unique 6-character alphanumeric short codes.
- **User Authentication**: Secure login and registration powered by Supabase Auth with global state management via Auth Context.
- **Advanced Analytics Dashboard**:
  - **Geographical Visualization**: Interactive choropleth map powered by Highcharts Maps displaying traffic intensity across regions.
  - **Device Metrics**: Detailed breakdowns of Operating Systems (with versions), browser types (with versions), and hardware categories.
  - **Live Connection Log**: Tabular stream tracking precise access details including IP address, ISP, and localized geography.
- **Security & Data Isolation**: Strict PostgreSQL Row Level Security (RLS) ensuring total isolation of user data.
- **Modern UI/UX**: Dark-themed responsive interface built with TailwindCSS v4 featuring backdrop blur filters, gradient aesthetics, and optimized component performance.

## Architecture

### Routing Structure
- `/` - Landing page with guest URL shortening capability.
- `/login` & `/register` - User authentication forms.
- `/dashboard` - Guarded analytical data viewport.
- `/[code]` - Dynamic routing layer executing short code redirection and analytics data capture.

### Data Model

#### links Table
```sql
CREATE TABLE links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_url TEXT NOT NULL,
    short_code TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    clicks INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_links_short_code ON links(short_code);
```

#### analytics Table
```sql
CREATE TABLE analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID REFERENCES links(id) ON DELETE CASCADE,
    os TEXT,
    os_version TEXT,
    browser TEXT,
    browser_version TEXT,
    device_type TEXT,
    ip TEXT,
    country TEXT,
    city TEXT,
    isp TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Environment Variables

Configure a `.env.local` file in the root directory:

```text
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## Installation and Execution

Clone the repository and install dependencies:

```bash
npm install
```

Available scripts:

```bash
# Run development server
npm run dev

# Generate production build
npm run build

# Start production server
npm run start

# Run linter validation
npm run lint
```

## Technical Specifications

- **Frontend**: Next.js 16.2.9 (App Router), React 19.2.4, TailwindCSS v4, PostCSS
- **Backend & Database**: Supabase (PostgreSQL, Auth, Client-side & Server-side SSR via @supabase/ssr v0.12.0)
- **Data Capture**: Custom User-Agent evaluation logic matching server action workflows combined with platform-level edge headers (`x-vercel-ip-country`, `x-vercel-ip-country-region`, `x-vercel-ip-as-description`).
- **Data Visualization**: Highcharts Maps utilizing `@highcharts/map-collection` data layers.