import { createHash, randomInt, randomUUID } from "crypto";
import { cookies } from "next/headers";
import { and, eq, gt, isNull, lt, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { authMfaChallenges, users } from "@/drizzle/schema";
import { getSigningPepper } from "@/lib/security/signing-pepper";
import { sendTransactionalEmail } from "@/lib/email";

export const MFA_CODE_TTL_MS = 5 * 60 * 1000;
export const MFA_COOKIE = "tewc_mfa_challenge";

function hashMfaCode(challengeId: string, code: string): string {
  return createHash("sha256")
    .update(`${challengeId}:${code.trim()}:${getSigningPepper()}`)
    .digest("hex");
}

export function isMfaEmailRequired(): boolean {
  if (process.env.MFA_EMAIL_ENABLED === "false") return false;
  if (process.env.NODE_ENV !== "production") {
    return process.env.MFA_EMAIL_ENABLED === "true";
  }
  return true;
}

function generateSixDigitCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function createMfaEmailChallenge(userId: string): Promise<{
  challengeId: string;
  expiresAt: Date;
}> {
  const now = new Date();
  await db
    .delete(authMfaChallenges)
    .where(and(eq(authMfaChallenges.userId, userId), lt(authMfaChallenges.expiresAt, now)));

  const code = generateSixDigitCode();
  const expiresAt = new Date(now.getTime() + MFA_CODE_TTL_MS);
  const challengeId = randomUUID();
  const codeHash = hashMfaCode(challengeId, code);

  await db.insert(authMfaChallenges).values({
    id: challengeId,
    userId,
    codeHash,
    expiresAt,
  });

  const user = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
  const email = user[0]?.email;
  if (email) {
    const subject = "Your sign-in verification code";
    const text = `Your verification code is ${code}. It expires in 5 minutes. If you did not try to sign in, ignore this email.`;
    const sent = await sendTransactionalEmail(email, subject, text);
    if (!sent.sent && process.env.NODE_ENV !== "production") {
      console.log(`[mfa:dev] code for ${email}: ${code}`);
    }
  }

  return { challengeId, expiresAt };
}

export type MfaVerifyResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" | "not_found" };

export async function verifyMfaEmailChallenge(
  challengeId: string,
  code: string,
): Promise<MfaVerifyResult> {
  const trimmed = code.replace(/\s/g, "").trim();
  if (!/^\d{6}$/.test(trimmed)) return { ok: false, reason: "invalid" };

  const row = await db
    .select()
    .from(authMfaChallenges)
    .where(eq(authMfaChallenges.id, challengeId))
    .limit(1);
  const challenge = row[0];
  if (!challenge) return { ok: false, reason: "not_found" };
  if (challenge.usedAt) return { ok: false, reason: "used" };
  const now = new Date();
  if (challenge.expiresAt <= now) return { ok: false, reason: "expired" };

  const expected = hashMfaCode(challengeId, trimmed);
  if (expected !== challenge.codeHash) return { ok: false, reason: "invalid" };

  const updated = await db
    .update(authMfaChallenges)
    .set({ usedAt: now })
    .where(
      and(
        eq(authMfaChallenges.id, challengeId),
        isNull(authMfaChallenges.usedAt),
        gt(authMfaChallenges.expiresAt, now),
      ),
    )
    .returning({ userId: authMfaChallenges.userId });

  if (!updated[0]) return { ok: false, reason: "used" };

  await db
    .delete(authMfaChallenges)
    .where(
      and(eq(authMfaChallenges.userId, challenge.userId), ne(authMfaChallenges.id, challengeId)),
    );

  return { ok: true, userId: updated[0].userId };
}

export async function setMfaChallengeCookie(challengeId: string, expiresAt: Date): Promise<void> {
  const jar = await cookies();
  jar.set(MFA_COOKIE, challengeId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/permission/login",
    expires: expiresAt,
  });
}

export async function readMfaChallengeCookie(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(MFA_COOKIE)?.value ?? null;
}

export async function clearMfaChallengeCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(MFA_COOKIE);
}