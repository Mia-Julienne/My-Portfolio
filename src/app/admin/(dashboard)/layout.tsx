import type { Metadata } from "next";
import { AdminShell } from "@/app/admin/admin-shell";
import { requireAdminPage } from "@/lib/admin-authorization";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdminPage();
  return <AdminShell>{children}</AdminShell>;
}
