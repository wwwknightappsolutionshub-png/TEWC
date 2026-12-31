"use server";

import { redirect } from "next/navigation";
import { login as doLogin, logout as doLogout } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp, hashIp } from "@/lib/client-ip";
import {
  clearLoginFailures,
  loginAllowed,
  LOGIN_EMAIL_FAIL_THRESHOLD,
  LOGIN_LOCK_SECONDS,
  recordLoginFailure,
} from "@/lib/login-rate";
import {
  isAuthLocked,
  recordAuthFailure,
} from "@/lib/security/lockout-db";

const LOGIN_IP_THRESHOLD = 20;

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim();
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

  const ok = await doLogin(email, password);
  if (!ok) {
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
  const sessionRow = await import("@/lib/auth").then((m) => m.getSessionUser());
  await writeAuditLog({
    eventType: "login_success",
    actorUserId: sessionRow?.id,
    email,
    ip,
  });
  redirect("/permission/posts");
}

export async function logoutAction() {
  const ip = await getClientIp();
  const user = await import("@/lib/auth").then((m) => m.getSessionUser());
  await writeAuditLog({
    eventType: "logout",
    actorUserId: user?.id,
    email: user?.email,
    ip,
    alert: false,
  });
  await doLogout();
  redirect("/permission/login");
}