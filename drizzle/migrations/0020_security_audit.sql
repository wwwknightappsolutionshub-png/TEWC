CREATE TABLE IF NOT EXISTS "security_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" varchar(64) NOT NULL,
	"actor_user_id" uuid,
	"email" varchar(255),
	"ip_masked" varchar(45),
	"detail" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "security_audit_log_created_at_idx" ON "security_audit_log" ("created_at");
CREATE INDEX IF NOT EXISTS "security_audit_log_event_type_idx" ON "security_audit_log" ("event_type");