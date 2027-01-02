import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sign in | Permission",
};
import { loginAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import styles from "./login.module.css";

export const dynamic = "force-dynamic";

export default async function PermissionLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSessionUser()) redirect("/permission/posts");
  const [params, settings] = await Promise.all([searchParams, getSiteSettings()]);
  const { error } = params;

  return (
    <div className={styles.shell}>
      <aside className={styles.brand} aria-hidden={false}>
        <div className={styles.brandAccent} aria-hidden />
        <h1 className={styles.brandTitle}>{settings.siteName}</h1>
        <p className={styles.brandCopy}>
          Sign in to manage insights, media, and site content for your accounting and tax
          blog.
        </p>
      </aside>
      <main className={styles.panel}>
        <div className={styles.formWrap}>
          <h2 className={styles.formTitle}>Permission</h2>
          <p className={styles.formLead}>Use your account email and password.</p>
          {error === "locked" && (
            <p className={styles.error} role="alert">
              Too many attempts. Try again in 15 minutes.
            </p>
          )}
          {error === "1" && (
            <p className={styles.error} role="alert">
              Invalid credentials.
            </p>
          )}
          {error === "mfa_expired" && (
            <p className={styles.error} role="alert">
              Verification expired. Sign in again to receive a new code.
            </p>
          )}
          <form className={styles.form} action={loginAction}>
            <label className={styles.label}>
              Email
              <input
                className={styles.input}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
              />
            </label>
            <label className={styles.label}>
              Password
              <input
                className={styles.input}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
            </label>
            <button className={styles.submit} type="submit">
              Sign in
            </button>
          </form>
          <Link className={styles.back} href="/insights">
            ← Back to public site
          </Link>
        </div>
      </main>
    </div>
  );
}