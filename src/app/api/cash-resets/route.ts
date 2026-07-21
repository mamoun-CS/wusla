import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    await requireUser("ADMIN");
    const items = await prisma.cashReset.findMany({
      orderBy: { resetAt: "desc" },
      take: 50,
      include: { adminUser: { select: { name: true, username: true } } },
    });
    return NextResponse.json(
      items.map((x) => ({
        ...x,
        previousCashAmount: Number(x.previousCashAmount),
        totalOutstandingDebts: Number(x.totalOutstandingDebts),
      })),
    );
  } catch {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
}

export async function POST() {
  try {
    const user = await requireUser("ADMIN");
    const reset = await prisma.$transaction(async (tx) => {
      const lastReset = await tx.cashReset.findFirst({ orderBy: { resetAt: "desc" } });
      const paymentWhere = lastReset ? { paidAt: { gt: lastReset.resetAt } } : {};
      const [cash, legacyCash, debts] = await Promise.all([
        tx.payment.aggregate({ _sum: { paidAmount: true }, where: paymentWhere }),
        tx.payment.aggregate({ _sum: { amount: true }, where: { ...paymentWhere, paidAmount: 0 } }),
        tx.subscriber.aggregate({ _sum: { outstandingDebt: true }, where: { deletedAt: null } }),
      ]);
      const item = await tx.cashReset.create({
        data: {
          previousCashAmount: Number(cash._sum.paidAmount || 0) + Number(legacyCash._sum.amount || 0),
          totalOutstandingDebts: debts._sum.outstandingDebt || 0,
          adminUserId: user.id,
        },
      });
      await tx.auditLog.create({
        data: { userId: user.id, action: "CASH_RESET", entity: "CashReset", entityId: item.id },
      });
      return item;
    });
    return NextResponse.json({
      ...reset,
      previousCashAmount: Number(reset.previousCashAmount),
      totalOutstandingDebts: Number(reset.totalOutstandingDebts),
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر تصفير الصندوق" }, { status: 400 });
  }
}
