import { Breadcrumbs } from "@/components/Breadcrumbs";
import styles from "@/app/(site)/insights/insights-page.module.css";

type Props = {
  title: string;
  lead: string;
  imageUrl: string | null;
};

export function InsightsHero({ title, lead, imageUrl }: Props) {
  return (
    <div
      className={`${styles.heroBand} ${imageUrl ? styles.heroBandImage : ""}`}
      style={imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined}
    >
      <div className={styles.heroOverlay} aria-hidden />
      <div className={styles.heroInnerWrap}>
        <Breadcrumbs
          items={[{ label: "Home", href: "/insights" }, { label: "Insights" }]}
          tone="light"
        />
        <div className={styles.heroInner}>
          <div className={styles.heroAccent} aria-hidden />
          <h1 className={styles.heroTitle}>{title}</h1>
          <p className={styles.heroLead}>{lead}</p>
        </div>
      </div>
    </div>
  );
}