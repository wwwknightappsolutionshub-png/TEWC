"use client";

import Link from "next/link";
import {
  deletePlugAndPlayAction,
  reorderPlugAndPlayAction,
  togglePlugAndPlayPublishedAction,
} from "@/app/actions/plug-and-play";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";
import { DragHandle } from "@/components/cms/DragHandle";
import { useReorderRows } from "@/components/cms/useReorderRows";
import styles from "@/components/cms/sortable-table.module.css";

export type PlugAndPlayTableRow = {
  id: string;
  title: string;
  subtitle: string | null;
  audioUrl: string;
  postSlug: string | null;
  postTitle: string | null;
  isPublished: boolean;
};

export function PlugAndPlaySortableTable({
  rows: initial,
  isAdmin,
}: {
  rows: PlugAndPlayTableRow[];
  isAdmin: boolean;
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
  } = useReorderRows(initial, reorderPlugAndPlayAction);

  return (
    <>
      <p className={styles.statusBar}>
        Drag episodes to set carousel order on <strong>/insights</strong> (top = first).
        {pending ? " Saving…" : null}
      </p>
      {message && <p className={`${styles.statusBar} ${styles.statusBarError}`}>{message}</p>}
      <table className={`${ui.table} ${ui.tableWide}`}>
        <thead>
          <tr>
            <th className={styles.dragCol} aria-label="Reorder" />
            <th>Order</th>
            <th>Title</th>
            <th>Audio</th>
            <th>Linked post</th>
            <th>Status</th>
            <th className={ui.colActions}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7}>
                No episodes yet. <Link href="/permission/plug-and-play/new">Create one</Link> or run{" "}
                <code>npm run db:seed</code>.
              </td>
            </tr>
          ) : (
            rows.map((r, index) => {
              const rowClass = [
                dragId === r.id ? styles.rowDragging : "",
                overId === r.id ? styles.rowOver : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <tr
                  key={r.id}
                  className={rowClass || undefined}
                  onDragOver={(e) => onDragOverRow(r.id, e)}
                  onDrop={(e) => onDropOnRow(r.id, e)}
                  onDragEnd={onDragEnd}
                >
                  <td className={styles.dragCol}>
                    <DragHandle
                      label={`Reorder ${r.title}`}
                      onDragStart={(e) => onDragStart(r.id, e)}
                    />
                  </td>
                  <td className={styles.orderNum}>{index}</td>
                  <td>
                    <Link href={`/permission/plug-and-play/${r.id}`}>{r.title}</Link>
                    {r.subtitle && (
                      <p className={ui.hint} style={{ margin: "0.2rem 0 0" }}>
                        {r.subtitle}
                      </p>
                    )}
                  </td>
                  <td style={{ maxWidth: 220, wordBreak: "break-all", fontSize: "0.8rem" }}>
                    {r.audioUrl}
                  </td>
                  <td>
                    {r.postSlug ? (
                      <Link
                        href={`/insights/${r.postSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {r.postTitle}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <span className={r.isPublished ? ui.badgePublished : ui.badgeDraft}>
                      {r.isPublished ? "published" : "unpublished"}
                    </span>
                  </td>
                  <td className={ui.rowActions}>
                    <div className={ui.rowActionsGroup}>
                      <Link className={ui.btnSecondary} href={`/permission/plug-and-play/${r.id}`}>
                        Edit
                      </Link>
                      <CmsInlineActionForm
                        className={ui.inlineForm}
                        action={(fd) => togglePlugAndPlayPublishedAction(r.id, fd)}
                        successMessage={
                          r.isPublished ? "Plug & Play item unpublished." : "Plug & Play item published."
                        }
                      >
                        <button className={ui.btnSecondary} type="submit">
                          {r.isPublished ? "Unpublish" : "Publish"}
                        </button>
                      </CmsInlineActionForm>
                      {isAdmin && (
                        <CmsInlineActionForm
                          className={ui.inlineForm}
                          action={(fd) => deletePlugAndPlayAction(r.id, fd)}
                          successMessage="Plug & Play item deleted."
                          confirmMessage="Delete this item?"
                        >
                          <button className={ui.btnDanger} type="submit">
                            Delete
                          </button>
                        </CmsInlineActionForm>
                      )}
                    </div>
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