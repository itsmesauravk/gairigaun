# Gairigaun Backend

NestJS API for the Gairigaun website and admin workspace: authentication and role-based access control (RBAC), villas, packages, bookings and availability, event enquiries, newsletter, reviews, payments, site content (events, gallery, journal), settings, dashboard stats, and image storage. Backed by PostgreSQL and Redis.

## Stack

- **PostgreSQL** (`DATABASE_URL`): users, roles, permissions, and role assignments. Tables are created by SQL migrations in `migrations/`.
- **Redis** (`REDIS_URL`): refresh-token sessions (`auth:refresh:<jti>`) with TTL, rotation, and revocation.
- **JWT**: short-lived access tokens (`JWT_SECRET`, `JWT_EXPIRES_IN`) and refresh tokens (`REFRESH_SECRET`, `REFRESH_EXPIRES_IN`).
- **Object storage**: S3-compatible API for image uploads. Currently configured for **Backblaze B2**; switching to Cloudflare R2 later is an environment-variable change only.
- **Swagger**: interactive API docs at `http://localhost:3000/api/docs`.
- **Hardening**: `helmet` security headers, global validation (`whitelist`, `forbidNonWhitelisted`, `transform`), per-route throttling on public submission endpoints (`@nestjs/throttler`), and `trust proxy` support for deployments behind a reverse proxy.

`AUTH_DB_PATH` (SQLite) is no longer used; all auth and domain data is stored in PostgreSQL.

## Setup

```bash
cp .env.example .env
# edit .env with your PostgreSQL and Redis URLs and strong secrets
pnpm install
pnpm migrate   # creates tables, migration tracking table, and system roles
pnpm seed      # optional: creates the initial super admin account
pnpm dev       # also runs migrate automatically before starting
```

The configured PostgreSQL database must already exist (migrations create tables, not the database itself).

### Migrations

Migration files live in `migrations/` and are applied in filename order. Applied migrations are tracked in the `schema_migrations` table, so `pnpm migrate` is safe to run repeatedly.

```bash
pnpm migrate      # apply pending migrations
pnpm db:migrate   # alias for pnpm migrate
```

To add a schema change, create the next numbered SQL file (for example `migrations/002_add_bookings.sql`) and run `pnpm migrate`. `dev`, `start`, `start:dev`, and `start:prod` run migrations automatically before booting.

### Seeding

```bash
pnpm seed      # runs migrations, creates/ensures the super admin, and seeds default site content
pnpm db:seed   # alias for pnpm seed
```

The seed script is idempotent: if the email already exists, it keeps the existing account and ensures it has the `super_admin` role. It also inserts the default villas, packages, events, gallery, journal, reviews and site settings with `ON CONFLICT DO NOTHING`, so existing content is never overwritten. Configure the super admin with:

| Variable | Default | Notes |
| --- | --- | --- |
| `SEED_SUPER_ADMIN_EMAIL` | `shinchannahara4ku@gmail.com` | Lowercased before saving |
| `SEED_SUPER_ADMIN_PASSWORD` | `SuperAdmin123!` | Required in production; min 8 chars |
| `SEED_SUPER_ADMIN_NAME` | `Super Admin` | Display name |

Default credentials for local development: `shinchannahara4ku@gmail.com` / `SuperAdmin123!`. Change `SEED_SUPER_ADMIN_PASSWORD` before using the seed in production.

### Image storage (Backblaze B2)

Images uploaded from the admin panel are stored in an S3-compatible bucket through `StorageService` (`src/storage/`). The backend uploads the file server-side, so the bucket does not need CORS rules for browsers.

1. In the Backblaze B2 console, create a bucket (for example `gairigaun`).
2. Create an **Application Key** scoped to that bucket with read/write/delete/list capabilities. Note the key ID and application key.
3. Read the bucket endpoint from the bucket details page, for example `https://s3.us-east-005.backblazeb2.com`.
4. Choose how images are served:
   - **Private bucket (default, works without B2 payment history):** keep the bucket private and let the backend stream images through `GET /api/media/*path`. Set `STORAGE_PUBLIC_BASE_URL` to the backend's public URL plus `/api/media` (for example `http://localhost:3000/api/media` locally, or `https://api.example.com/api/media` in production).
   - **Public bucket:** if B2 allows public buckets on your account (requires payment history), make the bucket public and set `STORAGE_PUBLIC_BASE_URL` to `https://f005.backblazeb2.com/file/gairigaun`.
5. Set these variables in `backend/.env`:

| Variable | Backblaze B2 example | Notes |
| --- | --- | --- |
| `STORAGE_ENDPOINT` | `https://s3.us-east-005.backblazeb2.com` | B2 S3-compatible endpoint |
| `STORAGE_REGION` | `us-east-005` | Region from the endpoint |
| `STORAGE_BUCKET` | `gairigaun` | Bucket name |
| `STORAGE_ACCESS_KEY_ID` | `005...` | Application Key ID |
| `STORAGE_SECRET_ACCESS_KEY` | `K005...` | Application Key |
| `STORAGE_PUBLIC_BASE_URL` | `http://localhost:3000/api/media` | URL prefix, no trailing slash (media proxy or public bucket URL) |
| `STORAGE_FORCE_PATH_STYLE` | `true` | Required by B2 |
| `STORAGE_KEY_PREFIX` | *(optional)* `gairigaun` | Prefix for all uploaded keys |
| `STORAGE_MAX_UPLOAD_MB` | `5` | Maximum image size in MB |
| `STORAGE_IP_FAMILY` | `4` | Defaults to IPv4 to avoid broken IPv6 routes; use `6` on IPv6-only hosts |

The media proxy only serves keys under `<prefix>/images/` with image extensions and sets long-lived immutable cache headers. If you make the bucket public later, switch `STORAGE_PUBLIC_BASE_URL` to the B2 public URL and the proxy is no longer used.

Uploads are stored under `[prefix/]images/<folder>/<year>/<month>/<uuid>.<ext>` where `<folder>` is one of `general`, `packages`, `villas`, `gallery`, or `branding`. Allowed formats: JPEG, PNG, WebP, GIF (file type and magic bytes are validated).

If the six core `STORAGE_*` variables are all empty, the app still boots in development but uploads return `503` until storage is configured. In production the app refuses to start without storage configured.

If Backblaze rejects making the bucket public with `no_payment_history`, keep the bucket private and use the media proxy mode (`STORAGE_PUBLIC_BASE_URL` pointing at `/api/media`).

To switch to Cloudflare R2 later, keep the same code and change the env values:

```dotenv
STORAGE_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
STORAGE_REGION=auto
STORAGE_BUCKET=<r2-bucket>
STORAGE_ACCESS_KEY_ID=<r2-access-key-id>
STORAGE_SECRET_ACCESS_KEY=<r2-secret-access-key>
STORAGE_PUBLIC_BASE_URL=https://pub-<hash>.r2.dev
STORAGE_FORCE_PATH_STYLE=false
STORAGE_IP_FAMILY=4
```

The React frontend renders stored image URLs directly with standard `<img>` elements, so a custom R2/CDN domain can be used as-is with no hostname allow-list to configure.

## Rules

1. Super admin is registered through `POST /api/auth/register-super-admin` (or alias `/api/auth/bootstrap-super-admin`).
   - This endpoint is disabled by default and returns `401 Unauthorized`. Set `REGISTER_SUPERADMIN=true` to enable it (for example while bootstrapping the first super admin).
   - When enabled and no super admin exists, the endpoint is open to bootstrap the first one.
   - When enabled and a super admin already exists, the request must include a super admin Bearer token.
   - `pnpm seed` always works and does not depend on `REGISTER_SUPERADMIN`.
   - Super admins can also be created via `POST /api/admins` by assigning the `super_admin` role.
2. Creating permissions (`POST /api/permissions`) and roles (`POST /api/roles`, `PATCH /api/roles/:id/permissions`) requires `super_admin`.
3. Adding admins (`POST /api/admins`) and assigning roles (`PATCH /api/admins/:id/roles`) requires `super_admin`.

System roles seeded by migration: `super_admin`, `admin`, `user`.

## Endpoints

All routes are prefixed with `/api`.

### Auth

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a regular `user` account |
| POST | `/auth/register-super-admin` | Disabled unless `REGISTER_SUPERADMIN=true`; then public when no super admin exists, otherwise `super_admin` | Register a super admin |
| POST | `/auth/bootstrap-super-admin` | Same as above | Alias |
| POST | `/auth/login` | Public | Returns a login OTP challenge for admin accounts, or tokens for regular users |
| POST | `/auth/verify-otp` | Public | Verifies the login OTP and returns tokens and user |
| POST | `/auth/resend-otp` | Public (valid challenge token) | Sends a new login OTP and returns a fresh challenge |
| POST | `/auth/refresh` | Refresh token body | Rotates refresh token and issues new tokens |
| POST | `/auth/logout` | Refresh token body | Revokes the refresh token |
| GET | `/auth/me` | Bearer | Current user with roles and permissions |

### RBAC (super admin writes)

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| GET | `/permissions` | Bearer | List permissions |
| POST | `/permissions` | `super_admin` | Create permission (`key` in `resource.action` format) |
| GET | `/roles` | Bearer | List roles with permissions |
| POST | `/roles` | `super_admin` | Create role with optional `permissionIds` |
| PATCH | `/roles/:id/permissions` | `super_admin` | Replace a role's permissions |

### Admin management (`super_admin` only)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/admins` | List users with roles and permissions |
| POST | `/admins` | Create admin with optional `roleIds` (defaults to `admin` role) |
| PATCH | `/admins/:id/roles` | Replace a user's roles |

### Public site API

| Method | Route | Description |
| --- | --- | --- |
| GET | `/villas` | Published villas |
| GET | `/villas/:id` | Published villa by slug ID |
| GET | `/packages` | Active packages (`{ packages }`) |
| POST | `/availability` | Check villa availability and price (`{ available, villa, nights, total, deposit, reason? }`) |
| POST | `/reservations` | Create a pending booking/enquiry (`{ ok, reference }`) |
| POST | `/payments` | Record a 30% advance payment and confirm the booking in one transaction (`{ ok, reference, receipt }`) |
| POST | `/event-enquiries` | Submit an event enquiry (`{ ok, reference }`) |
| POST | `/newsletter` | Subscribe an email (`{ ok: true }`) |
| GET | `/reviews` | Approved guest reviews (`{ reviews }`) |
| POST | `/reviews` | Submit a review (`{ ok: true, review }`) |
| GET | `/events` | Published site events (`{ events }`) |
| GET | `/gallery` | Published gallery items (`{ items }`) |
| GET | `/journal` | Published journal posts (`{ posts }`) |
| GET | `/journal/:id` | Published journal post |
| GET | `/site` | Public client profile/settings (`{ profile }`) |

Public submission endpoints are rate limited per IP (`availability` 60/min, reservations/payments/enquiries/reviews 15/min, newsletter 20/min, global default 180/min).

### Admin domain API

All routes below require `Authorization: Bearer <accessToken>` and are checked against granular permissions. `super_admin` bypasses permission checks.

| Resource | Routes | Permissions |
| --- | --- | --- |
| Dashboard | `GET /admin/dashboard` | `bookings.view` |
| Villas | `GET /admin/villas`, `GET /admin/villas/:id`, `POST /admin/villas`, `PATCH /admin/villas/:id`, `DELETE /admin/villas/:id` | `villas.view`, `villas.manage` |
| Packages | `GET /admin/packages`, `PUT /admin/packages`, `POST /admin/packages`, `PATCH /admin/packages/:id`, `DELETE /admin/packages/:id` | `packages.view`, `packages.manage` |
| Bookings | `GET /admin/bookings`, `GET /admin/bookings/:id`, `POST /admin/bookings`, `PATCH /admin/bookings/:id`, `PATCH /admin/bookings/:id/status`, `PATCH /admin/bookings/:id/cancel` | `bookings.view`, `bookings.create`, `bookings.update`, `bookings.cancel` |
| Payments | `GET /admin/payments` | `bookings.view` |
| Event enquiries | `GET /admin/event-enquiries`, `PATCH /admin/event-enquiries/:id/status` | `bookings.view`, `bookings.update` |
| Newsletter | `GET /admin/newsletter`, `PATCH /admin/newsletter/:id/unsubscribe`, `DELETE /admin/newsletter/:id` | `content.view`, `content.publish` |
| Reviews | `GET /admin/reviews`, `PATCH /admin/reviews/:id/status`, `DELETE /admin/reviews/:id` | `content.view`, `content.publish` |
| Events | `GET/POST /admin/events`, `PATCH/DELETE /admin/events/:id` | `content.view`, `content.publish` |
| Gallery | `GET/POST /admin/gallery`, `PATCH/DELETE /admin/gallery/:id` | `content.view`, `content.publish` |
| Journal | `GET/POST /admin/journal`, `PATCH/DELETE /admin/journal/:id` | `content.view`, `content.publish` |
| Settings | `GET /admin/settings`, `PUT /admin/settings`, `PATCH /admin/settings/notifications` | `settings.view`, `settings.manage` |

Seeded role grants (migration `002_domain.sql`): `admin` has all domain permissions except `team.manage` and `settings.manage`; `user` has `bookings.view` and `content.view`; `super_admin` has everything.

### Image storage (`storage.manage` permission)

| Method | Route | Description |
| --- | --- | --- |
| POST | `/storage/images` | Upload an image (`multipart/form-data` with `file` and optional `folder`); returns `{ key, url }` |
| DELETE | `/storage/images?key=...` | Delete an uploaded image by key |

### Media serving (public)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/media/*path` | Streams an uploaded image from private storage with immutable cache headers (no auth; used when `STORAGE_PUBLIC_BASE_URL` points at `/api/media`) |

Upload example:

```bash
curl -X POST http://localhost:3000/api/storage/images \
  -H 'Authorization: Bearer TOKEN' \
  -F 'file=@villa.jpg' \
  -F 'folder=villas'
```

## Example flow

```bash
# 1. Bootstrap the first super admin (requires REGISTER_SUPERADMIN=true in .env)
curl -X POST http://localhost:3000/api/auth/register-super-admin \
  -H 'Content-Type: application/json' \
  -d '{"email":"super@gairigaun.com","password":"StrongPass123!","displayName":"Super Admin"}'

# 2. Create a permission (replace TOKEN)
curl -X POST http://localhost:3000/api/permissions \
  -H 'Authorization: Bearer TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"key":"reservations.create","description":"Create reservations"}'

# 3. Create a role with the permission ID from step 2
curl -X POST http://localhost:3000/api/roles \
  -H 'Authorization: Bearer TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"name":"reservations_manager","permissionIds":["PERMISSION_ID"]}'

# 4. Create an admin and assign that role
curl -X POST http://localhost:3000/api/admins \
  -H 'Authorization: Bearer TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"email":"manager@gairigaun.com","password":"ManagerPass123!","roleIds":["ROLE_ID"]}'
```

## Scripts

```bash
pnpm migrate      # apply pending database migrations
pnpm seed         # migrate + create/ensure initial super admin
pnpm dev          # migrate + watch mode
pnpm build        # compile
pnpm start:prod   # migrate + run compiled app
pnpm lint         # eslint + prettier
pnpm test         # unit tests
```
