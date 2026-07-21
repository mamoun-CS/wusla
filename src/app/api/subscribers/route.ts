import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { localDateStart, nextLocalDateStart, statusFor } from "@/lib/business";
const schema = z.object({
  name: z.string().min(2),
  phone: z.string().min(7),
  plan: z.string().min(2),
  monthlyFee: z.coerce.number().positive(),
  address: z.string().optional(),
  expiryDate: z.coerce.date(),
});
export async function GET(r: Request) {
  try {
    await requireUser();
    const params = new URL(r.url).searchParams;
    const q = params.get("q") || "";
    const status = params.get("status") || "";
    const plan = params.get("plan") || "";
    const paged = params.get("paged") === "1";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const pageSize = Math.min(
      50,
      Math.max(5, Number(params.get("pageSize")) || 10),
    );
    const today = localDateStart();
    const tomorrow = nextLocalDateStart();
    const statusWhere: Prisma.SubscriberWhereInput =
      status === "ACTIVE"
        ? { expiryDate: { gte: tomorrow } }
        : status === "NEAR_EXPIRY"
          ? { expiryDate: { gte: today, lt: tomorrow } }
          : status === "EXPIRED"
            ? { expiryDate: { lt: today } }
            : status
              ? { status: status as "SUSPENDED" }
              : {};
    const where: Prisma.SubscriberWhereInput = {
      deletedAt: null,
      ...statusWhere,
      ...(plan ? { plan } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { plan: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [items, total, planRows] = await Promise.all([
      prisma.subscriber.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: paged ? (page - 1) * pageSize : 0,
        take: paged ? pageSize : 50,
      }),
      prisma.subscriber.count({ where }),
      prisma.subscriber.findMany({
        where: { deletedAt: null },
        select: { plan: true },
        distinct: ["plan"],
        orderBy: { plan: "asc" },
      }),
    ]);
    const rows = items.map((x) => ({
      ...x,
      monthlyFee: Number(x.monthlyFee),
      outstandingDebt: Number(x.outstandingDebt),
      status: x.status === "SUSPENDED" ? x.status : statusFor(x.expiryDate),
    }));
    return NextResponse.json(
      paged
        ? {
            items: rows,
            total,
            page,
            pageSize,
            pages: Math.max(1, Math.ceil(total / pageSize)),
            plans: planRows.map((x) => x.plan),
          }
        : rows,
    );
  } catch {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
}
export async function POST(r: Request) {
  try {
    const u = await requireUser();
    const data = schema.parse(await r.json());
    const item = await prisma.subscriber.create({
      data: { ...data, startDate: new Date(), status: statusFor(data.expiryDate) },
    });
    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: "CREATE",
        entity: "Subscriber",
        entityId: item.id,
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ المشترك" }, { status: 400 });
  }
}
