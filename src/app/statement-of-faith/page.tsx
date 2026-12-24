import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Statement of Faith",
  description: `The Statement of Faith of ${site.name} — the truths we believe, teach and confess.`,
};

const PREAMBLE =
  "We are a global ministry of prayer, teaching and sending, gathered from many nations under one Lord. The hand that raised the daughter of Jairus has raised us also. These are the truths on which we stand, which we teach, and by which we ask to be measured.";

const ARTICLES = [
  {
    title: "The Holy Scriptures",
    body: "We believe the Bible, Old Testament and New, is the inspired and infallible Word of God. It is our final rule of faith and conduct. Every teaching, prophecy, dream and tradition among us is tested by it, and none stands above it.",
    verse: "“All scripture is given by inspiration of God.” — 2 Timothy 3:16.",
    references: "Psalm 119:105; Isaiah 8:20; 2 Peter 1:20–21",
  },
  {
    title: "One God, Elohim",
    body: "We believe in one God, eternal in three Persons: Father, Son and Holy Spirit. He made all things, visible and invisible, and He upholds all that He has made. He alone is worthy of worship.",
    verse: "“Hear, O Israel: The LORD our God is one LORD.” — Deuteronomy 6:4.",
    references: "Genesis 1:1; Matthew 28:19; 2 Corinthians 13:14",
  },
  {
    title: "Yeshua Jesus, the Son of God",
    body: "We believe Yeshua Jesus is the Messiah promised in the Law and the Prophets. He is the eternal Word made flesh, conceived by the Holy Spirit and born of the virgin Mary. He is truly God and truly man, and He lived without sin.",
    verse: "“And the Word was made flesh, and dwelt among us.” — John 1:14.",
    references: "Isaiah 7:14; Isaiah 9:6; Luke 1:35; Hebrews 4:15",
  },
  {
    title: "His cross, His resurrection and His throne",
    body: "We believe He died in our place and shed His blood for our redemption. He rose bodily on the third day, ascended to the Father, and is seated at His right hand. There He makes intercession for us, and He is the one Mediator between God and men.",
    verse: "“Christ died for our sins according to the scriptures.” — 1 Corinthians 15:3.",
    references: "Leviticus 17:11; Isaiah 53:5–6; 1 Timothy 2:5; Hebrews 7:25",
  },
  {
    title: "The Holy Spirit",
    body: "We believe the Holy Spirit is God, the Lord and Giver of life. He convicts the world of sin, gives new birth, dwells in the believer, leads into all truth and glorifies the Son.",
    verse: "“When he, the Spirit of truth, is come, he will guide you into all truth.” — John 16:13.",
    references: "Genesis 1:2; Ezekiel 36:27; John 16:8; Romans 8:9–11",
  },
  {
    title: "Humanity and the fall",
    body: "We believe God made man and woman in His own image, and gave to every person a worth that no one may take away. Through disobedience sin and death entered the world. All have sinned, and none can save himself.",
    verse: "“For all have sinned, and come short of the glory of God.” — Romans 3:23.",
    references: "Genesis 1:27; Genesis 3; Romans 5:12",
  },
  {
    title: "Salvation by grace",
    body: "We believe salvation is the gift of God, by grace alone, through faith alone, in Christ alone. It is not earned by works. Whoever repents and believes the gospel is forgiven, justified, born again and made a child of God.",
    verse: "“For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.” — Ephesians 2:8.",
    references: "John 1:12; John 3:3; Acts 3:19; Romans 10:9–10",
  },
  {
    title: "A holy life",
    body: "We believe those whom God saves He also makes holy, by His Word and by His Spirit. We are called to grow in the likeness of Christ all our days and to bear the fruit of the Spirit. Good works do not purchase salvation. They are its fruit.",
    verse: "“Be ye holy; for I am holy.” — 1 Peter 1:16.",
    references: "Leviticus 19:2; John 17:17; Galatians 5:22–23; Ephesians 2:10",
  },
  {
    title: "The baptism and gifts of the Holy Spirit",
    body: "We believe the baptism of the Holy Spirit, and His continual filling, are promised to every believer for power, witness and prayer. The gifts of the Spirit are at work in the Church today. We desire them earnestly, exercise them in love and order, and weigh them by Scripture.",
    verse: "“Ye shall receive power, after that the Holy Ghost is come upon you.” — Acts 1:8.",
    references: "Joel 2:28–29; Acts 2:4, 39; 1 Corinthians 12:4–11; 1 Corinthians 14:29, 40",
  },
  {
    title: "Healing and deliverance",
    body: "We believe the Lord still heals the sick and sets the captive free, through His finished work and in His name. We pray in faith, lay on hands and anoint with oil. We receive medical care with thanksgiving, and we never lay blame on the one who is still waiting to be healed.",
    verse: "“With his stripes we are healed.” — Isaiah 53:5.",
    references: "Exodus 15:26; Mark 16:17–18; Colossians 4:14; James 5:14–16",
  },
  {
    title: "The Church",
    body: "We believe the Church is the body of Christ, made up of all who are born again, from every nation, tribe and tongue. Christ alone is her Head. Believers are not made to walk alone, and we encourage each one to be planted in a local assembly.",
    verse: "“And he is the head of the body, the church.” — Colossians 1:18.",
    references: "Acts 2:42–47; Hebrews 10:24–25; Revelation 7:9",
  },
  {
    title: "Water baptism and the Lord’s Table",
    body: "We believe the Lord gave His Church two ordinances. In water baptism the believer openly shares in His death, burial and resurrection. At His Table we take the bread and the cup in remembrance of Him, until He comes.",
    verse: "“Ye do shew the Lord’s death till he come.” — 1 Corinthians 11:26.",
    references: "Exodus 12:14; Matthew 28:19; Luke 22:19–20; Romans 6:3–4",
  },
  {
    title: "The fivefold ministry",
    body: "We believe the ascended Christ gives apostles, prophets, evangelists, pastors and teachers to His Church. They are given to equip the saints, not to rule over them. Every office is a trust, exercised in humility and answerable to God.",
    verse: "“For the perfecting of the saints, for the work of the ministry.” — Ephesians 4:12.",
    references: "Ephesians 4:11–13; 1 Peter 5:2–3",
  },
  {
    title: "A royal priesthood of sons and daughters",
    body: "We believe every believer is a king and priest unto God, with free access to Him through the blood of Yeshua. God pours out His Spirit on sons and daughters alike. He calls, anoints and sends both men and women, of every age and nation.",
    verse: "“Your sons and your daughters shall prophesy.” — Acts 2:17.",
    references: "Exodus 19:5–6; Galatians 3:28; Hebrews 10:19; 1 Peter 2:9",
  },
  {
    title: "Prayer and the watches",
    body: "We believe God hears and answers the prayers of His people, and that He sets watchmen to call upon Him day and night. We keep the watches as priests who minister to the Lord and stand in the gap for families, nations and the Church. We pray to God alone, in the name of Yeshua Jesus.",
    verse: "“I have set watchmen upon thy walls, O Jerusalem.” — Isaiah 62:6.",
    references: "Ezekiel 22:30; Matthew 26:41; Ephesians 6:12, 18",
  },
  {
    title: "The Kingdom of God and our commission",
    body: "We believe the Kingdom of God has come near in Christ and will be revealed in fullness at His appearing. Until then we are sent to make disciples of all nations. We carry the Kingdom into the home, the marketplace and the public square, by the gospel, by righteous living and by mercy to the poor.",
    verse: "“Thy kingdom come. Thy will be done in earth, as it is in heaven.” — Matthew 6:10.",
    references: "Isaiah 61:1–2; Micah 6:8; Matthew 28:18–20",
  },
  {
    title: "The return of the Lord",
    body: "We believe Yeshua Jesus will return personally, visibly and in glory. The dead will be raised, all will be judged in righteousness, and those who are His will live with Him for ever in the new heaven and the new earth. No one knows the day or the hour, so we watch.",
    verse: "“Surely I come quickly. Amen. Even so, come, Lord Jesus.” — Revelation 22:20.",
    references: "Daniel 12:2; Matthew 24:36; 1 Thessalonians 4:16–17; Revelation 20:11–15; Revelation 21:1–4",
  },
];

const CONFESSION = [
  "We believe in one God, Elohim: Father, Son and Holy Spirit.",
  "We believe in Yeshua Jesus, the Word made flesh, crucified for our sins, risen on the third day, and seated at the right hand of the Father.",
  "We believe in the Holy Spirit, who gives us new birth, fills us with power, and pours out His gifts on sons and daughters.",
  "We believe the Holy Scriptures, the Word of God, a lamp to our feet.",
  "We believe we are saved by grace, through faith, by the blood of the Lamb.",
  "We believe in one Church, one priesthood, one Kingdom, and one commission to the nations.",
  "We believe He is coming again, and we keep the watch until He comes.",
];

function articleSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const ARTICLE_LINKS = ARTICLES.map((article, index) => ({
  id: articleSlug(article.title),
  number: String(index + 1).padStart(2, "0"),
  title: article.title,
}));

function ArticleLinks() {
  return (
    <ol className="mt-4 space-y-1">
      {ARTICLE_LINKS.map((article) => (
        <li key={article.id}>
          <a
            href={`#${article.id}`}
            className="group flex items-start gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-gold-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <span className="mt-0.5 w-6 shrink-0 text-[0.65rem] font-bold text-gold-600">
              {article.number}
            </span>
            <span className="text-sm leading-snug text-navy-800 group-hover:text-navy-950">
              {article.title}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

export default function StatementOfFaithPage() {
  return (
    <>
      <PageHeader
        eyebrow="Talitha Cumi Global Ministries"
        title="Statement of Faith"
        intro="“And he took the damsel by the hand, and said unto her, Talitha cumi; which is, being interpreted, Damsel, I say unto thee, arise.” — Mark 5:41"
      />

      <section className="container-site py-16 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-gold-600">
            Dec 23, 2026
          </p>
          <p className="mt-5 text-lg leading-relaxed text-navy-800/90 sm:text-xl sm:leading-relaxed">
            {PREAMBLE}
          </p>
        </div>

        <details className="card mx-auto mt-12 max-w-4xl p-5 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold uppercase tracking-[0.18em] text-navy-950 [&::-webkit-details-marker]:hidden">
            <span>Statement contents · {ARTICLES.length} articles</span>
            <span aria-hidden className="font-display text-xl leading-none text-gold-600">
              +
            </span>
          </summary>
          <ArticleLinks />
        </details>

        <div className="mx-auto mt-14 grid max-w-6xl gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <nav
              aria-label="Statement of Faith contents"
              className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-5"
            >
              <p className="eyebrow">Contents</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-navy-700/65">
                {ARTICLES.length} articles of faith
              </p>
              <ArticleLinks />
            </nav>
          </aside>

          <div className="min-w-0 max-w-4xl">
            <div className="mb-7">
              <p className="eyebrow">What we believe</p>
              <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
                Seventeen articles of faith.
              </h2>
            </div>
            <div className="space-y-5">
              {ARTICLES.map((article, index) => {
                const id = articleSlug(article.title);
                return (
                  <article key={article.title} id={id} className="card scroll-mt-28 p-6 sm:p-8">
                    <div className="flex flex-col gap-5 sm:flex-row">
                      <span className="font-display shrink-0 text-2xl font-bold text-gold-600">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-3">
                          <h2 className="font-display text-2xl font-bold text-navy-950">
                            {article.title}
                          </h2>
                          <a
                            href={`#${id}`}
                            aria-label={`Link to ${article.title}`}
                            className="ml-auto rounded-full px-2 py-1 text-sm font-bold text-navy-400 transition-colors hover:bg-gold-100 hover:text-gold-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                          >
                            #
                          </a>
                        </div>
                        <p className="mt-3 leading-relaxed text-navy-800/90">{article.body}</p>
                        <div className="mt-5 rounded-2xl border-l-4 border-gold-500 bg-gold-100/60 px-5 py-4">
                          <p className="font-display text-base font-semibold italic leading-relaxed text-navy-950">
                            {article.verse}
                          </p>
                          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-navy-700/70">
                            See also {article.references}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy-950 text-white">
        <div className="container-site py-16 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              How we hold this faith
            </h2>
            <p className="mt-5 leading-relaxed text-white/75">
              We hold these truths firmly, and we hold one another gently. Where believers differ
              on lesser matters, we seek peace and the building up of the body (Romans 14:19).
              Whoever teaches or leads among us teaches in agreement with this confession and walks
              worthy of it (Ephesians 4:1; Jude 3).
            </p>
          </div>
        </div>
      </section>

      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-20">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <h2 className="font-display text-3xl font-bold text-navy-950 sm:text-4xl">
                Our confession, spoken together
              </h2>
            </div>
            <div className="card mt-10 space-y-5 p-7 sm:p-10">
              {CONFESSION.map((line) => (
                <p key={line} className="font-display text-lg font-semibold leading-relaxed text-navy-950">
                  {line}
                </p>
              ))}
              <div className="border-t border-navy-950/10 pt-6">
                <p className="font-display text-xl font-bold italic leading-relaxed text-gold-700">
                  He has taken us by the hand. He has spoken the word. We arise. Amen.
                </p>
                <p className="mt-4 text-sm font-bold uppercase tracking-[0.22em] text-navy-700">
                  Arise in Christ. Grow in Faith. Advance the Kingdom.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
