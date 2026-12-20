"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginAdmin } from "@/app/admin/feedback/actions";

const initialState = {
  authenticated: false,
  configured: true,
  error: null as string | null,
};

export function AdminLoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(loginAdmin, {
    ...initialState,
    configured,
  });

  useEffect(() => {
    if (!state.authenticated) return;
    router.replace("/admin");
    router.refresh();
  }, [router, state.authenticated]);

  const message =
    state.error === "login_rate_limited"
      ? "Too many sign-in attempts. Wait a little before trying again."
      : state.error === "invalid_origin"
        ? "This sign-in request could not be verified. Reload and try again."
        : state.error === "admin_not_configured" || !state.configured
          ? "Administrator access is not configured on the server."
          : state.error
            ? "The password was not accepted."
            : "";

  return (
    <section className="admin-login">
      <section className="admin-login__card" aria-labelledby="admin-login-title">
        <div className="admin-login__brand"><span>MS</span><strong>Mia&apos;s Services</strong></div>
        <p className="admin-eyebrow">Private workspace</p>
        <h1 id="admin-login-title">Administrator sign in</h1>
        <p className="admin-login__intro">Sign in to manage portfolio content and submissions.</p>
        {!state.configured ? (
          <p className="admin-alert" role="alert">{message}</p>
        ) : (
          <form action={action} className="admin-form">
            <label htmlFor="admin-password">Administrator password</label>
            <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
            {message ? <p className="admin-alert" role="alert">{message}</p> : null}
            <button className="admin-button admin-button--primary" type="submit" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
        <Link className="admin-login__back" href="/">← Back to portfolio</Link>
      </section>
    </section>
  );
}
