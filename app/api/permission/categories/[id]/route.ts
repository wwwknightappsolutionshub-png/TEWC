import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { categories } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { getCategoryById } from "@/lib/categories-admin";
import { deleteCategoryById, revalidateCategoryPaths } from "@/lib/categories-mutate";
import { withDb } from "@/lib/api-error";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(120).optional(),
  metaTitle: z.string().trim().max(70).nullable().optional(),
  metaDescription: z.string().trim().max(160).nullable().optional(),
  isPublished: z.boolean().optional(),
});

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const category = await getCategoryById(id);
    if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        metaTitle: category.metaTitle,
        metaDescription: category.metaDescription,
        isPublished: category.isPublished,
        sortOrder: category.sortOrder,
        publicUrl: `/insights/category/${category.slug}`,
      },
    });
  });
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const body = patchSchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    const existing = await getCategoryById(id);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const data = body.data;
    await db
      .update(categories)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.metaTitle !== undefined ? { metaTitle: data.metaTitle } : {}),
        ...(data.metaDescription !== undefined ? { metaDescription: data.metaDescription } : {}),
        ...(data.isPublished !== undefined ? { isPublished: data.isPublished } : {}),
      })
      .where(eq(categories.id, id));

    const slug = data.slug ?? existing.slug;
    revalidateCategoryPaths(slug);
    const updated = await getCategoryById(id);
    return NextResponse.json({ category: updated });
  });
}

export async function DELETE(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const result = await deleteCategoryById(id);
    if (!result.ok) {
      const status = result.error === "has_posts" ? 409 : 404;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ ok: true });
  });
}