-- Domain schema for the Gairigaun site + admin workspace.
-- Content tables use stable text IDs (slugs) so the public site can address
-- villas, packages, events, gallery items and journal posts by readable IDs.

CREATE TABLE IF NOT EXISTS villas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '[]'::jsonb,
  rate INTEGER NOT NULL DEFAULT 0 CHECK (rate >= 0),
  sleeps INTEGER NOT NULL DEFAULT 2 CHECK (sleeps > 0),
  image TEXT NOT NULL DEFAULT '',
  badge TEXT,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'draft')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  unit TEXT NOT NULL DEFAULT '',
  per_person BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  inclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
  image TEXT NOT NULL DEFAULT '',
  badge TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_events (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  title TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price TEXT,
  image TEXT NOT NULL DEFAULT '',
  enquiry_type TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'draft')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id TEXT PRIMARY KEY,
  src TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'stay'
    CHECK (category IN ('stay', 'nature', 'events', 'video')),
  span TEXT CHECK (span IN ('wide', 'tall')),
  video_src TEXT,
  poster TEXT,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'draft')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL,
  read_time TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  body JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'draft')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT,
  stay TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  quote TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'approved'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT,
  item TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'stay'
    CHECK (type IN ('stay', 'package', 'event', 'general')),
  villa_id TEXT REFERENCES villas(id) ON DELETE SET NULL,
  package_id TEXT REFERENCES packages(id) ON DELETE SET NULL,
  event_id TEXT REFERENCES site_events(id) ON DELETE SET NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INTEGER NOT NULL DEFAULT 1 CHECK (guests > 0),
  amount INTEGER NOT NULL DEFAULT 0 CHECK (amount >= 0),
  deposit INTEGER NOT NULL DEFAULT 0 CHECK (deposit >= 0),
  amount_paid INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  interest TEXT,
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'website',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  date DATE NOT NULL,
  guests INTEGER NOT NULL DEFAULT 1 CHECK (guests > 0),
  organisation TEXT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'contacted', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'unsubscribed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  villa_id TEXT REFERENCES villas(id) ON DELETE SET NULL,
  villa_name TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  arrival DATE NOT NULL,
  departure DATE NOT NULL,
  guests INTEGER NOT NULL CHECK (guests > 0),
  nights INTEGER NOT NULL CHECK (nights > 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  deposit INTEGER NOT NULL CHECK (deposit >= 0),
  method TEXT NOT NULL CHECK (method IN ('card', 'esewa', 'khalti')),
  payment_detail TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'advance-paid',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_villas_status_sort ON villas(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_packages_active_sort ON packages(active, sort_order);
CREATE INDEX IF NOT EXISTS idx_site_events_status_date ON site_events(status, date);
CREATE INDEX IF NOT EXISTS idx_gallery_items_status_sort ON gallery_items(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_journal_posts_status_date ON journal_posts(status, date DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_status_created ON reviews(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status_created ON bookings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_villa_dates ON bookings(villa_id, check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_guest_email ON bookings(guest_email);
CREATE INDEX IF NOT EXISTS idx_event_enquiries_status_created ON event_enquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_newsletter_status ON newsletter_subscribers(status);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at DESC);

-- Permission catalog used by the admin workspace.
INSERT INTO permissions (id, key, description) VALUES
  (gen_random_uuid(), 'bookings.view', 'View bookings and enquiries'),
  (gen_random_uuid(), 'bookings.create', 'Create bookings'),
  (gen_random_uuid(), 'bookings.update', 'Update bookings'),
  (gen_random_uuid(), 'bookings.cancel', 'Cancel bookings'),
  (gen_random_uuid(), 'villas.view', 'View villas'),
  (gen_random_uuid(), 'villas.manage', 'Create, edit and publish villas'),
  (gen_random_uuid(), 'packages.view', 'View packages'),
  (gen_random_uuid(), 'packages.manage', 'Create, edit and publish packages'),
  (gen_random_uuid(), 'content.view', 'View site content'),
  (gen_random_uuid(), 'content.publish', 'Create, edit and publish site content'),
  (gen_random_uuid(), 'team.view', 'View team members and roles'),
  (gen_random_uuid(), 'team.manage', 'Manage team members, roles and permissions'),
  (gen_random_uuid(), 'settings.view', 'View workspace settings'),
  (gen_random_uuid(), 'settings.manage', 'Update workspace settings'),
  (gen_random_uuid(), 'storage.manage', 'Upload and delete media files')
ON CONFLICT (key) DO NOTHING;

-- Default role grants. Super admin bypasses checks in PermissionsGuard, but we
-- still grant every permission explicitly so the RBAC matrix is complete.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'admin'
  AND p.key IN (
    'bookings.view', 'bookings.create', 'bookings.update', 'bookings.cancel',
    'villas.view', 'villas.manage',
    'packages.view', 'packages.manage',
    'content.view', 'content.publish',
    'team.view',
    'settings.view',
    'storage.manage'
  )
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'user'
  AND p.key IN ('bookings.view', 'content.view')
ON CONFLICT DO NOTHING;
