import { describe, it, expect } from "vitest";
import { currentDue, invoiceTotal, nextExpiry, paymentBreakdown, statusFor } from "./business";
describe("قواعد الاشتراكات المالية", () => {
  it("يقرب المبلغ إلى منزلتين", () => expect(invoiceTotal(10.555)).toBe(10.56));
  it("يرفض المبلغ غير الموجب", () => expect(() => invoiceTotal(0)).toThrow());
  it("يجدد شهرًا", () =>
    expect(nextExpiry(new Date("2026-01-15T00:00:00Z")).getUTCMonth()).toBe(1));
  it("يصنف الانتهاء", () =>
    expect(statusFor(new Date("2026-07-10"), new Date("2026-07-12"))).toBe(
      "EXPIRED",
    ));
  it("يصنف يوم الانتهاء كقريب الانتهاء", () =>
    expect(statusFor(new Date("2026-07-19T23:59:00"), new Date("2026-07-19T00:01:00"))).toBe(
      "NEAR_EXPIRY",
    ));
  it("يصنف التاريخ المستقبلي كنشط", () =>
    expect(statusFor(new Date("2026-07-20"), new Date("2026-07-19"))).toBe(
      "ACTIVE",
    ));
  it("يحسب الدفعة الجزئية والدين", () =>
    expect(paymentBreakdown(currentDue(100, 25), 80)).toEqual({
      totalAmount: 125,
      paidAmount: 80,
      remainingAmount: 45,
      outstandingDebt: 45,
    }));
});
