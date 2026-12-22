# HyperLink

A self-hosted URL shortener and click analytics application built with Next.js 16, SQLite, and JWT authentication. Runs locally on a single machine with no external database, cloud provider, or third-party API keys.

## Features

- **URL Shortening:** Generates 8-character cryptographically random alphanumeric short codes (`crypto.randomInt`) with `http://` and `https://` protocol validation and reserved-route protection.
- **Local Authentication:** Email/password registration and login using `bcryptjs` password hashing and `HttpOnly` HS256 JWT session cookies (`jose`).
- **Click & Device Analytics:** Records every redirect in SQLite with parsed operating system, browser, device category, client IP, and optional reverse-proxy geo headers (`cf-ipcountry`, `x-country-code`, `x-geo-country`, `x-geo-city`, `x-geo-isp`). Prefetch requests are excluded from click counts.
- **Offline Geographic Map:** Renders country-level click density using Highcharts Maps and the local `@highcharts/map-collection` TopoJSON dataset without external CDN calls.
- **Zero-Config Local Storage:** Automatically initializes a WAL-mode SQLite database (`hyperlink.db`) with foreign-key constraints and indexes on first run.

## Architecture

### Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page with URL shortening form |
| `/login` | User sign-in |
| `/register` | User registration |
| `/dashboard` | Session-protected link management and analytics console |
| `/[code]` | Dynamic redirect handler that records click analytics and redirects to the target URL |

### Tech Stack

- **Framework:** Next.js 16.2.9 (App Router), React 19.2.4
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Database:** SQLite via `better-sqlite3` (`lib/db.js`, `lib/data.js`)
- **Auth:** `bcryptjs` + `jose` (`lib/auth.js`, `app/actions.js`, `contexts/AuthContext.js`)
- **Visualization:** `highcharts`, `highcharts-react-official`, `@highcharts/map-collection`

## Prerequisites

- Node.js 20+ and npm

## Installation

```bash
git clone https://github.com/alliancellm/HyperLink.git
cd HyperLink
npm install
```

## Configuration

Copy `.env.example` to `.env.local` if you want to customize runtime settings:

```bash
cp .env.example .env.local
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `JWT_SECRET` | No | Auto-generated `.jwt-secret` | Signing key for JWT session cookies. If omitted, a random 32-byte key is generated and saved locally with `0600` permissions on first start. |
| `DATABASE_PATH` | No | `./hyperlink.db` | Path to the SQLite database file. |
| `COOKIE_SECURE` | No | `false` | Set to `true` when serving over HTTPS behind a reverse proxy (e.g. Nginx or Caddy). Keep `false` for local HTTP. |

## Usage

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Run ESLint
npm run lint
```

Open `http://localhost:3000` in your browser. Guest users can shorten URLs directly from `/`. Registered users can sign in to manage links, inspect device/browser/OS breakdowns, and view the live connection log at `/dashboard`.

## License

This project is licensed under the GNU General Public License v3.0 (GPL-3.0). See [LICENSE](LICENSE) for details.
