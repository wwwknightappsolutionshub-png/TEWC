import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/drizzle/schema";
import { revokeAllSessionsForUser } from "@/lib/auth";

const WEAK = new Set(["changeme", "change-me", "password", "admin"]);

function adminEmailFromEnv(): string | null {
  const email =
    process.env.ADMIN_LOGIN_EMAIL?.trim() ||
    process.env.SEED_ADMIN_EMAIL?.trim() ||
    "";
  return email || null;
}

function adminPasswordFromEnv(): string | null {
  const pass = process.env.ADMIN_LOGIN_PASSWORD?.trim() ?? "";
  return pass || null;
}

function isWeakAdminPassword(password: string): boolean {
  if (password.length < 8) return true;
  return WEAK.has(password.toLowerCase());
}

/** Apply ADMIN_LOGIN_PASSWORD to the admin user when set in environment. */
export async function syncAdminLoginFromEnv(): Promise<void> {
  const email = adminEmailFromEnv();
  const password = adminPasswordFromEnv();
  if (!password) return;
  if (!email) {
    console.warn("[admin-sync] ADMIN_LOGIN_PASSWORD set but no ADMIN_LOGIN_EMAIL / SEED_ADMIN_EMAIL");
    return;
  }

  const isProd =
    process.env.NODE_ENV === "production" &&
    (process.env.SITE_URL ?? "").startsWith("https://") &&
    !/localhost|127\.0\.0\.1/i.test(process.env.SITE_URL ?? "");
  if (isProd && isWeakAdminPassword(password)) {
    throw new Error(
      "ADMIN_LOGIN_PASSWORD is too weak for production (min 8 characters, not a default value).",
    );
  }

  const row = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = row[0];

  if (user) {
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (matches) return;
    const passwordHash = await bcrypt.hash(password, 12);
    await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    await revokeAllSessionsForUser(user.id);
    console.log(`[admin-sync] Password updated for ${email}; sessions revoked.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await db.insert(users).values({ email, passwordHash, role: "admin" });
  console.log(`[admin-sync] Created admin user ${email}.`);
}