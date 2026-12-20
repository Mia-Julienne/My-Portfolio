import type { Metadata } from "next";
import { AdminActivityManager } from "@/app/admin/activity-manager";

export const metadata: Metadata = {
  title: "Activity log",
  robots: { index: false, follow: false },
};

export default function AdminActivityPage() {
  return <AdminActivityManager />;
}
