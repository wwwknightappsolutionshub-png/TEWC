export async function resolveDevBaseUrl(): Promise<string | null> {
  const candidates = [
    process.env.TEST_BASE_URL,
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:3001",
  ].filter((u): u is string => Boolean(u));

  const seen = new Set<string>();
  for (const base of candidates) {
    if (seen.has(base)) continue;
    seen.add(base);
    try {
      const res = await fetch(`${base}/api/health`, {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) continue;
      const body = (await res.json()) as { ok?: boolean; db?: boolean };
      if (body.ok && body.db) return base;
    } catch {
      /* try next */
    }
  }
  return null;
}

export async function cmsGet(
  base: string,
  path: string,
  sessionToken?: string,
): Promise<Response> {
  const headers: HeadersInit = {};
  if (sessionToken) {
    headers.Cookie = `tewc_session=${sessionToken}`;
  }
  return fetch(`${base}${path}`, {
    redirect: "manual",
    headers,
    signal: AbortSignal.timeout(15000),
  });
}