import { describe, expect, it } from "vitest";
import {
  finishedPriceRefreshToday,
  isFortnightlyPriceRefreshDay,
} from "@/lib/price-refresh-schedule";

describe("fortnightly price-refresh scheduling", () => {
  it("runs on alternating Sundays exactly 14 days apart, including year boundaries", () => {
    expect(isFortnightlyPriceRefreshDay(new Date("2026-11-28T23:59:59Z"))).toBe(false);
    expect(isFortnightlyPriceRefreshDay(new Date("2026-11-29T00:00:00Z"))).toBe(true);
    expect(isFortnightlyPriceRefreshDay(new Date("2026-12-06T12:00:00Z"))).toBe(false);
    expect(isFortnightlyPriceRefreshDay(new Date("2026-12-13T23:00:00Z"))).toBe(true);
    expect(isFortnightlyPriceRefreshDay(new Date("2027-01-10T12:00:00Z"))).toBe(true);
    expect(isFortnightlyPriceRefreshDay(new Date("2027-01-17T12:00:00Z"))).toBe(false);
  });

  it("stops later batches once the catalog has been fully traversed that day", () => {
    const now = new Date("2026-11-29T15:00:00Z");
    expect(finishedPriceRefreshToday(0, "2026-11-29T12:00:00Z", now)).toBe(true);
    expect(finishedPriceRefreshToday(4, "2026-11-29T12:00:00Z", now)).toBe(false);
    expect(finishedPriceRefreshToday(0, "2026-11-15T12:00:00Z", now)).toBe(false);
    expect(finishedPriceRefreshToday(0, null, now)).toBe(false);
  });
});
