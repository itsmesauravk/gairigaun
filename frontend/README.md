# Gairigaun Eco Regency

Editorial hospitality website for Gairigaun Eco Regency — “Reconnecting Nature” — a garden retreat in the quiet hills of Chandragiri, Kathmandu. Built with Next.js 16, React 19, Tailwind CSS v4, and a component-based design system.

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

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Admin authentication

The admin area is protected with cookie-based sessions stored by Next.js route handlers (tokens are kept in `HttpOnly` cookies, never localStorage). Login/logout/refresh call the NestJS backend server-side via `BACKEND_API_URL`:

```bash
cp .env.example .env.local
# BACKEND_API_URL defaults to http://localhost:3000
# MEDIA_HOSTNAMES is optional: comma-separated extra image hosts for next/image
```

Routes:

- `/admin/login` — admin sign-in page (only `admin` / `super_admin` accounts are accepted)
- `/admin` — protected overview with workspace stats, recent bookings, activity and client profile
- `/admin/bookings` — booking list with status tabs, search, filters, detail and new-booking modals
- `/admin/villas` — villa cards with published/draft tabs and edit modal
- `/admin/packages` — package cards with visibility toggles and edit modal
- `/admin/content` — tabs for page sections, gallery, journal and reviews
- `/admin/team` — tabs for admins, roles and the permission matrix
- `/admin/settings` — tabs for client profile, branding and notifications
- `/api/auth/login`, `/api/auth/logout`, `/api/auth/refresh` — httpOnly cookie session endpoints
- `/api/admin/uploads` — authenticated BFF upload route that forwards images to the backend storage API
- `proxy.ts` — redirects unauthenticated `/admin/*` requests to `/admin/login` and signed-in users away from `/admin/login`

The admin UI is UI-only for most data for now: sample data lives in `lib/admin/sample-data.ts` and mutations are local to the session. Image uploads are wired to the backend: `AdminImageUpload` shows the current image, previews the selected file, uploads it to Backblaze B2 (via the backend), and returns the public URL. The shell, sidebar, tabs, tables, modals and form controls are reusable components under `components/admin/`.

### Image storage

Uploads go through `POST /api/admin/uploads`, which requires the admin session cookie and forwards the multipart file to the backend (`POST /api/storage/images`). The backend stores the file in the S3-compatible bucket configured with `STORAGE_*` variables (see `backend/README.md` for Backblaze B2 setup). The browser never sees storage credentials.

With the default private B2 bucket setup, uploaded URLs point at the backend media proxy (`http://localhost:3000/api/media/...` locally, or `https://api.example.com/api/media/...` in production). The local backend media host is already allowed in `next.config.ts`. For production, add the backend/API hostname (or a future R2/CDN hostname) to `MEDIA_HOSTNAMES` in `.env.local`, for example `MEDIA_HOSTNAMES=api.example.com,pub-xxxx.r2.dev`. Backblaze B2 public bucket hostnames (`**.backblazeb2.com`) are also allowed.

### Admin configuration and client switching

Admin branding and copy are driven by `activeClient` in `config/client.ts` (logo, logo mark, display name, theme, feature flags and login copy). Navigation lives in `config/admin.ts` and automatically hides items for disabled client features or restricted roles. To onboard another client, update `config/client.ts` and the client content module; the admin components do not hardcode brand names.

The first super admin is created on the backend with `pnpm seed` (or `POST /api/auth/register-super-admin`), then the account can sign in at `/admin/login`.

## Forms & data

All forms and interactive flows are validated with shared Zod schemas and persisted locally under `.data/` (gitignored):

- `POST /api/availability` — check villa dates and price
- `POST /api/reservations` — booking enquiries
- `POST /api/event-enquiries` — event enquiries
- `GET` / `POST /api/reviews` — guest stories
- `POST /api/payments` — 30% advance checkout (demo)
- `GET` / `PUT /api/packages` — packages and staff package manager
- `POST /api/newsletter` — garden letters signup

Replace `lib/store.ts` with a database adapter when moving to production.

## Scripts

- `pnpm dev` — start the development server
- `pnpm build` — create a production build
- `pnpm start` — run the production server
- `pnpm lint` — run ESLint
# gairigau
