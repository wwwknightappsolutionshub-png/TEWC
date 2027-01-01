import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return NextResponse.json(
      {
        ok: true,
        db: true,
        /** Confirms this process serves dynamic public pages (not a static export). */
        publicContentMode: "dynamic",
        timestamp: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: false, timestamp: new Date().toISOString() },
      { status: 503 },
    );
  }
}