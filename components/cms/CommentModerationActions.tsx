"use client";

import { moderateCommentAction, deleteCommentAction } from "@/app/actions/comments";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";

export function CommentModerationActions({
  commentId,
  status,
  isAdmin,
}: {
  commentId: string;
  status: string;
  isAdmin: boolean;
}) {
  return (
    <div className={ui.rowActionsGroup}>
      {status !== "approved" && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => moderateCommentAction(commentId, "approved", fd)}
          successMessage="Comment approved."
        >
          <button className={ui.btnSecondary} type="submit">
            Approve
          </button>
        </CmsInlineActionForm>
      )}
      {status !== "rejected" && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => moderateCommentAction(commentId, "rejected", fd)}
          successMessage="Comment rejected."
        >
          <button className={ui.btnSecondary} type="submit">
            Reject
          </button>
        </CmsInlineActionForm>
      )}
      {status !== "spam" && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => moderateCommentAction(commentId, "spam", fd)}
          successMessage="Comment marked as spam."
        >
          <button className={ui.btnSecondary} type="submit">
            Spam
          </button>
        </CmsInlineActionForm>
      )}
      {isAdmin && (
        <CmsInlineActionForm
          className={ui.inlineForm}
          action={(fd) => deleteCommentAction(commentId, fd)}
          successMessage="Comment deleted."
          confirmMessage="Delete this comment permanently?"
        >
          <button className={ui.btnDanger} type="submit">
            Delete
          </button>
        </CmsInlineActionForm>
      )}
    </div>
  );
}