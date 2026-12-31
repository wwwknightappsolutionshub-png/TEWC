CREATE TABLE IF NOT EXISTS "site_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"site_name" varchar(120) DEFAULT 'TEWC Insights' NOT NULL,
	"cta_label" varchar(80) DEFAULT 'Get a quote' NOT NULL,
	"cta_href" varchar(500) DEFAULT '/insights' NOT NULL,
	"footer_text" text DEFAULT '© TEWC' NOT NULL
);
INSERT INTO "site_settings" ("id") VALUES (1) ON CONFLICT ("id") DO NOTHING;