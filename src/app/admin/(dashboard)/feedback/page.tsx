import type { Metadata } from "next";
import { AdminFeedbackPage } from "@/app/admin/feedback/admin-feedback-page";

export const metadata: Metadata = {
  title: "Feedback Administration",
  robots: { index: false, follow: false },
};

export default function AdminFeedbackPageRoute() {
  return <AdminFeedbackPage />;
}
