import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { localDateStart, nextLocalDateStart } from "@/lib/business";

export async function GET() {
  try {
    await requireUser();
    const now = new Date();
    const today = localDateStart(now);
    const tomorrow = nextLocalDateStart(now);
    const lastReset = await prisma.cashReset.findFirst({ orderBy: { resetAt: "desc" } });
    const paymentSumWhere = lastReset ? { paidAt: { gt: lastReset.resetAt } } : {};
    const [
      total,
      connected,
      near,
      expired,
      recent,
      pending,
      revenue,
      legacyRevenue,
      cash,
      legacyCash,
      debts,
    ] = await Promise.all([
      prisma.subscriber.count({ where: { deletedAt: null } }),
      prisma.subscriber.count({ where: { deletedAt: null, expiryDate: { gte: tomorrow } } }),
      prisma.subscriber.count({ where: { deletedAt: null, expiryDate: { gte: today, lt: tomorrow } } }),
      prisma.subscriber.count({ where: { deletedAt: null, expiryDate: { lt: today } } }),
      prisma.payment.findMany({ take: 8, orderBy: { paidAt: "desc" }, include: { subscriber: true } }),
      prisma.deleteRequest.count({ where: { status: "PENDING" } }),
      prisma.payment.aggregate({
        _sum: { paidAmount: true },
        where: { paidAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) } },
      }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { paidAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) }, paidAmount: 0 },
      }),
      prisma.payment.aggregate({ _sum: { paidAmount: true }, where: paymentSumWhere }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { ...paymentSumWhere, paidAmount: 0 } }),
      prisma.subscriber.aggregate({ _sum: { outstandingDebt: true }, where: { deletedAt: null } }),
    ]);
    return NextResponse.json({
      total,
      connected,
      near,
      expired,
      pending,
      revenue: Number(revenue._sum.paidAmount || 0) + Number(legacyRevenue._sum.amount || 0),
      cash: Number(cash._sum.paidAmount || 0) + Number(legacyCash._sum.amount || 0),
      debts: Number(debts._sum.outstandingDebt || 0),
      recent: recent.map((x) => ({ ...x, amount: Number(x.amount), paidAmount: Number(x.paidAmount || x.amount) })),
    });
  } catch {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
}
