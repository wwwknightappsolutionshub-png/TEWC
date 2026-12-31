export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertProductionSecrets } = await import("@/lib/env");
    assertProductionSecrets();
    try {
      const { syncAdminLoginFromEnv } = await import("@/lib/sync-admin-from-env");
      await syncAdminLoginFromEnv();
    } catch (e) {
      console.error("[admin-sync] failed", e);
      if (process.env.NODE_ENV === "production") throw e;
    }
  }
}