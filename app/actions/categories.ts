"use server";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories } from "@/drizzle/schema";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  deleteCategoryById,
  revalidateCategoryPaths,
  setCategoryPublished,
} from "@/lib/categories-mutate";
import type { ActionResult } from "@/app/actions/action-result";
import { actionDenied, actionOk } from "@/app/actions/action-result";

export async function createCategoryAction(formData: FormData): Promise<ActionResult | void> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return actionDenied("Admin only.");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const metaTitle = String(formData.get("metaTitle") ?? "").trim() || null;
  const metaDescription = String(formData.get("metaDescription") ?? "").trim() || null;
  await db.insert(categories).values({
    name,
    slug,
    metaTitle,
    metaDescription,
    isPublished: true,
  });
  revalidateCategoryPaths(slug);
  return actionOk();
}

export async function updateCategoryAction(formData: FormData): Promise<ActionResult | void> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return actionDenied("Admin only.");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const metaTitle = String(formData.get("metaTitle") ?? "").trim() || null;
  const metaDescription = String(formData.get("metaDescription") ?? "").trim() || null;
  if (!id || !name || !slug) return { error: "Name and slug are required." };
  await db
    .update(categories)
    .set({ name, slug, metaTitle, metaDescription })
    .where(eq(categories.id, id));
  revalidateCategoryPaths(slug);
  return actionOk();
}

export async function updateCategoryFromEditAction(formData: FormData): Promise<void> {
  await updateCategoryAction(formData);
  redirect("/permission/categories");
}

export async function unpublishCategoryAction(
  id: string,
  _formData?: FormData,
): Promise<ActionResult | void> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return actionDenied("Admin only.");
  const result = await setCategoryPublished(id, false);
  if (!result.ok) return { error: "Category not found." };
  return actionOk();
}

export async function publishCategoryAction(
  id: string,
  _formData?: FormData,
): Promise<ActionResult | void> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return actionDenied("Admin only.");
  const result = await setCategoryPublished(id, true);
  if (!result.ok) return { error: "Category not found." };
  return actionOk();
}

export async function deleteCategoryAction(
  id: string,
  _formData?: FormData,
): Promise<ActionResult | void> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return actionDenied("Admin only.");
  const result = await deleteCategoryById(id);
  if (!result.ok) {
    if (result.error === "has_posts") {
      return {
        error: "Remove or reassign all posts in this category before deleting.",
      };
    }
    return { error: "Category not found." };
  }
  return actionOk();
}