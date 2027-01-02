import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { getSigningPepper } from "@/lib/security/signing-pepper";
import { and, eq, gt, lt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sessions, users } from "@/drizzle/schema";

const COOKIE = "tewc_session";
const configuredHours = Number(process.env.SESSION_MAX_HOURS ?? "8");
/** Short-lived CMS sessions (default 8h, max 12h). */
const MAX_AGE_HOURS = Math.min(12, Math.max(1, configuredHours));

export type SessionUser = {
  id: string;
  email: string;
  role: "admin" | "editor";
};

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(`${token}:${getSigningPepper()}`).digest("hex");
}

export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const row = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);
  const u = row[0];
  if (!u) return null;
  return { id: u.id, email: u.email, role: u.role };
}

export async function verifyUserPassword(email: string, password: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  const row = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  const user = row[0];
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return user.id;
}

export async function createSessionForUser(userId: string): Promise<void> {
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + MAX_AGE_HOURS);
  await db.insert(sessions).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** @deprecated Use verifyUserPassword + MFA + createSessionForUser */
export async function login(email: string, password: string): Promise<boolean> {
  const userId = await verifyUserPassword(email, password);
  if (!userId) return false;
  await createSessionForUser(userId);
  return true;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
  }
  jar.delete(COOKIE);
}