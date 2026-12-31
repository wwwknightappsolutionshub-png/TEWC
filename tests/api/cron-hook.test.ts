import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/scheduled", () => ({
  publishDueScheduledPosts: vi.fn().mockResolvedValue(2),
}));

import { POST as cronPost } from "@/app/api/cron/publish-scheduled/route";

describe("POST /api/cron/publish-scheduled", () => {
  it("accepts bearer token and returns published count", async () => {
    vi.stubEnv("CRON_SECRET", "cron-test-secret");
    const res = await cronPost(
      new Request("http://localhost/api/cron/publish-scheduled", {
        method: "POST",
        headers: { authorization: "Bearer cron-test-secret" },
      }),
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ published: 2 });
    vi.unstubAllEnvs();
  });
});