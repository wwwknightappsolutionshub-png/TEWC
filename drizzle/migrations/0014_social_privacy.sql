ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_instagram_url" varchar(500);
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_facebook_url" varchar(500);
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_x_url" varchar(500);
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "privacy_policy_html" text;