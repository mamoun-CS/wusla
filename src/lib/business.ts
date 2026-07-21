export const money = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export function invoiceTotal(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("INVALID_AMOUNT");
  return money(amount);
}

export function nextExpiry(from: Date, months = 1) {
  const d = new Date(from);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function localDateStart(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function nextLocalDateStart(date = new Date()) {
  const d = localDateStart(date);
  d.setDate(d.getDate() + 1);
  return d;
}

export function statusFor(expiry: Date, now = new Date()) {
  const expiryDay = localDateStart(expiry).getTime();
  const today = localDateStart(now).getTime();
  if (expiryDay < today) return "EXPIRED";
  if (expiryDay === today) return "NEAR_EXPIRY";
  return "ACTIVE";
}

export function currentDue(subscriptionAmount: number, previousDebt: number) {
  if (!Number.isFinite(subscriptionAmount) || subscriptionAmount < 0) throw new Error("INVALID_AMOUNT");
  if (!Number.isFinite(previousDebt) || previousDebt < 0) throw new Error("INVALID_DEBT");
  return money(subscriptionAmount + previousDebt);
}

export function paymentBreakdown(totalAmount: number, paidAmount: number) {
  const total = invoiceTotal(totalAmount);
  const paid = invoiceTotal(paidAmount);
  if (paid > total) throw new Error("PAID_EXCEEDS_TOTAL");
  const remaining = money(total - paid);
  return {
    totalAmount: total,
    paidAmount: paid,
    remainingAmount: remaining,
    outstandingDebt: remaining,
  };
}
