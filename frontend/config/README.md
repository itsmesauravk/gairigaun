# Client & website configuration

The website renders shared sections from two layers of configuration:

- `website.ts` holds the centralized default website configuration: name/title, logo and favicon paths, theme colours, typography defaults, navigation labels and links, footer copy, contact/location details, feature switches and metadata. It contains no business content such as villas, packages, events, gallery, journal or reviews.
- `clients/gairigaun.ts` holds the client's business-content collections (villas, packages, events, gallery, journals and reviews). Shared components read it through `lib/content.ts`.
- `client.ts` holds static admin-only copy (login page messaging and workspace label). Runtime branding and features come from the normalized website configuration.
- `admin.ts` contains the shared admin navigation and icon names. Items can declare a `feature` (hidden when the active website disables that section) or `roles` (hidden for roles that cannot access them).

## Runtime configuration flow

1. `lib/site-config/get-website-config.ts` fetches `GET /api/site` from the backend on the server, caches the normalized result with the `website-config` tag (5 minute revalidation), and dedupes per request.
2. `lib/site-config/validation.ts` validates the API response at runtime with Zod. Invalid fields are discarded individually, so valid values in partial profiles are preserved.
3. `lib/site-config/normalize.ts` deeply merges the validated profile over `config/website.ts` field by field, preserving nested defaults and deriving phone/WhatsApp links.
4. `app/layout.tsx` injects the normalized theme/metadata and wraps the app in `WebsiteConfigProvider`. Client components read the normalized config via `useWebsiteConfig()`, while server components receive it or call `getWebsiteConfig()` (cached).
5. When an admin saves settings through `/api/admin/settings`, the BFF route revalidates the `website-config` tag and layout so the public site picks up changes.

If the backend is unreachable or returns invalid data, the provider receives the default configuration from `config/website.ts` and the site keeps rendering normally. Public asset paths can be relative to the frontend (`/logo/...`) or absolute URLs (for example B2/R2 media URLs). Do not put backend credentials or secrets in these files because they are included in the frontend bundle.
