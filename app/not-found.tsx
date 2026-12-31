import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ maxWidth: 480, margin: "4rem auto", padding: "1rem", textAlign: "center" }}>
      <h1 style={{ color: "var(--color-brand-primary)" }}>Page not found</h1>
      <p>
        <Link href="/insights">Back to insights</Link>
      </p>
    </main>
  );
}