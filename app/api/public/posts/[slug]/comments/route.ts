import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { listApprovedCommentsForPost } from "@/lib/comments";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

type RouteCtx = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const { slug } = await ctx.params;
    const post = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, slug))
      .limit(1);
    if (!post[0]) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const thread = await listApprovedCommentsForPost(post[0].id);
    return NextResponse.json(
      {
        items: thread.map(function serialize(node) {
          return {
            id: node.id,
            parentId: node.parentId,
            authorName: node.authorName,
            body: node.body,
            createdAt: node.createdAt.toISOString(),
            isStaff: node.isStaff,
            replies: node.replies.map(serialize),
          };
        }),
      },
      withPublicCache(),
    );
  });
}