ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "meta_title" varchar(70);
ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "meta_description" varchar(160);