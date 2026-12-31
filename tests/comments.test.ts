import { describe, expect, it } from "vitest";
import { buildCommentTree } from "@/lib/comments";

describe("comment threads", () => {
  it("nests replies under parents", () => {
    const tree = buildCommentTree([
      {
        id: "a",
        parentId: null,
        authorName: "Ann",
        body: "Root",
        createdAt: new Date("2026-01-01"),
        isStaff: false,
      },
      {
        id: "b",
        parentId: "a",
        authorName: "Bob",
        body: "Reply",
        createdAt: new Date("2026-01-02"),
        isStaff: false,
      },
    ]);
    expect(tree).toHaveLength(1);
    expect(tree[0]!.replies).toHaveLength(1);
    expect(tree[0]!.replies[0]!.id).toBe("b");
  });
});