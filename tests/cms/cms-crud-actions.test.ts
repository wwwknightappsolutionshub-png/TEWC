import { afterAll, beforeAll, describe, expect, vi } from "vitest";
import { whenReady } from "./when-ready";
import { desc, eq } from "drizzle-orm";
import { cookieJar } from "./cookie-jar";
import { installSessionForEmail, issueSessionForEmail } from "./issue-session";
import { lexicalBodyWithText, uniqueSlug } from "./fixtures";
import { GET as healthGet } from "@/app/api/health/route";
import { db } from "@/lib/db";
import { categories, media, posts, users } from "@/drizzle/schema";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get(name: string) {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set(name: string, value: string) {
      cookieJar.set(name, value);
    },
    delete(name: string) {
      cookieJar.delete(name);
    },
  })),
}));

const ADMIN = process.env.SEED_ADMIN_EMAIL ?? "admin@tewc.local";
const EDITOR = process.env.SEED_EDITOR_EMAIL ?? "editor@tewc.local";

describe("CMS CRUD (server actions + permission API)", () => {
  let dbUp = false;
  let categoryIdForPosts: string;

  const created = {
    categoryIds: [] as string[],
    postIds: [] as string[],
    userIds: [] as string[],
    mediaIds: [] as string[],
  };

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) return;
    const health = await healthGet();
    const body = await health.json();
    dbUp = health.status === 200 && body.db === true;
    if (!dbUp) return;

    await installSessionForEmail(ADMIN);

    const tax = await db
      .select({ id: categories.id })
      .from(categories)
      .limit(1);
    categoryIdForPosts = tax[0]!.id;
  });

  afterAll(async () => {
    if (!dbUp) return;
    for (const id of created.mediaIds) {
      await db.delete(media).where(eq(media.id, id));
    }
    for (const id of created.postIds) {
      await db.delete(posts).where(eq(posts.id, id));
    }
    for (const id of created.categoryIds) {
      await db.delete(categories).where(eq(categories.id, id));
    }
    for (const id of created.userIds) {
      await db.delete(users).where(eq(users.id, id));
    }
  });

  whenReady(() => dbUp, "categories: admin create, update, delete", async () => {
    const {
      createCategoryAction,
      updateCategoryAction,
      deleteCategoryAction,
    } = await import("@/app/actions/categories");

    const slug = uniqueSlug("reg-cat");
    const fd = new FormData();
    fd.set("name", "Regression Category");
    fd.set("slug", slug);
    await createCategoryAction(fd);

    const row = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
    expect(row[0]?.name).toBe("Regression Category");
    const id = row[0]!.id;
    created.categoryIds.push(id);

    const upd = new FormData();
    upd.set("id", id);
    upd.set("name", "Regression Category Updated");
    upd.set("slug", `${slug}-v2`);
    await updateCategoryAction(upd);

    const updated = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    expect(updated[0]?.name).toBe("Regression Category Updated");

    await deleteCategoryAction(id);
    created.categoryIds = created.categoryIds.filter((x) => x !== id);
    const gone = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    expect(gone[0]).toBeUndefined();
  });

  whenReady(() => dbUp, "categories: editor cannot create", async () => {
    await installSessionForEmail(EDITOR);
    const { createCategoryAction } = await import("@/app/actions/categories");
    const slug = uniqueSlug("editor-cat");
    const fd = new FormData();
    fd.set("name", "Blocked");
    fd.set("slug", slug);
    await createCategoryAction(fd);
    const row = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
    expect(row[0]).toBeUndefined();
    await installSessionForEmail(ADMIN);
  });

  whenReady(() => dbUp, "posts: create, update, publish, unpublish, admin delete", async () => {
    await installSessionForEmail(ADMIN);
    const {
      savePostAction,
      publishPostAction,
      unpublishPostAction,
      deletePostAction,
    } = await import("@/app/actions/posts");

    const slug = uniqueSlug("reg-post");
    const bodyJson = lexicalBodyWithText("CMS regression post body.");
    const createFd = new FormData();
    createFd.set("title", "Regression Post");
    createFd.set("slug", slug);
    createFd.set("excerpt", "Excerpt for regression.");
    createFd.set("categoryId", categoryIdForPosts);
    createFd.set("bodyJson", bodyJson);

    const createdRes = await savePostAction(createFd);
    expect(createdRes).toMatchObject({ id: expect.any(String) });
    const postId = (createdRes as { id: string }).id;
    created.postIds.push(postId);

    const pub = await publishPostAction(postId);
    expect(pub).toEqual({ ok: true });

    let row = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    expect(row[0]?.status).toBe("published");

    const editFd = new FormData();
    editFd.set("id", postId);
    editFd.set("title", "Regression Post Updated");
    editFd.set("slug", slug);
    editFd.set("excerpt", "Updated excerpt.");
    editFd.set("categoryId", categoryIdForPosts);
    editFd.set("bodyJson", bodyJson);
    const saved = await savePostAction(editFd);
    expect(saved).toEqual({ id: postId });

    await unpublishPostAction(postId);
    row = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    expect(row[0]?.status).toBe("draft");

    await deletePostAction(postId);
    created.postIds = created.postIds.filter((x) => x !== postId);
    row = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    expect(row[0]).toBeUndefined();
  });

  whenReady(() => dbUp, "posts: scheduled hidden on site until go-live", async () => {
    await installSessionForEmail(ADMIN);
    const { savePostAction, publishPostAction } = await import("@/app/actions/posts");
    const { listPublishedForSite, getPublishedBySlug } = await import("@/lib/posts");
    const { publishDueScheduledPosts } = await import("@/lib/scheduled");

    const slug = uniqueSlug("scheduled-post");
    const bodyJson = lexicalBodyWithText("Scheduled visibility body.");
    const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const { formatScheduleDatetimeLocal } = await import("@/lib/schedule-clock");
    const scheduledAt = formatScheduleDatetimeLocal(future, "UTC");

    const createFd = new FormData();
    createFd.set("title", "Scheduled visibility");
    createFd.set("slug", slug);
    createFd.set("excerpt", "Not on homepage yet.");
    createFd.set("categoryId", categoryIdForPosts);
    createFd.set("bodyJson", bodyJson);
    createFd.set("scheduledAt", scheduledAt);

    const createdRes = await savePostAction(createFd);
    const postId = (createdRes as { id: string }).id;
    created.postIds.push(postId);

    const pub = await publishPostAction(postId, { scheduledAt });
    expect(pub).toMatchObject({ ok: true, mode: "scheduled" });

    const row = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    expect(row[0]?.status).toBe("scheduled");
    expect(row[0]?.publishedAt).toBeNull();

    const onSite = await listPublishedForSite();
    expect(onSite.some((p) => p.slug === slug)).toBe(false);
    expect(await getPublishedBySlug(slug)).toBeNull();

    await db
      .update(posts)
      .set({ scheduledAt: new Date(Date.now() - 60_000) })
      .where(eq(posts.id, postId));
    await publishDueScheduledPosts();

    const afterLive = await listPublishedForSite();
    expect(afterLive.some((p) => p.slug === slug)).toBe(true);
    expect(await getPublishedBySlug(slug)).not.toBeNull();
  });

  whenReady(() => dbUp, "posts: reorder for /insights", async () => {
    await installSessionForEmail(ADMIN);
    const { savePostAction, publishPostAction, reorderPostsAction } = await import(
      "@/app/actions/posts"
    );
    const bodyJson = lexicalBodyWithText("Reorder test body.");
    const ids: string[] = [];

    for (const title of ["Reorder A", "Reorder B"]) {
      const slug = uniqueSlug(`reorder-${title.toLowerCase().replace(/\s/g, "-")}`);
      const fd = new FormData();
      fd.set("title", title);
      fd.set("slug", slug);
      fd.set("excerpt", "Reorder excerpt.");
      fd.set("categoryId", categoryIdForPosts);
      fd.set("bodyJson", bodyJson);
      const res = await savePostAction(fd);
      const id = (res as { id: string }).id;
      ids.push(id);
      created.postIds.push(id);
      await publishPostAction(id);
    }

    const reversed = [ids[1]!, ids[0]!];
    const reorder = await reorderPostsAction(reversed);
    expect(reorder).toEqual({ ok: true });

    const rows = await db
      .select({ id: posts.id, sortOrder: posts.sortOrder })
      .from(posts)
      .where(eq(posts.id, ids[0]!));
    const rowsB = await db
      .select({ id: posts.id, sortOrder: posts.sortOrder })
      .from(posts)
      .where(eq(posts.id, ids[1]!));
    expect(rowsB[0]?.sortOrder).toBe(0);
    expect(rows[0]?.sortOrder).toBe(1);
  });

  whenReady(() => dbUp, "posts: editor cannot delete", async () => {
    await installSessionForEmail(ADMIN);
    const { savePostAction, deletePostAction } = await import("@/app/actions/posts");
    const slug = uniqueSlug("editor-del-post");
    const fd = new FormData();
    fd.set("title", "Editor delete test");
    fd.set("slug", slug);
    fd.set("excerpt", "Test.");
    fd.set("categoryId", categoryIdForPosts);
    fd.set("bodyJson", lexicalBodyWithText("Body"));
    const { id } = (await savePostAction(fd)) as { id: string };
    created.postIds.push(id);

    await installSessionForEmail(EDITOR);
    await deletePostAction(id);
    const row = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    expect(row[0]?.id).toBe(id);

    await installSessionForEmail(ADMIN);
    await deletePostAction(id);
    created.postIds = created.postIds.filter((x) => x !== id);
  });

  whenReady(() => dbUp, "site settings: admin update", async () => {
    await installSessionForEmail(ADMIN);
    const { updateSiteSettingsAction } = await import("@/app/actions/settings");
    const { getSiteSettings } = await import("@/lib/settings");
    const before = await getSiteSettings();

    const fd = new FormData();
    fd.set("siteName", before.siteName);
    fd.set("ctaLabel", before.ctaLabel);
    fd.set("ctaHref", before.ctaHref);
    fd.set("footerText", `${before.footerText ?? ""}`.slice(0, 200));
    fd.set("footerCopyright", before.footerCopyright ?? "TEWC. All rights reserved.");
    fd.set("insightsHeroTitle", "Regression hero title");
    fd.set("insightsHeroLead", before.insightsHeroLead ?? "");
    fd.set("insightsHeroMediaId", before.insightsHeroMediaId ?? "");
    fd.set("socialInstagramUrl", before.socialInstagramUrl ?? "");
    fd.set("socialFacebookUrl", before.socialFacebookUrl ?? "");
    fd.set("socialXUrl", before.socialXUrl ?? "");
    fd.set("privacyPolicyHtml", before.privacyPolicyHtml ?? "");
    await updateSiteSettingsAction(fd);

    const after = await getSiteSettings();
    expect(after.insightsHeroTitle).toBe("Regression hero title");

    const restore = new FormData();
    restore.set("siteName", before.siteName);
    restore.set("ctaLabel", before.ctaLabel);
    restore.set("ctaHref", before.ctaHref);
    restore.set("footerText", before.footerText ?? "");
    restore.set("footerCopyright", before.footerCopyright ?? "TEWC. All rights reserved.");
    restore.set("insightsHeroTitle", before.insightsHeroTitle ?? "");
    restore.set("insightsHeroLead", before.insightsHeroLead ?? "");
    restore.set("insightsHeroMediaId", before.insightsHeroMediaId ?? "");
    restore.set("socialInstagramUrl", before.socialInstagramUrl ?? "");
    restore.set("socialFacebookUrl", before.socialFacebookUrl ?? "");
    restore.set("socialXUrl", before.socialXUrl ?? "");
    restore.set("privacyPolicyHtml", before.privacyPolicyHtml ?? "");
    await updateSiteSettingsAction(restore);
  });

  whenReady(() => dbUp, "users: admin create and delete", async () => {
    await installSessionForEmail(ADMIN);
    const { createUserAction, deleteUserAction, updateUserAction } = await import(
      "@/app/actions/users"
    );
    const email = `regression-${Date.now()}@tewc.local`;
    const email2 = `updated-${Date.now()}@tewc.local`;

    const fd = new FormData();
    fd.set("email", email);
    fd.set("password", "longpassword1");
    fd.set("role", "editor");
    await createUserAction(fd);

    const row = await db.select().from(users).where(eq(users.email, email)).limit(1);
    expect(row[0]?.role).toBe("editor");
    const id = row[0]!.id;
    created.userIds.push(id);

    const edit = new FormData();
    edit.set("email", email2);
    edit.set("password", "newpassword9");
    edit.set("role", "editor");
    const updated = await updateUserAction(id, edit);
    expect(updated).toEqual({ ok: true });
    const row2 = await db.select().from(users).where(eq(users.id, id)).limit(1);
    expect(row2[0]?.email).toBe(email2);

    await deleteUserAction(id);
    created.userIds = created.userIds.filter((x) => x !== id);
    const gone = await db.select().from(users).where(eq(users.id, id)).limit(1);
    expect(gone[0]).toBeUndefined();
  });

  whenReady(() => dbUp, "media: upload via permission API and admin delete", async () => {
    await installSessionForEmail(ADMIN);
    const { POST: mediaPost } = await import("@/app/api/permission/media/route");
    const { deleteMediaAction } = await import("@/app/actions/media");

    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    const file = new File([png], "regression-pixel.png", { type: "image/png" });
    const form = new FormData();
    form.set("file", file);
    form.set("alt", "regression");

    const res = await mediaPost(
      new Request("http://localhost/api/permission/media", {
        method: "POST",
        body: form,
      }),
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toMatch(/\/permission\/media/);

    const latest = await db
      .select()
      .from(media)
      .orderBy(desc(media.createdAt))
      .limit(1);
    const item = latest[0];
    expect(item?.mimeType).toBe("image/png");
    if (!item) return;
    created.mediaIds.push(item.id);

    await deleteMediaAction(item.id);
    created.mediaIds = created.mediaIds.filter((x) => x !== item.id);
    const gone = await db.select().from(media).where(eq(media.id, item.id)).limit(1);
    expect(gone[0]).toBeUndefined();
  });

  whenReady(() => dbUp, "media API returns 401 without session", async () => {
    cookieJar.clear();
    const { POST: mediaPost } = await import("@/app/api/permission/media/route");
    const res = await mediaPost(
      new Request("http://localhost/api/permission/media", { method: "POST" }),
    );
    expect(res.status).toBe(401);
    await installSessionForEmail(ADMIN);
  });
});