"use client";

import Link from "next/link";
import {
  deleteCategoryAction,
  publishCategoryAction,
  unpublishCategoryAction,
} from "@/app/actions/categories";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";

type CategoryRow = {
  id: string;
  slug: string;
  isPublished: boolean;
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

function IconPublish() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      <path d="M5 12l3 3L19 4" />
    </svg>
  );
}

function IconSave() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
      <path d="M17 21v-8H7v8M7 3v5h8" />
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

export function CategoryListRowActions({
  category,
  showDelete,
  formId,
}: {
  category: CategoryRow;
  showDelete: boolean;
  formId?: string;
}) {
  const previewHref = category.isPublished
    ? `/insights/category/${category.slug}`
    : `/permission/categories/${category.id}/preview`;

  return (
    <div className={ui.rowActionsGroup} role="group" aria-label="Category actions">
      <Link
        className={ui.iconAction}
        href={`/permission/categories/${category.id}`}
        title="Full editor"
        aria-label="Open full category editor"
      >
        <IconEdit />
      </Link>
      {formId && (
        <button
          className={ui.iconAction}
          type="submit"
          form={formId}
          title="Save row"
          aria-label="Save category"
        >
          <IconSave />
        </button>
      )}
      <Link
        className={ui.iconAction}
        href={previewHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Preview"
        aria-label="Preview category SEO page"
      >
        <IconPreview />
      </Link>
      {category.isPublished ? (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => unpublishCategoryAction(category.id, fd)}
          successMessage="Category unpublished."
        >
          <button
            className={ui.iconAction}
            type="submit"
            title="Unpublish"
            aria-label="Unpublish category"
          >
            <IconUnpublish />
          </button>
        </CmsInlineActionForm>
      ) : (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => publishCategoryAction(category.id, fd)}
          successMessage="Category published."
        >
          <button
            className={ui.iconAction}
            type="submit"
            title="Publish"
            aria-label="Publish category"
          >
            <IconPublish />
          </button>
        </CmsInlineActionForm>
      )}
      {showDelete && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => deleteCategoryAction(category.id, fd)}
          successMessage="Category deleted."
          confirmMessage="Delete this category? Posts must be reassigned first."
        >
          <button
            className={`${ui.iconAction} ${ui.iconActionDanger}`}
            type="submit"
            title="Delete"
            aria-label="Delete category"
          >
            <IconDelete />
          </button>
        </CmsInlineActionForm>
      )}
    </div>
  );
}