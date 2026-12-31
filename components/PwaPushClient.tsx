"use client";

import { useCallback, useEffect, useState } from "react";
import { useActionFeedback } from "@/components/ActionFeedback";
import styles from "@/components/pwa-push.module.css";

type Props = {
  enabled: boolean;
  promptMessage: string;
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function PwaPushClient({ enabled, promptMessage }: Props) {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  useEffect(() => {
    if (!enabled) return;
    const ok =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    setSupported(ok);
    if (!ok) return;

    if (localStorage.getItem("tewc-push-dismissed") === "1") {
      setDismissed(true);
    }

    void (async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      } catch {
        /* registration failed — often http on non-localhost */
      }
      try {
        const res = await fetch("/api/public/pwa/vapid-public-key");
        if (!res.ok) return;
        const data = (await res.json()) as { publicKey?: string };
        if (data.publicKey) setPublicKey(data.publicKey);
      } catch {
        /* offline */
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setSubscribed(Boolean(sub));
      } catch {
        /* ignore */
      }
    })();
  }, [enabled]);

  const subscribe = useCallback(async () => {
    if (!publicKey || busy) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        const msg =
          permission === "denied"
            ? "Notifications blocked in browser settings."
            : "Permission not granted.";
        setStatus(msg);
        notifyError(msg);
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }
      const res = await fetch("/api/public/pwa/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (res.ok) {
        setSubscribed(true);
        setStatus("Notifications enabled.");
        notifySuccess("Notifications enabled.");
      } else {
        const msg = "Could not save subscription. Try again later.";
        setStatus(msg);
        notifyError(msg);
      }
    } catch {
      const msg = "Could not enable notifications.";
      setStatus(msg);
      notifyError(msg);
    } finally {
      setBusy(false);
    }
  }, [busy, notifyError, notifySuccess, publicKey]);

  const unsubscribe = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await fetch("/api/public/pwa/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
      setStatus("Notifications turned off.");
      notifySuccess("Notifications turned off.");
    } catch {
      const msg = "Could not unsubscribe.";
      setStatus(msg);
      notifyError(msg);
    } finally {
      setBusy(false);
    }
  }, [busy, notifyError, notifySuccess]);

  const dismiss = () => {
    localStorage.setItem("tewc-push-dismissed", "1");
    setDismissed(true);
  };

  if (!enabled || !supported || !publicKey) return null;
  if (dismissed && !subscribed) return null;

  return (
    <aside className={styles.banner} aria-label="Push notifications">
      <p className={styles.text}>{promptMessage}</p>
      {status ? (
        <p className={styles.text} role="status" style={{ marginTop: "0.35rem", fontSize: "0.85rem", opacity: 0.92 }}>
          {status}
        </p>
      ) : null}
      <div className={styles.actions}>
        {subscribed ? (
          <button className={styles.btnSecondary} type="button" disabled={busy} onClick={() => void unsubscribe()}>
            Turn off notifications
          </button>
        ) : (
          <button className={styles.btnPrimary} type="button" disabled={busy} onClick={() => void subscribe()}>
            Enable notifications
          </button>
        )}
        {!subscribed ? (
          <button className={styles.btnGhost} type="button" onClick={dismiss}>
            Not now
          </button>
        ) : null}
      </div>
    </aside>
  );
}