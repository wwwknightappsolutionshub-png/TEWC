ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "footer_copyright" varchar(300) DEFAULT 'TEWC. All rights reserved.' NOT NULL;

UPDATE "site_settings"
SET
  "footer_text" = 'Practical accounting, tax, and business guidance for owners, finance teams, and advisers.',
  "footer_copyright" = 'TEWC. All rights reserved.'
WHERE "id" = 1 AND ("footer_text" = '© TEWC' OR "footer_text" = 'Accounting & tax insights.');