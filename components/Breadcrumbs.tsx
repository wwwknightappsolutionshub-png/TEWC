import Link from "next/link";
import styles from "@/components/breadcrumbs.module.css";

export function Breadcrumbs({
  items,
  tone = "default",
}: {
  items: { label: string; href?: string }[];
  tone?: "default" | "light";
}) {
  return (
    <nav
      className={`${styles.nav} ${tone === "light" ? styles.navLight : ""}`}
      aria-label="Breadcrumb"
    >
      <ol className={styles.list}>
        {items.map((item, i) => (
          <li key={item.label} className={styles.item}>
            {i > 0 && <span className={styles.sep} aria-hidden>/</span>}
            {item.href ? (
              <Link className={styles.link} href={item.href}>
                {item.label}
              </Link>
            ) : (
              <span className={styles.current} aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}