import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AdminLoginForm } from "@/app/admin/login/login-form";
import {
  isAdminConfigured,
  getAdminSessionCookieName,
  verifyAdminSession,
} from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Administrator sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  if (verifyAdminSession(cookieStore.get(getAdminSessionCookieName())?.value)) {
    redirect("/admin");
  }
  return <AdminLoginForm configured={isAdminConfigured()} />;
}
