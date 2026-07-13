import { redirect } from "next/navigation";
import { session } from "@/lib/auth";
export async function requireAdminPage() {
  const u = await session();
  if (!u) redirect("/login");
  if (u.role !== "ADMIN") redirect("/unauthorized");
  return u;
}
