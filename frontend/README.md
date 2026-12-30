# Gairigaun Eco Regency

Editorial hospitality website for Gairigaun Eco Regency — “Reconnecting Nature” — a garden retreat in the quiet hills of Chandragiri, Kathmandu. Built with Next.js 16, React 19, Tailwind CSS v4, and a component-based design system, backed by the NestJS API in `../backend`.

## Stack

- **Framework:** Next.js 16 App Router, React 19, TypeScript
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
pnpm dev --port 3001
```

Open [http://localhost:3001](http://localhost:3001).

## Environment

```bash
cp .env.example .env.local
# BACKEND_API_URL defaults to http://localhost:3000
# MEDIA_HOSTNAMES is optional: comma-separated extra image hosts for next/image
```

## Backend integration

The frontend talks to the NestJS API through Next.js route handlers so tokens and backend locations stay server-side:

- **`/api/admin/[...path]`** — authenticated admin BFF proxy. It attaches the access token, refreshes it once on `401` (rotating httpOnly cookies transparently), and forwards to the backend admin API. Team-management paths are mapped to `/api/admins`, `/api/roles` and `/api/permissions`.
- **`/api/admin/uploads`** — authenticated image upload proxy to `POST /api/storage/images`. `AdminImageUpload` previews the selected file, uploads it to Backblaze B2 (via the backend) and returns the stored URL.
- **Public mutation routes** (`/api/availability`, `/api/reservations`, `/api/event-enquiries`, `/api/newsletter`, `/api/reviews`, `/api/payments`, `/api/packages`) — proxy the public forms to the backend and map backend validation messages to `{ error }` for the UI.
- **`/api/auth/login`**, **`/api/auth/logout`**, **`/api/auth/refresh`** — cookie session endpoints backed by the NestJS auth API.
- **Website configuration** — server components fetch `GET /api/site` directly through `lib/site-config/get-website-config.ts`, validate it in `lib/site-config/validation.ts`, and normalize it over `config/website.ts` defaults in `lib/site-config/normalize.ts`. The normalized config is provided through `WebsiteConfigProvider` and cached with a `website-config` tag (5 minute revalidation; purged after admin settings saves).

All admin data and mutations go through `lib/admin/api.ts` (`adminFetch`) and the `components/admin/*` views:

- `/admin/login` — admin sign-in page (only `admin` / `super_admin` accounts are accepted)
- `/admin` — live overview with workspace stats, booking trend/mix charts, recent bookings and client profile
- `/admin/bookings` — bookings (status tabs, search, filters, detail, new booking, CSV export), event enquiries and payments
- `/admin/villas` — villa cards with published/draft tabs, status toggles and create/edit modal
- `/admin/packages` — package cards with visibility toggles, create/edit modal and per-person pricing
- `/admin/content` — tabs for page sections, events, gallery, journal, reviews and newsletter subscribers
- `/admin/team` — admin accounts and role assignment, roles with permission editing, and the permission matrix (superadmin-only mutations)
- `/admin/settings` — client profile, logo assets/branding and notification preferences
- `proxy.ts` — redirects unauthenticated `/admin/*` requests to `/admin/login` and signed-in users away from `/admin/login`

### Image storage

Uploads go through `POST /api/admin/uploads`, which requires the admin session cookie and forwards the multipart file to the backend (`POST /api/storage/images`). The backend stores the file in the S3-compatible bucket configured with `STORAGE_*` variables (see `backend/README.md` for Backblaze B2 setup and the R2 swap). The browser never sees storage credentials.

With the default private B2 bucket setup, uploaded URLs point at the backend media proxy (`http://localhost:3000/api/media/...` locally, or `https://api.example.com/api/media/...` in production). The local backend media host is already allowed in `next.config.ts`. For production, add the backend/API hostname (or a future R2/CDN hostname) to `MEDIA_HOSTNAMES` in `.env.local`, for example `MEDIA_HOSTNAMES=api.example.com,pub-xxxx.r2.dev`. Backblaze B2 public bucket hostnames (`**.backblazeb2.com`) are also allowed.

### Website configuration and client switching

Website defaults (name/title, logo and favicon, theme colours, typography, navigation, footer, contact details, metadata and feature switches) live in `config/website.ts`, with no business content. Runtime values come from the backend `/api/site` profile, validated and deeply merged over those defaults by `lib/site-config/*`; partial, null or invalid backend values fall back safely field by field. Public and admin components read the normalized config via `useWebsiteConfig()` so branding, logo, theme, contact details and enabled sections stay in sync. Admin-only login copy remains in `config/client.ts`, and `config/admin.ts` builds navigation while hiding items for disabled features or restricted roles. Business content (villas, packages, events, gallery, journal, reviews) remains in `config/clients/gairigaun.ts`.

The first super admin is created on the backend with `pnpm seed` (or `POST /api/auth/register-super-admin`), then the account can sign in at `/admin/login`. Further admins, roles and permissions are managed from `/admin/team`.

## Forms & data

Public forms post to the Next.js proxies above, which forward to the NestJS backend; there is no local `.data/` persistence. Validation errors from the backend are returned to the client as `{ error: string }`.

See `backend/README.md` for the full public/admin API reference, RBAC permission catalog, database migrations, seed behavior and production hardening notes.

## Scripts

- `pnpm dev` — start the development server
- `pnpm build` — create a production build
- `pnpm start` — run the production server
- `pnpm lint` — run ESLint
