import { NextResponse } from "next/server";

export async function withDb<T>(fn: () => Promise<T>): Promise<T | NextResponse> {
  try {
    return await fn();
  } catch (err) {
    console.error("[api] request failed:", err);
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }
}