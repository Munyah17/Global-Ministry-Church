import { createClient } from "@supabase/supabase-js";
import { supabaseConfigured } from "@/lib/supabase";

// Public site content managed from the admin dashboard. Reads use the anon
// key only — RLS exposes published events/programmes/media and enabled
// payment methods; everything degrades to empty when Supabase isn't set up.

export type ChurchEvent = {
  id: number;
  title: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  description: string;
  image_url: string;
  published: boolean;
};

export type Programme = {
  id: number;
  title: string;
  day_label: string;
  time_label: string;
  description: string;
  sort_order: number;
  published: boolean;
};

export type PaymentMethod = {
  id: number;
  label: string;
  kind: "bank" | "card" | "mobile" | "other";
  details: string;
  enabled: boolean;
  sort_order: number;
};

export type Leader = {
  id: number;
  name: string;
  role: string;
  photo_url: string;
  contact: string;
  bio: string;
  sort_order: number;
  published: boolean;
};

export type Devotion = {
  id: number;
  devotion_date: string;
  title: string;
  scripture: string;
  body: string;
  prayer_points: string;
  published: boolean;
};

export type PowerHour = {
  id: number;
  title: string;
  session_date: string;
  speaker: string;
  description: string;
  poster_url: string;
  audio_url: string;
  video_url: string;
  published: boolean;
};

export type PrayerPoint = {
  id: number;
  title: string;
  points: string;
  sort_order: number;
  published: boolean;
};

export type SchoolProgramme = {
  id: number;
  title: string;
  year_label: string;
  duration_label: string;
  description: string;
  tuition_note: string;
  sort_order: number;
  published: boolean;
};

export type SchoolModule = {
  id: number;
  programme_id: number;
  title: string;
  summary: string;
  sort_order: number;
};

export type SchoolIntake = {
  id: number;
  label: string;
  opens_on: string | null;
  closes_on: string | null;
  venue: string;
  status: "upcoming" | "open" | "closed";
  notes: string;
};

export type SchoolUpdate = {
  id: number;
  kind: "announcement" | "graduation" | "intake" | "venue";
  title: string;
  body: string;
  event_date: string | null;
  published: boolean;
};

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getUpcomingEvents(limit = 6): Promise<ChurchEvent[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("events")
      .select("*")
      .eq("published", true)
      .gte("event_date", new Date().toISOString().slice(0, 10))
      .order("event_date", { ascending: true })
      .limit(limit);
    return data ?? [];
  } catch {
    return []; // table not migrated yet
  }
}

export async function getProgrammes(): Promise<Programme[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("programmes")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("payment_methods")
      .select("*")
      .eq("enabled", true)
      .order("sort_order", { ascending: true })
      .order("label", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getLeaders(): Promise<Leader[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("leaders")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getDevotions(limit = 14): Promise<Devotion[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("devotions")
      .select("*")
      .eq("published", true)
      .lte("devotion_date", new Date().toISOString().slice(0, 10))
      .order("devotion_date", { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getPowerHours(limit = 24): Promise<PowerHour[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("power_hours")
      .select("*")
      .eq("published", true)
      .order("session_date", { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getPrayerPoints(): Promise<PrayerPoint[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("prayer_points")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getSchoolProgrammes(): Promise<SchoolProgramme[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("school_programmes")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getSchoolModules(programmeIds?: number[]): Promise<SchoolModule[]> {
  if (!supabaseConfigured()) return [];
  try {
    let q = publicClient()
      .from("school_modules")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });
    if (programmeIds?.length) q = q.in("programme_id", programmeIds);
    const { data } = await q;
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getSchoolIntakes(): Promise<SchoolIntake[]> {
  if (!supabaseConfigured()) return [];
  try {
    const { data } = await publicClient()
      .from("school_intakes")
      .select("*")
      .order("opens_on", { ascending: true, nullsFirst: false });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getSchoolUpdates(kind?: SchoolUpdate["kind"], limit = 12): Promise<SchoolUpdate[]> {
  if (!supabaseConfigured()) return [];
  try {
    let q = publicClient()
      .from("school_updates")
      .select("*")
      .eq("published", true)
      .order("event_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(limit);
    if (kind) q = q.eq("kind", kind);
    const { data } = await q;
    return data ?? [];
  } catch {
    return [];
  }
}
