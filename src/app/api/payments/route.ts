import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { currentDue, nextExpiry, paymentBreakdown, statusFor } from "@/lib/business";
import { z } from "zod";

const schema = z.object({
  subscriberId: z.string().min(1),
  amount: z.coerce.number().positive().optional(),
  paidAmount: z.coerce.number().positive().optional(),
  method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]).default("CASH"),
  renew: z.coerce.boolean().default(true),
  note: z.string().trim().max(500).optional(),
});

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("subscriber") || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || "20")));

    const where: Record<string, unknown> = {};
    if (q) {
      (where as Record<string, unknown>).subscriber = {
        name: { contains: q, mode: "insensitive" },
      };
    }

    const [total, items] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        include: {
          subscriber: { select: { id: true, name: true, monthlyFee: true } },
          invoice: true,
        },
        orderBy: { paidAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const mapped = items.map((p) => ({
      ...p,
      amount: Number(p.amount),
      totalAmount: Number(p.totalAmount || p.amount),
      paidAmount: Number(p.paidAmount || p.amount),
      remainingAmount: Number(p.remainingAmount || 0),
      outstandingDebt: Number(p.outstandingDebt || 0),
      subscriber: { ...p.subscriber, monthlyFee: Number(p.subscriber.monthlyFee) },
    }));

    return NextResponse.json({
      items: mapped,
      total,
      page,
      pageSize,
      pages: Math.ceil(total / pageSize),
    });
  } catch {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const data = schema.parse(await request.json());

    const result = await prisma.$transaction(async (tx) => {
      const s = await tx.subscriber.findFirstOrThrow({
        where: { id: data.subscriberId, deletedAt: null },
      });
      const totalDue = currentDue(Number(s.monthlyFee), Number(s.outstandingDebt));
      const paidInput = data.paidAmount ?? data.amount;
      if (!paidInput) throw new Error("INVALID_AMOUNT");
      const breakdown = paymentBreakdown(totalDue, paidInput);
      const payment = await tx.payment.create({
        data: {
          subscriberId: s.id,
          amount: breakdown.paidAmount,
          totalAmount: breakdown.totalAmount,
          paidAmount: breakdown.paidAmount,
          remainingAmount: breakdown.remainingAmount,
          outstandingDebt: breakdown.outstandingDebt,
          method: data.method,
          createdById: user.id,
          note: data.note,
        },
      });
      const invoice = await tx.invoice.create({
        data: {
          number: `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          paymentId: payment.id,
          subtotal: breakdown.paidAmount,
          total: breakdown.paidAmount,
        },
      });
      const expiryDate = data.renew
        ? nextExpiry(s.expiryDate > new Date() ? s.expiryDate : new Date())
        : s.expiryDate;
      if (data.renew) {
        await tx.subscriber.update({
          where: { id: s.id },
          data: {
            expiryDate,
            status: statusFor(expiryDate),
            outstandingDebt: breakdown.outstandingDebt,
          },
        });
      } else {
        await tx.subscriber.update({
          where: { id: s.id },
          data: { outstandingDebt: breakdown.outstandingDebt, status: statusFor(expiryDate) },
        });
      }
      await tx.auditLog.create({
        data: { userId: user.id, action: "PAYMENT_CREATE", entity: "Payment", entityId: payment.id },
      });
      return { payment, invoice };
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر تسجيل الدفعة" }, { status: 400 });
  }
}
