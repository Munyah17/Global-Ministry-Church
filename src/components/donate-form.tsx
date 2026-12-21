"use client";

import { useEffect, useState } from "react";
import { DONATE_METHOD_EVENT } from "./donate-method-cards";

const PRESETS = [10, 25, 50, 100];
type Method = "stripe" | "paynow";

export function DonateForm({ enabled }: { enabled: Record<Method, boolean> }) {
  const [amount, setAmount] = useState<number | "">(25);
  const [method, setMethod] = useState<Method>(enabled.stripe ? "stripe" : "paynow");

  useEffect(() => {
    const onPick = (e: Event) => setMethod((e as CustomEvent<Method>).detail);
    window.addEventListener(DONATE_METHOD_EVENT, onPick);
    return () => window.removeEventListener(DONATE_METHOD_EVENT, onPick);
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function give() {
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Please enter a valid amount.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/donate/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not start payment.");
      window.location.href = body.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <h3 className="font-display text-xl font-bold text-navy-950">Give online</h3>
      <p className="mt-1 text-sm text-navy-700/80">Choose an amount and payment method.</p>

      <div className="mt-6 grid grid-cols-4 gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setAmount(p)}
            className={`rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
              amount === p
                ? "border-gold-500 bg-gold-100 text-navy-950"
                : "border-navy-200 text-navy-700 hover:border-gold-400"
            }`}
          >
            ${p}
          </button>
        ))}
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-navy-950">Custom amount (USD)</span>
        <input
          type="number"
          min={1}
          inputMode="decimal"
          placeholder="e.g. 75"
          value={amount}
          onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
          className="w-full rounded-xl border border-navy-200 bg-navy-50/50 px-4 py-3 text-sm outline-none focus:border-gold-500 focus:bg-white focus:ring-2 focus:ring-gold-500/30"
        />
      </label>

      <div className="mt-5">
        <span className="mb-2 block text-sm font-semibold text-navy-950">Payment method</span>
        <div className="grid grid-cols-2 gap-2">
          <MethodButton
            active={method === "stripe"}
            disabled={!enabled.stripe}
            onClick={() => setMethod("stripe")}
            title="Card Payment"
            subtitle="Stripe · Visa/Mastercard"
          />
          <MethodButton
            active={method === "paynow"}
            disabled={!enabled.paynow}
            onClick={() => setMethod("paynow")}
            title="Paynow"
            subtitle="EcoCash · InnBucks · Omari · OneMoney · USSD"
          />
        </div>
        {!enabled[method] && (
          <p className="mt-3 rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-700">
            Online {method === "stripe" ? "card" : "Paynow"} donations are coming soon — please
            use a bank transfer meanwhile.
          </p>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={give}
        disabled={loading || !enabled[method]}
        className="btn-primary mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading
          ? "Preparing secure checkout…"
          : enabled[method]
            ? `Give $${amount || "…"} securely`
            : "Online giving coming soon"}
      </button>
      <p className="mt-3 text-center text-xs text-navy-700/60">
        Payments are processed securely — we never see your card details.
      </p>
    </div>
  );
}

function MethodButton({
  active,
  disabled,
  onClick,
  title,
  subtitle,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative rounded-xl border px-4 py-3 text-left transition-colors ${
        active ? "border-gold-500 bg-gold-100/60" : "border-navy-200 hover:border-gold-400"
      } ${disabled ? "opacity-70" : ""}`}
    >
      <span className="block text-sm font-semibold text-navy-950">{title}</span>
      <span className="block text-xs text-navy-700/75">
        {disabled ? "Coming soon" : subtitle}
      </span>
    </button>
  );
}
