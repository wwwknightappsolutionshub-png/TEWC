DO $$ BEGIN
  CREATE TYPE "comment_status" AS ENUM ('pending', 'approved', 'rejected', 'spam');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "post_comments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "post_id" uuid NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
  "parent_id" uuid REFERENCES "post_comments"("id") ON DELETE CASCADE,
  "author_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "author_name" varchar(120) NOT NULL,
  "author_email" varchar(255),
  "body" text NOT NULL,
  "status" "comment_status" DEFAULT 'pending' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "moderated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "moderated_at" timestamp with time zone
);

CREATE INDEX IF NOT EXISTS "post_comments_post_status_idx" ON "post_comments" ("post_id", "status");
CREATE INDEX IF NOT EXISTS "post_comments_status_created_idx" ON "post_comments" ("status", "created_at");