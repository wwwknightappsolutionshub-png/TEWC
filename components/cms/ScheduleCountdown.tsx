"use client";

import { useEffect, useState } from "react";
import { cms as ui } from "@/app/(permission)/permission/cms-classes";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Any moment now (waiting for cron or a visit to Insights)";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours || days) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

type Props = {
  /** ISO timestamp or datetime-local value (YYYY-MM-DDTHH:mm). */
  scheduledAt: string;
  liveAtLabel?: string;
};

export function ScheduleCountdown({ scheduledAt, liveAtLabel }: Props) {
  const [remaining, setRemaining] = useState<string>("");

  useEffect(() => {
    const target = new Date(scheduledAt).getTime();
    if (Number.isNaN(target)) {
      setRemaining("Invalid schedule time");
      return;
    }
    const tick = () => {
      setRemaining(formatRemaining(target - Date.now()));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [scheduledAt]);

  return (
    <div className={ui.alertInfo} role="status" aria-live="polite">
      <strong>Scheduled publish</strong>
      {liveAtLabel ? (
        <p className={ui.hint} style={{ margin: "0.35rem 0 0" }}>
          Goes live at <strong>{liveAtLabel}</strong>
        </p>
      ) : null}
      <p className={ui.hint} style={{ margin: "0.35rem 0 0" }}>
        Countdown: {remaining}
      </p>
    </div>
  );
}