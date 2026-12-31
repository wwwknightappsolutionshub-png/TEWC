"use client";

import Link from "next/link";
import {
  deletePostAction,
  draftPostAction,
  unpublishPostAction,
} from "@/app/actions/posts";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";

type PostRow = {
  id: string;
  slug: string;
  status: "draft" | "published" | "scheduled";
};

function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function IconPreview() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconUnpublish() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.74 10.74 0 0 1 21.94 11a1 1 0 0 1 0 .72 10.75 10.75 0 0 1-5.13 5.84" />
      <path d="M6.61 6.61A10.75 10.75 0 0 0 2.06 11.7a1 1 0 0 0 0 .6 10.75 10.75 0 0 0 13.28 5.65" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function IconDraft() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function PostListRowActions({
  post,
  showDelete,
}: {
  post: PostRow;
  showDelete: boolean;
}) {
  const previewHref =
    post.status === "published"
      ? `/insights/${post.slug}`
      : `/permission/posts/${post.id}/preview`;

  return (
    <div className={ui.rowActionsGroup} role="group" aria-label="Post actions">
      <Link
        className={ui.iconAction}
        href={`/permission/posts/${post.id}`}
        title="Edit"
        aria-label="Edit post"
      >
        <IconEdit />
      </Link>
      <Link
        className={ui.iconAction}
        href={previewHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Preview"
        aria-label="Preview post"
      >
        <IconPreview />
      </Link>
      {post.status === "published" && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => unpublishPostAction(post.id, fd)}
          successMessage="Post unpublished."
        >
          <button
            className={ui.iconAction}
            type="submit"
            title="Unpublish"
            aria-label="Unpublish post"
          >
            <IconUnpublish />
          </button>
        </CmsInlineActionForm>
      )}
      {post.status === "scheduled" && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => draftPostAction(post.id, fd)}
          successMessage="Post moved to draft."
        >
          <button className={ui.iconAction} type="submit" title="Move to draft" aria-label="Move to draft">
            <IconDraft />
          </button>
        </CmsInlineActionForm>
      )}
      {showDelete && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => deletePostAction(post.id, fd)}
          successMessage="Post deleted."
          confirmMessage="Delete this post permanently?"
        >
          <button
            className={`${ui.iconAction} ${ui.iconActionDanger}`}
            type="submit"
            title="Delete"
            aria-label="Delete post"
          >
            <IconDelete />
          </button>
        </CmsInlineActionForm>
      )}
    </div>
  );
}