"use server";

import { redirect } from "next/navigation";
import { login as doLogin, logout as doLogout } from "@/lib/auth";
import {
  clearLoginFailures,
  loginAllowed,
  recordLoginFailure,
} from "@/lib/login-rate";

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!loginAllowed(email)) redirect("/permission/login?error=locked");
  const ok = await doLogin(email, password);
  if (!ok) {
    recordLoginFailure(email);
    redirect("/permission/login?error=1");
  }
  clearLoginFailures(email);
  redirect("/permission/posts");
}

export async function logoutAction() {
  await doLogout();
  redirect("/permission/login");
}