import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

import { revalidatePath, revalidateTag } from "next/cache";
import { POST as revalidatePost } from "@/app/api/revalidate/route";

describe("POST /api/revalidate", () => {
  it("accepts bearer token and calls revalidate helpers", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "revalidate-test-secret");
    const res = await revalidatePost(
      new Request("http://localhost/api/revalidate", {
        method: "POST",
        headers: { authorization: "Bearer revalidate-test-secret" },
        body: JSON.stringify({ tags: ["posts"], paths: ["/insights"] }),
      }),
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(revalidateTag).toHaveBeenCalledWith("posts");
    expect(revalidatePath).toHaveBeenCalledWith("/insights");
    vi.unstubAllEnvs();
  });
});