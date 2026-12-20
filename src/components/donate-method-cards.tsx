"use client";

import { BankIcon, CardIcon, MobileIcon } from "./icons";

export const DONATE_METHOD_EVENT = "gmc:donate-method";

const cards = [
  {
    method: "stripe",
    target: "give-online",
    icon: CardIcon,
    title: "Card",
    text: "Visa & Mastercard via secure Stripe checkout.",
  },
  {
    method: "paynow",
    target: "give-online",
    icon: MobileIcon,
    title: "Paynow",
    text: "EcoCash, InnBucks, ZimSwitch & bank cards via Paynow.",
  },
  {
    method: null,
    target: "bank-details",
    icon: BankIcon,
    title: "Bank Transfer",
    text: "Transfer directly from your bank account to ours.",
  },
];

export function DonateMethodCards() {
  function pick(method: string | null, target: string) {
    if (method) window.dispatchEvent(new CustomEvent(DONATE_METHOD_EVENT, { detail: method }));
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <button
          key={c.title}
          type="button"
          onClick={() => pick(c.method, c.target)}
          className="card cursor-pointer p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-gold-400/60"
        >
          <c.icon className="h-6 w-6 text-gold-600" />
          <h3 className="mt-3 text-sm font-bold text-navy-950">{c.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-navy-700/80">{c.text}</p>
        </button>
      ))}
    </div>
  );
}
