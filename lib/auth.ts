import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { getSigningPepper } from "@/lib/security/signing-pepper";
import { and, eq, gt, lt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sessions, users } from "@/drizzle/schema";

const COOKIE = "tewc_session";
/** Short-lived session (hours). */
const MAX_AGE_HOURS = Number(process.env.SESSION_MAX_HOURS ?? "24");

export type SessionUser = {
  id: string;
  email: string;
  role: "admin" | "editor";
};

function hashToken(token: string): string {
  return createHash("sha256").update(`${token}:${getSigningPepper()}`).digest("hex");
}

export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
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

export async function login(email: string, password: string): Promise<boolean> {
  const row = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = row[0];
  if (!user) return false;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return false;
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + MAX_AGE_HOURS);
  await db.insert(sessions).values({
    userId: user.id,
    tokenHash: hashToken(token),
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
  return true;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  jar.delete(COOKIE);
}