"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Something went wrong. Please try again.");
      }
      setStatus("sent");
      e.currentTarget.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="card border-gold-500/40 bg-gold-100/40 p-8 text-center">
        <h3 className="font-display text-xl font-bold text-navy-950">Message received!</h3>
        <p className="mt-2 text-sm text-navy-700/85">
          Thank you for reaching out — a member of our team will get back to you shortly.
        </p>
        <button type="button" className="btn-outline mt-6" onClick={() => setStatus("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required>
          <input name="name" required autoComplete="name" />
        </Field>
        <Field label="Email address" required>
          <input name="email" type="email" required autoComplete="email" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone (optional)">
          <input name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Subject" required>
          <select name="subject" required defaultValue="General enquiry">
            <option>General enquiry</option>
            <option>Plan a visit</option>
            <option>Prayer request</option>
            <option>Join a ministry</option>
            <option>Counselling / pastoral care</option>
            <option>Partnership &amp; giving</option>
          </select>
        </Field>
      </div>
      <Field label="Your message" required>
        <textarea name="message" required rows={5} />
      </Field>

      {status === "error" && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>
      )}

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactElement<React.ComponentProps<"input"> & React.ComponentProps<"select"> & React.ComponentProps<"textarea">>;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-navy-950">
        {label} {required && <span className="text-gold-600">*</span>}
      </span>
      <FieldShell>{children}</FieldShell>
    </label>
  );
}

function FieldShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="[&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:border-navy-200 [&_input]:bg-navy-50/50 [&_input]:px-4 [&_input]:py-3 [&_input]:text-sm [&_input]:outline-none [&_input]:transition [&_input]:focus:border-gold-500 [&_input]:focus:bg-white [&_input]:focus:ring-2 [&_input]:focus:ring-gold-500/30 [&_select]:w-full [&_select]:rounded-xl [&_select]:border [&_select]:border-navy-200 [&_select]:bg-navy-50/50 [&_select]:px-4 [&_select]:py-3 [&_select]:text-sm [&_select]:outline-none [&_select]:focus:border-gold-500 [&_select]:focus:bg-white [&_select]:focus:ring-2 [&_select]:focus:ring-gold-500/30 [&_textarea]:w-full [&_textarea]:rounded-xl [&_textarea]:border [&_textarea]:border-navy-200 [&_textarea]:bg-navy-50/50 [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-sm [&_textarea]:outline-none [&_textarea]:focus:border-gold-500 [&_textarea]:focus:bg-white [&_textarea]:focus:ring-2 [&_textarea]:focus:ring-gold-500/30">
      {children}
    </div>
  );
}
