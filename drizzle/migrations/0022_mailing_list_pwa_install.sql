ALTER TABLE "site_settings"
  ADD COLUMN IF NOT EXISTS "pwa_install_prompt_message" text,
  ADD COLUMN IF NOT EXISTS "pwa_install_prompt_enabled" boolean DEFAULT true NOT NULL;

CREATE TABLE IF NOT EXISTS "mailing_list_subscribers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar(255) NOT NULL,
  "name" varchar(200) NOT NULL,
  "consent_text" text NOT NULL,
  "consent_at" timestamp with time zone NOT NULL,
  "signup_ip" varchar(64),
  "subscribed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "unsubscribed_at" timestamp with time zone,
  "unsubscribe_token_hash" text NOT NULL,
  CONSTRAINT "mailing_list_subscribers_email_unique" UNIQUE("email")
);

CREATE INDEX IF NOT EXISTS "mailing_list_subscribers_active_idx"
  ON "mailing_list_subscribers" ("subscribed_at")
  WHERE "unsubscribed_at" IS NULL;