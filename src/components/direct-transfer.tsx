"use client";

import { useEffect, useRef, useState } from "react";
import { submitTransferReference } from "@/app/donate/actions";
import { MobileIcon, CardIcon } from "./icons";

export const DIRECT_TRANSFER_EVENT = "gmc:direct-transfer";

export type DirectMethod = {
  id: string;
  label: string;
  steps: string[];
  details?: string;
};

export function DirectTransfer({
  methods,
  pop,
  bank,
}: {
  methods: DirectMethod[];
  pop: { whatsapp: string; email: string; note: string };
  bank?: { bank: string; accountName: string; accountNumber: string; branch: string; swift: string };
}) {
  const [selected, setSelected] = useState(methods[0]?.id ?? "");

  useEffect(() => {
    const onPick = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (methods.some((m) => m.id === id)) setSelected(id);
    };
    window.addEventListener(DIRECT_TRANSFER_EVENT, onPick);
    return () => window.removeEventListener(DIRECT_TRANSFER_EVENT, onPick);
  }, [methods]);

  const active = methods.find((m) => m.id === selected);

  return (
    <div id="direct-transfer" className="scroll-mt-24">
      <h3 className="font-display text-lg font-bold text-navy-950">
        Direct transfer — EcoCash, InnBucks &amp; bank
      </h3>
      <p className="mt-1 text-sm text-navy-700/75">
        Pick how you want to send, follow the steps, then send us your proof of payment.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {methods.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelected(m.id)}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
              selected === m.id
                ? "border-gold-500 bg-gold-100 text-navy-950"
                : "border-navy-200 text-navy-700 hover:border-gold-400"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {active && (
        <div className="card mt-4 p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
            How to give via {active.label}
          </p>
          <ol className="mt-4 space-y-2.5">
            {active.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-navy-800">
                <span className="font-display inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-950 text-xs font-bold text-gold-400">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
          {active.details && (
            <p className="mt-4 whitespace-pre-wrap rounded-xl bg-navy-50 p-4 text-sm leading-relaxed text-navy-800">
              {active.details}
            </p>
          )}

          {active.id === "bank" && bank && (
            <dl className="mt-4 grid gap-x-8 gap-y-3 rounded-xl bg-navy-50 p-4 text-sm sm:grid-cols-2">
              <Row label="Bank" value={bank.bank} />
              <Row label="Account name" value={bank.accountName} />
              <Row label="Account number" value={bank.accountNumber} />
              <Row label="Branch" value={bank.branch} />
              <Row label="SWIFT" value={bank.swift} />
            </dl>
          )}

          <div className="mt-5 rounded-xl border border-gold-500/40 bg-gold-100/50 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-700">
              Send your proof of payment
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-800">{pop.note}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
              <a
                href={pop.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-green-700 hover:underline"
              >
                <MobileIcon className="h-4 w-4" /> WhatsApp
              </a>
              <a href={`mailto:${pop.email}`} className="inline-flex items-center gap-1.5 text-navy-700 hover:underline">
                <CardIcon className="h-4 w-4" /> {pop.email}
              </a>
            </div>
            <ReferenceForm method={active.label} />
          </div>
        </div>
      )}
    </div>
  );
}

const fieldCls =
  "w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

function ReferenceForm({ method }: { method: string }) {
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("saving");
    setMessage("");
    const res = await submitTransferReference(new FormData(e.currentTarget));
    if (res.ok) {
      setState("done");
      formRef.current?.reset();
    } else {
      setState("error");
      setMessage(res.error ?? "Something went wrong.");
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="mt-4 border-t border-gold-500/30 pt-4">
      <p className="text-xs font-semibold text-navy-800">
        Already sent? Log your transaction reference so we can match your gift:
      </p>
      <input type="hidden" name="method" value={method} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <input name="donor_name" placeholder="Your name" className={fieldCls} />
        <div className="grid grid-cols-[1fr_88px] gap-2.5">
          <input name="amount" type="number" min={0.01} step="0.01" required placeholder="Amount" className={fieldCls} />
          <select name="currency" defaultValue="USD" className={fieldCls}>
            <option value="USD">USD</option>
            <option value="ZWG">ZWG</option>
          </select>
        </div>
        <input
          name="reference"
          required
          placeholder="Transaction reference *"
          className={`${fieldCls} sm:col-span-2`}
        />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="submit"
          disabled={state === "saving"}
          className="rounded-xl bg-navy-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-50"
        >
          {state === "saving" ? "Saving…" : "Submit reference"}
        </button>
        {state === "done" && (
          <p className="text-sm font-medium text-green-700">
            Received — the office will match it against your proof of payment.
          </p>
        )}
        {state === "error" && <p className="text-sm font-medium text-red-700">{message}</p>}
      </div>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-navy-100 pb-2 sm:block sm:border-0 sm:pb-0">
      <dt className="text-navy-700/75">{label}</dt>
      <dd className="font-semibold text-navy-950">{value}</dd>
    </div>
  );
}
