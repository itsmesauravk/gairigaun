-- Internal notes written by the admin team. Never exposed on the public site.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_notes TEXT;
