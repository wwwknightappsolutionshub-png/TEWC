import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/drizzle/schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  pgSql: ReturnType<typeof postgres> | undefined;
  drizzleDb: Database | undefined;
};

function poolMax(): number {
  const fromEnv = process.env.PG_POOL_MAX;
  if (fromEnv !== undefined && fromEnv !== "") {
    const n = Number(fromEnv);
    if (Number.isFinite(n) && n > 0) return Math.floor(n);
  }
  return process.env.NODE_ENV === "production" ? 10 : 2;
}

function createSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return postgres(url, {
    prepare: false,
    max: poolMax(),
    idle_timeout: 20,
    connect_timeout: 10,
  });
}

const sql = globalForDb.pgSql ?? createSql();
if (process.env.NODE_ENV !== "production") {
  globalForDb.pgSql = sql;
}

export const db: Database = globalForDb.drizzleDb ?? drizzle(sql, { schema });
if (process.env.NODE_ENV !== "production") {
  globalForDb.drizzleDb = db;
}