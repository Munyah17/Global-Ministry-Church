"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowserSupabase, supabaseConfigured } from "@/lib/supabase-browser";

type Status = "checking" | "signed-in" | "guest" | "failed";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/portal";
  return value;
}

export function RedirectSuccessClient() {
  const router = useRouter();
  const configured = supabaseConfigured();
  const [status, setStatus] = useState<Status>(() => (configured ? "checking" : "failed"));
  const [next, setNext] = useState("/portal");
  const [message, setMessage] = useState(() =>
    configured ? "" : "The member portal is not configured on this site yet."
  );

  useEffect(() => {
    if (!configured) return;

    let active = false;
    let timer: number | undefined;

    async function finishRedirect() {
      const supabase = createBrowserSupabase();
      const url = new URL(window.location.href);
      const destination = safeNext(url.searchParams.get("next"));

      const hashParams = new URLSearchParams(url.hash.substring(1));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const code = url.searchParams.get("code");
      const hadAuthPayload = Boolean(accessToken || code);
      let sessionError = "";

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) sessionError = error.message;
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) sessionError = error.message;
      }

      if (accessToken || code) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.hash = "";
        cleanUrl.searchParams.delete("code");
        window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;
      setNext(destination);

      if (sessionError && !session) {
        setMessage("This sign-in link is invalid or has expired. Request a new one and try again.");
        setStatus("failed");
        return;
      }

      if (session) {
        setStatus("signed-in");
        if (hadAuthPayload) {
          timer = window.setTimeout(() => router.replace(destination), 1400);
        }
        return;
      }

      setStatus("guest");
    }

    active = true;
    finishRedirect();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [configured, router]);

  const title =
    status === "signed-in"
      ? "You’re signed in"
      : status === "failed"
        ? "Redirect incomplete"
        : "Redirect successful";

  return (
    <div className="relative flex min-h-[72vh] items-center justify-center overflow-hidden bg-navy-950 px-5 py-20 text-white">
      <div aria-hidden className="absolute left-1/2 top-1/2 h-112 w-112 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/10 blur-3xl" />
      <div aria-hidden className="absolute inset-x-8 top-8 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

      <section className="relative w-full max-w-md text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold-300/50 bg-gold-400/15 shadow-[0_0_70px_rgba(212,175,55,0.24)]">
          {status === "checking" ? (
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold-200/30 border-t-gold-300" aria-label="Checking sign-in" />
          ) : status === "failed" ? (
            <svg viewBox="0 0 24 24" className="h-9 w-9 text-gold-200" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path d="M12 8v5m0 4h.01" strokeLinecap="round" />
              <path d="M10.3 3.8 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-10 w-10 text-gold-200" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
              <path d="m5 12.5 4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>

        <h1 className="font-display mt-8 text-4xl font-bold tracking-tight text-white sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-white/72">
          {status === "checking" && "Completing your secure sign-in…"}
          {status === "signed-in" && "Your redirect completed successfully. We’re taking you to your portal now."}
          {status === "guest" && "The redirect completed successfully. Continue to the portal to sign in or open your account."}
          {status === "failed" && message}
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          {status !== "checking" && (
            <Link href={status === "failed" ? "/portal/login" : next} className="btn-primary px-7 py-3">
              {status === "failed" ? "Back to sign in" : "Continue to portal"}
            </Link>
          )}
          {status === "guest" && (
            <Link href="/" className="rounded-full border border-white/20 px-7 py-3 text-sm font-bold text-white/85 transition-colors hover:border-gold-300/60 hover:text-white">
              Return home
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
