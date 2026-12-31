CREATE TABLE IF NOT EXISTS "push_subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "endpoint" text NOT NULL,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "user_agent" varchar(500),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "push_subscriptions_endpoint_unique" ON "push_subscriptions" ("endpoint");

ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "pwa_enabled" boolean DEFAULT false NOT NULL;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "pwa_short_name" varchar(32);
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "pwa_description" text;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "push_notifications_enabled" boolean DEFAULT false NOT NULL;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "push_prompt_message" text;