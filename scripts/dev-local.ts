import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5433;
const USER = "tewc";
const PASS = "tewc";
const DB = "tewc";
const databaseUrl = `postgresql://${USER}:${PASS}@127.0.0.1:${PORT}/${DB}`;

const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(args: string[], env: NodeJS.ProcessEnv) {
  return new Promise<number>((resolve, reject) => {
    const child = spawn(npx, args, {
      cwd: root,
      env,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir: path.join(root, ".data", "postgres"),
    user: USER,
    password: PASS,
    port: PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
  });

  const dataDir = path.join(root, ".data", "postgres");
  if (!fs.existsSync(path.join(dataDir, "PG_VERSION"))) {
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(DB);
  } catch {
    /* exists */
  }

  const env = { ...process.env, DATABASE_URL: databaseUrl };
  console.log(`Embedded Postgres on ${databaseUrl}`);

  if ((await run(["drizzle-kit", "migrate"], env)) !== 0) {
    await pg.stop();
    process.exit(1);
  }
  if ((await run(["tsx", "scripts/seed.ts"], env)) !== 0) {
    console.warn("Seed failed.");
  }

  const dev = spawn(npx, ["next", "dev"], {
    cwd: root,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  const shutdown = async () => {
    dev.kill();
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  dev.on("exit", async (code) => {
    await pg.stop();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});