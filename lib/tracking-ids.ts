export function normalizeGoogleAnalyticsId(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^G-[A-Z0-9]{6,}$/i.test(v)) return v.toUpperCase();
  if (/^UA-\d+-\d+$/i.test(v)) return v;
  return null;
}

export function normalizeFacebookPixelId(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (!/^\d{5,20}$/.test(v)) return null;
  return v;
}