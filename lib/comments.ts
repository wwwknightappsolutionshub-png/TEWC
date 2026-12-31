import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { postComments, posts } from "@/drizzle/schema";

export type PublicComment = {
  id: string;
  parentId: string | null;
  authorName: string;
  body: string;
  createdAt: Date;
  isStaff: boolean;
};

export type CommentNode = PublicComment & { replies: CommentNode[] };

export function buildCommentTree(rows: PublicComment[]): CommentNode[] {
  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];
  for (const row of rows) {
    byId.set(row.id, { ...row, replies: [] });
  }
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export async function listApprovedCommentsForPost(postId: string): Promise<CommentNode[]> {
  const rows = await db
    .select({
      id: postComments.id,
      parentId: postComments.parentId,
      authorName: postComments.authorName,
      body: postComments.body,
      createdAt: postComments.createdAt,
      authorUserId: postComments.authorUserId,
    })
    .from(postComments)
    .where(and(eq(postComments.postId, postId), eq(postComments.status, "approved")))
    .orderBy(asc(postComments.createdAt));

  const mapped: PublicComment[] = rows.map((r) => ({
    id: r.id,
    parentId: r.parentId,
    authorName: r.authorName,
    body: r.body,
    createdAt: r.createdAt,
    isStaff: r.authorUserId !== null,
  }));
  return buildCommentTree(mapped);
}

export type ModerationCommentRow = {
  id: string;
  postId: string;
  postTitle: string;
  postSlug: string;
  parentId: string | null;
  authorName: string;
  authorEmail: string | null;
  body: string;
  status: "pending" | "approved" | "rejected" | "spam";
  createdAt: Date;
  isStaff: boolean;
};

export async function listCommentsForModeration(
  status: "pending" | "approved" | "rejected" | "spam" | "all",
  limit = 100,
): Promise<ModerationCommentRow[]> {
  const condition =
    status === "all" ? undefined : eq(postComments.status, status);

  const rows = await db
    .select({
      id: postComments.id,
      postId: postComments.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      parentId: postComments.parentId,
      authorName: postComments.authorName,
      authorEmail: postComments.authorEmail,
      body: postComments.body,
      status: postComments.status,
      createdAt: postComments.createdAt,
      authorUserId: postComments.authorUserId,
    })
    .from(postComments)
    .innerJoin(posts, eq(postComments.postId, posts.id))
    .where(condition)
    .orderBy(desc(postComments.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    postId: r.postId,
    postTitle: r.postTitle,
    postSlug: r.postSlug,
    parentId: r.parentId,
    authorName: r.authorName,
    authorEmail: r.authorEmail,
    body: r.body,
    status: r.status,
    createdAt: r.createdAt,
    isStaff: r.authorUserId !== null,
  }));
}

export async function countPendingComments(): Promise<number> {
  const [{ value }] = await db
    .select({ value: count() })
    .from(postComments)
    .where(eq(postComments.status, "pending"));
  return Number(value);
}

export function sanitizeCommentBody(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);
}

export async function assertParentOnSamePost(
  postId: string,
  parentId: string | null,
): Promise<boolean> {
  if (!parentId) return true;
  const row = await db
    .select({ postId: postComments.postId, status: postComments.status })
    .from(postComments)
    .where(eq(postComments.id, parentId))
    .limit(1);
  const p = row[0];
  return !!p && p.postId === postId && p.status === "approved";
}