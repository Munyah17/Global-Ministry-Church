"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInPortal, signUpPortal } from "@/app/portal/actions";
import { supabaseConfigured } from "@/lib/supabase-browser";

export default function PortalLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  if (!supabaseConfigured()) {
    return (
      <div className="container-site flex min-h-[50vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-navy-950">Member Portal</h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
            The member portal isn&apos;t configured yet. Add your Supabase credentials to
            `.env.local` (see `.env.example`) and run `supabase/schema.sql` to enable it.
          </p>
        </div>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const fd = new FormData(e.currentTarget);
    if (mode === "signin") {
      const result = await signInPortal(fd);
      if (!result.ok) {
        setError(result.error);
        setLoading(false);
        return;
      }
    } else {
      const result = await signUpPortal(fd);
      if (!result.ok) {
        setError(result.error);
        setLoading(false);
        return;
      }
      if (result.confirmationRequired) {
        setNotice("Account created! Check your inbox to confirm your email before signing in.");
        setLoading(false);
        return;
      }
      setNotice("Account created!");
    }
    router.push("/portal");
    router.refresh();
  }

  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="container-site flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={onSubmit} className="card w-full max-w-sm p-8">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Talitha Cumi Global Ministries"
            className="mx-auto h-14 w-14 rounded-full object-cover"
          />
          <h1 className="font-display mt-4 text-2xl font-bold text-navy-950">Member Portal</h1>
          <p className="mt-1 text-sm text-navy-700/75">
            {mode === "signin" ? "Sign in to your member account." : "Create your member account."}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-navy-50 p-1 text-sm font-semibold">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full py-2 transition-colors ${
                mode === m ? "bg-white shadow-sm text-navy-950" : "text-navy-600"
              }`}
            >
              {m === "signin" ? "Sign In" : "Register"}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {mode === "signup" && (
            <input name="full_name" required placeholder="Full name" className={inputCls} />
          )}
          <input name="email" type="email" required placeholder="Email address" autoComplete="email" className={inputCls} />
          <input
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 8 : 6}
            placeholder={mode === "signup" ? "Password (min 8 characters)" : "Password"}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className={inputCls}
          />
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{error}</p>
        )}
        {notice && (
          <p className="mt-4 rounded-xl bg-gold-100 px-4 py-2.5 text-sm font-medium text-navy-800">{notice}</p>
        )}

        <button type="submit" disabled={loading} className="btn-primary mt-5 w-full">
          {loading ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
        </button>
        {mode === "signin" && (
          <Link href="/portal/forgot-password" className="mt-4 block text-center text-sm font-semibold text-navy-600 hover:text-gold-700">
            Forgot your password?
          </Link>
        )}
      </form>
    </div>
  );
}
