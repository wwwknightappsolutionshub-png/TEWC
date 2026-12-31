"use client";

import { restoreRevisionAction } from "@/app/actions/revisions";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";

export function RevisionRestoreButton({ revisionId }: { revisionId: string }) {
  return (
    <CmsInlineActionForm
      className={ui.inlineForm}
      action={(fd) => restoreRevisionAction(revisionId, fd)}
      successMessage="Revision restored."
      confirmMessage="Replace the current post content with this revision?"
    >
      <button className={ui.btnSecondary} type="submit">
        Restore
      </button>
    </CmsInlineActionForm>
  );
}