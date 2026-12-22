import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon, ClockIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { getLeaders } from "@/lib/content";
import { peoplePhotoSrc } from "@/lib/people-photos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn about ${site.name} — our story, mission, vision, values and leadership.`,
};

const values = [
  {
    title: "The Word First",
    body: "Scripture is our foundation — preached faithfully and lived out daily.",
  },
  {
    title: "Authentic Worship",
    body: "We worship in spirit and in truth, creating space for God's presence.",
  },
  {
    title: "Family & Community",
    body: "Nobody walks alone. We are a family that carries one another's burdens.",
  },
  {
    title: "Servant Leadership",
    body: "We lead by serving — following the example of Christ in all we do.",
  },
  {
    title: "Excellence",
    body: "We offer God our very best in ministry, stewardship and character.",
  },
  {
    title: "Mission & Outreach",
    body: "The Gospel is for everyone — we go, give and send until all have heard.",
  },
];

export default async function AboutPage() {
  const dbLeaders = await getLeaders();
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
        eyebrow="About us"
        title="Anchoring men and women in Christ."
        intro={site.subtitle}
      />

      <section className="container-site grid gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Our story</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            From a women&apos;s fellowship to a global family.
          </h2>
          <div className="mt-5 space-y-4 leading-relaxed text-navy-800/90">
            <p>
              Founded on 5 August 2018, {site.name} began as a women&apos;s ministry and has grown
              into a global ministry welcoming both men and women. Inspired by Mark 5:41 — where
              Yeshua raises a girl with the words <em>“Talitha Cumi,”</em> meaning{" "}
              <em>“Little girl, arise”</em> — the ministry calls people to rise in faith and fulfil
              their purpose in God&apos;s Kingdom.
            </p>
            <p>
              Today, it connects believers across more than 18 countries. Through platforms like
              Facebook and WhatsApp, and through the Talitha Cumi Global School of Ministry, we
              equip men and women for their divine calling. Daily scripture sharing and teachings
              empower members and their families to be Kingdom Ambassadors and walk victoriously
              in Christ.
            </p>
            <p>
              Built around intercession, our intercessors take the prayer watches in turns so that
              the hours of the day and night are covered and nobody stands alone. We are not a
              replacement for anyone&apos;s local assembly — our members are planted in their own
              churches and bring what they receive here back to those houses.
            </p>
          </div>
        </div>
        <div className="space-y-5">
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">Our mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">
              To anchor men and women in Christ and transform lives through biblical truths under
              the guidance of the Holy Spirit, as we function as a Five-Fold Ministry instituted
              by Yeshua, Jesus (Ephesians 4:11).
            </p>
          </div>
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">Our vision</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">
              A global family of Spirit-filled believers, established in the Word and impacting
              every sphere of society with the love of Jesus — raising Kingdom Ambassadors in
              every nation.
            </p>
          </div>
          <div className="card p-7 ring-1 ring-gold-500/30">
            <h3 className="font-display text-xl font-bold text-navy-950">
              Founder &amp; Visionary
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">
              Apostle Karen Chingwanangwana leads the ministry with the support of a global
              leadership and logistics team, carrying out Kingdom assignments under the guidance
              of the Holy Spirit.
            </p>
          </div>
          <div className="card bg-navy-950 p-7 text-white ring-0">
            <h3 className="font-display text-xl font-bold text-gold-400">Join us online</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              {site.serviceTimes.map((s) => (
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
                src="/leaders/apostle-karen-chingwanangwana.jpg"
                alt="Apostle Karen Chingwanangwana"
                className="aspect-[4/5] w-full object-cover object-top"
              />
              <div className="p-5">
                <p className="font-display text-lg font-bold text-navy-950">
                  Apostle Karen Chingwanangwana
                </p>
                <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-600">
                  Founder &amp; Visionary
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-navy-700/75">
                  <PhoneIcon className="h-3.5 w-3.5 text-gold-600" /> +1 (469) 358-5466
                </p>
              </div>
            </div>
          </div>
          <div>
            <p className="eyebrow">A welcome from my heart</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
              Shalom — welcome to the family.
            </h2>
            <div className="mt-5 space-y-4 leading-relaxed text-navy-800/90">
              <p>
                I am Apostle Karene, Founder and Visionary of Talitha Cumi Global Ministries. It is
                my joy and honour to welcome you to this ministry and to our online home.
              </p>
              <p>
                The name <em>Talitha Cumi</em>, drawn from Mark 5:41, carries a powerful message:
                “Little girl, I say to you, arise.” These words remind us of the life-giving power
                of Jesus Christ and His ability to restore hope, awaken purpose and bring new
                beginnings. This is the heart behind our ministry: to see lives transformed, faith
                strengthened and people arise into the purpose God has placed within them.
              </p>
              <p>
                This ministry is very close to my heart. I understand what it means to carry pain
                that others cannot see, to walk through seasons of uncertainty, loss and change, and
                to need encouragement along the journey. Through my own experiences, I have come to
                know the sustaining grace of God. His faithfulness has shaped my heart for ministry
                and strengthened my desire to see others encounter His love, healing and
                transforming power.
              </p>
              <p>
                At Talitha Cumi Global Ministries, we believe that every life matters and that
                everyone has a place in God’s Kingdom. We are committed to building faith, nurturing
                spiritual growth, encouraging prayer, developing kingdom-minded leaders and
                equipping people to serve God with purpose.
              </p>
              <p>
                Whether you are seeking a deeper relationship with Jesus Christ, longing for
                spiritual encouragement, looking for a place to grow and serve, or simply in need of
                someone to stand with you in prayer, you are welcome here. We embrace women and men
                from different backgrounds, united by our love for God and our desire to grow in His
                Word.
              </p>
              <p>
                My prayer is that through this ministry, you will discover your God-given purpose,
                become rooted in His Word, grow stronger in faith and be encouraged to arise and
                fulfil the calling upon your life.
              </p>
              <p>
                As you explore our website, I warmly invite you to connect with us, join our
                gatherings and become part of this growing family of faith. May this platform be a
                place where you find encouragement, spiritual nourishment, meaningful connections
                and opportunities to serve.
              </p>
              <p>
                Thank you for visiting Talitha Cumi Global Ministries. We are honoured to have you
                here, and I look forward to sharing this journey of faith with you.
              </p>
              <p className="font-display text-lg font-semibold italic text-gold-700">
                Arise, grow in faith and fulfil your God-given purpose!
              </p>
              <p className="pt-2">
                <span className="font-display text-lg font-semibold italic text-navy-950">
                  With love and prayers,
                </span>
                <span className="mt-1 block font-semibold text-navy-950">Apostle Karene</span>
                <span className="block text-sm text-navy-700/75">
                  Founder and Visionary, Talitha Cumi Global Ministries
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy-950 text-white">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow !text-gold-400">Our name</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              Two words spoken in a bedroom in Capernaum.
            </h2>
            <p className="mt-4 text-white/70">
              Mark writes his Gospel in Greek, but here he stops translating and simply puts down
              the sound of what was said — <em>Talitha cumi.</em> It is the Aramaic a household used
              for a little girl: <em>little lamb, up you get.</em> The ministry takes its name from
              that moment, and from the whole of the chapter around it.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {[
              {
                n: "I",
                title: "A ruler on his face",
                body: "Jairus kept the roster of the house of God in his town, and none of it could raise his daughter. He came with the need, named plainly, and he came low.",
              },
              {
                n: "II",
                title: "The interruption",
                body: "On the road the Lord stopped for a woman who had bled twelve years — the exact span of the child's whole life — and healed her while the father waited. The delay was not neglect.",
              },
              {
                n: "III",
                title: "The hand taken",
                body: "He walked to where she lay and took a dead child's hand before He said anything. Our ministry is a ministry of contact, not of commentary offered from the corridor.",
              },
              {
                n: "IV",
                title: "Give her something to eat",
                body: "The last word in the house is about supper. Whoever is raised must be fed, daily and with real food — and that work is handed back to the household.",
              },
            ].map((a) => (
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
          <p className="eyebrow">What we hold dear</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">Our values</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {values.map((v) => (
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
          <p className="eyebrow">Men and women, arise in Christ</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            The character we encourage.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-navy-700/85">
            Guided by biblical principles, we encourage every believer to be:
          </p>
          <ul className="mt-5 space-y-3.5">
            {[
              "God-fearing, faithful, trustworthy and diligent.",
              "Responsive to the needs of others and wise in work, business and daily responsibilities.",
              "Compassionate, prayerful and committed to spiritual growth.",
              "Loving and respectful in relationships, serving family, church and community with integrity.",
            ].map((b) => (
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
          <p className="eyebrow">Our aim</p>
          <ul className="mt-5 space-y-3.5">
            {[
              "Support men and women in living godly lives through a growing relationship with Christ.",
              "Strengthen marriages and families through prayer and biblical guidance.",
              "Provide a safe, welcoming platform to seek prayer and encouragement concerning marriage, family and personal challenges.",
              "Help men and women rebuild confidence and hope after separation or divorce.",
              "Support widows and widowers through grief and offer encouragement as they move forward.",
              "Assist parents in raising God-fearing children and addressing challenges affecting young people.",
            ].map((b) => (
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
            <p className="eyebrow">Community guidelines</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
              Group rules &amp; regulations
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-700/85">
              Our online family spaces exist for change, growth and maturity in Christ — these
              guidelines keep them life-giving for everyone.
            </p>
          </div>
          <ol className="mx-auto mt-10 max-w-3xl space-y-3">
            {[
              "No posting of inappropriate content, including nude pictures or non-gospel material.",
              "Stick to English to include all members, as God has called us to the nations.",
              "Share your understanding of the Word of God but avoid forwarding pre-written messages.",
              "Encourage growth in Christ and avoid distractions during Word sharing.",
              "Respect others — allow the Holy Spirit to flow without interruptions.",
              "Mornings are for meditating on the Word of the day; limit new posts to responses only.",
              "The purpose of these rules is to ensure change, growth and maturity in Christ for all.",
              "Remember, God has a purpose for you here — embrace it fully!",
            ].map((r, i) => (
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
          <p className="eyebrow">Servant-hearted leaders</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
            Our leadership
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-navy-700/85">
            “The greatest among you will be your servant.” — Matthew 23:11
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
            {site.departments.map((d) => (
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
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Come and see for yourself.
            </h2>
            <p className="mt-2 text-white/75">
              We&apos;d love to welcome you online — join us on Google Meet or WhatsApp.
            </p>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">
            Connect With Us
          </Link>
        </div>
      </section>
    </>
  );
}
