import { describe, expect, it, vi } from "vitest";
import { POST as cronPost } from "@/app/api/cron/publish-scheduled/route";
import { POST as revalidatePost } from "@/app/api/revalidate/route";

async function readJson(res: Response) {
  return { status: res.status, body: await res.json() };
}

describe("API auth gates", () => {
  it("POST /api/cron/publish-scheduled returns 401 without bearer", async () => {
    vi.stubEnv("CRON_SECRET", "cron-test-secret");
    const res = await cronPost(
      new Request("http://localhost/api/cron/publish-scheduled", { method: "POST" }),
    );
    const { status, body } = await readJson(res);
    expect(status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
    vi.unstubAllEnvs();
  });

  it("POST /api/revalidate returns 401 without bearer", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "revalidate-test-secret");
    const res = await revalidatePost(
      new Request("http://localhost/api/revalidate", {
        method: "POST",
        body: JSON.stringify({ tags: ["posts"] }),
      }),
    );
    const { status, body } = await readJson(res);
    expect(status).toBe(401);
    expect(body).toEqual({ error: "Unauthorized" });
    vi.unstubAllEnvs();
  });
});