"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PageHeader, Empty, date, money } from "@/components/ui";
type S = { id: string; name: string; monthlyFee: number };
type P = {
  id: string;
  amount: number;
  paidAt: string;
  subscriber: S;
  invoice?: { id: string; number: string };
};
export default function PaymentsPage(){return <Suspense fallback={<div className="screen-inline">جارٍ التحميل...</div>}><Payments/></Suspense>}
function Payments() {
  const query = useSearchParams(),
    [subs, setSubs] = useState<S[]>([]),
    [rows, setRows] = useState<P[]>([]),
    [msg, setMsg] = useState("");
  const load = () =>
    Promise.all([
      fetch("/api/subscribers").then((r) => r.json()),
      fetch("/api/payments").then((r) => r.json()),
    ]).then(([s, p]) => {
      setSubs(s);
      setRows(p);
    });
  useEffect(() => {
    load();
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch("/api/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...data, renew: true }),
    });
    const b = await r.json();
    setMsg(r.ok ? "تم تسجيل الدفعة وإنشاء الفاتورة وتجديد الاشتراك" : b.error);
    if (r.ok) load();
  }
  return (
    <>
      <PageHeader title="الدفعات" description="تسجيل التحصيلات وتجديد الخدمة" />
      <div className="page-body split">
        <form className="form-panel compact" onSubmit={submit}>
          <h2>دفعة جديدة</h2>
          <label>
            المشترك
            <select
              name="subscriberId"
              defaultValue={query.get("subscriber") || ""}
              required
            >
              <option value="">اختر المشترك</option>
              {subs.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            المبلغ
            <input
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
            />
          </label>
          <label>
            طريقة الدفع
            <select name="method">
              <option value="CASH">نقدًا</option>
              <option value="BANK_TRANSFER">تحويل بنكي</option>
              <option value="OTHER">أخرى</option>
            </select>
          </label>
          {msg && <div className="alert">{msg}</div>}
          <button className="primary">تسجيل الدفعة</button>
        </form>
        <section className="data-panel">
          <h2>سجل الدفعات</h2>
          {rows.length === 0 ? (
            <Empty />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>المشترك</th>
                  <th>التاريخ</th>
                  <th>المبلغ</th>
                  <th>الفاتورة</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>{x.subscriber.name}</td>
                    <td>{date(x.paidAt)}</td>
                    <td>{money(x.amount)}</td>
                    <td>
                      {x.invoice ? (
                        <Link href={`/invoices/${x.invoice.id}`}>
                          {x.invoice.number}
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
