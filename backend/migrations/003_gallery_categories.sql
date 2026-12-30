-- Gallery categories are editable in the admin workspace instead of being a
-- fixed enum. Existing built-in categories are preserved as defaults.

CREATE TABLE IF NOT EXISTS gallery_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO gallery_categories (id, name, sort_order) VALUES
  ('stay', 'Stay', 1),
  ('nature', 'Nature', 2),
  ('events', 'Events', 3),
  ('video', 'Video', 4)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE gallery_items
  DROP CONSTRAINT IF EXISTS gallery_items_category_check;

-- Make sure any pre-existing custom category values have a category row.
INSERT INTO gallery_categories (id, name, sort_order)
SELECT DISTINCT
  category,
  initcap(replace(category, '-', ' ')),
  100
FROM gallery_items
WHERE category IS NOT NULL
  AND category <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM gallery_categories c
    WHERE c.id = gallery_items.category
  )
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_gallery_categories_sort
  ON gallery_categories(sort_order, created_at);
