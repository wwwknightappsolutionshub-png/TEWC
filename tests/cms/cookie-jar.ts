/** Mutable cookie store used by mocked `next/headers` in CMS action tests. */
export const cookieJar = new Map<string, string>();

export function setSessionCookie(token: string) {
  cookieJar.set("tewc_session", token);
}

export function clearSessionCookie() {
  cookieJar.delete("tewc_session");
}