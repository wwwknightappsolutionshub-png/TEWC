"use server";

import { redirect } from "next/navigation";
import {
  clearMfaChallengeCookie,
  createMfaEmailChallenge,
  isMfaEmailRequired,
  readMfaChallengeCookie,
  setMfaChallengeCookie,
  verifyMfaEmailChallenge,
} from "@/lib/auth-mfa";
import {
  createSessionForUser,
  getSessionUser,
  logout as doLogout,
  verifyUserPassword,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp, hashIp } from "@/lib/client-ip";
import {
  clearLoginFailures,
  loginAllowed,
  LOGIN_EMAIL_FAIL_THRESHOLD,
  LOGIN_LOCK_SECONDS,
  recordLoginFailure,
} from "@/lib/login-rate";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isAuthLocked, recordAuthFailure } from "@/lib/security/lockout-db";

const LOGIN_IP_THRESHOLD = 20;
const MFA_IP_THRESHOLD = 30;
const MFA_FAIL_THRESHOLD = 5;
const MFA_LOCK_SECONDS = 15 * 60;

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ip = await getClientIp();
  const ipKey = hashIp(ip);

  if (await isAuthLocked(ipKey, "login_ip", LOGIN_IP_THRESHOLD)) {
    await writeAuditLog({
      eventType: "login_locked",
      email,
      ip,
      detail: "IP rate limit",
    });
    redirect("/permission/login?error=locked");
  }

  if (!(await loginAllowed(email))) {
    await writeAuditLog({
      eventType: "login_locked",
      email,
      ip,
      detail: "Email suspended after failed attempts",
    });
    redirect("/permission/login?error=locked");
  }

  const userId = await verifyUserPassword(email, password);
  if (!userId) {
    await recordLoginFailure(email);
    await recordAuthFailure(ipKey, "login_ip", LOGIN_IP_THRESHOLD, LOGIN_LOCK_SECONDS);
    const emailLocked = !(await loginAllowed(email));
    await writeAuditLog({
      eventType: emailLocked ? "login_locked" : "login_failed",
      email,
      ip,
      detail: emailLocked
        ? `Account suspended for ${LOGIN_EMAIL_FAIL_THRESHOLD} failed attempts`
        : "Invalid credentials",
    });
    redirect(`/permission/login?error=${emailLocked ? "locked" : "1"}`);
  }

  await clearLoginFailures(email);

  if (isMfaEmailRequired()) {
    const { challengeId, expiresAt } = await createMfaEmailChallenge(userId);
    await setMfaChallengeCookie(challengeId, expiresAt);
    await writeAuditLog({
      eventType: "mfa_sent",
      email,
      ip,
      detail: "Email verification code issued",
    });
    redirect("/permission/login/verify");
  }

  await createSessionForUser(userId);
  const sessionRow = await getSessionUser();
  await writeAuditLog({
    eventType: "login_success",
    actorUserId: sessionRow?.id,
    email,
    ip,
  });
  redirect("/permission/posts");
}

export async function mfaVerifyAction(formData: FormData): Promise<void> {
  const code = String(formData.get("code") ?? "");
  const ip = await getClientIp();
  const ipKey = hashIp(ip);

  const burst = await enforceRateLimit(ip, "mfa_verify_burst", 12, 300);
  if (!burst.ok) {
    redirect("/permission/login/verify?error=locked");
  }

  if (await isAuthLocked(ipKey, "mfa_verify_ip", MFA_IP_THRESHOLD)) {
    redirect("/permission/login/verify?error=locked");
  }
  if (await isAuthLocked(ipKey, "mfa_verify_fail", MFA_FAIL_THRESHOLD)) {
    redirect("/permission/login/verify?error=locked");
  }

  const challengeId = await readMfaChallengeCookie();
  if (!challengeId) {
    redirect("/permission/login?error=mfa_expired");
  }

  const result = await verifyMfaEmailChallenge(challengeId, code);
  if (!result.ok) {
    await recordAuthFailure(ipKey, "mfa_verify_fail", MFA_FAIL_THRESHOLD, MFA_LOCK_SECONDS);
    const locked = await isAuthLocked(ipKey, "mfa_verify_fail", MFA_FAIL_THRESHOLD);
    await writeAuditLog({
      eventType: locked ? "mfa_locked" : "mfa_failed",
      ip,
      detail: `MFA verify ${result.reason}`,
    });
    if (result.reason === "expired" || result.reason === "used") {
      await clearMfaChallengeCookie();
      redirect("/permission/login?error=mfa_expired");
    }
    redirect(`/permission/login/verify?error=${locked ? "locked" : "invalid"}`);
  }

  await clearMfaChallengeCookie();
  await createSessionForUser(result.userId);
  const sessionRow = await getSessionUser();
  await writeAuditLog({
    eventType: "login_success",
    actorUserId: sessionRow?.id,
    email: sessionRow?.email,
    ip,
    detail: "MFA verified",
  });
  redirect("/permission/posts");
}

export async function mfaCancelAction(): Promise<void> {
  await clearMfaChallengeCookie();
  redirect("/permission/login");
}

export async function logoutAction() {
  const ip = await getClientIp();
  const user = await getSessionUser();
  await writeAuditLog({
    eventType: "logout",
    actorUserId: user?.id,
    email: user?.email,
    ip,
    alert: false,
  });
  await doLogout();
  await clearMfaChallengeCookie();
  redirect("/permission/login");
}