import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";

export async function listMedia() {
  return db.select().from(media).orderBy(desc(media.createdAt));
}