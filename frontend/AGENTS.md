# Agent notes

- This frontend is a React 19 + React Router 7 single-page app built with Vite (`pnpm dev`, `pnpm build`, `pnpm lint`). It is no longer a Next.js app.
- The NestJS backend lives in `../backend` and runs on `http://localhost:3000`; the frontend dev server runs on `http://localhost:3001`.
- Configure the API base URL with `VITE_BACKEND_API_URL` (see `.env.example`). All API requests go directly to the backend with `credentials: "include"` so httpOnly auth cookies are sent and rotated.
- Use `@/components/ui/AppLink` for internal links and `@/components/ui/AppImage` for images instead of adding framework-specific link/image libraries.
- Admin routes are guarded in the client via `lib/auth/session.tsx`; use `useAdminSession` / `useRequireAdminPermission` in admin pages.
- Keep the existing design-system components, Tailwind tokens in `app/globals.css`, and copy/config modules consistent with the surrounding code.
