import Link from "next/link";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole, roleAtLeast } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const SECTIONS = [
  {
    href: "/admin/school/programmes",
    label: "Programmes",
    desc: "Certificate, diploma and their modules",
    table: "school_programmes",
    min: "editor" as const,
  },
  {
    href: "/admin/school/intakes",
    label: "Intakes & notices",
    desc: "Intakes, venue, graduations, announcements",
    table: "school_intakes",
    min: "editor" as const,
  },
  {
    href: "/admin/school/materials",
    label: "Materials",
    desc: "Notes, books and reading for students",
    table: "school_materials",
    min: "editor" as const,
  },
  {
    href: "/admin/school/schedule",
    label: "Schedule",
    desc: "Class timetable & sessions",
    table: "school_sessions",
    min: "editor" as const,
  },
  {
    href: "/admin/school/assignments",
    label: "Assignments",
    desc: "Briefs, submissions & grading",
    table: "school_assignments",
    min: "editor" as const,
  },
  {
    href: "/admin/school/applications",
    label: "Applications",
    desc: "Intake applications & decisions",
    table: "school_applications",
    min: "admin" as const,
  },
  {
    href: "/admin/school/students",
    label: "Students",
    desc: "Enrolments, fees, results & awards",
    table: "school_students",
    min: "admin" as const,
  },
];

export default async function AdminSchoolPage() {
  const role = (await adminRole()) ?? "editor";
  const isAdmin = roleAtLeast(role, "admin");
  return (
    <AdminGuard>
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">
          Global School of Ministry
        </h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Programmes, intakes, applications, students, fees and results.
        </p>
        {!serviceConfigured() && <SupabaseNotice />}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.filter((s) => (s.min === "admin" ? isAdmin : true)).map((s) => (
            <Link key={s.href} href={s.href} className="card p-6 transition-shadow hover:shadow-md">
              <div className="flex items-baseline justify-between gap-3">
                <p className="eyebrow">{s.label}</p>
                <Stat table={s.table} />
              </div>
              <p className="mt-2 font-semibold text-navy-950">{s.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </AdminGuard>
  );
}

async function Stat({ table }: { table: string }) {
  if (!serviceConfigured()) return null;
  let n: number | null = null;
  try {
    const { count } = await createServiceSupabase()
      .from(table)
      .select("*", { count: "exact", head: true });
    n = count;
  } catch {
    n = null;
  }
  return <p className="font-display text-2xl font-bold text-gold-600">{n ?? "—"}</p>;
}
