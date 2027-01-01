export const TEWC_SESSION_COOKIE = "tewc_session";

/** Matches `randomBytes(32).toString("hex")` from auth login. */
export function isPlausibleSessionToken(value: string | undefined): boolean {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}