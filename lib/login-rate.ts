const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

const attempts = new Map<string, { count: number; lockedUntil: number }>();

export function loginAllowed(email: string): boolean {
  const row = attempts.get(email.toLowerCase());
  if (!row) return true;
  if (row.lockedUntil > Date.now()) return false;
  if (row.lockedUntil <= Date.now() && row.count >= MAX_ATTEMPTS) {
    attempts.delete(email.toLowerCase());
  }
  return true;
}

export function recordLoginFailure(email: string): void {
  const key = email.toLowerCase();
  const now = Date.now();
  const row = attempts.get(key) ?? { count: 0, lockedUntil: 0 };
  row.count += 1;
  if (row.count >= MAX_ATTEMPTS) row.lockedUntil = now + LOCK_MS;
  attempts.set(key, row);
}

export function clearLoginFailures(email: string): void {
  attempts.delete(email.toLowerCase());
}