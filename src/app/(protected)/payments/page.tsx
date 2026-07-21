"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader, Empty, date, money } from "@/components/ui";

type S = { id: string; name: string; phone: string; plan: string; monthlyFee: number; outstandingDebt: number };
type P = {
  id: string;
  amount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  outstandingDebt: number;
  paidAt: string;
  note?: string;
  subscriber: S;
  invoice?: { id: string; number: string };
};
type Result = {
  items: P[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<div className="screen-inline">جارٍ التحميل...</div>}>
      <Payments />
    </Suspense>
  );
}

function SubscriberSelect({ subs, defaultId, onSelect }: { subs: S[]; defaultId?: string; onSelect: (s: S | null) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<S | null>(null);
  const interacted = useRef(false);
  const ref = useRef<HTMLDivElement>(null);

  const defaultSub = defaultId ? subs.find((s) => s.id === defaultId) : null;

  useEffect(() => {
    if (defaultSub && !interacted.current) {
      setSelected(defaultSub);
      onSelect(defaultSub);
    }
  }, [defaultSub, onSelect]);

  const filtered = subs.filter((s) =>
    s.name.includes(query) || s.phone.includes(query)
  );

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function select(s: S) {
    interacted.current = true;
    setSelected(s);
    onSelect(s);
    setQuery("");
    setOpen(false);
  }

  return (
    <div className="sub-select" ref={ref}>
      <label>المشترك</label>
      <div className="sub-select-wrap">
        <input
          value={selected ? selected.name : query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
            onSelect(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="ابحث بالاسم أو الهاتف..."
          required
        />
        <input type="hidden" name="subscriberId" value={selected ? selected.id : ""} />
        {selected && (
          <div className="sub-selected">
            <span>{selected.name}</span>
            <small>{selected.phone} · {selected.plan} · {money(selected.monthlyFee)} · دين {money(selected.outstandingDebt || 0)}</small>
          </div>
        )}
        {open && filtered.length > 0 && (
          <div className="sub-dropdown">
            {filtered.map((x) => (
              <button type="button" key={x.id} onMouseDown={() => select(x)}>
                <div className="sub-opt-name">{x.name}</div>
                <div className="sub-opt-meta">
                  <span>{x.phone}</span>
                  <span>{x.plan}</span>
                  <bdi dir="ltr">{money(x.monthlyFee)}</bdi>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Payments() {
  const query = useSearchParams();
  const defaultSubscriberId = query.get("subscriber") || undefined;
  const [subs, setSubs] = useState<S[]>([]);
  const [selectedSub, setSelectedSub] = useState<S | null>(null);
  const [q, setQ] = useState(query.get("subscriber") || "");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<Result>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
    pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const p = new URLSearchParams({
        subscriber: q,
        page: String(page),
        pageSize: String(pageSize),
      });
      fetch(`/api/payments?${p}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setData)
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q, page, pageSize]);

  useEffect(() => {
    fetch("/api/subscribers")
      .then((r) => r.json())
      .then(setSubs)
      .catch(() => {});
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
    if (r.ok) {
      setPage(1);
      setQ("");
    }
  }

  function changeFilter(fn: () => void) {
    fn();
    setPage(1);
  }

  return (
    <>
      <PageHeader title="الدفعات" description="تسجيل التحصيلات وتجديد الخدمة" />
      <div className="page-body split">
        <form className="form-panel compact" onSubmit={submit}>
          <h2>دفعة جديدة</h2>
          <SubscriberSelect subs={subs} defaultId={defaultSubscriberId} onSelect={setSelectedSub} />
          {selectedSub && (
            <div className="alert">
              المستحق الحالي: {money((selectedSub.monthlyFee || 0) + (selectedSub.outstandingDebt || 0))}
            </div>
          )}
          <label>
            المبلغ المدفوع
            <input
              name="paidAmount"
              type="number"
              min="0.01"
              step="0.01"
              max={selectedSub ? String((selectedSub.monthlyFee || 0) + (selectedSub.outstandingDebt || 0)) : undefined}
              required
            />
          </label>
          <label>
            ملاحظة
            <textarea name="note" rows={3} maxLength={500} />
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
          <div className="toolbar">
            <label>
              بحث عن مشترك
              <input
                value={q}
                onChange={(e) => changeFilter(() => setQ(e.target.value))}
                placeholder="اسم المشترك..."
              />
            </label>
            <label>
              في الصفحة
              <select
                value={pageSize}
                onChange={(e) =>
                  changeFilter(() => setPageSize(Number(e.target.value)))
                }
              >
                <option>20</option>
                <option>50</option>
                <option>100</option>
              </select>
            </label>
          </div>
          {data.items.length === 0 && !loading ? (
            <Empty title="لا توجد دفعات مطابقة" text="جرّب تغيير البحث." />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>المشترك</th>
                  <th>التاريخ</th>
                  <th>المبلغ</th>
                  <th>المتبقي</th>
                  <th>الفاتورة</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.id}>
                    <td>{x.subscriber.name}</td>
                    <td>{date(x.paidAt)}</td>
                    <td>{money(x.paidAmount || x.amount)}</td>
                    <td>{money(x.remainingAmount || 0)}</td>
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
          {loading && (
            <div className="screen-inline">
              <span className="spinner" />
              جارٍ تحديث القائمة...
            </div>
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
        </section>
      </div>
    </>
  );
}
