"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { postComments, posts } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { getClientIp } from "@/lib/client-ip";
import {
  assertParentOnSamePost,
  sanitizeCommentBody,
} from "@/lib/comments";
import {
  notifyModeratorsNewComment,
  notifyVisitorCommentApproved,
} from "@/lib/email";
import { enforceRateLimit, pruneRateLimitBuckets } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { revalidateInsights } from "@/lib/revalidate-insights";

const guestSchema = z.object({
  postId: z.string().uuid(),
  parentId: z.string().uuid().optional().or(z.literal("")),
  authorName: z.string().trim().min(1).max(120),
  authorEmail: z.string().trim().email().max(255).optional().or(z.literal("")),
  body: z.string().trim().min(1).max(2000),
  website: z.string().optional(),
  notifyOnApprove: z.enum(["on", ""]).optional(),
});

export async function submitCommentAction(
  formData: FormData,
): Promise<{ ok: true; pending: boolean } | { error: string }> {
  const parsed = guestSchema.safeParse({
    postId: formData.get("postId"),
    parentId: formData.get("parentId") || "",
    authorName: formData.get("authorName"),
    authorEmail: formData.get("authorEmail") || "",
    body: formData.get("body"),
    website: formData.get("website") || "",
    notifyOnApprove: formData.get("notifyOnApprove") === "on" ? "on" : "",
  });
  if (!parsed.success) return { error: "Please check your name and comment." };
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return { ok: true, pending: true };
  }

  const user = await getSessionUser();
  if (!user) {
    const ip = await getClientIp();
    const limit = await enforceRateLimit(ip, "comment_submit", 8, 3600);
    if (!limit.ok) {
      return {
        error: `Too many comments. Try again in about ${Math.ceil(limit.retryAfterSec / 60)} minutes.`,
      };
    }
    void pruneRateLimitBuckets();
  }

  const notifyOnApprove = parsed.data.notifyOnApprove === "on";
  if (notifyOnApprove && !parsed.data.authorEmail?.trim()) {
    return { error: "Add your email to receive a notification when your comment is approved." };
  }

  const post = await db
    .select({ id: posts.id, slug: posts.slug, title: posts.title, status: posts.status })
    .from(posts)
    .where(eq(posts.id, parsed.data.postId))
    .limit(1);
  if (!post[0] || post[0].status !== "published") return { error: "Post not found." };

  const parentId =
    parsed.data.parentId && parsed.data.parentId.length > 0
      ? parsed.data.parentId
      : null;
  if (!(await assertParentOnSamePost(parsed.data.postId, parentId))) {
    return { error: "Invalid reply target." };
  }

  const body = sanitizeCommentBody(parsed.data.body);
  if (!body) return { error: "Comment is empty." };

  const staff = !!user;
  const authorName = staff
    ? (formData.get("staffDisplayName")?.toString().trim() || user!.email.split("@")[0] || "TEWC")
    : parsed.data.authorName;
  const status = staff ? ("approved" as const) : ("pending" as const);
  const now = new Date();

  await db.insert(postComments).values({
    postId: parsed.data.postId,
    parentId,
    authorUserId: staff ? user!.id : null,
    authorName: authorName.slice(0, 120),
    authorEmail:
      !staff && parsed.data.authorEmail
        ? parsed.data.authorEmail.trim()
        : staff
          ? user!.email
          : null,
    body,
    status,
    notifyOnApprove: !staff && notifyOnApprove,
    moderatedBy: staff ? user!.id : null,
    moderatedAt: staff ? now : null,
    updatedAt: now,
  });

  if (staff) {
    revalidateInsights(post[0].slug);
    return { ok: true, pending: false };
  }

  void notifyModeratorsNewComment(post[0].title, authorName);
  return { ok: true, pending: true };
}

export async function moderateCommentAction(
  id: string,
  status: "approved" | "rejected" | "spam",
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to moderate comments." };

  const comment = await db
    .select({
      postId: postComments.postId,
      authorEmail: postComments.authorEmail,
      notifyOnApprove: postComments.notifyOnApprove,
      status: postComments.status,
    })
    .from(postComments)
    .where(eq(postComments.id, id))
    .limit(1);
  if (!comment[0]) return { error: "Comment not found." };

  const post = await db
    .select({ slug: posts.slug, title: posts.title })
    .from(posts)
    .where(eq(posts.id, comment[0].postId))
    .limit(1);

  const now = new Date();
  await db
    .update(postComments)
    .set({
      status,
      moderatedBy: user.id,
      moderatedAt: now,
      updatedAt: now,
    })
    .where(eq(postComments.id, id));

  if (
    status === "approved" &&
    comment[0].status !== "approved" &&
    comment[0].notifyOnApprove &&
    comment[0].authorEmail
  ) {
    const base = process.env.SITE_URL ?? "http://localhost:3000";
    const slug = post[0]?.slug;
    if (slug) {
      void notifyVisitorCommentApproved(
        comment[0].authorEmail,
        post[0]!.title,
        `${base}/insights/${slug}`,
      );
    }
  }

  if (post[0]?.slug) revalidateInsights(post[0].slug);
  revalidatePath("/permission/comments");
  return { ok: true };
}

export async function deleteCommentAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };

  const row = await db
    .select({ postId: postComments.postId })
    .from(postComments)
    .where(eq(postComments.id, id))
    .limit(1);
  const post = row[0]
    ? await db.select({ slug: posts.slug }).from(posts).where(eq(posts.id, row[0].postId)).limit(1)
    : [];

  await db.delete(postComments).where(eq(postComments.id, id));
  if (post[0]?.slug) revalidateInsights(post[0].slug);
  revalidatePath("/permission/comments");
  return { ok: true };
}