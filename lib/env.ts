import { z } from "zod";

const WEAK_SECRETS = new Set([
  "change-me",
  "changeme",
  "secret",
  "dev",
  "test",
  "password",
  "session_secret",
]);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(1),
  SITE_URL: z.string().url().optional(),
  REVALIDATE_SECRET: z.string().optional(),
  CRON_SECRET: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function readEnv(): AppEnv {
  return envSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    SITE_URL: process.env.SITE_URL,
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET,
    CRON_SECRET: process.env.CRON_SECRET,
  });
}

function isWeakSecret(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  if (normalized.length < 32) return true;
  if (WEAK_SECRETS.has(normalized)) return true;
  if (normalized.includes("change-me")) return true;
  return false;
}

function isDeployedProduction(): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  const site = process.env.SITE_URL ?? "";
  if (!site.startsWith("https://")) return false;
  if (/localhost|127\.0\.0\.1/i.test(site)) return false;
  return true;
}

export function assertStrongSecrets(env: AppEnv): void {
  if (isWeakSecret(env.SESSION_SECRET)) {
    throw new Error(
      "SESSION_SECRET must be at least 32 characters and not a default value in production.",
    );
  }
  if (isWeakSecret(env.REVALIDATE_SECRET)) {
    throw new Error(
      "REVALIDATE_SECRET must be at least 32 characters and not a default value in production.",
    );
  }
  if (isWeakSecret(env.CRON_SECRET)) {
    throw new Error(
      "CRON_SECRET must be at least 32 characters and not a default value in production.",
    );
  }
}

/** Throws on a real HTTPS deployment when secrets are missing or trivial. */
export function assertProductionSecrets(): void {
  if (!isDeployedProduction()) return;

  const env = readEnv();
  assertStrongSecrets(env);
  if (!env.SITE_URL) {
    throw new Error("SITE_URL must be set to your public origin in production.");
  }
}