CREATE TABLE IF NOT EXISTS "plug_play_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(500) NOT NULL,
  "subtitle" varchar(200),
  "audio_url" text NOT NULL,
  "youtube_url" varchar(500),
  "thumbnail_url" text,
  "cover_theme" varchar(32),
  "post_id" uuid REFERENCES "posts"("id") ON DELETE SET NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_published" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);