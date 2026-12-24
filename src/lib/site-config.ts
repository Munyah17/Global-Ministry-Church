import { cache } from "react";
import { site } from "@/lib/site";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export type ConfigNavItem = { label: string; href: string };
export type ConfigSocial = { id: string; label: string; href: string };
export type ConfigServiceTime = { name: string; time: string };
export type ConfigPillar = { title: string; description: string; verse: string };
export type ConfigRhythm = { title: string; description: string; cta: string; href: string };
export type ConfigEnquiryContact = { name: string; area: string; contact: string };
export type ConfigTextCard = { title: string; body: string };
export type ConfigNameCard = { n: string; title: string; body: string };

export type SiteConfig = {
  identity: {
    name: string;
    shortName: string;
    tagline: string;
    motto: string;
    subtitle: string;
    description: string;
    email: string;
    phone: string;
    address: string;
    logoUrl: string;
  };
  appearance: { navy: string; gold: string; cream: string };
  navigation: {
    primary: ConfigNavItem[];
    grow: ConfigNavItem[];
    giveLabel: string;
  };
  socials: ConfigSocial[];
  footer: {
    motto: string;
    creditLabel: string;
    creditHref: string;
    showServiceTimes: boolean;
  };
  serviceTimes: ConfigServiceTime[];
  home: {
    serviceEyebrow: string;
    serviceVerse: string;
    serviceVerseRef: string;
    welcomeEyebrow: string;
    welcomeTitle: string;
    welcomeBody: string;
    welcomeBullets: string[];
    welcomePrimaryLabel: string;
    welcomeSecondaryLabel: string;
    verseEyebrow: string;
    verseText: string;
    verseReference: string;
    pillarsEyebrow: string;
    pillarsTitle: string;
    pillarsIntro: string;
    pillars: ConfigPillar[];
    ministryEyebrow: string;
    ministryTitle: string;
    ministryIntro: string;
    ministryLinkLabel: string;
    rhythms: ConfigRhythm[];
    eventsEyebrow: string;
    eventsTitle: string;
    eventsLinkLabel: string;
    newsEyebrow: string;
    newsTitle: string;
    newsLinkLabel: string;
    newsEmpty: string;
    givingEyebrow: string;
    givingTitle: string;
    givingBody: string;
    givingVerse: string;
    givingButtonLabel: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    intro: string;
    formTitle: string;
    formIntro: string;
    visitTitle: string;
    speakTitle: string;
    speakIntro: string;
    serviceTimesTitle: string;
    enquiryContacts: ConfigEnquiryContact[];
  };
  about: {
    eyebrow: string;
    title: string;
    intro: string;
    storyEyebrow: string;
    storyTitle: string;
    storyParagraphs: string[];
    missionTitle: string;
    missionBody: string;
    visionTitle: string;
    visionBody: string;
    founderTitle: string;
    founderBody: string;
    joinTitle: string;
    founderName: string;
    founderRole: string;
    founderContact: string;
    founderPhoto: string;
    welcomeEyebrow: string;
    welcomeTitle: string;
    welcomeParagraphs: string[];
    welcomeClosing: string;
    welcomeSignoff: string;
    welcomeRole: string;
    nameEyebrow: string;
    nameTitle: string;
    nameIntro: string;
    nameCards: ConfigNameCard[];
    valuesEyebrow: string;
    valuesTitle: string;
    values: ConfigTextCard[];
    characterEyebrow: string;
    characterTitle: string;
    characterIntro: string;
    characterBullets: string[];
    aimEyebrow: string;
    aims: string[];
    rulesEyebrow: string;
    rulesTitle: string;
    rulesIntro: string;
    rules: string[];
    leadershipEyebrow: string;
    leadershipTitle: string;
    leadershipIntro: string;
    ctaTitle: string;
    ctaBody: string;
    ctaButtonLabel: string;
  };
};

export const SITE_CONFIG_KEYS = {
  identity: "cms_identity",
  appearance: "cms_appearance",
  navigation: "cms_navigation",
  socials: "cms_socials",
  footer: "cms_footer",
  serviceTimes: "cms_service_times",
  home: "cms_home",
  contact: "cms_contact",
  about: "cms_about",
} as const;

export const SITE_CONFIG_KEY_LIST = Object.values(SITE_CONFIG_KEYS);

export function defaultSiteConfig(): SiteConfig {
  return {
    identity: {
      name: site.name,
      shortName: site.shortName,
      tagline: site.tagline,
      motto: site.motto,
      subtitle: site.subtitle,
      description: site.description,
      email: site.email,
      phone: site.phone,
      address: site.address,
      logoUrl: "/logo.png",
    },
    appearance: { navy: "#060f33", gold: "#e2a020", cream: "#fbf6e8" },
    navigation: {
      primary: site.nav.map((item) => ({ ...item })),
      grow: site.navGrow.map((item) => ({ ...item })),
      giveLabel: "Give",
    },
    socials: site.socials.map((item) => ({ ...item })),
    footer: {
      motto: site.motto,
      creditLabel: "Developed and Powered By Global Space Web",
      creditHref: "https://globalspaceweb.co.zw",
      showServiceTimes: true,
    },
    serviceTimes: site.serviceTimes.map((item) => ({ ...item })),
    home: {
      serviceEyebrow: "Gather with us",
      serviceVerse: "I was glad when they said to me, let us go to the house of the Lord.",
      serviceVerseRef: "Psalm 122:1",
      welcomeEyebrow: "Who we are",
      welcomeTitle: "A company that keeps watch.",
      welcomeBody: `${site.name} is a global ministry built around intercession. Our intercessors take the prayer watches in turns, so that the hours of the day and night are covered and nobody stands alone. What began as a circle of intercessors now reaches believers across more than 18 nations, and has grown to carry teaching as well as prayer.`,
      welcomeBullets: [
        "A ministry of intercession — the watches kept in turn",
        "Rooted in the Word — taught at depth, shared daily",
        "Not a replacement for your local assembly — we strengthen it",
      ],
      welcomePrimaryLabel: "Our Story",
      welcomeSecondaryLabel: "Find a Ministry",
      verseEyebrow: "This week's verse",
      verseText: "For where two or three gather in my name, there am I with them.",
      verseReference: "Matthew 18:20",
      pillarsEyebrow: "Arise · Grow · Advance",
      pillarsTitle: "Built on the Rock.",
      pillarsIntro:
        "“Everyone who hears these words of mine and puts them into practice is like a wise man who built his house on the rock.” — Matthew 7:24",
      pillars: [
        {
          title: "Intercession",
          description:
            "Watches kept in turn, with prayer sequences given as training so that a new intercessor is never left to improvise.",
          verse: "Psalm 91",
        },
        {
          title: "Teaching",
          description:
            "Scripture taught at depth — the Certificate in Theology, written studies and devotionals shared with the wider group.",
          verse: "Ephesians 4:11",
        },
        {
          title: "Healing",
          description:
            "Prayer for the sick and the bound — after the Lord who said “Talitha cumi”, little girl, arise.",
          verse: "Mark 5:41",
        },
        {
          title: "Sending",
          description:
            "Believers equipped for the marketplace and for ministry, under mentorship rather than left to work it out alone.",
          verse: "Mark 16:15",
        },
      ],
      ministryEyebrow: "Get involved",
      ministryTitle: "Our ministries",
      ministryIntro:
        "“Each of you should use whatever gift you have received to serve others, as faithful stewards of God’s grace.” — 1 Peter 4:10",
      ministryLinkLabel: "View all ministries",
      rhythms: [
        {
          href: "/devotions",
          title: "Daily Devotion",
          description:
            "Scripture, a word for the day and prayer points — shared every day with our intercessors.",
          cta: "Read today's devotion",
        },
        {
          href: "/power-hour",
          title: "Power Hour",
          description:
            "Preaching and teaching every Monday, 8:00–9:00 PM. Catch up on past sessions with audio and posters.",
          cta: "Listen to sessions",
        },
        {
          href: "/healing",
          title: "Healing & Prayer",
          description:
            "Send a prayer request to the Healing & Deliverance team and pray the week's intercession points.",
          cta: "Send a request",
        },
      ],
      eventsEyebrow: "Mark your calendar",
      eventsTitle: "Upcoming events",
      eventsLinkLabel: "All news & events",
      newsEyebrow: "Stay connected",
      newsTitle: "News & events",
      newsLinkLabel: "All news & events",
      newsEmpty: "News and events will appear here soon.",
      givingEyebrow: "Partner with us",
      givingTitle: "Your giving fuels the mission.",
      givingBody:
        "Tithes, offerings and donations help us serve our city and spread the Gospel. Give securely online in just a moment.",
      givingVerse: "“God loves a cheerful giver.” — 2 Corinthians 9:7",
      givingButtonLabel: "Give Now",
    },
    contact: {
      eyebrow: "Contact us",
      title: "We'd love to hear from you.",
      intro:
        "Questions, prayer requests or planning a visit — send us a message and we'll respond as soon as we can.",
      formTitle: "Send us a message",
      formIntro: "Fill in the form below and we'll get back to you shortly.",
      visitTitle: "Visit us",
      speakTitle: "Speak to one of us",
      speakIntro: "For enrolment, the watches, or anything about the ministry:",
      serviceTimesTitle: "Service times",
      enquiryContacts: site.enquiryContacts.map((item) => ({ ...item })),
    },
    about: {
      eyebrow: "About us",
      title: "Anchoring men and women in Christ.",
      intro: site.subtitle,
      storyEyebrow: "Our story",
      storyTitle: "From a women's fellowship to a global family.",
      storyParagraphs: [
        `Founded on 5 August 2018, ${site.name} began as a women's ministry and has grown into a global ministry welcoming both men and women. Inspired by Mark 5:41 — where Yeshua raises a girl with the words “Talitha Cumi,” meaning “Little girl, arise” — the ministry calls people to rise in faith and fulfil their purpose in God's Kingdom.`,
        "Today, it connects believers across more than 18 countries. Through platforms like Facebook and WhatsApp, and through the Talitha Cumi Global School of Ministry, we equip men and women for their divine calling. Daily scripture sharing and teachings empower members and their families to be Kingdom Ambassadors and walk victoriously in Christ.",
        "Built around intercession, our intercessors take the prayer watches in turns so that the hours of the day and night are covered and nobody stands alone. We are not a replacement for anyone's local assembly — our members are planted in their own churches and bring what they receive here back to those houses.",
      ],
      missionTitle: "Our mission",
      missionBody:
        "To anchor men and women in Christ and transform lives through biblical truths under the guidance of the Holy Spirit, as we function as a Five-Fold Ministry instituted by Yeshua, Jesus (Ephesians 4:11).",
      visionTitle: "Our vision",
      visionBody:
        "A global family of Spirit-filled believers, established in the Word and impacting every sphere of society with the love of Jesus — raising Kingdom Ambassadors in every nation.",
      founderTitle: "Founder & Visionary",
      founderBody:
        "Apostle Karene Chingwanangwana leads the ministry with the support of a global leadership and logistics team, carrying out Kingdom assignments under the guidance of the Holy Spirit.",
      joinTitle: "Join us online",
      founderName: "Apostle Karene Chingwanangwana",
      founderRole: "Founder & Visionary",
      founderContact: "+1 (469) 358-5466",
      founderPhoto: "/leaders/apostle-karene-chingwanangwana.jpg",
      welcomeEyebrow: "A welcome from my heart",
      welcomeTitle: "Shalom — welcome to the family.",
      welcomeParagraphs: [
        "I am Apostle Karene, Founder and Visionary of Talitha Cumi Global Ministries. It is my joy and honour to welcome you to this ministry and to our online home.",
        "The name Talitha Cumi, drawn from Mark 5:41, carries a powerful message: “Little girl, I say to you, arise.” These words remind us of the life-giving power of Jesus Christ and His ability to restore hope, awaken purpose and bring new beginnings. This is the heart behind our ministry: to see lives transformed, faith strengthened and people arise into the purpose God has placed within them.",
        "This ministry is very close to my heart. I understand what it means to carry pain that others cannot see, to walk through seasons of uncertainty, loss and change, and to need encouragement along the journey. Through my own experiences, I have come to know the sustaining grace of God. His faithfulness has shaped my heart for ministry and strengthened my desire to see others encounter His love, healing and transforming power.",
        "At Talitha Cumi Global Ministries, we believe that every life matters and that everyone has a place in God’s Kingdom. We are committed to building faith, nurturing spiritual growth, encouraging prayer, developing kingdom-minded leaders and equipping people to serve God with purpose.",
        "Whether you are seeking a deeper relationship with Jesus Christ, longing for spiritual encouragement, looking for a place to grow and serve, or simply in need of someone to stand with you in prayer, you are welcome here. We embrace women and men from different backgrounds, united by our love for God and our desire to grow in His Word.",
        "My prayer is that through this ministry, you will discover your God-given purpose, become rooted in His Word, grow stronger in faith and be encouraged to arise and fulfil the calling upon your life.",
        "As you explore our website, I warmly invite you to connect with us, join our gatherings and become part of this growing family of faith. May this platform be a place where you find encouragement, spiritual nourishment, meaningful connections and opportunities to serve.",
        "Thank you for visiting Talitha Cumi Global Ministries. We are honoured to have you here, and I look forward to sharing this journey of faith with you.",
      ],
      welcomeClosing: "Arise, grow in faith and fulfil your God-given purpose!",
      welcomeSignoff: "Apostle Karene",
      welcomeRole: "Founder and Visionary, Talitha Cumi Global Ministries",
      nameEyebrow: "Our name",
      nameTitle: "Two words spoken in a bedroom in Capernaum.",
      nameIntro:
        "Mark writes his Gospel in Greek, but here he stops translating and simply puts down the sound of what was said — Talitha cumi. It is the Aramaic a household used for a little girl: little lamb, up you get. The ministry takes its name from that moment, and from the whole of the chapter around it.",
      nameCards: [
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
      ],
      valuesEyebrow: "What we hold dear",
      valuesTitle: "Our values",
      values: [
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
      ],
      characterEyebrow: "Men and women, arise in Christ",
      characterTitle: "The character we encourage.",
      characterIntro: "Guided by biblical principles, we encourage every believer to be:",
      characterBullets: [
        "God-fearing, faithful, trustworthy and diligent.",
        "Responsive to the needs of others and wise in work, business and daily responsibilities.",
        "Compassionate, prayerful and committed to spiritual growth.",
        "Loving and respectful in relationships, serving family, church and community with integrity.",
      ],
      aimEyebrow: "Our aim",
      aims: [
        "Support men and women in living godly lives through a growing relationship with Christ.",
        "Strengthen marriages and families through prayer and biblical guidance.",
        "Provide a safe, welcoming platform to seek prayer and encouragement concerning marriage, family and personal challenges.",
        "Help men and women rebuild confidence and hope after separation or divorce.",
        "Support widows and widowers through grief and offer encouragement as they move forward.",
        "Assist parents in raising God-fearing children and addressing challenges affecting young people.",
      ],
      rulesEyebrow: "Community guidelines",
      rulesTitle: "Group rules & regulations",
      rulesIntro:
        "Our online family spaces exist for change, growth and maturity in Christ — these guidelines keep them life-giving for everyone.",
      rules: [
        "No posting of inappropriate content, including nude pictures or non-gospel material.",
        "Stick to English to include all members, as God has called us to the nations.",
        "Share your understanding of the Word of God but avoid forwarding pre-written messages.",
        "Encourage growth in Christ and avoid distractions during Word sharing.",
        "Respect others — allow the Holy Spirit to flow without interruptions.",
        "Mornings are for meditating on the Word of the day; limit new posts to responses only.",
        "The purpose of these rules is to ensure change, growth and maturity in Christ for all.",
        "Remember, God has a purpose for you here — embrace it fully!",
      ],
      leadershipEyebrow: "Servant-hearted leaders",
      leadershipTitle: "Our leadership",
      leadershipIntro: "“The greatest among you will be your servant.” — Matthew 23:11",
      ctaTitle: "Come and see for yourself.",
      ctaBody: "We'd love to welcome you online — join us on Google Meet or WhatsApp.",
      ctaButtonLabel: "Connect With Us",
    },
  };
}

type Row = Record<string, unknown>;

function asObject(raw: string | undefined): Row {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Row)
      : {};
  } catch {
    return {};
  }
}

const text = (value: unknown, fallback: string, max = 5000) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;

const bool = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

function safeLink(value: unknown, fallback: string, external = true) {
  if (typeof value !== "string") return fallback;
  const href = value.trim();
  if (!href || href.length > 500 || /[\s\x00-\x1f]/.test(href)) return fallback;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (!external) return fallback;
  try {
    return new URL(href).protocol === "https:" ? href : fallback;
  } catch {
    return fallback;
  }
}

export function normalizeHexColor(value: string) {
  const v = value.trim().toLowerCase();
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(v)) return "";
  if (v.length === 7) return v;
  return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
}

const color = (value: unknown, fallback: string) =>
  typeof value === "string" ? normalizeHexColor(value) || fallback : fallback;

function stringArray(value: unknown, fallback: string[], maxItems = 30): string[] {
  if (!Array.isArray(value)) return fallback;
  const rows = value
    .filter((item): item is string => typeof item === "string" && !!item.trim())
    .map((item) => item.trim().slice(0, 1500))
    .slice(0, maxItems);
  return rows.length ? rows : fallback;
}

function objectArray<T>(
  value: unknown,
  fallback: T[],
  map: (row: Row) => T | null,
  maxItems = 30
): T[] {
  if (!Array.isArray(value)) return fallback;
  const rows = value
    .filter((item): item is Row => !!item && typeof item === "object" && !Array.isArray(item))
    .map(map)
    .filter((item): item is T => item !== null)
    .slice(0, maxItems);
  return rows.length ? rows : fallback;
}

const navItems = (value: unknown, fallback: ConfigNavItem[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const label = text(row.label, "", 100);
      const href = safeLink(row.href, "");
      return label && href ? { label, href } : null;
    },
    20
  );

const SOCIAL_PLATFORMS = new Set(["facebook", "whatsapp", "instagram", "twitter", "tiktok", "linkedin"]);

const socialItems = (value: unknown, fallback: ConfigSocial[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const id = text(row.id, "", 40).toLowerCase();
      const label = text(row.label, "", 80);
      const href = safeLink(row.href, "");
      return SOCIAL_PLATFORMS.has(id) && label && href ? { id, label, href } : null;
    },
    12
  );

const serviceTimeItems = (value: unknown, fallback: ConfigServiceTime[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const name = text(row.name, "", 140);
      const time = text(row.time, "", 180);
      return name && time ? { name, time } : null;
    },
    10
  );

const pillarItems = (value: unknown, fallback: ConfigPillar[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const title = text(row.title, "", 120);
      const description = text(row.description, "", 800);
      const verse = text(row.verse, "", 120);
      return title && description ? { title, description, verse } : null;
    },
    8
  );

const rhythmItems = (value: unknown, fallback: ConfigRhythm[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const title = text(row.title, "", 120);
      const description = text(row.description, "", 800);
      const cta = text(row.cta, "", 100);
      const href = safeLink(row.href, "", false);
      return title && description && href ? { title, description, cta, href } : null;
    },
    6
  );

const enquiryItems = (value: unknown, fallback: ConfigEnquiryContact[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const name = text(row.name, "", 120);
      const area = text(row.area, "", 120);
      const contact = text(row.contact, "", 160);
      return name && area ? { name, area, contact } : null;
    },
    10
  );

const textCards = (value: unknown, fallback: ConfigTextCard[], maxItems = 12) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const title = text(row.title, "", 160);
      const body = text(row.body, "", 1200);
      return title && body ? { title, body } : null;
    },
    maxItems
  );

const nameCards = (value: unknown, fallback: ConfigNameCard[]) =>
  objectArray(
    value,
    fallback,
    (row) => {
      const n = text(row.n, "", 12);
      const title = text(row.title, "", 160);
      const body = text(row.body, "", 1200);
      return n && title && body ? { n, title, body } : null;
    },
    8
  );

function mergeConfig(rows: Record<string, string>): SiteConfig {
  const d = defaultSiteConfig();
  const identity = asObject(rows[SITE_CONFIG_KEYS.identity]);
  const appearance = asObject(rows[SITE_CONFIG_KEYS.appearance]);
  const navigation = asObject(rows[SITE_CONFIG_KEYS.navigation]);
  const socials = asObject(rows[SITE_CONFIG_KEYS.socials]);
  const footer = asObject(rows[SITE_CONFIG_KEYS.footer]);
  const serviceTimes = asObject(rows[SITE_CONFIG_KEYS.serviceTimes]);
  const home = asObject(rows[SITE_CONFIG_KEYS.home]);
  const contact = asObject(rows[SITE_CONFIG_KEYS.contact]);
  const about = asObject(rows[SITE_CONFIG_KEYS.about]);

  return {
    identity: {
      name: text(identity.name, d.identity.name, 160),
      shortName: text(identity.shortName, d.identity.shortName, 100),
      tagline: text(identity.tagline, d.identity.tagline, 240),
      motto: text(identity.motto, d.identity.motto, 240),
      subtitle: text(identity.subtitle, d.identity.subtitle, 500),
      description: text(identity.description, d.identity.description, 1000),
      email: text(identity.email, d.identity.email, 160),
      phone: text(identity.phone, d.identity.phone, 100),
      address: text(identity.address, d.identity.address, 300),
      logoUrl: safeLink(identity.logoUrl, d.identity.logoUrl),
    },
    appearance: {
      navy: color(appearance.navy, d.appearance.navy),
      gold: color(appearance.gold, d.appearance.gold),
      cream: color(appearance.cream, d.appearance.cream),
    },
    navigation: {
      primary: navItems(navigation.primary, d.navigation.primary),
      grow: navItems(navigation.grow, d.navigation.grow),
      giveLabel: text(navigation.giveLabel, d.navigation.giveLabel, 60),
    },
    socials: socialItems(socials.links, d.socials),
    footer: {
      motto: text(footer.motto, d.footer.motto, 240),
      creditLabel: text(footer.creditLabel, d.footer.creditLabel, 180),
      creditHref: safeLink(footer.creditHref, d.footer.creditHref),
      showServiceTimes: bool(footer.showServiceTimes, d.footer.showServiceTimes),
    },
    serviceTimes: serviceTimeItems(serviceTimes.items, d.serviceTimes),
    home: {
      serviceEyebrow: text(home.serviceEyebrow, d.home.serviceEyebrow, 120),
      serviceVerse: text(home.serviceVerse, d.home.serviceVerse, 500),
      serviceVerseRef: text(home.serviceVerseRef, d.home.serviceVerseRef, 120),
      welcomeEyebrow: text(home.welcomeEyebrow, d.home.welcomeEyebrow, 120),
      welcomeTitle: text(home.welcomeTitle, d.home.welcomeTitle, 180),
      welcomeBody: text(home.welcomeBody, d.home.welcomeBody, 2000),
      welcomeBullets: stringArray(home.welcomeBullets, d.home.welcomeBullets, 10),
      welcomePrimaryLabel: text(home.welcomePrimaryLabel, d.home.welcomePrimaryLabel, 80),
      welcomeSecondaryLabel: text(home.welcomeSecondaryLabel, d.home.welcomeSecondaryLabel, 80),
      verseEyebrow: text(home.verseEyebrow, d.home.verseEyebrow, 120),
      verseText: text(home.verseText, d.home.verseText, 800),
      verseReference: text(home.verseReference, d.home.verseReference, 120),
      pillarsEyebrow: text(home.pillarsEyebrow, d.home.pillarsEyebrow, 160),
      pillarsTitle: text(home.pillarsTitle, d.home.pillarsTitle, 180),
      pillarsIntro: text(home.pillarsIntro, d.home.pillarsIntro, 800),
      pillars: pillarItems(home.pillars, d.home.pillars),
      ministryEyebrow: text(home.ministryEyebrow, d.home.ministryEyebrow, 120),
      ministryTitle: text(home.ministryTitle, d.home.ministryTitle, 180),
      ministryIntro: text(home.ministryIntro, d.home.ministryIntro, 800),
      ministryLinkLabel: text(home.ministryLinkLabel, d.home.ministryLinkLabel, 100),
      rhythms: rhythmItems(home.rhythms, d.home.rhythms),
      eventsEyebrow: text(home.eventsEyebrow, d.home.eventsEyebrow, 120),
      eventsTitle: text(home.eventsTitle, d.home.eventsTitle, 180),
      eventsLinkLabel: text(home.eventsLinkLabel, d.home.eventsLinkLabel, 100),
      newsEyebrow: text(home.newsEyebrow, d.home.newsEyebrow, 120),
      newsTitle: text(home.newsTitle, d.home.newsTitle, 180),
      newsLinkLabel: text(home.newsLinkLabel, d.home.newsLinkLabel, 100),
      newsEmpty: text(home.newsEmpty, d.home.newsEmpty, 300),
      givingEyebrow: text(home.givingEyebrow, d.home.givingEyebrow, 120),
      givingTitle: text(home.givingTitle, d.home.givingTitle, 180),
      givingBody: text(home.givingBody, d.home.givingBody, 1000),
      givingVerse: text(home.givingVerse, d.home.givingVerse, 400),
      givingButtonLabel: text(home.givingButtonLabel, d.home.givingButtonLabel, 80),
    },
    contact: {
      eyebrow: text(contact.eyebrow, d.contact.eyebrow, 120),
      title: text(contact.title, d.contact.title, 180),
      intro: text(contact.intro, d.contact.intro, 800),
      formTitle: text(contact.formTitle, d.contact.formTitle, 180),
      formIntro: text(contact.formIntro, d.contact.formIntro, 500),
      visitTitle: text(contact.visitTitle, d.contact.visitTitle, 120),
      speakTitle: text(contact.speakTitle, d.contact.speakTitle, 160),
      speakIntro: text(contact.speakIntro, d.contact.speakIntro, 400),
      serviceTimesTitle: text(contact.serviceTimesTitle, d.contact.serviceTimesTitle, 120),
      enquiryContacts: enquiryItems(contact.enquiryContacts, d.contact.enquiryContacts),
    },
    about: {
      eyebrow: text(about.eyebrow, d.about.eyebrow, 120),
      title: text(about.title, d.about.title, 180),
      intro: text(about.intro, d.about.intro, 500),
      storyEyebrow: text(about.storyEyebrow, d.about.storyEyebrow, 120),
      storyTitle: text(about.storyTitle, d.about.storyTitle, 240),
      storyParagraphs: stringArray(about.storyParagraphs, d.about.storyParagraphs, 12),
      missionTitle: text(about.missionTitle, d.about.missionTitle, 120),
      missionBody: text(about.missionBody, d.about.missionBody, 1500),
      visionTitle: text(about.visionTitle, d.about.visionTitle, 120),
      visionBody: text(about.visionBody, d.about.visionBody, 1500),
      founderTitle: text(about.founderTitle, d.about.founderTitle, 160),
      founderBody: text(about.founderBody, d.about.founderBody, 1200),
      joinTitle: text(about.joinTitle, d.about.joinTitle, 120),
      founderName: text(about.founderName, d.about.founderName, 140),
      founderRole: text(about.founderRole, d.about.founderRole, 140),
      founderContact: text(about.founderContact, d.about.founderContact, 140),
      founderPhoto: safeLink(about.founderPhoto, d.about.founderPhoto),
      welcomeEyebrow: text(about.welcomeEyebrow, d.about.welcomeEyebrow, 160),
      welcomeTitle: text(about.welcomeTitle, d.about.welcomeTitle, 200),
      welcomeParagraphs: stringArray(about.welcomeParagraphs, d.about.welcomeParagraphs, 20),
      welcomeClosing: text(about.welcomeClosing, d.about.welcomeClosing, 300),
      welcomeSignoff: text(about.welcomeSignoff, d.about.welcomeSignoff, 120),
      welcomeRole: text(about.welcomeRole, d.about.welcomeRole, 200),
      nameEyebrow: text(about.nameEyebrow, d.about.nameEyebrow, 120),
      nameTitle: text(about.nameTitle, d.about.nameTitle, 240),
      nameIntro: text(about.nameIntro, d.about.nameIntro, 1500),
      nameCards: nameCards(about.nameCards, d.about.nameCards),
      valuesEyebrow: text(about.valuesEyebrow, d.about.valuesEyebrow, 160),
      valuesTitle: text(about.valuesTitle, d.about.valuesTitle, 160),
      values: textCards(about.values, d.about.values, 12),
      characterEyebrow: text(about.characterEyebrow, d.about.characterEyebrow, 200),
      characterTitle: text(about.characterTitle, d.about.characterTitle, 200),
      characterIntro: text(about.characterIntro, d.about.characterIntro, 500),
      characterBullets: stringArray(about.characterBullets, d.about.characterBullets, 12),
      aimEyebrow: text(about.aimEyebrow, d.about.aimEyebrow, 120),
      aims: stringArray(about.aims, d.about.aims, 15),
      rulesEyebrow: text(about.rulesEyebrow, d.about.rulesEyebrow, 160),
      rulesTitle: text(about.rulesTitle, d.about.rulesTitle, 200),
      rulesIntro: text(about.rulesIntro, d.about.rulesIntro, 800),
      rules: stringArray(about.rules, d.about.rules, 20),
      leadershipEyebrow: text(about.leadershipEyebrow, d.about.leadershipEyebrow, 160),
      leadershipTitle: text(about.leadershipTitle, d.about.leadershipTitle, 160),
      leadershipIntro: text(about.leadershipIntro, d.about.leadershipIntro, 500),
      ctaTitle: text(about.ctaTitle, d.about.ctaTitle, 200),
      ctaBody: text(about.ctaBody, d.about.ctaBody, 500),
      ctaButtonLabel: text(about.ctaButtonLabel, d.about.ctaButtonLabel, 100),
    },
  };
}

async function readConfigRows() {
  const { data } = await createServiceSupabase()
    .from("site_settings")
    .select("key,value")
    .in("key", [...SITE_CONFIG_KEY_LIST]);
  return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
}

/** Public site configuration. Missing settings, env vars or tables always fall back. */
export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  if (!serviceConfigured()) return defaultSiteConfig();
  try {
    return mergeConfig(await readConfigRows());
  } catch {
    return defaultSiteConfig();
  }
});

function hexChannels(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function mixHex(hex: string, target: "#ffffff" | "#000000", weight: number) {
  const [r, g, b] = hexChannels(hex);
  const [tr, tg, tb] = hexChannels(target);
  const channel = (value: number, targetValue: number) =>
    Math.round((value * weight + targetValue * (100 - weight)) / 100)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r, tr)}${channel(g, tg)}${channel(b, tb)}`;
}

/** Runtime CSS variable overrides derived only from validated hex colors. */
export function themeCssVariables(colors: SiteConfig["appearance"]): Record<string, string> {
  const navy = normalizeHexColor(colors.navy) || "#060f33";
  const gold = normalizeHexColor(colors.gold) || "#e2a020";
  const cream = normalizeHexColor(colors.cream) || "#fbf6e8";
  const variables: Record<string, string> = {};
  if (navy !== "#060f33") {
    Object.assign(variables, {
      "--color-navy-50": mixHex(navy, "#ffffff", 4),
      "--color-navy-100": mixHex(navy, "#ffffff", 8),
      "--color-navy-200": mixHex(navy, "#ffffff", 18),
      "--color-navy-300": mixHex(navy, "#ffffff", 32),
      "--color-navy-400": mixHex(navy, "#ffffff", 48),
      "--color-navy-500": mixHex(navy, "#ffffff", 64),
      "--color-navy-600": mixHex(navy, "#ffffff", 76),
      "--color-navy-700": mixHex(navy, "#ffffff", 84),
      "--color-navy-800": mixHex(navy, "#ffffff", 91),
      "--color-navy-900": mixHex(navy, "#ffffff", 96),
      "--color-navy-950": navy,
    });
  }
  if (gold !== "#e2a020") {
    Object.assign(variables, {
      "--color-gold-100": mixHex(gold, "#ffffff", 15),
      "--color-gold-200": mixHex(gold, "#ffffff", 30),
      "--color-gold-300": mixHex(gold, "#ffffff", 55),
      "--color-gold-400": mixHex(gold, "#ffffff", 82),
      "--color-gold-500": gold,
      "--color-gold-600": mixHex(gold, "#000000", 78),
      "--color-gold-700": mixHex(gold, "#000000", 58),
    });
  }
  if (cream !== "#fbf6e8") variables["--color-cream"] = cream;
  return variables;
}
