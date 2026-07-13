import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader, date, money, statusLabel } from "@/components/ui";
export default async function Subscriber({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const x = await prisma.subscriber.findFirst({
    where: { id, deletedAt: null },
    include: {
      payments: {
        orderBy: { paidAt: "desc" },
        take: 10,
        include: { invoice: true },
      },
    },
  });
  if (!x) notFound();
  return (
    <>
      <PageHeader
        title={x.name}
        description={`${x.phone} · ${x.plan}`}
        action={{ href: `/subscribers/${id}/edit`, label: "تعديل البيانات" }}
      />
      <div className="page-body detail-grid">
        <section className="data-panel detail-list">
          <h2>بيانات المشترك</h2>
          <dl>
            <div>
              <dt>الحالة</dt>
              <dd>{statusLabel[x.status]}</dd>
            </div>
            <div>
              <dt>العنوان</dt>
              <dd>{x.address || "غير مسجل"}</dd>
            </div>
            <div>
              <dt>الرسوم الشهرية</dt>
              <dd>{money(Number(x.monthlyFee))}</dd>
            </div>
            <div>
              <dt>بداية الاشتراك</dt>
              <dd>{date(x.startDate)}</dd>
            </div>
            <div>
              <dt>انتهاء الاشتراك</dt>
              <dd>{date(x.expiryDate)}</dd>
            </div>
          </dl>
          <div className="form-actions">
            <Link className="primary" href={`/payments?subscriber=${x.id}`} 
            style={{ color : "white"}}>
              تسجيل دفعة وتجديد
            </Link>
            <Link
              className="danger-button"
              href={`/delete-requests?subscriber=${x.id}`}
            >
              طلب حذف
            </Link>
          </div>
        </section>
        <section className="data-panel">
          <h2>آخر الدفعات</h2>
          {x.payments.length === 0 ? (
            <p className="muted">لا توجد دفعات مسجلة.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>المبلغ</th>
                  <th>الفاتورة</th>
                </tr>
              </thead>
              <tbody>
                {x.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{date(p.paidAt)}</td>
                    <td>{money(Number(p.amount))}</td>
                    <td>
                      {p.invoice ? (
                        <Link href={`/invoices/${p.invoice.id}`}>
                          {p.invoice.number}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
