import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon, ClockIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { getLeaders } from "@/lib/content";
import { getDepartments } from "@/lib/departments";
import { peoplePhotoSrc } from "@/lib/people-photos";
import { site } from "@/lib/site";
import { getSiteConfig } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  return {
    title: "About Us",
    description: `Learn about ${config.identity.name} — our story, mission, vision, values and leadership.`,
  };
}

export default async function AboutPage() {
  const [dbLeaders, config, departments] = await Promise.all([getLeaders(), getSiteConfig(), getDepartments()]);
  const copy = config.about;
  const leadership =
    dbLeaders.length > 0
      ? dbLeaders.map((l) => ({
          role: l.role,
          name: l.name,
          photo: l.photo_url,
          contact: l.contact,
          bio: l.bio,
        }))
      : site.leadership.map((l) => ({
          role: l.role,
          name: l.name,
          photo: "photo" in l ? l.photo : "",
          contact: "contact" in l ? l.contact : "",
          bio: "",
        }));
  return (
    <>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        intro={copy.intro}
      />

      <section className="container-site grid gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">{copy.storyEyebrow}</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            {copy.storyTitle}
          </h2>
          <div className="mt-5 space-y-4 leading-relaxed text-navy-800/90">
            {copy.storyParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="space-y-5">
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">{copy.missionTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">{copy.missionBody}</p>
          </div>
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">{copy.visionTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">{copy.visionBody}</p>
          </div>
          <div className="card p-7 ring-1 ring-gold-500/30">
            <h3 className="font-display text-xl font-bold text-navy-950">{copy.founderTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">{copy.founderBody}</p>
          </div>
          <div className="card bg-navy-950 p-7 text-white ring-0">
            <h3 className="font-display text-xl font-bold text-gold-400">{copy.joinTitle}</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              {config.serviceTimes.map((s) => (
                <li key={s.name} className="flex items-start gap-2.5">
                  <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <span>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-white/60">{s.time}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* A welcome from the founder */}
      <section className="container-site py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[320px_1fr] lg:gap-14">
          <div>
            <div className="card overflow-hidden p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={copy.founderPhoto}
                alt={copy.founderName}
                className="aspect-[4/5] w-full object-cover object-top"
              />
              <div className="p-5">
                <p className="font-display text-lg font-bold text-navy-950">{copy.founderName}</p>
                <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-600">
                  {copy.founderRole}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-navy-700/75">
                  <PhoneIcon className="h-3.5 w-3.5 text-gold-600" /> {copy.founderContact}
                </p>
              </div>
            </div>
          </div>
          <div>
            <p className="eyebrow">{copy.welcomeEyebrow}</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
              {copy.welcomeTitle}
            </h2>
            <div className="mt-5 space-y-4 leading-relaxed text-navy-800/90">
              {copy.welcomeParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              <p className="font-display text-lg font-semibold italic text-gold-700">
                {copy.welcomeClosing}
              </p>
              <p className="pt-2">
                <span className="font-display text-lg font-semibold italic text-navy-950">
                  With love and prayers,
                </span>
                <span className="mt-1 block font-semibold text-navy-950">{copy.welcomeSignoff}</span>
                <span className="block text-sm text-navy-700/75">{copy.welcomeRole}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy-950 text-white">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow !text-gold-400">{copy.nameEyebrow}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              {copy.nameTitle}
            </h2>
            <p className="mt-4 text-white/70">{copy.nameIntro}</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {copy.nameCards.map((a) => (
              <div key={a.n} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <p className="font-display text-2xl font-bold text-gold-400">{a.n}</p>
                <h3 className="font-display mt-2 text-lg font-bold">{a.title}.</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <p className="eyebrow">{copy.valuesEyebrow}</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">{copy.valuesTitle}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.values.map((v) => (
              <div key={v.title} className="card p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold-100 text-gold-700">
                  <CheckIcon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3 font-semibold text-navy-950">{v.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-700/85">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-site grid gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">{copy.characterEyebrow}</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            {copy.characterTitle}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-navy-700/85">{copy.characterIntro}</p>
          <ul className="mt-5 space-y-3.5">
            {copy.characterBullets.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm text-navy-800">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-100">
                  <CheckIcon className="h-3 w-3 text-gold-700" />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
        <div className="card h-fit p-8">
          <p className="eyebrow">{copy.aimEyebrow}</p>
          <ul className="mt-5 space-y-3.5">
            {copy.aims.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm text-navy-800">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-950/5">
                  <CheckIcon className="h-3 w-3 text-gold-700" />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{copy.rulesEyebrow}</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
              {copy.rulesTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-700/85">{copy.rulesIntro}</p>
          </div>
          <ol className="mx-auto mt-10 max-w-3xl space-y-3">
            {copy.rules.map((r, i) => (
              <li key={r} className="card flex items-start gap-4 p-5">
                <span className="font-display inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-950 text-sm font-bold text-gold-400">
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed text-navy-800">{r}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-site py-16 sm:py-24">
        <div className="text-center">
          <p className="eyebrow">{copy.leadershipEyebrow}</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
            {copy.leadershipTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-navy-700/85">
            {copy.leadershipIntro}
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {leadership.map((l) => (
            <div key={l.role + l.name} className="card p-6 text-center">
              {(() => {
                const photo =
                  l.photo ||
                  site.peoplePhotos[l.name] ||
                  peoplePhotoSrc(l.name);
                if (photo) {
                  return (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={photo}
                      alt={l.name}
                      className="mx-auto h-24 w-24 rounded-full object-cover ring-2 ring-gold-200"
                    />
                  );
                }
                const initials = l.name
                  .split(/\s+/)
                  .filter((w) => !/^(apostle|pastor|elder|teacher|evangelist|prophetess|wog|mog|dr|rev)\.?$/i.test(w))
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                return (
                  <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-navy-950 font-display text-2xl font-bold text-gold-400 ring-2 ring-gold-200">
                    {initials || l.name.slice(0, 2).toUpperCase()}
                  </span>
                );
              })()}
              <p className="mt-4 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-600">
                {l.role}
              </p>
              <p className="font-display mt-2 text-lg font-bold text-navy-950">{l.name}</p>
              {l.bio && <p className="mt-2 text-xs leading-relaxed text-navy-700/80">{l.bio}</p>}
              {l.contact && (
                <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-navy-700/75">
                  {l.contact.includes("@") ? (
                    <MailIcon className="h-3.5 w-3.5 text-gold-600" />
                  ) : (
                    <PhoneIcon className="h-3.5 w-3.5 text-gold-600" />
                  )}
                  {l.contact}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-14">
          <h3 className="font-display text-center text-2xl font-bold text-navy-950">
            Departments
          </h3>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {departments.map((d) => (
              <div key={d.name} className="card p-5">
                <h4 className="font-semibold text-navy-950">{d.name}</h4>
                <dl className="mt-3 space-y-2.5 text-sm">
                  {([["Head", d.head, "text-gold-600"]] as const)
                    .filter(([, names]) => names)
                    .map(([label, names, labelClass]) => (
                      <div key={label} className="flex items-start gap-2">
                        <dt className={`w-14 shrink-0 pt-1.5 text-[0.65rem] font-bold uppercase tracking-widest ${labelClass}`}>
                          {label}
                        </dt>
                        <dd className="space-y-2 text-navy-800">
                          {names!.split(" & ").map((n) => {
                            const name = n.trim();
                            const photo = site.peoplePhotos[name] ?? peoplePhotoSrc(name);
                            return (
                              <div key={name} className="flex items-center gap-2.5">
                                {photo ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={photo}
                                    alt={name}
                                    className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-1 ring-gold-200"
                                  />
                                ) : null}
                                {name}
                              </div>
                            );
                          })}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-site pb-16 sm:pb-20">
        <div className="card flex flex-col items-start gap-5 bg-navy-950 p-8 text-white ring-0 sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{copy.ctaTitle}</h2>
            <p className="mt-2 text-white/75">{copy.ctaBody}</p>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">
            {copy.ctaButtonLabel}
          </Link>
        </div>
      </section>
    </>
  );
}
