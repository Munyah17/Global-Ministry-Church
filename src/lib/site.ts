export const site = {
  name: "Global Ministry Church",
  tagline: "Raising a people of faith, hope and love.",
  description:
    "Global Ministry Church is a Christ-centred family committed to worship, the Word, and transforming our community with the love of Jesus.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://globalministrychurch.org",
  email: process.env.CONTACT_EMAIL ?? "info@globalministrychurch.org",
  phone: "+263 71 234 5678",
  address: "123 Grace Avenue, Harare, Zimbabwe",
  serviceTimes: [
    { name: "Sunday Celebration Service", time: "Sundays · 9:00 AM" },
    { name: "Midweek Word & Prayer", time: "Wednesdays · 6:00 PM" },
    { name: "All-Night Vigil", time: "Last Friday of the month · 10:00 PM" },
  ],
  socials: [
    { id: "facebook", label: "Facebook", href: "https://facebook.com/globalministrychurch" },
    { id: "instagram", label: "Instagram", href: "https://instagram.com/globalministrychurch" },
    { id: "twitter", label: "Twitter / X", href: "https://x.com/globalminchurch" },
    { id: "tiktok", label: "TikTok", href: "https://tiktok.com/@globalministrychurch" },
    { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com/company/global-ministry-church" },
  ],
  nav: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Our Ministries", href: "/ministries" },
    { label: "News & Events", href: "/news" },
    { label: "Blog", href: "/blog" },
    { label: "Contact Us", href: "/contact" },
  ],
  bankTransfer: {
    bank: "Steward Bank",
    accountName: "Global Ministry Church",
    accountNumber: "1001234567",
    branch: "Harare Main",
    swift: "STBLZWHX",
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

export type SocialId = "facebook" | "instagram" | "twitter" | "tiktok" | "linkedin";
