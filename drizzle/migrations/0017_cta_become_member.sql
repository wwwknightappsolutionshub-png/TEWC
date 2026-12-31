UPDATE "site_settings" SET "cta_label" = 'Become a member' WHERE "cta_label" = 'Get a quote';
--> statement-breakpoint
ALTER TABLE "site_settings" ALTER COLUMN "cta_label" SET DEFAULT 'Become a member';