# Gairigaun Eco Regency

Editorial hospitality website for Gairigaun Eco Regency — “Reconnecting Nature” — a garden retreat in the quiet hills of Chandragiri, Kathmandu. Built with React 19, React Router, Vite, Tailwind CSS v4, and a component-based design system, backed by the NestJS API in `../backend`.

## Stack

- **Framework:** React 19 + React Router 7 (Vite SPA), TypeScript
- **Styling:** Tailwind CSS v4 with Gairigaun design tokens
- **Icons:** `lucide-react`
- **UI primitives:** Radix UI Dialog & Popover, custom styled to the design system
- **Motion:** `motion` scroll reveals + `lenis` smooth scrolling
- **Forms & validation:** `react-hook-form`, `zod`, `@hookform/resolvers`
- **Dates:** `date-fns`, `react-day-picker`
- **Carousel & gallery:** `embla-carousel-react`, `yet-another-react-lightbox`
- **Notifications:** `sonner`

## Getting started

Start the backend (Postgres + Redis) first, then the frontend:

```bash
# terminal 1 — backend on http://localhost:3000
cd ../backend && pnpm install && pnpm dev

# terminal 2 — frontend on http://localhost:3001
pnpm install
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001).

## Environment

```bash
cp .env.example .env.local
# VITE_BACKEND_API_URL defaults to http://localhost:3000
```

- `VITE_BACKEND_API_URL` — browser-visible base URL of the NestJS API. It is inlined at build time, so set it before `pnpm build` for production builds. On Vercel, leave it unset: the build then calls `/api/...` on the same origin and `vercel.json` proxies `/api/*` to the backend and rewrites other paths to `/index.html` for client-side routing. Same-origin API calls make the httpOnly session cookies first-party, so admin login works in all browsers.
- The backend must allow the frontend origin in `CORS_ORIGINS` (defaults to `http://localhost:3001`) with credentials enabled. Auth session cookies are httpOnly and sent with every API request using `credentials: "include"`.

## Backend integration

The React SPA talks directly to the NestJS API:

- **Auth (`/api/auth/*`)** — the backend sets httpOnly access/refresh cookies on login, OTP verification, and refresh. The client calls `/api/auth/me` to resolve the current admin and rotates cookies on `401` through `POST /api/auth/refresh` in `lib/api/client.ts` / `lib/admin/api.ts`. Only `admin` / `super_admin` (or custom workspace roles) accounts are accepted.
- **Admin API** — all admin data and mutations go through `lib/admin/api.ts` (`adminFetch`), which maps the frontend paths onto the backend admin API. Team-management paths are mapped to `/api/admins`, `/api/roles` and `/api/permissions`; `profile` maps to `/api/auth/me`.
- **Image uploads** — `AdminImageUpload` uploads multipart files to `POST /api/storage/images` using the admin session cookie. The backend stores files in its S3-compatible bucket (see `backend/README.md` for Backblaze B2 / R2 configuration) and returns the stored URL.
- **Public API** — public content and form submissions in `lib/api/backend.ts` (`publicApiFetch`) call the backend directly and normalize errors to `{ error }` for the UI.
- **Website configuration** — `lib/site-config/get-website-config.ts` loads `GET /api/site`, validates it in `lib/site-config/validation.ts`, and normalizes it over `config/website.ts` defaults in `lib/site-config/normalize.ts`. `WebsiteConfigProvider` makes the normalized config available via `useWebsiteConfig()` and refreshes it after admin settings saves.

### Admin workspace

- `/admin/login` — admin sign-in page with password + one-time code
- `/admin` — live overview with workspace stats, booking trend/mix charts, recent bookings and client profile
- `/admin/bookings` — bookings (status tabs, search, filters, detail, new booking, CSV export), event enquiries and payments
- `/admin/villas` — villa cards with published/draft tabs, status toggles and create/edit modal
- `/admin/packages` — package cards with visibility toggles, create/edit modal and per-person pricing
- `/admin/content` — tabs for page sections, events, gallery, journal, reviews and newsletter subscribers
- `/admin/team` — admin accounts and role assignment, roles with permission editing, and the permission matrix (superadmin-only mutations)
- `/admin/settings` — client profile, logo assets/branding and notification preferences
- Admin routes are guarded client-side by `AdminProtectedLayout` + `lib/auth/session.tsx` (`useAdminSession`, `useRequireAdminPermission`), redirecting unauthenticated visitors to `/admin/login` and users without a page permission to their first accessible page.

### Image storage

Uploads go through `POST /api/storage/images` on the backend with the admin session cookie. The backend stores the file in the S3-compatible bucket configured with `STORAGE_*` variables (see `backend/README.md` for Backblaze B2 setup and the R2 swap). The browser never sees storage credentials. With the default private B2 bucket setup, uploaded URLs point at the backend media proxy (`http://localhost:3000/api/media/...` locally, or `https://api.example.com/api/media/...` in production).

### Website configuration and client switching

Website defaults (name/title, logo and favicon, theme colours, typography, navigation, footer, contact details, metadata and feature switches) live in `config/website.ts`, with no business content. Runtime values come from the backend `/api/site` profile, validated and deeply merged over those defaults by `lib/site-config/*`; partial, null or invalid backend values fall back safely field by field. Public and admin components read the normalized config via `useWebsiteConfig()` so branding, logo, theme, contact details and enabled sections stay in sync. Admin-only login copy remains in `config/client.ts`, and `config/admin.ts` builds navigation while hiding items for disabled features or restricted roles. Business content (villas, packages, events, gallery, journal, reviews) remains in `config/clients/gairigaun.ts`.

The first super admin is created on the backend with `pnpm seed` (or `POST /api/auth/register-super-admin` while `REGISTER_SUPERADMIN=true`), then the account can sign in at `/admin/login`. Further admins, roles and permissions are managed from `/admin/team`.

## Forms & data

Public forms call the backend endpoints directly and display `{ error }` messages normalized from backend validation responses; there is no local `.data/` persistence.

See `backend/README.md` for the full public/admin API reference, RBAC permission catalog, database migrations, seed behavior and production hardening notes.

## Scripts

- `pnpm dev` — start the Vite development server on port 3001
- `pnpm build` — type-check and create a production build in `dist/`
- `pnpm preview` — serve the production build locally
- `pnpm lint` — run ESLint
