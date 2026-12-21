import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CalendarIcon, CheckIcon, MailIcon, MapPinIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/components/post-card";
import {
  getSchoolIntakes,
  getSchoolModules,
  getSchoolProgrammes,
  getSchoolUpdates,
} from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Global School of Ministry",
  description:
    "Talitha Cumi Global School of Ministry — Certificate and Diploma in Theology. Apply for intake, study online under mentorship, and grow into your calling.",
};

const STATUS_STYLE: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  upcoming: "bg-gold-100 text-gold-700",
  closed: "bg-navy-100 text-navy-600",
};

export default async function SchoolPage() {
  const [dbProgrammes, dbIntakes, graduations, announcements] = await Promise.all([
    getSchoolProgrammes(),
    getSchoolIntakes(),
    getSchoolUpdates("graduation"),
    getSchoolUpdates("announcement"),
  ]);
  const dbModules = await getSchoolModules(dbProgrammes.map((p) => p.id));

  const programmes =
    dbProgrammes.length > 0
      ? dbProgrammes.map((p) => ({
          title: p.title,
          yearLabel: p.year_label,
          duration: p.duration_label,
          description: p.description,
          tuition: p.tuition_note,
          modules: dbModules
            .filter((m) => m.programme_id === p.id)
            .map((m) => m.title),
        }))
      : site.school.defaultProgrammes.map((p) => ({ ...p, tuition: "" }));

  const openIntakes = dbIntakes.filter((i) => i.status === "open");
  const otherIntakes = dbIntakes.filter((i) => i.status !== "open");
  const applyOpen = dbIntakes.length === 0 || openIntakes.length > 0;

  return (
    <>
      <PageHeader
        eyebrow={site.school.name}
        title="Equipped for the work of ministry."
        intro="Certificates and diplomas taught online, at your own pace, under mentorship — grounding believers before they teach or lead anyone else."
      />

      {/* badges + CTAs */}
      <section className="container-site py-14 sm:py-16">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {site.school.badges.map((b) => (
            <span
              key={b}
              className="rounded-full bg-gold-100 px-4 py-1.5 text-xs font-semibold text-gold-700"
            >
              {b}
            </span>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {applyOpen ? (
            <Link href="/school/apply" className="btn-primary">
              Apply for Intake <ArrowRightIcon className="h-4 w-4" />
            </Link>
          ) : (
            <span className="btn-outline cursor-default opacity-70">Applications closed</span>
          )}
          <Link href="/school/status" className="btn-outline">
            Check application status
          </Link>
          <Link href="/portal" className="btn-outline">
            Student portal
          </Link>
        </div>
      </section>

      {/* programmes */}
      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Programmes</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
              One year at a time.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-700/85">
              Year one forms the pastor; year two deepens into the diploma. Each programme is
              assessed, and results and awards are released through the student portal.
            </p>
          </div>
          <div className="mt-12 space-y-8">
            {programmes.map((p) => (
              <div key={p.title} className="card p-8 sm:p-10">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="eyebrow">{p.yearLabel}</p>
                    <h3 className="font-display mt-2 text-2xl font-bold text-navy-950">
                      {p.title}
                    </h3>
                  </div>
                  {p.duration && (
                    <span className="rounded-full bg-navy-950 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-gold-400">
                      {p.duration}
                    </span>
                  )}
                </div>
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-navy-700/90">
                  {p.description}
                </p>
                {p.tuition && (
                  <p className="mt-3 text-sm font-semibold text-gold-700">{p.tuition}</p>
                )}
                {p.modules.length > 0 && (
                  <ol className="mt-6 grid gap-3 sm:grid-cols-2">
                    {p.modules.map((m, i) => (
                      <li key={m} className="flex items-center gap-4 rounded-xl bg-navy-50 px-5 py-3.5">
                        <span className="font-display text-lg font-bold text-gold-600">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-sm font-semibold text-navy-900">{m}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* intakes + venue */}
      <section className="container-site grid gap-10 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Intakes</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            Join the next intake.
          </h2>
          <div className="mt-6 space-y-4">
            {dbIntakes.length === 0 && (
              <div className="card p-6">
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-green-700">
                  Enrolment open
                </span>
                <p className="mt-3 font-semibold text-navy-950">September intake</p>
                <p className="mt-1 text-sm text-navy-700/80">
                  Applications are received on a rolling basis — apply now and the school office
                  will confirm your place.
                </p>
              </div>
            )}
            {[...openIntakes, ...otherIntakes].map((i) => (
              <div key={i.id} className="card p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest ${STATUS_STYLE[i.status]}`}
                  >
                    {i.status === "open" ? "Applications open" : i.status}
                  </span>
                  {i.venue && (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-navy-700/75">
                      <MapPinIcon className="h-3.5 w-3.5 text-gold-600" /> {i.venue}
                    </span>
                  )}
                </div>
                <p className="mt-3 font-semibold text-navy-950">{i.label}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-navy-700/80">
                  <CalendarIcon className="h-4 w-4 text-gold-600" />
                  {i.opens_on ? formatDate(i.opens_on) : "Dates to be announced"}
                  {i.closes_on && ` — closes ${formatDate(i.closes_on)}`}
                </p>
                {i.notes && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-700/85">
                    {i.notes}
                  </p>
                )}
                {i.status === "open" && (
                  <Link
                    href="/school/apply"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
                  >
                    Apply for this intake <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card bg-navy-950 p-8 text-white ring-0">
            <h3 className="font-display text-xl font-bold text-gold-400">How learning works</h3>
            <ul className="mt-4 space-y-3.5 text-sm">
              {[
                "Apply for an intake online — no fees to apply.",
                "Receive your application decision by reference number, email or in the student portal.",
                "Accepted students get a learning profile: modules, notes and assessments.",
                "Pay tuition online or by direct transfer, track results and awards in the portal.",
              ].map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-500/20">
                    <CheckIcon className="h-3 w-3 text-gold-400" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-8">
            <h3 className="font-display text-xl font-bold text-navy-950">
              Graduations &amp; notices
            </h3>
            {[...graduations, ...announcements].length === 0 ? (
              <p className="mt-3 text-sm text-navy-700/80">
                Graduation ceremonies and school announcements will be listed here.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {[...graduations, ...announcements].map((u) => (
                  <li key={u.id} className="border-b border-navy-100 pb-4 last:border-0 last:pb-0">
                    <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
                      {u.kind}
                      {u.event_date && ` · ${formatDate(u.event_date)}`}
                    </p>
                    <p className="mt-1 font-semibold text-navy-950">{u.title}</p>
                    {u.body && (
                      <p className="mt-1 text-sm leading-relaxed text-navy-700/85">{u.body}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-8">
            <h3 className="font-display text-xl font-bold text-navy-950">Enquiries</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {site.enquiryContacts.map((c) => (
                <li key={c.name} className="flex items-start gap-3">
                  <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                  <span>
                    <span className="font-semibold text-navy-950">{c.name}</span>
                    <span className="block text-navy-700/80">{c.area} — {c.contact}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
            >
              Contact the school office <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
