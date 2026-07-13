import { describe, it, expect } from "vitest";
import { invoiceTotal, nextExpiry, statusFor } from "./business";
describe("قواعد الاشتراكات المالية", () => {
  it("يقرب المبلغ إلى منزلتين", () => expect(invoiceTotal(10.555)).toBe(10.56));
  it("يرفض المبلغ غير الموجب", () => expect(() => invoiceTotal(0)).toThrow());
  it("يجدد شهرًا", () =>
    expect(nextExpiry(new Date("2026-01-15T00:00:00Z")).getUTCMonth()).toBe(1));
  it("يصنف الانتهاء", () =>
    expect(statusFor(new Date("2026-07-10"), new Date("2026-07-12"))).toBe(
      "EXPIRED",
    ));
  it("يصنف قرب الانتهاء", () =>
    expect(statusFor(new Date("2026-07-17"), new Date("2026-07-12"))).toBe(
      "NEAR_EXPIRY",
    ));
});
