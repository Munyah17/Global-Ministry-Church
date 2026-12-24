"use server";

import { consumeRateLimit, rateLimitKey, requestIp } from "@/lib/rate-limit";
import { createServerSupabase, supabaseConfigured } from "@/lib/supabase";

export type PrayerResult = { ok: boolean; error?: string };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Public prayer request — lands in the Healing & Deliverance queue (admin). */
export async function submitPrayerRequest(formData: FormData): Promise<PrayerResult> {
  if (!supabaseConfigured()) {
    return { ok: false, error: "Prayer requests aren't available online yet — please use the contact form." };
  }
  const name = str(formData, "name");
  const request = str(formData, "request");
  if (!name || !request) return { ok: false, error: "Please give your name and your request." };

  const ip = await requestIp();
  const retryAfter = await consumeRateLimit(
    rateLimitKey("prayer-request", ip),
    5,
    30 * 60 * 1000
  );
  if (retryAfter) return { ok: false, error: "Too many requests. Please try again later." };

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("prayer_requests").insert({
    name,
    email: str(formData, "email").toLowerCase(),
    phone: str(formData, "phone"),
    request,
    private: formData.get("private") === "on",
  });
  if (error) return { ok: false, error: "Couldn't send your request. Please try again." };
  return { ok: true };
}
