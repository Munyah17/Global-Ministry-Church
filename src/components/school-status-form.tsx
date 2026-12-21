"use client";

import { useState } from "react";
import { lookupApplication, type ApplicationStatus } from "@/app/school/actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  submitted: { label: "Received — awaiting review", cls: "bg-navy-100 text-navy-700" },
  reviewing: { label: "Under review", cls: "bg-gold-100 text-gold-700" },
  accepted: { label: "Accepted — congratulations!", cls: "bg-green-100 text-green-700" },
  waitlisted: { label: "Waitlisted", cls: "bg-gold-100 text-gold-700" },
  rejected: { label: "Not accepted this time", cls: "bg-red-50 text-red-700" },
};

export function SchoolStatusForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApplicationStatus | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    const res = await lookupApplication(new FormData(e.currentTarget));
    if (res.ok) setResult(res.result);
    else setError(res.error);
    setBusy(false);
  }

  const meta = result ? (STATUS_META[result.status] ?? STATUS_META.submitted) : null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <form onSubmit={onSubmit} className="card space-y-5 p-6 sm:p-8">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">
            Email used on the application
          </span>
          <input name="email" type="email" required autoComplete="email" className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">
            Application reference
          </span>
          <input
            name="reference"
            required
            placeholder="GSOM-XXXXXX"
            className={`${inputCls} uppercase`}
          />
        </label>
        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Checking…" : "Check status"}
        </button>
      </form>

      {result && meta && (
        <div className="card p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest ${meta.cls}`}>
              {meta.label}
            </span>
            <span className="font-mono text-xs text-navy-700/60">{result.reference}</span>
          </div>
          <dl className="mt-5 space-y-2 text-sm">
            {result.programme && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Programme</dt>
                <dd className="font-semibold text-navy-950">{result.programme}</dd>
              </div>
            )}
            {result.intake && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Intake</dt>
                <dd className="font-semibold text-navy-950">{result.intake}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-navy-700/70">Submitted</dt>
              <dd className="font-semibold text-navy-950">
                {new Date(result.submitted_at).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </dd>
            </div>
          </dl>
          {result.decision_note && (
            <div className="mt-5 rounded-xl bg-navy-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
                Note from the school office
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                {result.decision_note}
              </p>
            </div>
          )}
          {result.status === "accepted" && (
            <p className="mt-5 text-sm text-navy-700/85">
              Sign in to the{" "}
              <a href="/portal" className="font-semibold text-gold-700 underline underline-offset-2">
                student portal
              </a>{" "}
              to see your learning profile once the office enrols you.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
