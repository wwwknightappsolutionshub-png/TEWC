ALTER TABLE "post_comments" ADD COLUMN IF NOT EXISTS "notify_on_approve" boolean DEFAULT false NOT NULL;

CREATE TABLE IF NOT EXISTS "rate_limit_buckets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "bucket_key" varchar(64) NOT NULL,
  "action" varchar(64) NOT NULL,
  "hits" integer DEFAULT 1 NOT NULL,
  "window_start" timestamp with time zone NOT NULL,
  "window_end" timestamp with time zone NOT NULL,
  CONSTRAINT "rate_limit_buckets_key_action_unique" UNIQUE("bucket_key","action")
);