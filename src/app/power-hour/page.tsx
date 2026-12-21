import type { Metadata } from "next";
import Link from "next/link";
import { CalendarIcon, ClockIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/components/post-card";
import { getPowerHours } from "@/lib/content";

export const metadata: Metadata = {
  title: "Power Hour",
  description:
    "Power Hour — an hour of preaching and teaching every Monday, 8:00–9:00 PM. Listen back to past sessions.",
};

export default async function PowerHourPage() {
  const sessions = await getPowerHours();
  const [latest, ...rest] = sessions;

  return (
    <>
      <PageHeader
        eyebrow="Power Hour"
        title="One hour in the Word, every Monday."
        intro="Preaching and teaching every Monday from 8:00 to 9:00 PM. Miss a session? Listen back below — posters and audio now, video coming soon."
      />

      <section className="container-site py-14 sm:py-20">
        <div className="card flex flex-wrap items-center justify-between gap-4 bg-navy-950 p-7 text-white ring-0">
          <div className="flex items-start gap-3">
            <ClockIcon className="mt-1 h-5 w-5 shrink-0 text-gold-400" />
            <div>
              <p className="font-display text-lg font-bold">Mondays · 8:00–9:00 PM</p>
              <p className="text-sm text-white/70">
                Join the live Power Hour — details are shared in our weekly notices.
              </p>
            </div>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">
            Get joining details
          </Link>
        </div>

        {sessions.length === 0 ? (
          <div className="card mt-10 p-10 text-center">
            <p className="font-display text-xl font-bold text-navy-950">Sessions coming soon</p>
            <p className="mt-2 text-sm text-navy-700/80">
              Power Hour audio and posters will be posted here after each Monday session.
            </p>
          </div>
        ) : (
          <>
            {latest && (
              <article className="card mt-10 overflow-hidden">
                <div className="grid lg:grid-cols-[320px_1fr]">
                  {latest.poster_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={latest.poster_url}
                      alt={latest.title}
                      className="h-full w-full object-cover max-lg:max-h-72"
                    />
                  ) : (
                    <div className="flex min-h-48 items-center justify-center bg-navy-950 text-gold-400 max-lg:h-48">
                      <ClockIcon className="h-12 w-12" />
                    </div>
                  )}
                  <div className="p-7 sm:p-9">
                    <p className="eyebrow">Latest session · {formatDate(latest.session_date)}</p>
                    <h2 className="font-display mt-2 text-2xl font-bold text-navy-950">
                      {latest.title}
                    </h2>
                    {latest.speaker && (
                      <p className="mt-1 text-sm font-medium text-gold-700">{latest.speaker}</p>
                    )}
                    {latest.description && (
                      <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
                        {latest.description}
                      </p>
                    )}
                    {latest.audio_url && (
                      <audio controls src={latest.audio_url} className="mt-5 w-full" preload="none">
                        Your browser does not support audio playback.
                      </audio>
                    )}
                    {latest.video_url && (
                      <a
                        href={latest.video_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-700 underline underline-offset-4 hover:text-gold-600"
                      >
                        Watch the video
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )}

            <h2 className="font-display mt-12 text-2xl font-bold text-navy-950">Past sessions</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((s) => (
                <article key={s.id} className="card flex flex-col p-6">
                  {s.poster_url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={s.poster_url}
                      alt={s.title}
                      className="mb-4 h-40 w-full rounded-xl object-cover"
                    />
                  )}
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600">
                    <CalendarIcon className="h-3.5 w-3.5" /> {formatDate(s.session_date)}
                  </p>
                  <h3 className="mt-2 font-semibold text-navy-950">{s.title}</h3>
                  {s.speaker && <p className="text-xs font-medium text-gold-700">{s.speaker}</p>}
                  {s.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-navy-700/85">
                      {s.description}
                    </p>
                  )}
                  {s.audio_url && (
                    <audio controls src={s.audio_url} className="mt-4 w-full" preload="none" />
                  )}
                  {s.video_url && (
                    <a
                      href={s.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 text-sm font-semibold text-gold-700 underline underline-offset-4 hover:text-gold-600"
                    >
                      Watch video
                    </a>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
