export const site = {
  name: "Talitha Cumi Global Ministries",
  shortName: "Talitha Cumi",
  tagline: "Little girl, I say to you, arise.",
  motto: "Arise in Christ. Grow in Faith. Advance the Kingdom.",
  subtitle:
    "Transforming lives through biblical truths — anchoring men and women in Christ.",
  description:
    "Talitha Cumi Global Ministries anchors men and women in Christ and transforms lives through biblical truths under the guidance of the Holy Spirit, as a Five-Fold Ministry instituted by Yeshua, Jesus (Ephesians 4:11).",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://talithacumiglobalmin.org",
  email: process.env.CONTACT_EMAIL ?? "info@talithacumiglobalmin.org",
  phone: "+1 (469) 358-5466",
  address: "153 Cinderella Avenue, Amandas Extension, Concession, Zimbabwe",
  serviceTimes: [
    { name: "Power Hour — Preaching & Teaching", time: "Mondays · 8:00–9:00 PM · Google Meet" },
    { name: "Friday Teachings", time: "Fridays · Google Meet" },
    { name: "Daily Devotions", time: "Daily · WhatsApp" },
  ],
  socials: [
    { id: "facebook", label: "Facebook", href: "https://facebook.com/talithacumi" },
    { id: "whatsapp", label: "WhatsApp", href: "https://wa.me/14693585466" },
    { id: "instagram", label: "Instagram", href: "https://instagram.com/talithacumi" },
    { id: "twitter", label: "Twitter / X", href: "https://x.com/talithacumi" },
    { id: "tiktok", label: "TikTok", href: "https://tiktok.com/@talithacumi" },
    { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com/company/talitha-cumi-global-ministries" },
  ],
  nav: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Statement of Faith", href: "/statement-of-faith" },
    { label: "Departments", href: "/departments" },
    { label: "Our Ministries", href: "/ministries" },
    { label: "School of Ministry", href: "/school" },
    { label: "News & Events", href: "/news" },
    { label: "Blog", href: "/blog" },
    { label: "Contact Us", href: "/contact" },
  ],
  // Secondary "Grow" menu (dropdown in the header, flat in the mobile menu).
  navGrow: [
    { label: "Power Hour", href: "/power-hour" },
    { label: "Daily Devotion", href: "/devotions" },
    { label: "Healing & Prayer", href: "/healing" },
    { label: "Member Portal", href: "/portal" },
  ],
  bankTransfer: {
    bank: "Steward Bank",
    accountName: "Talitha Cumi Global Ministries",
    accountNumber: "1001234567",
    branch: "Harare Main",
    swift: "STBLZWHX",
  },
  // Where donors send proof of payment after a direct transfer.
  proofOfPayment: {
    whatsapp: "https://wa.me/14693585466",
    email: process.env.CONTACT_EMAIL ?? "info@talithacumiglobalmin.org",
    note: "Send your proof of payment (screenshot, receipt or reference) with your name and what the gift is for.",
  },
  // Direct-transfer options shown on /donate when no payment_methods rows exist.
  directTransfers: [
    {
      id: "ecocash",
      label: "EcoCash",
      steps: [
        "Open your EcoCash menu (*151#) or the EcoCash app.",
        "Choose “Send Money” / “Pay Merchant”.",
        "Send to the ministry EcoCash number shown by the office.",
        "Use your name + “Offering” or “Tithe” as the reference.",
      ],
    },
    {
      id: "innbucks",
      label: "InnBucks",
      steps: [
        "Open the InnBucks app (or dial *569#).",
        "Choose “Send Money” and enter the ministry's wallet number.",
        "Confirm the amount and keep the confirmation SMS.",
      ],
    },
    {
      id: "bank",
      label: "Bank Transfer",
      steps: [
        "Transfer to the bank account below from your banking app or branch.",
        "Use your name + “Offering” or “Tithe” as the transfer reference.",
        "Keep the transfer receipt as proof of payment.",
      ],
    },
  ],
  leadership: [
    {
      role: "Founder & Visionary",
      name: "Apostle Karen Chingwanangwana",
      photo: "/leaders/apostle-karen-chingwanangwana.jpg",
      contact: "+1 (469) 358-5466",
    },
    {
      role: "Head of Council of Elders",
      name: "Elder Phionah",
      photo: "/leaders/elder-phionah.jpg",
      contact: "+27 83 337 6101",
    },
    {
      role: "Council of Elders",
      name: "Elder Perseverance Hadebe",
      photo: "/leaders/elder-perseverance-hadebe.jpg",
    },
    {
      role: "Council of Elders",
      name: "Bishop Lewin & Overseer Tecla Takavarasha",
      photo: "/leaders/bishop-lewin-overseer-tecla-takavarasha.jpg",
    },
    {
      role: "Council of Elders",
      name: "Elder Wendy Tapera",
      photo: "/leaders/elder-wendy-tapera.jpg",
    },
    {
      role: "Council of Elders",
      name: "Elder George Mbewe",
      photo: "/leaders/elder-george-mbewe.jpg",
    },
    {
      role: "Secretary General",
      name: "WOG Laura Rwodzi",
      contact: "+263 77 959 6011",
      photo: "/leaders/wog-laura-rwodzi.jpg",
    },
    { role: "Administrator", name: "Teacher Jabulani", contact: "+27 62 811 2051" },
    {
      role: "Moderator — Media & Communication",
      name: "WOG Chiedza",
      contact: "+44 7921 393079",
    },
  ],
  // Photos for leaders/department heads & deputies, keyed by name.
  peoplePhotos: {
    "Apostle Karen Chingwanangwana": "/leaders/apostle-karen-chingwanangwana.jpg",
    "Elder Phionah": "/leaders/elder-phionah.jpg",
    "Elder Perseverance Hadebe": "/leaders/elder-perseverance-hadebe.jpg",
    "Bishop Lewin & Overseer Tecla Takavarasha": "/leaders/bishop-lewin-overseer-tecla-takavarasha.jpg",
    "Elder Wendy Tapera": "/leaders/elder-wendy-tapera.jpg",
    "Elder George Mbewe": "/leaders/elder-george-mbewe.jpg",
    "Apostle Ococo": "/leaders/apostle-ococo.png",
    "Evangelist Esther Shonhiwa": "/leaders/evangelist-esther-shonhiwa.jpg",
    "Evangelist Winnie": "/leaders/evangelist-winnie.jpg",
    "Pastor Margaret": "/leaders/pastor-margaret.png",
    "Prophetess Trinidad": "/leaders/prophetess-trinidad-mutandadzi.jpg",
    "Teacher Rose": "/leaders/teacher-rose.jpg",
  } as Record<string, string>,
  departments: [
    { name: "Media & Communication", head: "Teacher Rose", deputy: "MOG Matthew" },
    { name: "Healing & Deliverance", head: "Pastor Xoli", deputy: "Pastor Angela Mukuna" },
    {
      name: "Education / GSOM",
      head: "Evangelist Esther Shonhiwa",
      deputy: "Apostle Ococo & Prophetess Vivienne",
    },
    { name: "Hospitality", head: "Pastor Margaret" },
    { name: "Compassion", head: "Prophetess Trinidad" },
    { name: "Intercession", head: "Pastor Thoko", deputy: "Evangelist Nokuthula" },
    { name: "Country Representatives", head: "Evangelist Winnie", deputy: "Apostle Ococo" },
    { name: "Evangelism", head: "Apostle Ococo" },
  ],
  enquiryContacts: [
    { name: "Apostle Ococo", area: "General enquiries", contact: "Phone / WhatsApp — coming soon" },
    { name: "Teacher Faith", area: "School of Ministry", contact: "Phone / WhatsApp — coming soon" },
    { name: "Prophetess Vivienne", area: "Intercessors", contact: "Phone / WhatsApp — coming soon" },
  ],
  // Global School of Ministry — static fallback content for /school when the
  // school_programmes/school_intakes tables have no published rows yet.
  school: {
    name: "Talitha Cumi Global School of Ministry",
    shortName: "GSOM",
    enrolEmail: process.env.CONTACT_EMAIL ?? "info@talithacumiglobalmin.org",
    badges: ["100% online", "Self-paced", "Under mentorship", "Open to all believers"],
    defaultProgrammes: [
      {
        title: "Certificate in Theology",
        yearLabel: "Year 1 · Pastoral training",
        duration: "1 year",
        description:
          "Ten modules covering the ground a believer needs underfoot before teaching or leading anyone else. Taught online, at your own pace, under mentorship — the first year of formation toward serving as a pastor.",
        modules: [
          "Understanding Elohim",
          "Understanding Yeshua Jesus",
          "Holy Spirit",
          "The Five Fold Ministries",
          "Priesthood and Kingdoms",
          "Seasons and Kingdoms",
          "The 16 Fundamental Glorious Truths",
          "The 9 Fundamental Cs",
          "Marketplace Ministry",
          "Women in Ministry",
        ],
      },
      {
        title: "Diploma in Theology",
        yearLabel: "Year 2 · Continuing formation",
        duration: "1 year",
        description:
          "The second year builds on the Certificate — deeper study, assessed assignments and supervised ministry practice for those called further.",
        modules: [],
      },
    ],
  },
  ministries: [
    {
      name: "Worship & Music",
      description:
        "Leading the congregation into God's presence through spirit-filled praise and worship.",
      icon: "music",
    },
    {
      name: "Children's Ministry",
      description:
        "Nurturing the next generation with age-appropriate teaching of the Word in a safe, joyful environment.",
      icon: "children",
    },
    {
      name: "Youth & Young Adults",
      description:
        "Empowering young people to live boldly for Christ in their schools, campuses and workplaces.",
      icon: "youth",
    },
    {
      name: "Prayer & Intercession",
      description:
        "Standing in the gap for families, the church and the nation through consistent prayer.",
      icon: "prayer",
    },
    {
      name: "Outreach & Missions",
      description:
        "Taking the Gospel beyond our walls through evangelism, community care and missions support.",
      icon: "outreach",
    },
    {
      name: "Women of Grace",
      description:
        "A fellowship equipping women to flourish in faith, family and purpose.",
      icon: "women",
    },
    {
      name: "Men's Fellowship",
      description:
        "Building men of integrity who lead their homes and communities with godly character.",
      icon: "men",
    },
    {
      name: "Media & Technical",
      description:
        "Serving behind the scenes with sound, visuals, livestreams and digital communication.",
      icon: "media",
    },
  ],
};

export type SocialId = "facebook" | "whatsapp" | "instagram" | "twitter" | "tiktok" | "linkedin";
