import { describe, expect, it } from "vitest";
import { resolveUploadFilePath, resolveUploadsDirectory } from "@/lib/uploads-dir";

describe("uploads directory", () => {
  it("uses repo public/uploads when cwd is standalone", () => {
    const standalone = "C:/app/.next/standalone".replace(/\//g, "\\");
    const prev = process.cwd;
    process.cwd = () => standalone;
    try {
      const dir = resolveUploadsDirectory().replace(/\\/g, "/");
      expect(dir).toMatch(/\/public\/uploads$/);
      expect(dir).toContain("/app/public/uploads");
      expect(resolveUploadFilePath("abc.jpg").replace(/\\/g, "/")).toContain(
        "/public/uploads/abc.jpg",
      );
    } finally {
      process.cwd = prev;
    }
  });
});