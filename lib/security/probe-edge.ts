/** Edge-safe route-probe lock (per Node process; resets on restart). */
const LOCK_MS = 12 * 60 * 60 * 1000;
const THRESHOLD = 5;

type Row = { count: number; lockedUntil: number };

const g = globalThis as unknown as { __tewcProbe?: Map<string, Row> };
const store = g.__tewcProbe ?? new Map<string, Row>();
if (!g.__tewcProbe) g.__tewcProbe = store;

export function probeIpKey(ip: string): string {
  return ip.trim() || "unknown";
}

export function isProbeBlocked(ip: string): boolean {
  const row = store.get(probeIpKey(ip));
  if (!row) return false;
  if (row.lockedUntil > Date.now()) return row.count >= THRESHOLD;
  if (row.lockedUntil <= Date.now()) store.delete(probeIpKey(ip));
  return false;
}

export function recordRouteProbe(ip: string): boolean {
  const key = probeIpKey(ip);
  const now = Date.now();
  const row = store.get(key) ?? { count: 0, lockedUntil: 0 };
  row.count += 1;
  if (row.count >= THRESHOLD) row.lockedUntil = now + LOCK_MS;
  store.set(key, row);
  return row.count >= THRESHOLD;
}