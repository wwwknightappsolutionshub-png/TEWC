import { describe, expect, it } from "vitest";
import {
  formatScheduleDatetimeLocal,
  parseScheduleDatetimeLocal,
} from "@/lib/schedule-clock";

describe("parseScheduleDatetimeLocal", () => {
  it("parses wall time as UTC", () => {
    const d = parseScheduleDatetimeLocal("2027-01-02T01:30", "UTC");
    expect(d?.toISOString()).toBe("2027-01-02T01:30:00.000Z");
  });

  it("does not use browser local semantics for UTC", () => {
    const fromNaive = new Date("2027-01-02T01:30").toISOString();
    const parsed = parseScheduleDatetimeLocal("2027-01-02T01:30", "UTC")!.toISOString();
    expect(parsed).toBe("2027-01-02T01:30:00.000Z");
    if (fromNaive !== parsed) {
      expect(parsed).toBe("2027-01-02T01:30:00.000Z");
    }
  });

  it("round-trips with formatScheduleDatetimeLocal in UTC", () => {
    const instant = new Date("2027-06-15T18:05:00.000Z");
    const input = formatScheduleDatetimeLocal(instant, "UTC");
    expect(input).toBe("2027-06-15T18:05");
    expect(parseScheduleDatetimeLocal(input, "UTC")?.toISOString()).toBe(instant.toISOString());
  });
});