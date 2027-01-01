ALTER TABLE "mailing_list_subscribers"
  ADD COLUMN IF NOT EXISTS "confirmed_at" timestamp with time zone;

UPDATE "mailing_list_subscribers"
SET "confirmed_at" = "subscribed_at"
WHERE "confirmed_at" IS NULL AND "unsubscribed_at" IS NULL;

CREATE INDEX IF NOT EXISTS "mailing_list_subscribers_confirmed_active_idx"
  ON "mailing_list_subscribers" ("subscribed_at")
  WHERE "unsubscribed_at" IS NULL AND "confirmed_at" IS NOT NULL;