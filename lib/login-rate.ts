import { hashEmailForBucket } from "@/lib/security/hash";
import {
  clearAuthLock,
  isAuthLocked,
  recordAuthFailure,
} from "@/lib/security/lockout-db";

export const LOGIN_EMAIL_FAIL_THRESHOLD = 3;
export const LOGIN_LOCK_SECONDS = 12 * 60 * 60;

export function loginEmailBucket(email: string): string {
  return hashEmailForBucket(email);
}

export async function loginAllowed(email: string): Promise<boolean> {
  return !(await isAuthLocked(
    loginEmailBucket(email),
    "login_email",
    LOGIN_EMAIL_FAIL_THRESHOLD,
  ));
}

export async function recordLoginFailure(email: string): Promise<void> {
  await recordAuthFailure(
    loginEmailBucket(email),
    "login_email",
    LOGIN_EMAIL_FAIL_THRESHOLD,
    LOGIN_LOCK_SECONDS,
  );
}

export async function clearLoginFailures(email: string): Promise<void> {
  await clearAuthLock(loginEmailBucket(email), "login_email");
}