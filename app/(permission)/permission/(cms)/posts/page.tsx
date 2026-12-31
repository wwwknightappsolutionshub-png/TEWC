import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts, postStatusEnum } from "@/drizzle/schema";
import { ImportPostForm } from "@/components/cms/ImportPostForm";
import { PostsSortableTable } from "@/components/cms/PostsSortableTable";
import { getSessionUser } from "@/lib/auth";
import { listCategories } from "@/lib/posts";
import { cms as ui } from "../../cms-classes";

const statuses = postStatusEnum.enumValues;

export default async function PermissionPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; importError?: string }>;
}) {
  const user = await getSessionUser();
  const { status, importError } = await searchParams;
  const activeStatus =
    status && statuses.includes(status as (typeof statuses)[number]) ? status : null;

  const categories = await listCategories();

  const rows = await db
    .select()
    .from(posts)
    .where(
      activeStatus
        ? eq(posts.status, activeStatus as (typeof statuses)[number])
        : undefined,
    )
    .orderBy(asc(posts.sortOrder), desc(posts.updatedAt));

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Posts</h1>
          <p className={ui.lead}>Draft, schedule, and publish insights.</p>
        </div>
        <Link className={ui.btnPrimary} href="/permission/posts/new">
          New post
        </Link>
      </div>

      {categories.length > 0 ? (
        <ImportPostForm
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          initialError={importError ?? null}
        />
      ) : (
        <p className={ui.alertInfo}>Add a category before importing or creating posts.</p>
      )}

      <div className={ui.toolbar}>
        <Link
          className={`${ui.filterLink} ${!activeStatus ? ui.filterActive : ""}`}
          href="/permission/posts"
        >
          All
        </Link>
        {statuses.map((s) => (
          <Link
            key={s}
            className={`${ui.filterLink} ${activeStatus === s ? ui.filterActive : ""}`}
            href={`/permission/posts?status=${s}`}
          >
            {s}
          </Link>
        ))}
      </div>

      <div className={ui.card}>
        <div className={ui.tableScroll}>
        <PostsSortableTable
          rows={rows.map((p) => ({
            id: p.id,
            title: p.title,
            slug: p.slug,
            status: p.status,
            scheduledAt: p.scheduledAt?.toISOString() ?? null,
            sortOrder: p.sortOrder,
          }))}
          showDelete={user?.role === "admin"}
          orderHint={activeStatus === "published" || !activeStatus}
        />
        </div>
      </div>
    </div>
  );
}