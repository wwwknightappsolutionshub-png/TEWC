ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "podcast_media_id" uuid REFERENCES "media"("id");
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "podcast_youtube_url" varchar(500);