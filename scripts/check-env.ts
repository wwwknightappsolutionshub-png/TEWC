import { readFileSync } from "fs";
import { resolve } from "path";

function loadDotEnv() {
  try {
    const text = readFileSync(resolve(process.cwd(), ".env"), "utf8");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    /* no .env */
  }
}

async function main() {
  loadDotEnv();
  const production = process.argv.includes("--production");
  const { readEnv, assertStrongSecrets } = await import("../lib/env");

  try {
    const env = readEnv();
    if (production) {
      assertStrongSecrets(env);
      if (!env.SITE_URL?.startsWith("https://")) {
        throw new Error("SITE_URL must be your public https:// origin before production deploy.");
      }
    }
    console.log(
      production ? "Production environment OK." : "Required environment variables present.",
    );
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}

void main();