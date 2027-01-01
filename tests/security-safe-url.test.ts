import { describe, expect, it } from "vitest";
import {
  parseSafeExternalHttpUrl,
  parseSafeMediaUrl,
  parseSafeYoutubeUrl,
} from "@/lib/security/safe-external-url";

describe("safe external URLs", () => {
  it("allows https and blocks dangerous schemes", () => {
    expect(parseSafeExternalHttpUrl("https://cdn.example.com/a.mp3")).toMatch(/^https:/);
    expect(parseSafeExternalHttpUrl("javascript:alert(1)")).toBeNull();
    expect(parseSafeExternalHttpUrl("data:text/html,hi")).toBeNull();
    expect(parseSafeExternalHttpUrl("https://user:pass@evil.com/x")).toBeNull();
  });

  it("allows upload paths for media", () => {
    expect(parseSafeMediaUrl("/uploads/abc.mp3")).toBe("/uploads/abc.mp3");
    expect(parseSafeMediaUrl("/uploads/../etc/passwd")).toBeNull();
  });

  it("restricts youtube hosts", () => {
    expect(parseSafeYoutubeUrl("https://www.youtube.com/watch?v=1")).not.toBeNull();
    expect(parseSafeYoutubeUrl("https://evil.com/watch?v=1")).toBeNull();
  });
});