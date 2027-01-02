const DATETIME_LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** Timezone used when parsing CMS `datetime-local` values (see docs/PRODUCTION.md). */
export function getScheduleTimezone(): string {
  const explicit = process.env.SCHEDULE_TIMEZONE?.trim();
  if (explicit) return explicit;
  return process.env.TZ?.trim() || "UTC";
}

export function getScheduleServerNowMs(): number {
  return Date.now();
}

function tzWallPartsAt(instantMs: number, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(instantMs)).map((p) => [p.type, p.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/** UTC ms if these wall-clock parts were interpreted in `timeZone`. */
function wallInTimeZoneToUtcMs(
  y: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  if (timeZone === "UTC") {
    return Date.UTC(y, month - 1, day, hour, minute, 0, 0);
  }
  const targetUtc = Date.UTC(y, month - 1, day, hour, minute, 0, 0);
  let guess = targetUtc;
  for (let i = 0; i < 4; i++) {
    const wall = tzWallPartsAt(guess, timeZone);
    const wallAsUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, 0, 0);
    const diff = targetUtc - wallAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

/** Parse `<input type="datetime-local">` value as wall time in the schedule timezone. */
export function parseScheduleDatetimeLocal(
  value: string,
  timeZone: string = getScheduleTimezone(),
): Date | null {
  const m = DATETIME_LOCAL_RE.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  if ([y, month, day, hour, minute].some((n) => Number.isNaN(n))) return null;
  const ms = wallInTimeZoneToUtcMs(y, month, day, hour, minute, timeZone);
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Format an instant for `<input type="datetime-local">` in the schedule timezone. */
export function formatScheduleDatetimeLocal(
  date: Date,
  timeZone: string = getScheduleTimezone(),
): string {
  const wall = tzWallPartsAt(date.getTime(), timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${wall.year}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}`;
}