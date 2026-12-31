"use client";

import Link from "next/link";
import { reorderPostsAction } from "@/app/actions/posts";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { PostListRowActions } from "@/components/cms/PostListRowActions";
import { DragHandle } from "@/components/cms/DragHandle";
import { useReorderRows } from "@/components/cms/useReorderRows";
import styles from "@/components/cms/sortable-table.module.css";

export type PostTableRow = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "scheduled";
  scheduledAt: string | null;
  sortOrder: number;
};

function statusClass(status: string) {
  if (status === "published") return ui.badgePublished;
  if (status === "scheduled") return ui.badgeScheduled;
  return ui.badgeDraft;
}

export function PostsSortableTable({
  rows: initial,
  showDelete,
  orderHint,
}: {
  rows: PostTableRow[];
  showDelete: boolean;
  orderHint?: boolean;
}) {
  const {
    rows,
    dragId,
    overId,
    pending,
    message,
    onDragStart,
    onDragEnd,
    onDragOverRow,
    onDropOnRow,
  } = useReorderRows(initial, reorderPostsAction);

  return (
  <>
      {orderHint && (
        <p className={styles.statusBar}>
          Drag rows to set the order on <strong>/insights</strong> (top = first). Featured posts are
          pinned separately.
          {pending ? " Saving…" : null}
        </p>
      )}
      {message && <p className={`${styles.statusBar} ${styles.statusBarError}`}>{message}</p>}
      <table className={`${ui.table} ${ui.tableWide}`}>
        <thead>
          <tr>
            <th className={styles.dragCol} aria-label="Reorder" />
            <th>Order</th>
            <th>Title</th>
            <th>Status</th>
            <th>Scheduled</th>
            <th className={ui.colActions}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6}>
                No posts yet. <Link href="/permission/posts/new">Create one</Link>.
              </td>
            </tr>
          ) : (
            rows.map((p, index) => {
              const rowClass = [
                dragId === p.id ? styles.rowDragging : "",
                overId === p.id ? styles.rowOver : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <tr
                  key={p.id}
                  className={rowClass || undefined}
                  onDragOver={(e) => onDragOverRow(p.id, e)}
                  onDrop={(e) => onDropOnRow(p.id, e)}
                  onDragEnd={onDragEnd}
                >
                  <td className={styles.dragCol}>
                    <DragHandle
                      label={`Reorder ${p.title}`}
                      onDragStart={(e) => onDragStart(p.id, e)}
                    />
                  </td>
                  <td className={styles.orderNum}>{index}</td>
                  <td>
                    <Link href={`/permission/posts/${p.id}`}>{p.title}</Link>
                  </td>
                  <td>
                    <span className={statusClass(p.status)}>{p.status}</span>
                  </td>
                  <td>
                    {p.scheduledAt ? new Date(p.scheduledAt).toLocaleString() : "—"}
                  </td>
                  <td className={ui.rowActions}>
                    <PostListRowActions
                      post={{ id: p.id, slug: p.slug, status: p.status }}
                      showDelete={showDelete}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </>
  );
}