"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitCommentAction } from "@/app/actions/comments";
import { useActionFeedback } from "@/components/ActionFeedback";
import type { CommentNode } from "@/lib/comments";
import styles from "@/components/comments-thread.module.css";
import { formatInsightDateTime } from "@/lib/format-insight-date";

type StaffUser = { email: string } | null;

function CommentItem({
  node,
  postId,
  staffUser,
  depth,
}: {
  node: CommentNode;
  postId: string;
  staffUser: StaffUser;
  depth: number;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const date = formatInsightDateTime(node.createdAt);

  return (
    <li className={depth > 0 ? styles.reply : styles.comment}>
      <article>
        <header className={styles.commentHead}>
          <strong>
            {node.authorName}
            {node.isStaff && <span className={styles.staffBadge}>TEWC</span>}
          </strong>
          <time dateTime={new Date(node.createdAt).toISOString()}>{date}</time>
        </header>
        <p className={styles.commentBody}>{node.body}</p>
        <button
          type="button"
          className={styles.replyBtn}
          onClick={() => setReplyOpen((v) => !v)}
        >
          Reply
        </button>
        {replyOpen && (
          <CommentForm
            postId={postId}
            parentId={node.id}
            staffUser={staffUser}
            onDone={() => setReplyOpen(false)}
            compact
          />
        )}
      </article>
      {node.replies.length > 0 && (
        <ul className={styles.replies}>
          {node.replies.map((r) => (
            <CommentItem
              key={r.id}
              node={r}
              postId={postId}
              staffUser={staffUser}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function CommentForm({
  postId,
  parentId,
  staffUser,
  onDone,
  compact,
}: {
  postId: string;
  parentId?: string | null;
  staffUser: StaffUser;
  onDone?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  return (
    <form
      className={compact ? styles.formCompact : styles.form}
      action={(fd) => {
        startTransition(async () => {
          setError(null);
          setMessage(null);
          const res = await submitCommentAction(fd);
          if ("error" in res) {
            setError(res.error);
            notifyError(res.error);
            return;
          }
          const okMsg = res.pending
            ? "Thanks—your comment is awaiting moderation."
            : "Comment posted.";
          setMessage(okMsg);
          notifySuccess(okMsg);
          router.refresh();
          onDone?.();
        });
      }}
    >
      <input type="hidden" name="postId" value={postId} />
      {parentId ? <input type="hidden" name="parentId" value={parentId} /> : null}
      <input type="text" name="website" className={styles.honeypot} tabIndex={-1} autoComplete="off" aria-hidden />

      {!staffUser && (
        <>
          <label className={styles.label}>
            Name
            <input className={styles.input} name="authorName" required maxLength={120} />
          </label>
          <label className={styles.label}>
            Email <span className={styles.optional}>(private — never shown on site)</span>
            <input className={styles.input} name="authorEmail" type="email" maxLength={255} />
          </label>
          <label className={styles.notifyRow}>
            <input type="checkbox" name="notifyOnApprove" value="on" />
            <span>
              Email me when my comment is <strong>approved</strong> and published (requires email
              above).
            </span>
          </label>
        </>
      )}
      {staffUser && (
        <p className={styles.staffNote}>
          Posting as <strong>{staffUser.email}</strong> (published immediately).
        </p>
      )}
      <label className={styles.label}>
        Comment
        <textarea className={styles.textarea} name="body" required maxLength={2000} rows={compact ? 3 : 4} />
      </label>
      <button className={styles.submit} type="submit" disabled={pending}>
        {pending ? "Sending…" : parentId ? "Post reply" : "Post comment"}
      </button>
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  );
}

export function InsightCommentsSection({
  postId,
  thread,
  staffUser,
}: {
  postId: string;
  thread: CommentNode[];
  staffUser: StaffUser;
}) {
  const total = countComments(thread);

  return (
    <section id="comments" className={styles.section} aria-labelledby="comments-heading">
      <h2 id="comments-heading" className={styles.heading}>
        Comments {total > 0 ? <span className={styles.count}>({total})</span> : null}
      </h2>
      <p className={styles.lead}>
        Join the discussion. Visitor comments are reviewed before they appear.
      </p>

      <CommentForm postId={postId} staffUser={staffUser} />

      {thread.length > 0 ? (
        <ul className={styles.thread}>
          {thread.map((c) => (
            <CommentItem key={c.id} node={c} postId={postId} staffUser={staffUser} depth={0} />
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No comments yet—be the first.</p>
      )}
    </section>
  );
}

function countComments(nodes: CommentNode[]): number {
  return nodes.reduce((n, c) => n + 1 + countComments(c.replies), 0);
}