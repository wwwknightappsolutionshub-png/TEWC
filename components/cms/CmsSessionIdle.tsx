"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";

/** CMS idle timeout — 10 minutes without pointer/keyboard activity. */
const IDLE_MS = 10 * 60 * 1000;

/** Ends CMS session after idle period (mouse/keyboard/touch). */
export function CmsSessionIdle() {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loggingOut = useRef(false);

  useEffect(() => {
    const reset = () => {
      if (loggingOut.current) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        loggingOut.current = true;
        try {
          await logoutAction();
        } catch {
          router.replace("/permission/login");
          router.refresh();
        }
      }, IDLE_MS);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"] as const;
    for (const e of events) {
      window.addEventListener(e, reset, { passive: true });
    }
    reset();

    return () => {
      if (timer.current) clearTimeout(timer.current);
      for (const e of events) {
        window.removeEventListener(e, reset);
      }
    };
  }, [router]);

  return null;
}