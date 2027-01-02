import { describe, expect, it } from "vitest";
import { isSafeUploadFilename } from "@/lib/upload-mime";

describe("isSafeUploadFilename", () => {
  it("allows stored upload keys", () => {
    expect(isSafeUploadFilename("1798848649013-db7c220e5be7cb3b16f7023afa19ea01.jpg")).toBe(true);
  });

  it("rejects path traversal", () => {
    expect(isSafeUploadFilename("../etc/passwd")).toBe(false);
    expect(isSafeUploadFilename("foo/bar.jpg")).toBe(false);
  });
});