import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { hash } from "bcryptjs";
import { z } from "zod";
const schema = z.object({
  name: z.string().min(2),
  username: z.string().min(3),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "EMPLOYEE"]),
});
export async function GET() {
  try {
    await requireUser("ADMIN");
    return NextResponse.json(
      await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          username: true,
          role: true,
          active: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  } catch {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
}
export async function POST(r: Request) {
  try {
    const admin = await requireUser("ADMIN");
    const d = schema.parse(await r.json());
    const { password, ...profile } = d;
    const x = await prisma.user.create({
      data: { ...profile, passwordHash: await hash(password, 12) },
    });
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "USER_CREATE",
        entity: "User",
        entityId: x.id,
      },
    });
    return NextResponse.json({ id: x.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "تعذر إنشاء المستخدم؛ تحقق من عدم تكرار اسم المستخدم." },
      { status: 400 },
    );
  }
}
