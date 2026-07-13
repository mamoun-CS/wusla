import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { invoiceTotal, nextExpiry } from "@/lib/business";
import { z } from "zod";

const schema = z.object({
  subscriberId: z.string().min(1),
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]).default("CASH"),
  renew: z.coerce.boolean().default(true),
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
    const total = invoiceTotal(data.amount);

    const result = await prisma.$transaction(async (tx) => {
      const s = await tx.subscriber.findFirstOrThrow({
        where: { id: data.subscriberId, deletedAt: null },
      });
      const payment = await tx.payment.create({
        data: { subscriberId: s.id, amount: total, method: data.method, createdById: user.id },
      });
      const invoice = await tx.invoice.create({
        data: {
          number: `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          paymentId: payment.id,
          subtotal: total,
          total,
        },
      });
      if (data.renew) {
        await tx.subscriber.update({
          where: { id: s.id },
          data: {
            expiryDate: nextExpiry(s.expiryDate > new Date() ? s.expiryDate : new Date()),
            status: "ACTIVE",
          },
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
