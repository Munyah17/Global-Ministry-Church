"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sb = createBrowserSupabase();
    sb.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/portal/login");
      } else if (user.user_metadata?.must_change_password !== true) {
        router.replace("/portal");
      } else {
        setReady(true);
      }
    });
  }, [router]);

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
    if (password === "***REMOVED***") {
      setError("Please choose a new password — not the temporary one.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    const sb = createBrowserSupabase();
    const { error } = await sb.auth.updateUser({
      password,
      data: { must_change_password: false },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/portal");
    router.refresh();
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
            Set your password
          </h1>
          <p className="mt-1 text-sm text-navy-700/75">
            For security, choose your own password before continuing to the portal.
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
          <button type="submit" disabled={busy || !ready} className="btn-primary w-full">
            {busy ? "Saving…" : "Save password & continue"}
          </button>
        </div>
      </form>
    </div>
  );
}
