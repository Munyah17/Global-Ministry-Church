"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/icons";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const passcode = new FormData(e.currentTarget).get("passcode");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      setError("Incorrect passcode. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="container-site flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={onSubmit} className="card w-full max-w-sm p-8 text-center">
        <span className="mx-auto inline-flex text-gold-600">
          <LogoMark className="h-12 w-12" />
        </span>
        <h1 className="font-display mt-4 text-2xl font-bold text-navy-950">Admin Portal</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Enter your admin passcode to manage posts.
        </p>
        <input
          name="passcode"
          type="password"
          required
          autoFocus
          placeholder="Passcode"
          className="mt-6 w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-center text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30"
        />
        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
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
