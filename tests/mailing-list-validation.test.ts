import { describe, expect, it } from "vitest";
import {
  isPlausibleSubscriberName,
  parseMailingSubscribePayload,
  sanitizeSubscriberName,
} from "@/lib/mailing-list/validation";

describe("mailing list validation", () => {
  it("sanitizes subscriber names", () => {
    expect(sanitizeSubscriberName("  Vic <b>x</b>  ")).toBe("Vic x");
    expect(sanitizeSubscriberName("http://evil.com")).toBe("http://evil.com");
    expect(isPlausibleSubscriberName("http://evil.com")).toBe(false);
  });

  it("accepts plausible names and emails with timing", () => {
    const now = 1_000_000;
    const parsed = parseMailingSubscribePayload(
      {
        name: "Vic",
        email: "beacadmedia+1@gmail.com",
        consent: true,
        website: "",
        loadedAt: now - 3000,
      },
      now,
    );
    expect(parsed).toEqual({
      kind: "ok",
      name: "Vic",
      email: "beacadmedia+1@gmail.com",
    });
  });

  it("rejects honeypot, too fast, and invalid payloads", () => {
    const now = 5_000;
    expect(
      parseMailingSubscribePayload(
        { name: "A", email: "a@b.com", consent: true, website: "bot", loadedAt: 0 },
        now,
      ).kind,
    ).toBe("honeypot");
    expect(
      parseMailingSubscribePayload(
        { name: "A", email: "a@b.com", consent: true, loadedAt: now - 100 },
        now,
      ).kind,
    ).toBe("too_fast");
    expect(
      parseMailingSubscribePayload(
        { name: "", email: "not-email", consent: true, loadedAt: now - 5000 },
        now,
      ).kind,
    ).toBe("invalid");
  });
});