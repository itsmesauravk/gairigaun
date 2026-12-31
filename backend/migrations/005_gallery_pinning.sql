-- Gallery items are shown newest-first by default. Pinned items float to the
-- top of both the admin list and the public gallery.
ALTER TABLE gallery_items
  ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_gallery_items_pinned_created
  ON gallery_items(pinned DESC, created_at DESC);
