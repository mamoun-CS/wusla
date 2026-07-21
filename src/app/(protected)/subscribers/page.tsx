"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, Pencil } from "lucide-react";
import { Empty, PageHeader, date, money, statusLabel } from "@/components/ui";
type Row = {
  id: string;
  name: string;
  phone: string;
  plan: string;
  monthlyFee: number;
  expiryDate: string;
  status: string;
  outstandingDebt: number;
};
type Result = {
  items: Row[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  plans: string[];
};
export default function SubscribersPage() {
  return (
    <Suspense fallback={<div className="screen-inline">جارٍ التحميل...</div>}>
      <Subscribers />
    </Suspense>
  );
}

function Subscribers() {
  const query = useSearchParams();
  const [q, setQ] = useState(""),
    [status, setStatus] = useState(query.get("status") || ""),
    [plan, setPlan] = useState(""),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10),
    [data, setData] = useState<Result>({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      pages: 1,
      plans: [],
    }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const p = new URLSearchParams({
        paged: "1",
        q,
        status,
        plan,
        page: String(page),
        pageSize: String(pageSize),
      });
      fetch(`/api/subscribers?${p}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setData)
        .catch(() => setError("تعذر تحميل المشتركين"))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, status, plan, page, pageSize]);
  function changeFilter(fn: () => void) {
    fn();
    setPage(1);
  }
  return (
    <>
      <PageHeader
        title="المشتركون"
        description="إدارة بيانات وحالة مشتركي الخدمة"
        action={{ href: "/subscribers/new", label: "إضافة مشترك" }}
      />
      <div className="page-body">
        <section className="subscriber-summary">
          <div>
            <small>نتائج السجل</small>
            <b>{data.total}</b>
            <span>مشترك مطابق للفلاتر الحالية</span>
          </div>
          <div className="status-legend">
            <i className="active" />
            نشط
            <i className="warning" />
            قريب الانتهاء
            <i className="danger" />
            منتهي
          </div>
        </section>
        <div className="toolbar subscriber-tools">
          <label>
            بحث
            <input
              value={q}
              onChange={(e) => changeFilter(() => setQ(e.target.value))}
              placeholder="الاسم أو الهاتف أو الباقة..."
            />
          </label>
          <label>
            الحالة
            <select
              value={status}
              onChange={(e) => changeFilter(() => setStatus(e.target.value))}
            >
              <option value="">كل الحالات</option>
              <option value="ACTIVE">نشط</option>
              <option value="NEAR_EXPIRY">قريب الانتهاء</option>
              <option value="EXPIRED">منتهي</option>
              <option value="SUSPENDED">موقوف</option>
            </select>
          </label>
          <label>
            الباقة
            <select
              value={plan}
              onChange={(e) => changeFilter(() => setPlan(e.target.value))}
            >
              <option value="">كل الباقات</option>
              {data.plans.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            في الصفحة
            <select
              value={pageSize}
              onChange={(e) =>
                changeFilter(() => setPageSize(Number(e.target.value)))
              }
            >
              <option>10</option>
              <option>20</option>
              <option>50</option>
            </select>
          </label>
        </div>
        {error && <div className="alert error">{error}</div>}
        <div className="data-panel subscribers-panel">
          <div className="subscriber-table">
            <table>
              <thead>
                <tr>
                  <th>المشترك</th>
                  <th>الهاتف</th>
                  <th>الباقة</th>
                  <th>الرسوم</th>
                  <th>الانتهاء</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.id} className={tone(x.status)}>
                    <td>
                      <Link
                        className="subscriber-name"
                        href={`/subscribers/${x.id}`}
                      >
                        {x.name}
                      </Link>
                    </td>
                    <td>{x.phone}</td>
                    <td>{x.plan}</td>
                    <td>
                      <bdi dir="ltr">{money(x.monthlyFee)}</bdi>
                    </td>
                    <td>{date(x.expiryDate)}</td>
                    <td>
                      <span className={`status ${tone(x.status)}`}>
                        {statusLabel[x.status] || x.status}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link href={`/subscribers/${x.id}`}>
                          <Eye />
                          عرض
                        </Link>
                        <Link href={`/subscribers/${x.id}/edit`}>
                          <Pencil />
                          تعديل
                        </Link>
                        {canRemind(x.status) && (
                          <a href={whatsappUrl(x)} target="_blank" rel="noreferrer">
                            إرسال واتساب
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="subscriber-cards">
            {data.items.map((x) => (
              <article key={x.id} className={tone(x.status)}>
                <div className="card-title">
                  <div>
                    <Link href={`/subscribers/${x.id}`}>{x.name}</Link>
                    <span>{x.phone}</span>
                  </div>
                  <span className={`status ${tone(x.status)}`}>
                    {statusLabel[x.status]}
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>الباقة</dt>
                    <dd>{x.plan}</dd>
                  </div>
                  <div>
                    <dt>الرسوم</dt>
                    <dd>
                      <bdi dir="ltr">{money(x.monthlyFee)}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>الانتهاء</dt>
                    <dd>{date(x.expiryDate)}</dd>
                  </div>
                </dl>
                <div className="card-actions">
                  <Link href={`/subscribers/${x.id}`}>
                    <Eye />
                    عرض التفاصيل
                  </Link>
                  <Link href={`/subscribers/${x.id}/edit`}>
                    <Pencil />
                    تعديل
                  </Link>
                  {canRemind(x.status) && (
                    <a href={whatsappUrl(x)} target="_blank" rel="noreferrer">
                      Send WhatsApp Reminder
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
          {loading ? (
            <div className="screen-inline">
              <span className="spinner" />
              جارٍ تحديث القائمة...
            </div>
          ) : (
            data.items.length === 0 && (
              <Empty
                title="لا توجد نتائج مطابقة"
                text="جرّب تغيير البحث أو إزالة أحد المرشحات."
              />
            )
          )}
          <footer className="pagination">
            <span>
              عرض {(data.page - 1) * data.pageSize + Math.min(1, data.total)}–
              {Math.min(data.page * data.pageSize, data.total)} من {data.total}
            </span>
            <div>
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronRight />
                السابق
              </button>
              <b>
                صفحة {data.page} من {data.pages}
              </b>
              <button
                disabled={page >= data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                التالي
                <ChevronLeft />
              </button>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
function tone(s: string) {
  return s === "EXPIRED"
    ? "danger"
    : s === "NEAR_EXPIRY"
      ? "warning"
      : "active";
}
function canRemind(status: string) {
  return status === "NEAR_EXPIRY" || status === "EXPIRED";
}
function whatsappUrl(x: Row) {
  const phone = x.phone.replace(/[^\d]/g, "");
  const currentDue = x.monthlyFee + x.outstandingDebt;
  const message = `Hello Mr./Ms. ${x.name},

We would like to inform you that your internet subscription is currently ${statusLabel[x.status] || x.status}.

Your outstanding balance is:
${money(currentDue)}

Please complete the payment within the next 24 hours.

Thank you.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
