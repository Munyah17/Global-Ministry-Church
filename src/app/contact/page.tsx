import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";
import { getSiteConfig } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  return {
    title: "Contact Us",
    description: `Get in touch with ${config.identity.name} — send us a message, plan a visit, or request prayer.`,
  };
}

export default async function ContactPage() {
  const config = await getSiteConfig();
  const copy = config.contact;
  return (
    <>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        intro={copy.intro}
      />

      <section className="container-site grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="font-display text-2xl font-bold text-navy-950">{copy.formTitle}</h2>
          <p className="mt-2 mb-6 text-sm text-navy-700/80">{copy.formIntro}</p>
          <ContactForm />
        </div>

        <aside className="space-y-5">
          <div className="card p-7">
            <h3 className="font-display text-lg font-bold text-navy-950">{copy.visitTitle}</h3>
            <ul className="mt-4 space-y-4 text-sm text-navy-800">
              <li className="flex gap-3">
                <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                {config.identity.address}
              </li>
              <li className="flex gap-3">
                <PhoneIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                <a href={`tel:${config.identity.phone.replace(/\s/g, "")}`} className="hover:text-gold-700">
                  {config.identity.phone}
                </a>
              </li>
              <li className="flex gap-3">
                <MailIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                <a href={`mailto:${config.identity.email}`} className="hover:text-gold-700">
                  {config.identity.email}
                </a>
              </li>
            </ul>
          </div>

          <div className="card p-7">
            <h3 className="font-display text-lg font-bold text-navy-950">{copy.speakTitle}</h3>
            <p className="mt-1.5 text-xs text-navy-700/75">{copy.speakIntro}</p>
            <ul className="mt-4 space-y-4 text-sm">
              {copy.enquiryContacts.map((c) => (
                <li key={c.area} className="flex items-start gap-3">
                  {site.peoplePhotos[c.name] ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={site.peoplePhotos[c.name]}
                      alt={c.name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover object-top ring-1 ring-gold-200"
                    />
                  ) : null}
                  <div>
                    <p className="font-semibold text-navy-950">{c.name}</p>
                    <p className="text-gold-700">{c.area}</p>
                    <p className="text-navy-700/70">{c.contact}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-7">
            <h3 className="font-display text-lg font-bold text-navy-950">{copy.serviceTimesTitle}</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {config.serviceTimes.map((s) => (
                <li key={s.name} className="flex items-start gap-3">
                  <ClockIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-gold-600" />
                  <div>
                    <p className="font-semibold text-navy-950">{s.name}</p>
                    <p className="text-navy-700/75">{s.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>
    </>
  );
}
