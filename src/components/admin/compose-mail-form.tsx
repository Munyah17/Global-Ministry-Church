"use client";

import { useRef, useState } from "react";
import { sendMailAction } from "@/app/admin/manage-actions";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

type Status = "idle" | "sending" | "sent" | "error";

export function ComposeMailForm({ smtpEnabled }: { smtpEnabled: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    const form = e.currentTarget;
    try {
      const result = await sendMailAction(new FormData(form));
      if (!result.ok) {
        setError(result.error ?? "The email could not be sent. Please try again.");
        setStatus("error");
        return;
      }
      form.reset();
      setStatus("sent");
    } catch {
      setError("The email could not be sent. Check your connection and try again.");
      setStatus("error");
    }
  }

  function clearResult() {
    if (status === "sent" || status === "error") {
      setStatus("idle");
      setError("");
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onInput={clearResult}
      id="compose"
      className="card h-fit space-y-4 p-6 scroll-mt-28"
    >
      <h2 className="font-display text-xl font-bold text-navy-950">Compose</h2>
      {!smtpEnabled && (
        <p className="rounded-xl border border-gold-500/50 bg-gold-100/60 px-4 py-3 text-sm text-navy-800">
          Set <code>SMTP_HOST/PORT/USER/PASS</code> to send mail from this app.
        </p>
      )}
      <input name="to" type="email" required placeholder="To" className={inputCls} />
      <input name="subject" required placeholder="Subject" className={inputCls} />
      <textarea name="body" rows={8} required placeholder="Message…" className={inputCls} />
      <button
        type="submit"
        disabled={!smtpEnabled || status === "sending"}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "sending" && (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-navy-950/25 border-t-navy-950"
            aria-hidden="true"
          />
        )}
        {status === "sending" ? "Sending…" : "Send"}
      </button>
      <div aria-live="polite">
        {status === "sent" && (
          <p className="rounded-xl bg-green-50 px-4 py-3 text-center text-sm font-semibold text-green-700">
            E-Mail Sent Successfully
          </p>
        )}
        {status === "error" && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
