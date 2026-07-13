"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Menu,
  Settings,
  SlidersHorizontal,
  Trash2,
  UserCog,
  Users,
  Wifi,
  X,
  LogOut,
} from "lucide-react";
const items = [
  ["/", "لوحة التحكم", LayoutDashboard],
  ["/subscribers", "المشتركون", Users],
  ["/subscriptions", "الاشتراكات", Wifi],
  ["/payments", "الدفعات", CreditCard],
  ["/invoices", "الفواتير", FileText],
  ["/reports", "التقارير", BookOpen],
  ["/delete-requests", "طلبات الحذف", Trash2],
  ["/notifications", "الإشعارات", Bell],
] as const;
const admin = [
  ["/users", "المستخدمون", UserCog],
  ["/dynamic-fields", "الحقول الديناميكية", SlidersHorizontal],
  ["/audit-log", "سجل العمليات", ClipboardList],
  ["/settings", "الإعدادات", Settings],
] as const;
type Me = { id: string; name: string; role: "ADMIN" | "EMPLOYEE" };
export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => {
        if (!x) {
          router.replace(`/login?next=${encodeURIComponent(path)}`);
          return;
        }
        setMe(x.user ?? x);
        setReady(true);
      });
  }, [path, router]);
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }
  if (!ready)
    return (
      <div className="screen-state">
        <span className="spinner" />
        <b>جارٍ تحميل النظام...</b>
      </div>
    );
  const nav = (list: typeof items | typeof admin) =>
    list.map(([href, label, Icon]) => (
      <Link
        key={href}
        href={href}
        onClick={() => setOpen(false)}
        className={
          path === href || (href !== "/" && path.startsWith(href)) ? "on" : ""
        }
      >
        <Icon />
        {label}
      </Link>
    ));
  return (
    <main className="app" dir="rtl">
      <aside className={open ? "side open" : "side"}>
        <div className="brand">
          <span>
            <Wifi />
          </span>
          <div>
            <b>وصلة</b>
            <small>إدارة الاشتراكات</small>
          </div>
          <button className="close icon-btn" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>
        <nav>
          {nav(items)}
          {me?.role === "ADMIN" && (
            <>
              <small className="nav-title">الإدارة</small>
              {nav(admin)}
            </>
          )}
        </nav>
        <div className="side-foot">
          <div className="profile">
            <span>{me?.name?.slice(0, 2)}</span>
            <div>
              <b>{me?.name}</b>
              <small>{me?.role === "ADMIN" ? "مدير النظام" : "موظف"}</small>
            </div>
            <button
              className="icon-btn logout"
              title="تسجيل الخروج"
              onClick={logout}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </aside>
      {open && <button className="scrim" onClick={() => setOpen(false)} />}
      <section className="content">
        <header>
          <button className="hamb icon-btn" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="header-title">
            نظام وصلة <span>· إدارة الخدمة اليومية</span>
          </div>
          <Link href="/notifications" className="icon-btn">
            <Bell />
          </Link>
        </header>
        {children}
      </section>
    </main>
  );
}
