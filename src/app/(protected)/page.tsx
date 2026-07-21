"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, money } from "@/components/ui";

type Stats = { total: number; connected: number; near: number; expired: number; revenue: number; pending: number; cash: number; debts: number };

export default function Dashboard() {
  const [d, setD] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => fetch("/api/dashboard").then((r) => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setError("تعذر تحميل ملخص الأعمال"));
  useEffect(() => { load(); }, []);
  async function resetCash() {
    setMsg("");
    const r = await fetch("/api/cash-resets", { method: "POST" });
    const b = await r.json();
    setMsg(r.ok ? "تم تصفير الصندوق وحفظ سجل العملية" : b.error);
    if (r.ok) load();
  }
  return <><PageHeader title="لوحة التحكم" description="ملخص حي لحركة الاشتراكات والتحصيل" action={{href:"/subscribers/new",label:"مشترك جديد"}}/><div className="page-body">{error?<div className="alert error">{error}</div>:!d?<div className="screen-inline"><span className="spinner"/>جارٍ التحميل...</div>:<><section className="metric-row"><article><span>إجمالي المشتركين</span><b>{d.total}</b><Link href="/subscribers">عرض المشتركين</Link></article><article><span>المتصلون</span><b>{d.connected}</b><Link href="/subscribers?status=ACTIVE">عرض المتصلين</Link></article><article className="warning"><span>تنتهي اليوم</span><b>{d.near}</b><Link href="/subscribers?status=NEAR_EXPIRY">عرض القائمة</Link></article><article className="danger"><span>اشتراكات منتهية</span><b>{d.expired}</b><Link href="/subscribers?status=EXPIRED">عرض القائمة</Link></article><article><span>تحصيلات الشهر</span><b>{money(d.revenue)}</b><Link href="/payments">سجل الدفعات</Link></article></section><section className="data-panel"><h2>صندوق المدير</h2><div className="metric-row"><article><span>Current Cash In Box</span><b>{money(d.cash)}</b></article><article className="warning"><span>إجمالي الديون المستحقة</span><b>{money(d.debts)}</b></article></div>{msg&&<div className="alert">{msg}</div>}<button className="danger-button" onClick={resetCash}>Reset Cash Box</button></section><section className="welcome-panel"><div><small>إجراءات سريعة</small><h2>ابدأ من المهمة التي تريد إنجازها</h2><p>كل الأرقام المعروضة مستخرجة مباشرة من قاعدة البيانات.</p></div><div className="quick-links"><Link href="/subscribers/new">إضافة مشترك</Link><Link href="/payments">تسجيل دفعة</Link><Link href="/delete-requests">مراجعة طلبات الحذف ({d.pending})</Link><Link href="/reports">فتح التقارير</Link></div></section></>}</div></>;
}
