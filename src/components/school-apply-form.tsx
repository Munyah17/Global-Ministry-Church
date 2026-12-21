"use client";

import Link from "next/link";
import { useState } from "react";
import { submitApplication, type ApplyResult } from "@/app/school/actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

type Option = { id: number; title?: string; label?: string; yearLabel?: string };

export function SchoolApplyForm({
  programmes,
  intakes,
}: {
  programmes: Option[];
  intakes: Option[];
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApplyResult | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setResult(await submitApplication(new FormData(e.currentTarget)));
    setBusy(false);
  }

  if (result?.ok) {
    return (
      <div className="card mx-auto max-w-lg border-gold-500/40 bg-gold-100/40 p-8 text-center">
        <h2 className="font-display text-2xl font-bold text-navy-950">Application received!</h2>
        <p className="mt-3 text-sm leading-relaxed text-navy-700/90">
          Keep your application reference safe — you&apos;ll need it to check your decision.
        </p>
        <p className="font-display mt-5 rounded-xl bg-navy-950 px-6 py-4 text-2xl font-bold tracking-widest text-gold-400">
          {result.reference}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/school/status`} className="btn-primary">
            Track my application
          </Link>
          <button
            type="button"
            className="btn-outline"
            onClick={() => setResult(null)}
          >
            Submit another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-2xl space-y-5 p-6 sm:p-10">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Full name *</span>
          <input name="full_name" required autoComplete="name" className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Email *</span>
          <input name="email" type="email" required autoComplete="email" className={inputCls} />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Phone / WhatsApp</span>
          <input name="phone" type="tel" autoComplete="tel" className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Your church / assembly</span>
          <input name="church" placeholder="Where you currently fellowship" className={inputCls} />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Programme *</span>
          <select name="programme_id" required className={inputCls}>
            {programmes.length > 0 ? (
              programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {[p.yearLabel, p.title].filter(Boolean).join(" — ")}
                </option>
              ))
            ) : (
              <>
                <option value="">Certificate in Theology (Year 1)</option>
                <option value="">Diploma in Theology (Year 2)</option>
              </>
            )}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">Intake</span>
          <select name="intake_id" className={inputCls}>
            {intakes.length > 0 ? (
              intakes.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))
            ) : (
              <option value="">Next available intake</option>
            )}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-950">
          Why do you want to study with us?
        </span>
        <textarea
          name="statement"
          rows={5}
          placeholder="A short note about your calling and what you hope to gain…"
          className={inputCls}
        />
      </label>

      {result && !result.ok && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {result.error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
        {busy ? "Submitting…" : "Submit application"}
      </button>
      <p className="text-xs text-navy-700/60">
        You&apos;ll get a reference number to track your application — keep it safe. Already
        applied? <Link href="/school/status" className="font-semibold text-gold-700 underline underline-offset-2">Check your status</Link>.
      </p>
    </form>
  );
}
