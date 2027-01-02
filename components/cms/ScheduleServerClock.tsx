"use client";

import { useEffect, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";

type Props = {
  /** `Date.now()` from the server at page render (anchor for live updates). */
  serverNowMs: number;
  timezone: string;
};

function formatServerMoment(ms: number, timezone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ms));
}

export function ScheduleServerClock({ serverNowMs, timezone }: Props) {
  const [nowMs, setNowMs] = useState(serverNowMs);

  useEffect(() => {
    const offset = serverNowMs - Date.now();
    const tick = () => setNowMs(Date.now() + offset);
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [serverNowMs]);

  return (
    <p className={ui.scheduleClock} aria-live="polite">
      Server now: <strong>{formatServerMoment(nowMs, timezone)}</strong> ({timezone})
    </p>
  );
}