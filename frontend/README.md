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
