"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/components/pwa-install.module.css";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Props = {
  enabled: boolean;
  message: string;
};

function isMobileOrTablet(): boolean {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const narrow = window.matchMedia("(max-width: 1024px)").matches;
  return coarse && narrow;
}

export function PwaInstallClient({ enabled, message }: Props) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || !isMobileOrTablet()) return;
    if (localStorage.getItem("tewc-pwa-install-dismissed") === "1") return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [enabled]);

  const dismiss = useCallback(() => {
    localStorage.setItem("tewc-pwa-install-dismissed", "1");
    setVisible(false);
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    setVisible(false);
  }, [deferred]);

  if (!visible || !enabled) return null;

  return (
    <aside className={styles.banner} role="region" aria-label="Install app">
      <p className={styles.text}>{message}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => void install()}>
          Install app
        </button>
        <button type="button" className={styles.ghost} onClick={dismiss}>
          Not now
        </button>
      </div>
    </aside>
  );
}