"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, Empty, date, statusLabel } from "@/components/ui";
type D = {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  subscriber: { name: string };
  requestedBy: { name: string };
};
export default function RequestsPage(){return <Suspense fallback={<div className="screen-inline">جارٍ التحميل...</div>}><Requests/></Suspense>}
function Requests() {
  const p = useSearchParams(),
    [rows, setRows] = useState<D[]>([]),
    [msg, setMsg] = useState("");
  const load = () =>
    fetch("/api/delete-requests")
      .then((r) => r.json())
      .then(setRows);
  useEffect(() => {
    load();
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch("/api/delete-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    setMsg(r.ok ? "تم إرسال الطلب للمراجعة" : "تعذر إرسال الطلب");
    if (r.ok) load();
  }
  async function review(id: string, status: string) {
    await fetch(`/api/delete-requests/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }
  return (
    <>
      <PageHeader title="طلبات الحذف" />
      <div className="page-body split">
        {p.get("subscriber") && (
          <form className="form-panel compact" onSubmit={submit}>
            <h2>طلب حذف جديد</h2>
            <input
              type="hidden"
              name="subscriberId"
              value={p.get("subscriber")!}
            />
            <label>
              سبب الطلب
              <textarea name="reason" required minLength={3} />
            </label>
            {msg && <div className="alert">{msg}</div>}
            <button className="danger-button">إرسال للمراجعة</button>
          </form>
        )}
        <section className="data-panel">
          {rows.length === 0 ? (
            <Empty />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>المشترك</th>
                  <th>الطالب</th>
                  <th>السبب</th>
                  <th>التاريخ</th>
                  <th>الحالة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>{x.subscriber.name}</td>
                    <td>{x.requestedBy.name}</td>
                    <td>{x.reason}</td>
                    <td>{date(x.createdAt)}</td>
                    <td>{statusLabel[x.status]}</td>
                    <td>
                      {x.status === "PENDING" && (
                        <>
                          <button onClick={() => review(x.id, "APPROVED")}>
                            قبول
                          </button>
                          <button onClick={() => review(x.id, "REJECTED")}>
                            رفض
                          </button>
                        </>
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
