import { createServiceSupabase, serviceConfigured } from "./supabase";
import { site } from "./site";

// Ministry departments (head/deputy assignments) — managed from
// /admin/departments and stored as JSON in site_settings under
// DEPARTMENTS_SETTINGS_KEY. When no row exists yet, the built-in defaults in
// site.ts are used, so nothing is lost before the first admin save.

export type Department = {
  id: string;
  name: string;
  head: string;
  deputy: string;
  sort: number;
  published: boolean;
};

export const DEPARTMENTS_SETTINGS_KEY = "departments";
export const MAX_DEPARTMENTS = 24;

export const DEFAULT_DEPARTMENTS: Department[] = site.departments.map((d, i) => ({
  id: `d${i + 1}`,
  name: d.name,
  head: d.head,
  deputy: "deputy" in d ? String(d.deputy ?? "") : "",
  sort: i,
  published: true,
}));

export function parseDepartments(raw: string | null | undefined): Department[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as Partial<Department>[];
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((d) => d && typeof d.name === "string" && d.name.trim())
      .map((d, i) => ({
        id: String(d.id ?? `d${i}`),
        name: String(d.name),
        head: String(d.head ?? ""),
        deputy: String(d.deputy ?? ""),
        sort: Number.isFinite(Number(d.sort)) ? Number(d.sort) : i,
        published: d.published !== false,
      }))
      .sort((a, b) => a.sort - b.sort)
      .slice(0, MAX_DEPARTMENTS);
  } catch {
    return [];
  }
}

async function readRawDepartments() {
  const sb = createServiceSupabase();
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", DEPARTMENTS_SETTINGS_KEY)
    .maybeSingle();
  return parseDepartments(data?.value as string | undefined);
}

/** All departments (incl. hidden) for the admin page; seeded from the
 *  built-in defaults until the first admin save. */
export async function getAdminDepartments(): Promise<Department[]> {
  if (!serviceConfigured()) return DEFAULT_DEPARTMENTS;
  try {
    const rows = await readRawDepartments();
    return rows.length ? rows : DEFAULT_DEPARTMENTS;
  } catch {
    return DEFAULT_DEPARTMENTS;
  }
}

/** Published departments for the public site; falls back to the built-in
 *  defaults when nothing has been saved yet. */
export async function getDepartments(): Promise<Department[]> {
  if (!serviceConfigured()) return DEFAULT_DEPARTMENTS;
  try {
    const rows = (await readRawDepartments()).filter((d) => d.published);
    return rows.length ? rows : DEFAULT_DEPARTMENTS;
  } catch {
    return DEFAULT_DEPARTMENTS;
  }
}
