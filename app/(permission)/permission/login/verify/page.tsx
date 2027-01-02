import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { mfaCancelAction, mfaVerifyAction } from "@/app/actions/auth";
import { readMfaChallengeCookie } from "@/lib/auth-mfa";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import styles from "../login.module.css";

export const metadata: Metadata = {
  title: "Verify sign-in | Permission",
};

export const dynamic = "force-dynamic";

export default async function MfaVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSessionUser()) redirect("/permission/posts");
  const challenge = await readMfaChallengeCookie();
  if (!challenge) redirect("/permission/login?error=mfa_expired");

  const [{ error }, settings] = await Promise.all([searchParams, getSiteSettings()]);

  return (
    <div className={styles.shell}>
      <aside className={styles.brand} aria-hidden={false}>
        <div className={styles.brandAccent} aria-hidden />
        <h1 className={styles.brandTitle}>{settings.siteName}</h1>
        <p className={styles.brandCopy}>Enter the 6-digit code we emailed you. It expires in 5 minutes.</p>
      </aside>
      <main className={styles.panel}>
        <div className={styles.formWrap}>
          <h2 className={styles.formTitle}>Check your email</h2>
          <p className={styles.formLead}>Verification code (valid for 5 minutes)</p>
          {error === "locked" && (
            <p className={styles.error} role="alert">
              Too many attempts. Try again in 15 minutes.
            </p>
          )}
          {error === "invalid" && (
            <p className={styles.error} role="alert">
              Invalid or expired code.
            </p>
          )}
          <form className={styles.form} action={mfaVerifyAction}>
            <label className={styles.label}>
              Code
              <input
                className={styles.input}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                required
              />
            </label>
            <button className={styles.submit} type="submit">
              Verify and continue
            </button>
          </form>
          <form action={mfaCancelAction}>
            <button className={styles.back} type="submit" style={{ border: "none", background: "none", cursor: "pointer" }}>
              ← Back to sign in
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