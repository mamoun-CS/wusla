import Link from "next/link";
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {description && <span>{description}</span>}
      </div>
      {action && (
        <Link className="primary" href={action.href}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
export function Empty({
  title = "لا توجد بيانات",
  text = "ستظهر السجلات هنا عند إضافتها.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="empty-state">
      <b>{title}</b>
      <span>{text}</span>
    </div>
  );
}
export const englishNumber = (v: number | string, options?: Intl.NumberFormatOptions) =>
  Number(v).toLocaleString("en-US", options);
export const money = (v: number | string) =>
  `₪ ${englishNumber(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const date = (v: string | Date) => {
  const d = new Date(v);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear());
  return `${day}/${month}/${year}`;
};
export const statusLabel: Record<string, string> = {
  ACTIVE: "نشط",
  NEAR_EXPIRY: "قريب الانتهاء",
  EXPIRED: "منتهي",
  SUSPENDED: "موقوف",
  PENDING: "قيد الانتظار",
  APPROVED: "مقبول",
  REJECTED: "مرفوض",
};
