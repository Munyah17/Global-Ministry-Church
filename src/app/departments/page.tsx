import type { Metadata } from "next";
import { MailIcon, PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { getDepartments } from "@/lib/departments";
import { peoplePhotoSrc } from "@/lib/people-photos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Leadership & Departments",
  description: `Meet the leadership and department teams of ${site.name} — the people serving every part of the ministry.`,
};

function Portrait({
  name,
  photo,
  size = "size-40",
}: {
  name: string;
  photo?: string | null;
  size?: string;
}) {
  const src = photo ?? peoplePhotoSrc(name);
  if (!src) {
    return (
      <span
        className={`inline-flex ${size} items-center justify-center rounded-full bg-navy-950 font-display text-2xl font-bold text-gold-400`}
      >
        {name
          .split(" ")
          .filter((w) => w[0] === w[0]?.toUpperCase())
          .map((w) => w[0])
          .slice(0, 2)
          .join("")}
      </span>
    );
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={name}
      className={`${size} rounded-full object-cover object-top ring-2 ring-gold-200`}
    />
  );
}

function PersonRow({ name }: { name: string }) {
  const photo = site.peoplePhotos[name] ?? peoplePhotoSrc(name);
  return (
    <div className="flex items-center gap-3">
      {photo ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={photo}
          alt={name}
          className="size-14 shrink-0 rounded-full object-cover object-top ring-2 ring-gold-200"
        />
      ) : (
        <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-700">
          {name
            .split(" ")
            .filter((w) => w[0] === w[0]?.toUpperCase())
            .map((w) => w[0])
            .slice(0, 2)
            .join("")}
        </span>
      )}
      <span className="text-navy-800">{name}</span>
    </div>
  );
}

export default async function DepartmentsPage() {
  const departments = await getDepartments();
  return (
    <>
      <PageHeader
        eyebrow="Leadership & departments"
        title="The people who serve the vision."
        intro="Under the visionary, Apostle Karene Chingwanangwana, our leadership and department teams carry out the ministry's Kingdom assignments — every department a place to serve and grow."
      />

      {/* Ministry leadership */}
      <section className="container-site py-16 sm:py-20">
        <h2 className="font-display text-center text-2xl font-bold text-navy-950 sm:text-3xl">
          Ministry leadership
        </h2>
        <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2 lg:w-[calc(75vw_+_3rem)] lg:max-w-none lg:grid-cols-3">
          {site.leadership.map((l) => (
            <div key={l.name} className="card p-7 text-center sm:p-8">
              <div className="flex justify-center">
                <Portrait name={l.name} photo={"photo" in l ? l.photo : null} />
              </div>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-gold-600 sm:text-sm">
                {l.role}
              </p>
              <p className="font-display mt-2 text-xl font-bold text-navy-950 sm:text-2xl">{l.name}</p>
              {l.contact && (
                <p className="mt-2 flex items-center justify-center gap-1.5 text-sm font-medium text-navy-700/75">
                  {l.contact.includes("@") ? (
                    <MailIcon className="h-4 w-4 text-gold-600" />
                  ) : (
                    <PhoneIcon className="h-4 w-4 text-gold-600" />
                  )}
                  {l.contact}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Departments */}
      <section className="bg-gold-100/60">
        <div className="container-site py-16 sm:py-20">
          <h2 className="font-display text-center text-2xl font-bold text-navy-950 sm:text-3xl">
            Departments
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-navy-700/80">
            Each department is led by a head, supported by deputies — together keeping every part
            of the ministry covered.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <div key={d.name} className="card p-6 sm:p-7">
                <h3 className="font-display text-lg font-bold text-navy-950">{d.name}</h3>
                <dl className="mt-4 space-y-4 text-base">
                  {(
                    [
                      ["Head", d.head, "text-gold-600"],
                      ["Deputy", d.deputy || null, "text-navy-500"],
                    ] as const
                  )
                    .filter(([, names]) => names)
                    .map(([label, names, labelClass]) => (
                      <div key={label} className="flex items-start gap-2">
                        <dt
                          className={`w-16 shrink-0 pt-2 text-[0.7rem] font-bold uppercase tracking-widest ${labelClass}`}
                        >
                          {label}
                        </dt>
                        <dd className="space-y-3 text-navy-800">
                          {names!.split(" & ").map((n) => (
                            <PersonRow key={n.trim()} name={n.trim()} />
                          ))}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
