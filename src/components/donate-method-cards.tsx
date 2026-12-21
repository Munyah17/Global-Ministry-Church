"use client";

import { BankIcon, CardIcon, MobileIcon } from "./icons";
import { DIRECT_TRANSFER_EVENT } from "./direct-transfer";

export const DONATE_METHOD_EVENT = "gmc:donate-method";

const cards = [
  {
    method: null,
    target: "give-online",
    icon: CardIcon,
    title: "Online checkout",
    text: "Secure card via Stripe, or EcoCash, InnBucks, Omari, OneMoney & USSD via Paynow.",
  },
  {
    method: null,
    target: "direct-transfer",
    direct: "ecocash",
    icon: MobileIcon,
    title: "EcoCash / InnBucks",
    text: "Send directly from your wallet — see the steps and where to send proof.",
  },
  {
    method: null,
    target: "direct-transfer",
    direct: "bank",
    icon: BankIcon,
    title: "Bank Transfer",
    text: "Transfer straight to the ministry account — details and steps below.",
  },
];

export function DonateMethodCards() {
  function pick(card: (typeof cards)[number]) {
    if (card.direct) {
      window.dispatchEvent(new CustomEvent(DIRECT_TRANSFER_EVENT, { detail: card.direct }));
    }
    document.getElementById(card.target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <button
          key={c.title}
          type="button"
          onClick={() => pick(c)}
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
