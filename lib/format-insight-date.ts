/** Fixed locale so SSR and browser hydration produce the same date string. */
const LOCALE = "en-GB";

const OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "numeric",
  year: "numeric",
};

export function formatInsightDate(value: Date | string | null | undefined): string {
  if (value == null || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(LOCALE, OPTIONS);
}

export function formatInsightDateTime(value: Date | string | null | undefined): string {
  if (value == null || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(LOCALE, {
    ...OPTIONS,
    hour: "numeric",
    minute: "2-digit",
  });
}