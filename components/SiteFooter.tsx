import { SocialFooterIcons } from "@/components/SocialFooterIcons";
import styles from "@/app/(site)/site-chrome.module.css";

type Props = {
  footerCopyright: string;
  socialInstagramUrl: string | null;
  socialFacebookUrl: string | null;
  socialXUrl: string | null;
};

export function SiteFooter({
  footerCopyright,
  socialInstagramUrl,
  socialFacebookUrl,
  socialXUrl,
}: Props) {
  const year = new Date().getFullYear();

  const hasSocial =
    Boolean(socialInstagramUrl?.trim()) ||
    Boolean(socialFacebookUrl?.trim()) ||
    Boolean(socialXUrl?.trim());

  return (
    <footer className={styles.footer}>
      <div className={styles.footerArtifacts} aria-hidden>
        <span className={styles.footerOrb1} />
        <span className={styles.footerOrb2} />
        <span className={styles.footerGrid} />
        <div className={styles.footerMorphemes}>
          <span className={`${styles.morpheme} ${styles.morphemeA}`}>tax</span>
          <span className={`${styles.morpheme} ${styles.morphemeB}`}>audit</span>
          <span className={`${styles.morpheme} ${styles.morphemeAccent} ${styles.morphemeC}`}>
            VAT
          </span>
          <span className={`${styles.morpheme} ${styles.morphemeD}`}>comply</span>
          <span className={`${styles.morpheme} ${styles.morphemeE}`}>ledger</span>
          <span className={`${styles.morpheme} ${styles.morphemeAccent} ${styles.morphemeF}`}>
            growth
          </span>
        </div>
      </div>

      <div className={styles.footerInner}>
        <div className={styles.footerRow}>
          <p className={styles.footerCopyright}>
            © {year} {footerCopyright}
          </p>
          {hasSocial ? (
            <SocialFooterIcons
              instagramUrl={socialInstagramUrl}
              facebookUrl={socialFacebookUrl}
              xUrl={socialXUrl}
            />
          ) : null}
        </div>
      </div>
    </footer>
  );
}