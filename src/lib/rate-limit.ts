import crypto from "node:crypto";
import { headers } from "next/headers";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

type AttemptBucket = { count: number; resetAt: number };

const MAX_ATTEMPT_KEYS = 5000;
const memoryAttempts = new Map<string, AttemptBucket>();
let persistentRetryAt = 0;

function persistentAvailable() {
  return Date.now() >= persistentRetryAt;
}

function pausePersistentRateLimit() {
  persistentRetryAt = Date.now() + 60_000;
}

export function rateLimitKey(...parts: string[]) {
  return crypto.createHash("sha256").update(parts.join(":")).digest("hex");
}

export async function requestIp() {
  const h = await headers();
  const vercelIp = h.get("x-vercel-forwarded-for")?.split(",").pop()?.trim();
  if (vercelIp) return vercelIp;
  const realIp = h.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

function consumeMemoryRateLimit(key: string, maxAttempts: number, windowMs: number) {
  const now = Date.now();
  for (const [attemptKey, bucket] of memoryAttempts) {
    if (bucket.resetAt <= now) memoryAttempts.delete(attemptKey);
  }
  if (memoryAttempts.size >= MAX_ATTEMPT_KEYS) {
    const oldest = memoryAttempts.keys().next().value;
    if (oldest) memoryAttempts.delete(oldest);
  }

  const bucket = memoryAttempts.get(key);
  if (!bucket) {
    memoryAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  if (bucket.count >= maxAttempts) {
    return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  }
  bucket.count += 1;
  return 0;
}

export async function consumeRateLimit(key: string, maxAttempts: number, windowMs: number) {
  if (serviceConfigured() && persistentAvailable()) {
    try {
      const { data, error } = await createServiceSupabase().rpc("consume_rate_limit", {
        p_key: key,
        p_max_attempts: maxAttempts,
        p_window: `${Math.ceil(windowMs / 1000)} seconds`,
      });
      const retryAfter = Number(data);
      if (!error && Number.isFinite(retryAfter)) return retryAfter;
      if (error) {
        console.error("Persistent rate limit unavailable:", error.message);
        pausePersistentRateLimit();
      }
    } catch (error) {
      console.error("Persistent rate limit unavailable:", error);
      pausePersistentRateLimit();
    }
  }
  return consumeMemoryRateLimit(key, maxAttempts, windowMs);
}

export async function clearRateLimit(key: string) {
  memoryAttempts.delete(key);
  if (!serviceConfigured() || !persistentAvailable()) return;
  try {
    const { error } = await createServiceSupabase().rpc("clear_rate_limit", { p_key: key });
    if (error) {
      console.error("Could not clear persistent rate limit:", error.message);
      pausePersistentRateLimit();
    }
  } catch (error) {
    console.error("Could not clear persistent rate limit:", error);
    pausePersistentRateLimit();
  }
}
