"use client";

import { useEffect, useRef, useState } from "react";
import { discardPendingTuitionPayment, logTuitionPayment } from "@/app/portal/actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30";

type Method = "stripe" | "paynow";


export function TuitionCancellationCleanup({
  studentId,
  reference,
}: {
  studentId: number;
  reference: string;
}) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    discardPendingTuitionPayment(studentId, reference).catch(() => null);
  }, [studentId, reference]);

  return null;
}

export function TuitionPay({
  studentId,
  enabled,
}: {
  studentId: number;
  enabled: Record<Method, boolean>;
}) {
  const [amount, setAmount] = useState<number | "">("");
  const [method, setMethod] = useState<Method>(enabled.stripe ? "stripe" : "paynow");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    let reference = "";
    try {
      reference = `FEE-${studentId}-${Date.now()}`;
      await logTuitionPayment(studentId, value, method, reference);
      const res = await fetch(`/api/donate/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value, purpose: "tuition", reference }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || typeof body.url !== "string" || !body.url) {
        throw new Error(body.error ?? "Could not start payment.");
      }
      window.location.href = body.url;
    } catch (err) {
      await discardPendingTuitionPayment(studentId, reference).catch(() => null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-950">Amount (USD)</span>
        <input
          type="number"
          min={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
          placeholder="e.g. 50"
          className={inputCls}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMethod("stripe")}
          disabled={!enabled.stripe}
          className={`rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
            method === "stripe" ? "border-gold-500 bg-gold-100/60" : "border-navy-200 hover:border-gold-400"
          } ${!enabled.stripe ? "opacity-70" : ""}`}
        >
          <span className="block font-semibold text-navy-950">Card</span>
          <span className="block text-xs text-navy-700/75">
            {enabled.stripe ? "Stripe · Visa/Mastercard" : "Coming soon"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMethod("paynow")}
          disabled={!enabled.paynow}
          className={`rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
            method === "paynow" ? "border-gold-500 bg-gold-100/60" : "border-navy-200 hover:border-gold-400"
          } ${!enabled.paynow ? "opacity-70" : ""}`}
        >
          <span className="block font-semibold text-navy-950">Paynow</span>
          <span className="block text-xs text-navy-700/75">
            {enabled.paynow ? "EcoCash · InnBucks · wallets" : "Coming soon"}
          </span>
        </button>
      </div>
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>
      )}
      <button
        type="button"
        onClick={pay}
        disabled={busy || !enabled[method]}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Preparing checkout…" : enabled[method] ? "Pay tuition online" : "Online payment coming soon"}
      </button>
      <p className="text-xs text-navy-700/60">
        A pending record is added to your fees — the school office confirms it once the payment
        clears. Prefer to transfer directly? Send your proof of payment to the office.
      </p>
    </div>
  );
}
