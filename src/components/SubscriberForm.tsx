"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function SubscriberForm({
  initial,
  id,
}: {
  initial?: Record<string, string | number>;
  id?: string;
}) {
  const router = useRouter(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await fetch(
        id ? `/api/subscribers/${id}` : "/api/subscribers",
        {
          method: id ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(f),
        },
      );
      const b = await r.json();
      if (!r.ok) throw new Error(b.error || "تعذر الحفظ");
      router.push(`/subscribers/${b.id || id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر الحفظ");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-panel" onSubmit={submit}>
      <div className="form-grid">
        <label>
          الاسم الكامل
          <input
            name="name"
            defaultValue={initial?.name}
            minLength={2}
            required
          />
        </label>
        <label>
          رقم الهاتف
          <input
            name="phone"
            defaultValue={initial?.phone}
            minLength={7}
            required
          />
        </label>
        <label>
          العنوان
          <input name="address" defaultValue={initial?.address} />
        </label>
        <label>
          الباقة
          <input name="plan" defaultValue={initial?.plan} required />
        </label>
        <label>
          الرسوم الشهرية (₪)
          <input
            name="monthlyFee"
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={initial?.monthlyFee}
            required
          />
        </label>
        <label>
          تاريخ انتهاء الاشتراك
          <input
            name="expiryDate"
            type="date"
            defaultValue={
              initial?.expiryDate
                ? String(initial.expiryDate).slice(0, 10)
                : undefined
            }
            required
          />
        </label>
        <label className="wide">
          ملاحظات
          <textarea name="notes" defaultValue={initial?.notes} />
        </label>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="form-actions">
        <button className="primary" disabled={busy}>
          {busy ? "جارٍ الحفظ..." : "حفظ البيانات"}
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => router.back()}
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}
