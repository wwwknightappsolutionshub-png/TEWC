import { timingSafeEqual } from "crypto";

export function bearerTokenMatches(
  authorizationHeader: string | null,
  secret: string,
): boolean {
  const expected = `Bearer ${secret}`;
  if (!authorizationHeader || authorizationHeader.length !== expected.length) {
    return false;
  }
  try {
    return timingSafeEqual(Buffer.from(authorizationHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}