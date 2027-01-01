"use client";

import { useEffect, useRef, useState } from "react";
import {
  isPlausibleSubscriberName,
  sanitizeSubscriberName,
} from "@/lib/mailing-list/validation";
import styles from "@/components/mailing-list-modal.module.css";

type Props = {
  siteName: string;
  open: boolean;
  onClose: () => void;
};

type Phase = "form" | "success" | "error";

const SUCCESS_COPY =
  "Thank you, we have received your interest in joining our mailing list.";
const ERROR_GENERIC = "Ooops, the subscription is not successful";

function isValidEmail(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (!v || v.length > 255 || /\s/.test(v)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function MailingListModal({ siteName, open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const loadedAtRef = useRef<number>(0);
  const [phase, setPhase] = useState<Phase>("form");
  const [pending, setPending] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      loadedAtRef.current = Date.now();
      setPhase("form");
      setErrorDetail(null);
      setPending(false);
      el.showModal();
    }
    if (!open && el.open) el.close();
  }, [open]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const consent = fd.get("consent") === "on";
    if (!consent) {
      setPhase("error");
      setErrorDetail("Please agree to receive marketing emails.");
      return;
    }

    const name = sanitizeSubscriberName(String(fd.get("name") ?? ""));
    const email = String(fd.get("email") ?? "").trim().toLowerCase();

    if (!isPlausibleSubscriberName(name)) {
      setPhase("error");
      setErrorDetail(ERROR_GENERIC);
      return;
    }
    if (!isValidEmail(email)) {
      setPhase("error");
      setErrorDetail(ERROR_GENERIC);
      return;
    }

    const honeypot = String(fd.get("website") ?? "").trim();
    if (honeypot) {
      setPhase("success");
      form.reset();
      return;
    }

    const loadedAt = loadedAtRef.current || Date.now();
    const elapsed = Date.now() - loadedAt;
    if (elapsed < 2000) {
      setPhase("error");
      setErrorDetail(ERROR_GENERIC);
      return;
    }

    setPending(true);
    setErrorDetail(null);
    try {
      const res = await fetch("/api/public/mailing-list/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          consent: true,
          website: "",
          loadedAt,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setPhase("error");
        setErrorDetail(data.error ?? ERROR_GENERIC);
        return;
      }
      setPhase("success");
      form.reset();
    } catch {
      setPhase("error");
      setErrorDetail(ERROR_GENERIC);
    } finally {
      setPending(false);
    }
  }

  function handleClose() {
    setPhase("form");
    setErrorDetail(null);
    onClose();
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} onClose={handleClose}>
      <div className={styles.panel}>
        <button type="button" className={styles.close} onClick={handleClose} aria-label="Close">
          ×
        </button>

        {phase === "success" ? (
          <div className={styles.outcome} role="status">
            <h2 className={styles.heading}>Thank you</h2>
            <p className={styles.outcomeText}>{SUCCESS_COPY}</p>
            <button type="button" className={styles.submit} onClick={handleClose}>
              Close
            </button>
          </div>
        ) : phase === "error" ? (
          <div className={styles.outcome} role="alert">
            <h2 className={styles.heading}>Something went wrong</h2>
            <p className={styles.outcomeText}>{errorDetail ?? ERROR_GENERIC}</p>
            <button
              type="button"
              className={styles.submit}
              onClick={() => {
                setPhase("form");
                setErrorDetail(null);
              }}
            >
              Try again
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <h2 className={styles.heading}>We Are Glad To Have You On Our List</h2>
            <input
              type="text"
              name="website"
              className={styles.honeypot}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
            />
            <label className={styles.label}>
              Name
              <input
                className={styles.input}
                name="name"
                required
                autoComplete="name"
                maxLength={120}
                disabled={pending}
              />
            </label>
            <label className={styles.label}>
              Email
              <input
                className={styles.input}
                name="email"
                type="email"
                required
                autoComplete="email"
                maxLength={255}
                disabled={pending}
              />
            </label>
            <label className={styles.checkRow}>
              <input type="checkbox" name="consent" required disabled={pending} />
              <span>I agree to receive marketing emails from {siteName}</span>
            </label>
            <button className={styles.submit} type="submit" disabled={pending}>
              {pending ? "Submitting…" : "Submit"}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}