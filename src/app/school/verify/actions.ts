"use server";

import { consumeRateLimit, rateLimitKey, requestIp } from "@/lib/rate-limit";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export type VerificationResult = {
  title: string;
  holder: string;
  programme: string;
  certificate_no: string;
  awarded_on: string;
};

/**
 * Public certificate verification — looks up an award by its unguessable
 * verify code. Uses the service key because awards are otherwise only
 * readable by the student themselves; only non-sensitive confirmation fields
 * are returned.
 */
export async function verifyCertificate(
  formData: FormData
): Promise<{ ok: true; result: VerificationResult } | { ok: false; error: string }> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { ok: false, error: "Enter the verify code printed on the certificate." };
  if (!serviceConfigured()) {
    return { ok: false, error: "Verification isn't configured yet — please contact the school office." };
  }

  // Codes are alphanumeric/dash — strip anything else so the postgrest
  // filter string can't be malformed.
  const safe = code.replace(/[^a-zA-Z0-9-]/g, "");
  if (!safe) return { ok: false, error: "Enter a valid verify code." };

  const ip = await requestIp();
  const retryAfter = await consumeRateLimit(
    rateLimitKey("certificate-verify", ip),
    15,
    10 * 60 * 1000
  );
  if (retryAfter) {
    const minutes = Math.max(1, Math.ceil(retryAfter / 60));
    return { ok: false, error: `Too many verification attempts. Please try again in about ${minutes} minutes.` };
  }

  const sb = createServiceSupabase();
  const { data: award, error } = await sb
    .from("school_awards")
    .select("student_id, title, awarded_on, certificate_no")
    .ilike("verify_code", safe)
    .limit(1)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Verification isn't available yet — please contact the school office." };
  }
  if (!award) {
    return { ok: false, error: "No certificate found for that code. Check the code and try again." };
  }

  const { data: student } = await sb
    .from("school_students")
    .select("user_id, programme_id")
    .eq("id", award.student_id)
    .maybeSingle();

  let holder = "";
  let programme = "";
  if (student) {
    const [prof, prog] = await Promise.all([
      sb.from("profiles").select("full_name").eq("id", student.user_id).maybeSingle(),
      student.programme_id
        ? sb.from("school_programmes").select("title").eq("id", student.programme_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    holder = prof.data?.full_name || "Student";
    programme = prog.data?.title ?? "";
  }

  return {
    ok: true,
    result: {
      title: award.title,
      holder,
      programme,
      certificate_no: award.certificate_no,
      awarded_on: award.awarded_on,
    },
  };
}
