"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import {
  isAllowedDocumentFilename,
  isAllowedDocumentMime,
  maxDocumentBytes,
} from "@/lib/document-upload";
import { parseDocumentToDraft } from "@/lib/import-document";
import { lexicalJsonToDerived, readTimeMinutes } from "@/lib/lexical-server";
import { sanitizePostHtml } from "@/lib/sanitize";
import { slugify } from "@/lib/slugify";

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  for (let n = 0; n < 50; n++) {
    const candidate = n === 0 ? slug : `${slug}-${n}`;
    const taken = await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, candidate)).limit(1);
    if (!taken[0]) return candidate;
  }
  return `${slug}-${Date.now()}`;
}

export async function importPostFromDocumentAction(
  formData: FormData,
): Promise<{ error: string } | void> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to import posts." };

  const categoryId = String(formData.get("categoryId") ?? "");
  if (!categoryId) return { error: "Choose a category." };

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "Choose a PDF or Word (.docx) file." };

  const name = file.name || "document";
  if (!isAllowedDocumentFilename(name)) {
    return { error: "Only PDF and Word (.docx) files are supported." };
  }
  const mime = (file.type || "").toLowerCase();
  if (mime && !isAllowedDocumentMime(mime)) {
    return { error: "Invalid file type. Export Google Docs as PDF or .docx." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > maxDocumentBytes()) {
    return { error: "File is too large (max 12MB)." };
  }
  if (bytes.length === 0) return { error: "File is empty." };

  let draft;
  try {
    draft = await parseDocumentToDraft(bytes, name);
  } catch {
    return { error: "Could not read that file. Try re-exporting from Google Docs." };
  }

  const slug = await uniqueSlug(draft.slug);
  const derived = lexicalJsonToDerived(draft.body);
  const bodyHtml = sanitizePostHtml(derived.bodyHtml);
  const searchText = derived.searchText;

  const inserted = await db
    .insert(posts)
    .values({
      title: draft.title,
      slug,
      excerpt: draft.excerpt,
      categoryId,
      authorId: user.id,
      body: draft.body,
      bodyHtml,
      searchText,
      readTimeMinutes: readTimeMinutes(searchText),
      status: "draft",
      isFeatured: false,
      publishedAt: null,
      scheduledAt: null,
    })
    .returning({ id: posts.id });

  const id = inserted[0]?.id;
  if (!id) return { error: "Import failed. Try again." };

  revalidatePath("/permission/posts");
  redirect(`/permission/posts/${id}?imported=1`);
}