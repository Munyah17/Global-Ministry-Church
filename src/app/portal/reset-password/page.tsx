"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { completePasswordReset } from "@/app/portal/actions";
import { createBrowserSupabase, supabaseConfigured } from "@/lib/supabase-browser";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

export default function ResetPasswordPage() {
  const configured = supabaseConfigured();
  const [ready, setReady] = useState(() => !configured);
  const [valid, setValid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let active = true;

    async function prepareSession() {
      const supabase = createBrowserSupabase();
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const code = new URLSearchParams(window.location.search).get("code");
      let sessionError = false;

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) console.error("Recovery session setup failed:", error.message);
        sessionError = Boolean(error);
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) console.error("Recovery code exchange failed:", error.message);
        sessionError = Boolean(error);
      }

      if (accessToken || code) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.hash = "";
        cleanUrl.searchParams.delete("code");
        window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      setValid(Boolean(session) && !sessionError);
      setReady(true);
    }

    prepareSession();
    return () => {
      active = false;
    };
  }, [configured]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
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
    const result = await completePasswordReset(fd);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Could not save the new password.");
      return;
    }
    setDone(true);
  }

  return (
    <div className="container-site flex min-h-[60vh] items-center justify-center py-16">
      <div className="card w-full max-w-sm p-8">
        <h1 className="font-display text-center text-2xl font-bold text-navy-950">Choose a new password</h1>
        {!ready ? (
          <p className="mt-5 text-center text-sm text-navy-700/75">Checking reset link…</p>
        ) : done ? (
          <div className="mt-5 text-center">
            <p className="text-sm font-medium text-green-700">Password updated.</p>
            <Link href="/portal/login" className="btn-primary mt-5 inline-block w-full">Sign in</Link>
          </div>
        ) : !valid ? (
          <div className="mt-5 text-center">
            <p className="text-sm leading-relaxed text-red-700">
              This reset link is invalid or has expired. Request a new one.
            </p>
            <Link href="/portal/forgot-password" className="btn-primary mt-5 inline-block w-full">
              Request reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <input name="password" type="password" required minLength={8} placeholder="New password (min 8 characters)" autoComplete="new-password" className={inputCls} />
            <input name="confirm" type="password" required minLength={8} placeholder="Confirm new password" autoComplete="new-password" className={inputCls} />
            {error && <p className="text-sm font-medium text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
