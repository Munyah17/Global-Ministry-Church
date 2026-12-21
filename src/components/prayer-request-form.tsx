"use client";

import { useState } from "react";
import { submitPrayerRequest, type PrayerResult } from "@/app/healing/actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

export function PrayerRequestForm() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PrayerResult | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await submitPrayerRequest(new FormData(e.currentTarget));
    setResult(res);
    setBusy(false);
    if (res.ok) e.currentTarget.reset();
  }

  if (result?.ok) {
    return (
      <div className="card border-gold-500/40 bg-gold-100/40 p-8 text-center">
        <h3 className="font-display text-xl font-bold text-navy-950">Request received</h3>
        <p className="mt-2 text-sm leading-relaxed text-navy-700/85">
          Our intercessors and the Healing &amp; Deliverance team will pray over your request.
          “The prayer of a righteous person is powerful and effective.” — James 5:16
        </p>
        <button type="button" className="btn-outline mt-6" onClick={() => setResult(null)}>
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Your name *</span>
          <input name="name" required autoComplete="name" className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Phone / WhatsApp</span>
          <input name="phone" type="tel" autoComplete="tel" className={inputCls} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-950">Email (optional)</span>
        <input name="email" type="email" autoComplete="email" className={inputCls} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-950">Your prayer request *</span>
        <textarea
          name="request"
          required
          rows={5}
          placeholder="Share what you'd like us to pray about…"
          className={inputCls}
        />
      </label>
      <label className="flex items-start gap-2.5 text-sm text-navy-800">
        <input type="checkbox" name="private" className="mt-1 h-4 w-4 accent-gold-600" />
        Keep this private — only the pastoral team should see it (not the wider intercession list).
      </label>

      {result && !result.ok && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {result.error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Sending…" : "Send prayer request"}
      </button>
    </form>
  );
}
