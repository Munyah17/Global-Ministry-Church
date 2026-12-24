"use server";

import crypto from "node:crypto";
import {
  createServerSupabase,
  createServiceSupabase,
  serviceConfigured,
  supabaseConfigured,
} from "@/lib/supabase";
import { consumeRateLimit, rateLimitKey, requestIp } from "@/lib/rate-limit";

export type ApplyResult =
  | { ok: true; reference: string }
  | { ok: false; error: string };

export type ApplicationStatus = {
  reference: string;
  status: string;
  programme: string;
  intake: string;
  decision_note: string;
  decided_at: string | null;
  submitted_at: string;
};

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const RATE_WINDOW_MS = 10 * 60 * 1000;

function tooMany(retryAfter: number) {
  const minutes = Math.max(1, Math.ceil(retryAfter / 60));
  return `Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

function makeReference() {
  return `GSOM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Public application — anyone can apply; logged-in users get linked. */
export async function submitApplication(formData: FormData): Promise<ApplyResult> {
  if (!supabaseConfigured()) {
    return { ok: false, error: "Applications aren't available yet — please contact the school office." };
  }
  const full_name = str(formData, "full_name");
  const email = str(formData, "email").toLowerCase();
  if (!full_name || !email) return { ok: false, error: "Name and email are required." };

  const ip = await requestIp();
  const retryAfter = await consumeRateLimit(
    rateLimitKey("school-application", ip, email),
    5,
    60 * 60 * 1000
  );
  if (retryAfter) return { ok: false, error: tooMany(retryAfter) };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const intake_id = Number(formData.get("intake_id")) || null;

  // Enforce intake availability server-side (schema v5). Reads fail gracefully
  // on pre-v5 databases — enforcement is simply skipped.
  if (intake_id) {
    let { data: intake } = await supabase
      .from("school_intakes")
      .select("status, closes_on, capacity")
      .eq("id", intake_id)
      .maybeSingle();
    if (!intake) {
      // Pre-v5 database without the capacity column — enforce what we can.
      const legacy = await supabase
        .from("school_intakes")
        .select("status, closes_on")
        .eq("id", intake_id)
        .maybeSingle();
      intake = legacy.data ? { ...legacy.data, capacity: null } : null;
    }
    if (intake) {
      const today = new Date().toISOString().slice(0, 10);
      if (intake.status === "closed") {
        return { ok: false, error: "That intake is closed — please apply for the next one." };
      }
      if (intake.status === "upcoming") {
        return { ok: false, error: "That intake isn't open for applications yet." };
      }
      if (intake.closes_on && intake.closes_on < today) {
        return { ok: false, error: "Applications for that intake closed — please apply for the next one." };
      }
      const capacity = typeof intake.capacity === "number" ? intake.capacity : null;
      if (capacity !== null && serviceConfigured()) {
        const sb = createServiceSupabase();
        const { count } = await sb
          .from("school_applications")
          .select("*", { count: "exact", head: true })
          .eq("intake_id", intake_id)
          .in("status", ["submitted", "reviewing", "accepted", "waitlisted"]);
        if ((count ?? 0) >= capacity) {
          return { ok: false, error: "That intake is full — please contact the school office about the next one." };
        }
      }
    }
  }

  const reference = makeReference();
  const { error } = await supabase.from("school_applications").insert({
    reference,
    full_name,
    email,
    phone: str(formData, "phone"),
    church: str(formData, "church"),
    programme_id: Number(formData.get("programme_id")) || null,
    intake_id,
    statement: str(formData, "statement"),
    applicant_id: user?.id ?? null,
  });

  if (error) return { ok: false, error: "Couldn't submit your application. Please try again." };
  return { ok: true, reference };
}

/**
 * Public status lookup — requires the application reference + the email used
 * to apply, so only the applicant (or someone they shared the reference with)
 * can read it.
 */
export async function lookupApplication(
  formData: FormData
): Promise<{ ok: true; result: ApplicationStatus } | { ok: false; error: string }> {
  const email = str(formData, "email").toLowerCase();
  const reference = str(formData, "reference").toUpperCase();
  if (!email || !reference) return { ok: false, error: "Enter your email and application reference." };
  if (!serviceConfigured()) {
    return { ok: false, error: "Status lookup isn't configured yet — please contact the school office." };
  }

  const ip = await requestIp();
  const retryAfter = await consumeRateLimit(
    rateLimitKey("school-status", ip, email),
    8,
    RATE_WINDOW_MS
  );
  if (retryAfter) return { ok: false, error: tooMany(retryAfter) };

  const sb = createServiceSupabase();
  const { data: app } = await sb
    .from("school_applications")
    .select("reference, status, decision_note, decided_at, created_at, programme_id, intake_id")
    .eq("reference", reference)
    .ilike("email", email)
    .maybeSingle();

  if (!app) return { ok: false, error: "No application found for that email and reference." };

  const [prog, intake] = await Promise.all([
    app.programme_id
      ? sb.from("school_programmes").select("title").eq("id", app.programme_id).maybeSingle()
      : Promise.resolve({ data: null }),
    app.intake_id
      ? sb.from("school_intakes").select("label").eq("id", app.intake_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ok: true,
    result: {
      reference: app.reference,
      status: app.status,
      programme: prog.data?.title ?? "",
      intake: intake.data?.label ?? "",
      decision_note: app.decision_note ?? "",
      decided_at: app.decided_at,
      submitted_at: app.created_at,
    },
  };
}
