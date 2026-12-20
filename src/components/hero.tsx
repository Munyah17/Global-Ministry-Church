"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRightIcon, CheckIcon, HeartIcon } from "./icons";

type Slide = {
  eyebrow: string;
  titleA: string;
  titleB: string;
  desc: string;
  cta1: { label: string; href: string };
  cta2: { label: string; href: string };
  checks: string[];
};

const SLIDES: Slide[] = [
  {
    eyebrow: "Global Ministry Church",
    titleA: "A place to belong.",
    titleB: "Become who God called you.",
    desc: "Join a family of believers growing in faith, serving our community and sharing the hope of Jesus Christ.",
    cta1: { label: "Plan a visit", href: "/contact" },
    cta2: { label: "Explore ministries", href: "/ministries" },
    checks: ["Sunday celebration", "Midweek prayer", "All-night vigil"],
  },
  {
    eyebrow: "Upcoming event",
    titleA: "Cross into the new year",
    titleB: "in God's presence.",
    desc: "Worship, the Word, testimony and thanksgiving — crossover service on 31 December. Come expecting a fresh word.",
    cta1: { label: "Save my seat", href: "/contact" },
    cta2: { label: "All events", href: "/news" },
    checks: ["31 Dec · 10:00 PM", "Main auditorium", "Free entry"],
  },
];

const SIDE_CARDS = [
  {
    eyebrow: "Join us Sunday",
    titleA: "Celebration",
    titleB: "service.",
    desc: "Every Sunday · 9:00 AM — come as you are.",
    cta: { label: "Plan a visit", href: "/contact" },
    overlay:
      "linear-gradient(150deg, rgba(12,21,38,0.88) 10%, rgba(12,21,38,0.45) 55%, rgba(201,162,39,0.35))",
    pos: "80% 30%",
  },
  {
    eyebrow: "Partner with us",
    titleA: "Give &",
    titleB: "support.",
    desc: "Tithes, offerings & donations — secure online giving.",
    cta: { label: "Give now", href: "/donate" },
    overlay:
      "linear-gradient(150deg, rgba(12,21,38,0.9) 10%, rgba(51,66,96,0.5) 60%, rgba(12,21,38,0.3))",
    pos: "25% 70%",
  },
];

export function Hero() {
  const [index, setIndex] = useState(0);
  const go = useCallback((n: number) => setIndex((i) => (i + n + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    const t = setInterval(() => go(1), 8000);
    return () => clearInterval(t);
  }, [go]);

  const slide = SLIDES[index];

  return (
    <section className="bg-cream">
      <div className="w-full px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="grid gap-4 min-[560px]:grid-cols-3">
          {/* ── Main hero (2/3) ── */}
          <div className="relative overflow-hidden rounded-2xl min-[560px]:col-span-2">
            <div
              aria-hidden
              className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
              style={{ backgroundImage: "url(/hero-bg.svg)" }}
            />
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(100deg, rgba(10,19,34,0.92) 5%, rgba(10,19,34,0.62) 50%, rgba(10,19,34,0.25) 100%)",
              }}
            />

            <div className="relative flex min-h-[326px] flex-col justify-center px-6 py-11 text-white sm:min-h-[355px] sm:px-12">
              <p key={`e-${index}`} className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-gold-300">
                {slide.eyebrow}
              </p>
              <h1 className="font-display mt-4 max-w-xl text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-[3rem]">
                {slide.titleA}
                <br />
                <span className="text-gold-400">{slide.titleB}</span>
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
                {slide.desc}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={slide.cta1.href}
                  className="btn-primary !rounded-xl"
                >
                  {slide.cta1.label} <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href={slide.cta2.href}
                  className="btn-ghost-light !rounded-xl !border-2"
                >
                  {slide.cta2.label}
                </Link>
                <Link
                  href="/donate"
                  className="btn-ghost-light !rounded-xl !border-2 !border-gold-400/80 !text-gold-300 hover:!bg-gold-400 hover:!text-navy-950"
                >
                  <HeartIcon className="h-4 w-4" /> Donate
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-7 gap-y-2 text-xs font-medium text-white/75 sm:text-sm">
                {slide.checks.map((c) => (
                  <span key={c} className="inline-flex items-center gap-2">
                    <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white/15">
                      <CheckIcon className="h-3 w-3 text-gold-300" />
                    </span>
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {/* carousel arrows */}
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => go(-1)}
              className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/40 p-2 text-white/80 backdrop-blur-sm transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => go(1)}
              className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/40 p-2 text-white/80 backdrop-blur-sm transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* dots */}
            <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-6 bg-gold-400" : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* ── Side banners (1/3, stacked) ── */}
          <div className="grid gap-4 grid-rows-2">
            {SIDE_CARDS.map((card) => (
              <div key={card.eyebrow} className="relative flex min-h-48 flex-col justify-end overflow-hidden rounded-2xl p-4 text-white sm:p-5 lg:min-h-0 lg:p-6">
                <div
                  aria-hidden
                  className="absolute inset-0 bg-cover"
                  style={{
                    backgroundImage: "url(/hero-bg.svg)",
                    backgroundPosition: card.pos,
                  }}
                />
                <div aria-hidden className="absolute inset-0" style={{ background: card.overlay }} />
                <div className="relative">
                  <p className="text-[0.6rem] font-bold uppercase tracking-[0.25em] text-white/70">
                    {card.eyebrow}
                  </p>
                  <p className="font-display mt-1.5 text-xl font-extrabold leading-tight lg:text-2xl">
                    {card.titleA} <span className="text-gold-400">{card.titleB}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/75">{card.desc}</p>
                  <Link
                    href={card.cta.href}
                    className="mt-4 inline-flex w-fit items-center rounded-full bg-gold-500 px-5 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-gold-400"
                  >
                    {card.cta.label}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
