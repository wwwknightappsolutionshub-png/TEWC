/** Timezone used when parsing CMS `datetime-local` values (see docs/PRODUCTION.md). */
export function getScheduleTimezone(): string {
  const explicit = process.env.SCHEDULE_TIMEZONE?.trim();
  if (explicit) return explicit;
  return process.env.TZ?.trim() || "UTC";
}

export function getScheduleServerNowMs(): number {
  return Date.now();
}