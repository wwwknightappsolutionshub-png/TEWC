ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "sort_order" integer NOT NULL DEFAULT 0;

WITH ranked AS (
  SELECT
    id,
    (ROW_NUMBER() OVER (ORDER BY published_at DESC NULLS LAST, updated_at DESC) - 1)::integer AS rn
  FROM posts
  WHERE status = 'published' AND is_featured = false
)
UPDATE posts AS p
SET sort_order = ranked.rn
FROM ranked
WHERE p.id = ranked.id;