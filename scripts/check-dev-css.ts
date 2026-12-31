/**
 * Fails if Next dev is serving HTML that references missing CSS chunks (stale .next).
 * Usage: TEST_BASE_URL=http://127.0.0.1:3000 npx tsx scripts/check-dev-css.ts
 */

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
const paths = ["/insights", "/permission/login"];

async function cssLinks(html: string): string[] {
  const urls: string[] = [];
  const re = /href="(\/_next\/static\/css\/[^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) urls.push(m[1]!);
  return urls;
}

async function main() {
  const failures: string[] = [];
  for (const path of paths) {
    const res = await fetch(`${base}${path}`, { redirect: "follow" });
    if (!res.ok) {
      failures.push(`${path} HTTP ${res.status}`);
      continue;
    }
    const html = await res.text();
    for (const link of await cssLinks(html)) {
      const cssRes = await fetch(`${base}${link}`, { redirect: "follow" });
      if (!cssRes.ok) failures.push(`${path} → ${link} HTTP ${cssRes.status}`);
    }
  }
  if (failures.length) {
    console.error("CSS check failed (try npm run dev:reset):\n", failures.join("\n"));
    process.exit(1);
  }
  console.log(`OK: CSS chunks load for ${paths.join(", ")} at ${base}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});