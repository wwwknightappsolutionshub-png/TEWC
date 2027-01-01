"use client";

import Link from "next/link";
import { useState } from "react";
import { MailingListModal } from "@/components/MailingListModal";
import styles from "@/app/(site)/site-chrome.module.css";

export function SitePublicHeader({ siteName }: { siteName: string }) {
  const [mailingOpen, setMailingOpen] = useState(false);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brandAccent} aria-hidden />
          <Link className={styles.brandLink} href="/insights">
            {siteName}
          </Link>
        </div>
        <button
          type="button"
          className={styles.navCta}
          onClick={() => setMailingOpen(true)}
        >
          Join Our Mailing List
        </button>
      </header>
      <MailingListModal
        siteName={siteName}
        open={mailingOpen}
        onClose={() => setMailingOpen(false)}
      />
    </>
  );
}