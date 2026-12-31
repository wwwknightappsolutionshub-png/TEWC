UPDATE "site_settings"
SET "insights_hero_title" = 'Money Wisdom Journal'
WHERE "insights_hero_title" = 'Accounting & Tax Blog';
--> statement-breakpoint
ALTER TABLE "site_settings" ALTER COLUMN "insights_hero_title" SET DEFAULT 'Money Wisdom Journal';