"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"account" | "passcode">("account");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const body =
      mode === "account"
        ? {
            email: String(fd.get("email") ?? "").trim(),
            password: String(fd.get("password") ?? ""),
          }
        : { passcode: String(fd.get("passcode") ?? "") };

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else if (data?.code === "PASSWORD_CHANGE_REQUIRED") {
      router.push("/portal/change-password?next=/admin/login");
      router.refresh();
    } else {
      setError(data?.error ?? "Sign-in failed. Please try again.");
      setLoading(false);
    }
  }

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
          <h1 className="font-display mt-4 text-2xl font-bold text-navy-950">Admin Portal</h1>
          <p className="mt-1 text-sm text-navy-700/75">
            {mode === "account"
              ? "Sign in with your staff account."
              : "Enter the site admin passcode."}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-navy-50 p-1 text-sm font-semibold">
          {(["account", "passcode"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`rounded-full py-2 transition-colors ${
                mode === m ? "bg-white shadow-sm text-navy-950" : "text-navy-600"
              }`}
            >
              {m === "account" ? "Staff Account" : "Passcode"}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {mode === "account" ? (
            <>
              <input
                name="email"
                type="text"
                required
                autoFocus
                autoComplete="username"
                placeholder="Email or username"
                className={inputCls}
              />
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Password"
                className={inputCls}
              />
            </>
          ) : (
            <input
              name="passcode"
              type="password"
              required
              autoFocus
              placeholder="Passcode"
              className={`${inputCls} text-center`}
            />
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary mt-5 w-full">
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>
    </div>
  );
}
