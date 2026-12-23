"use client";

import { useState } from "react";
import { verifyCertificate, type VerificationResult } from "@/app/school/verify/actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

export function VerifyForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    const res = await verifyCertificate(new FormData(e.currentTarget));
    if (res.ok) setResult(res.result);
    else setError(res.error);
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <form onSubmit={onSubmit} className="card space-y-5 p-6 sm:p-8">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy-950">
            Verify code or certificate number
          </span>
          <input name="code" required placeholder="e.g. GSOM-CERT-2026-001" className={`${inputCls} uppercase`} />
        </label>
        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Verifying…" : "Verify certificate"}
        </button>
      </form>

      {result && (
        <div className="card border-green-200 bg-green-50/40 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-green-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-green-700">
              Authentic certificate
            </span>
          </div>
          <h2 className="font-display mt-4 text-xl font-bold text-navy-950">{result.title}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            {result.holder && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Awarded to</dt>
                <dd className="font-semibold text-navy-950">{result.holder}</dd>
              </div>
            )}
            {result.programme && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Programme</dt>
                <dd className="font-semibold text-navy-950">{result.programme}</dd>
              </div>
            )}
            {result.certificate_no && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Certificate no.</dt>
                <dd className="font-mono font-semibold text-navy-950">{result.certificate_no}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-navy-700/70">Awarded</dt>
              <dd className="font-semibold text-navy-950">
                {new Date(result.awarded_on).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </dd>
            </div>
            {result.note && (
              <div className="flex justify-between gap-4">
                <dt className="text-navy-700/70">Note</dt>
                <dd className="font-semibold text-navy-950">{result.note}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
