"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { changeOwnPassword, completePasswordChange } from "@/app/portal/actions";
import { mustChangePassword } from "@/lib/password-change";
import { createBrowserSupabase } from "@/lib/supabase-browser";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

function destination(value: string | null) {
  return value === "/admin/login" || value?.startsWith("/portal/admin-access") ? value : "/portal";
}

function ChangePasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = destination(searchParams.get("next"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [forced, setForced] = useState(false);

  useEffect(() => {
    const sb = createBrowserSupabase();
    sb.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace(next === "/admin/login" ? "/admin/login" : "/portal/login");
        return;
      }
      const required = mustChangePassword(user);
      if (!required && next === "/admin/login") {
        router.replace(next);
        return;
      }
      setForced(required);
      setReady(true);
    });
  }, [router, next]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    const confirm = String(fd.get("confirm") ?? "");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    const result = forced ? await completePasswordChange(fd) : await changeOwnPassword(fd);
    if (!result.ok) {
      setError(result.error ?? "Could not save the new password.");
      setBusy(false);
      return;
    }
    const sb = createBrowserSupabase();
    await sb.auth.refreshSession().catch(() => null);
    if (forced) {
      router.replace(next);
      router.refresh();
      return;
    }
    setNotice("Password updated.");
    setBusy(false);
    e.currentTarget.reset();
  }

  return (
    <div className="container-site flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={submit} className="card w-full max-w-sm p-8">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Talitha Cumi Global Ministries"
            className="mx-auto h-14 w-14 rounded-full object-cover"
          />
          <h1 className="font-display mt-4 text-2xl font-bold text-navy-950">
            {forced ? "Set your password" : "Change password"}
          </h1>
          <p className="mt-1 text-sm text-navy-700/75">
            {forced
              ? "For security, choose your own password before continuing. You will only be asked to do this once for this temporary password."
              : "Choose a new password for your member account."}
          </p>
        </div>
        <div className="mt-6 space-y-4">
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="New password (min 8 characters)"
            className={inputCls}
            autoComplete="new-password"
          />
          <input
            name="confirm"
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            className={inputCls}
            autoComplete="new-password"
          />
          {error && <p className="text-sm font-medium text-red-700">{error}</p>}
          {notice && <p className="text-sm font-medium text-green-700">{notice}</p>}
          <button type="submit" disabled={busy || !ready} className="btn-primary w-full">
            {busy ? "Saving…" : forced ? "Save password & continue" : "Save password"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={null}>
      <ChangePasswordForm />
    </Suspense>
  );
}
