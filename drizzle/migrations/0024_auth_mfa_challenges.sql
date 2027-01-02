CREATE TABLE IF NOT EXISTS "auth_mfa_challenges" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "code_hash" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "auth_mfa_challenges_user_id_idx" ON "auth_mfa_challenges" ("user_id");
CREATE INDEX IF NOT EXISTS "auth_mfa_challenges_expires_at_idx" ON "auth_mfa_challenges" ("expires_at");