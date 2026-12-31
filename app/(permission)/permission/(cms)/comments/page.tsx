import Link from "next/link";
import { CommentModerationActions } from "@/components/cms/CommentModerationActions";
import { getSessionUser } from "@/lib/auth";
import { listCommentsForModeration } from "@/lib/comments";
import { cms as ui } from "../../cms-classes";

const filters = ["pending", "approved", "rejected", "spam", "all"] as const;

function statusClass(status: string) {
  if (status === "approved") return ui.badgePublished;
  if (status === "pending") return ui.badgeScheduled;
  if (status === "spam") return ui.badgeDraft;
  return ui.badgeDraft;
}

export default async function CommentsModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getSessionUser();
  const { status: raw } = await searchParams;
  const status = filters.includes(raw as (typeof filters)[number])
    ? (raw as (typeof filters)[number])
    : "pending";

  const rows = await listCommentsForModeration(status);
  const isAdmin = user?.role === "admin";

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Comments</h1>
          <p className={ui.lead}>Review visitor threads before they appear on insights articles.</p>
        </div>
      </div>

      <div className={ui.toolbar}>
        {filters.map((f) => (
          <Link
            key={f}
            className={`${ui.filterLink} ${status === f ? ui.filterActive : ""}`}
            href={f === "pending" ? "/permission/comments" : `/permission/comments?status=${f}`}
          >
            {f}
          </Link>
        ))}
      </div>

      <div className={ui.card}>
        <div className={ui.tableScroll}>
        <table className={`${ui.table} ${ui.tableWide}`}>
          <thead>
            <tr>
              <th>Post</th>
              <th>Author</th>
              <th>Comment</th>
              <th>Status</th>
              <th>When</th>
              <th className={ui.colActions}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6}>No comments in this queue.</td>
              </tr>
            ) : (
              rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/insights/${c.postSlug}`} target="_blank" rel="noopener noreferrer">
                      {c.postTitle}
                    </Link>
                    {c.parentId && (
                      <p className={ui.hint} style={{ margin: "0.25rem 0 0" }}>
                        Reply
                      </p>
                    )}
                  </td>
                  <td>
                    {c.authorName}
                    {c.isStaff && <span className={ui.badgePublished}> staff</span>}
                    {c.authorEmail && (
                      <p className={ui.hint} style={{ margin: "0.25rem 0 0" }}>
                        {c.authorEmail}
                      </p>
                    )}
                  </td>
                  <td style={{ maxWidth: 320 }}>{c.body.slice(0, 280)}{c.body.length > 280 ? "…" : ""}</td>
                  <td>
                    <span className={statusClass(c.status)}>{c.status}</span>
                  </td>
                  <td>{new Date(c.createdAt).toLocaleString()}</td>
                  <td className={ui.rowActions}>
                    <CommentModerationActions
                      commentId={c.id}
                      status={c.status}
                      isAdmin={isAdmin}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}