import { describe, expect, it } from "vitest";
import { isMfaEmailRequired } from "@/lib/auth-mfa";

describe("isMfaEmailRequired", () => {
  it("is on in production by default", () => {
    const prev = { ...process.env };
    process.env.NODE_ENV = "production";
    delete process.env.MFA_EMAIL_ENABLED;
    expect(isMfaEmailRequired()).toBe(true);
    process.env = prev;
  });

  it("can be disabled in dev", () => {
    const prev = { ...process.env };
    process.env.NODE_ENV = "development";
    process.env.MFA_EMAIL_ENABLED = "false";
    expect(isMfaEmailRequired()).toBe(false);
    process.env = prev;
  });
});