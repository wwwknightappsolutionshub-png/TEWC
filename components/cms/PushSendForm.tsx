"use client";

import { useActionState, useEffect } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";
import { sendPushFromCmsAction, type SendPushFormState } from "@/app/actions/push-pwa";

const initial: SendPushFormState = { ok: false, message: "" };

export function PushSendForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(sendPushFromCmsAction, initial);
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) notifySuccess(state.message);
    else notifyError(state.message);
  }, [state, notifyError, notifySuccess]);

  return (
    <form action={action} style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 520 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.875rem", fontWeight: 600 }}>
        Title
        <input name="title" required maxLength={120} disabled={disabled || pending} style={{ padding: "0.55rem 0.65rem" }} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.875rem", fontWeight: 600 }}>
        Message
        <textarea name="body" required rows={3} maxLength={500} disabled={disabled || pending} style={{ padding: "0.55rem 0.65rem" }} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.875rem", fontWeight: 600 }}>
        Link when opened
        <input
          name="url"
          placeholder="/insights/your-article-slug"
          maxLength={500}
          disabled={disabled || pending}
          style={{ padding: "0.55rem 0.65rem" }}
        />
      </label>
      {state.message ? (
        <p
          role="status"
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: state.ok ? "var(--color-brand-primary)" : "#8b1e1e",
          }}
        >
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={disabled || pending}
        style={{
          alignSelf: "flex-start",
          minHeight: 44,
          padding: "0.5rem 1rem",
          fontWeight: 700,
          border: "none",
          borderRadius: 6,
          background: "var(--color-brand-accent)",
          color: "var(--color-brand-accent-fg)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
        }}
      >
        {pending ? "Sending…" : "Send to all subscribers"}
      </button>
    </form>
  );
}