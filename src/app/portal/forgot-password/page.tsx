"use client";

import Link from "next/link";
import { useState } from "react";
import { requestPortalPasswordReset } from "@/app/portal/actions";
import { supabaseConfigured } from "@/lib/supabase-browser";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!supabaseConfigured()) {
    return null;
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const result = await requestPortalPasswordReset(new FormData(e.currentTarget));
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice("If an account exists for that email, a password reset link is on its way.");
    e.currentTarget.reset();
  }

  return (
    <div className="container-site flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={submit} className="card w-full max-w-sm p-8">
        <h1 className="font-display text-center text-2xl font-bold text-navy-950">Reset password</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-navy-700/75">
          Enter your account email and we&apos;ll send a reset link if the account exists.
        </p>
        <div className="mt-6 space-y-4">
          <input name="email" type="email" required placeholder="Email address" autoComplete="email" className={inputCls} />
          {error && <p className="text-sm font-medium text-red-700">{error}</p>}
          {notice && <p className="text-sm font-medium text-green-700">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Sending…" : "Send reset link"}
          </button>
          <Link href="/portal/login" className="block text-center text-sm font-semibold text-navy-600 hover:text-gold-700">
            Back to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
