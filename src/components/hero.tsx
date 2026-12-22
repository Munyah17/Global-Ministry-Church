"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { HeroSlide } from "@/lib/hero-slides";
import { ArrowRightIcon, HeartIcon } from "./icons";

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const go = useCallback(
    (n: number) => setIndex((i) => (i + n + count) % count),
    [count]
  );

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => go(1), 8000);
    return () => clearInterval(t);
  }, [go, count]);

  if (count === 0) return null;
  const active = Math.min(index, count - 1);
  const slide = slides[active];

  return (
    <section className="relative w-full overflow-hidden bg-navy-950">
      {/* stacked backgrounds — crossfade */}
      {slides.map((s, i) => (
        <div
          key={s.id}
          aria-hidden={i !== active}
          className={`absolute inset-0 transition-opacity duration-1000 ${i === active ? "opacity-100" : "opacity-0"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.image}
            alt=""
            className="absolute inset-0 h-full w-full scale-105 object-cover blur-[2px]"
          />
          {/* translucent overlay — darkness configurable per slide (0–100) */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(100deg, rgba(6,15,51,${(0.94 * (s.overlay / 100)).toFixed(2)}) 5%, rgba(6,15,51,${(0.68 * (s.overlay / 100)).toFixed(2)}) 50%, rgba(6,15,51,${(0.35 * (s.overlay / 100)).toFixed(2)}) 100%)`,
            }}
          />
        </div>
      ))}

      {/* text content */}
      <div className="container-site relative flex min-h-[440px] flex-col justify-center py-14 sm:min-h-[520px] sm:py-16">
        <div key={active} className="max-w-2xl text-white">
          <h1 className="font-display text-[clamp(1.6rem,4.2vw,3rem)] font-extrabold leading-[1.15]">
            {slide.title}
          </h1>
          {slide.description && (
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
              {slide.description}
            </p>
          )}
          {(slide.cta1Label || slide.cta2Label) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {slide.cta1Label && slide.cta1Href && (
                <Link href={slide.cta1Href} className="btn-primary !rounded-xl">
                  {slide.cta1Label} <ArrowRightIcon className="h-4 w-4" />
                </Link>
              )}
              {slide.cta2Label && slide.cta2Href && (
                <Link
                  href={slide.cta2Href}
                  className="btn-ghost-light !rounded-xl !border-2 !border-gold-400/80 !text-gold-300 hover:!bg-gold-400 hover:!text-navy-950"
                >
                  <HeartIcon className="h-4 w-4" /> {slide.cta2Label}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {count > 1 && (
        <>
          {/* arrows */}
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
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === active ? "w-6 bg-gold-400" : "w-1.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
