"use client";

import { useEffect, useRef, useState } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";
import styles from "@/components/mailing-list-modal.module.css";

type Props = {
  siteName: string;
  open: boolean;
  onClose: () => void;
};

export function MailingListModal({ siteName, open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const consent = fd.get("consent") === "on";
    if (!consent) {
      notifyError("Please agree to receive marketing emails.");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/public/mailing-list/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") ?? ""),
          email: String(fd.get("email") ?? ""),
          consent: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        notifyError(data.error ?? "Could not subscribe. Try again.");
        return;
      }
      notifySuccess(
        "If this address can receive mail, check your inbox for a confirmation link.",
      );
      form.reset();
      onClose();
    } catch {
      notifyError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} onClose={onClose}>
      <form className={styles.panel} onSubmit={onSubmit}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2 className={styles.heading}>We Are Glad To Have You On Our List</h2>
        <label className={styles.label}>
          Name
          <input className={styles.input} name="name" required autoComplete="name" />
        </label>
        <label className={styles.label}>
          Email
          <input
            className={styles.input}
            name="email"
            type="email"
            required
            autoComplete="email"
          />
        </label>
        <label className={styles.checkRow}>
          <input type="checkbox" name="consent" required />
          <span>I agree to receive marketing emails from {siteName}</span>
        </label>
        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Submit"}
        </button>
      </form>
    </dialog>
  );
}