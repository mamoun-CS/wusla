"use client";
import { useEffect, useState } from "react";
import { PageHeader, Empty, date } from "@/components/ui";
type N = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};
export default function Notifications() {
  const [rows, setRows] = useState<N[]>([]);
  const load = () =>
    fetch("/api/notifications")
      .then((r) => r.json())
      .then(setRows);
  useEffect(() => {
    load();
  }, []);
  async function read(id?: string) {
    await fetch(id ? `/api/notifications/${id}` : "/api/notifications", {
      method: "PATCH",
    });
    load();
  }
  return (
    <>
      <PageHeader title="الإشعارات" />
      <div className="page-body">
        <button className="secondary" onClick={() => read()}>
          تعليم الكل كمقروء
        </button>
        <section className="data-panel notifications">
          {rows.length === 0 ? (
            <Empty />
          ) : (
            rows.map((x) => (
              <article
                key={x.id}
                className={x.read ? "" : "unread"}
                onClick={() => !x.read && read(x.id)}
              >
                <div>
                  <b>{x.title}</b>
                  <p>{x.body}</p>
                </div>
                <time>{date(x.createdAt)}</time>
              </article>
            ))
          )}
        </section>
      </div>
    </>
  );
}
