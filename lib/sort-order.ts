import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import type { plugPlayItems, posts } from "@/drizzle/schema";

type SortableTable = typeof posts | typeof plugPlayItems;

export async function persistSortOrder(
  table: SortableTable,
  orderedIds: string[],
): Promise<{ error?: string }> {
  if (orderedIds.length === 0) return { error: "Nothing to reorder." };
  if (orderedIds.length > 500) return { error: "Too many items." };
  const unique = new Set(orderedIds);
  if (unique.size !== orderedIds.length) return { error: "Duplicate ids." };

  const found = await db
    .select({ id: table.id })
    .from(table)
    .where(inArray(table.id, orderedIds));
  if (found.length !== orderedIds.length) {
    return { error: "One or more items were not found." };
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx.update(table).set({ sortOrder: i }).where(eq(table.id, orderedIds[i]));
    }
  });

  return {};
}