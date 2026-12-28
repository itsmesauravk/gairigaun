# Client setup

The website renders a shared set of sections from client data and settings.

- `clients/gairigau.ts` contains Gairigaun's site copy and content collections.
- `client.ts` contains the active client's identity, logo paths, theme colors, and section switches.
- `app/page.tsx` renders enabled sections. Shared components read client content through `lib/content.ts`.
- `app/admin` is the separate admin frontend area. Backend behavior stays under `app/api` until it is moved to the separately maintained backend.

To onboard another client, add a content module under `clients/` that exports the same data shapes, add that client's brand settings and feature switches in `client.ts`, and point the compatibility exports in `lib/content.ts` at the new module. Keep client-specific words, prices, and image paths in the client module; shared components should only handle presentation and behavior.

Use public asset paths in the client settings (for example `/clients/example/logo.png`) and keep each client's images in its own `public/clients/<id>/` folder. Do not put secrets or backend credentials in client config because it is included in the frontend bundle.
