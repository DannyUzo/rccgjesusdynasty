"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from "lucide-react";

type HeroSlide = {
  id: string;
  imageUrl: string;
  mobileImageUrl?: string;
  eyebrow: string;
  headlineTop: string;
  rotatingWord: string;
  subtitle: string;
};

// Versioned URLs (?v=2) ensure browsers load the crisp, natural-tone photos immediately
const HERO_SLIDES: HeroSlide[] = [
  {
    id: "royal-family",
    imageUrl: "/hero-slides/slide-1.jpg?v=2",
    eyebrow: "RCCG Jesus Dynasty • Youth Province 15",
    headlineTop: "Raising Kingdom",
    rotatingWord: "Superstars.",
    subtitle:
      "Welcome to The Royal House — Sundays at 8:00 AM near FUNAAB Gate, Abeokuta.",
  },
  {
    id: "welcome-home",
    imageUrl: "/hero-slides/slide-2.jpg?v=2",
    mobileImageUrl: "/hero-slides/slide-2-mobile.jpg",
    eyebrow: "The Royal House • Everyone Is Welcome",
    headlineTop: "A warm family built to",
    rotatingWord: "belong.",
    subtitle:
      "From your very first Sunday, experience genuine warmth, mentorship, and Christ-centered community.",
  },
  {
    id: "worship-praise",
    imageUrl: "/hero-slides/slide-3.jpg?v=2",
    eyebrow: "Sunday Celebration • 8:00 AM",
    headlineTop: "Unfiltered, heartfelt",
    rotatingWord: "worship.",
    subtitle:
      "Lifting up the name of Jesus together in spirit and in truth every Sunday morning.",
  },
  {
    id: "the-word",
    imageUrl: "/hero-slides/slide-4.jpg?v=2",
    eyebrow: "Hebrews 13:8 • The Unchanging Word",
    headlineTop: "Rooted deeply in",
    rotatingWord: "the Word.",
    subtitle:
      "Practical, Spirit-filled biblical teaching that equips students and young adults to thrive.",
  },
  {
    id: "deep-prayer",
    imageUrl: "/hero-slides/slide-5.jpg?v=2",
    eyebrow: "Encountering God's Presence",
    headlineTop: "Moments of sincere",
    rotatingWord: "prayer.",
    subtitle:
      "Seeking God together and standing in faith for our campus, our families, and our generation.",
  },
  {
    id: "growing-together",
    imageUrl: "/hero-slides/slide-6.jpg?v=2",
    eyebrow: "FUNAAB & FUMMSA Youth Parish",
    headlineTop: "A generation rising to",
    rotatingWord: "grow.",
    subtitle:
      "Mark your weekly Sunday attendance, build your church streak, and stay connected with The Royal House.",
  },
  {
    id: "ministration",
    imageUrl: "/hero-slides/slide-7.jpg?v=2",
    eyebrow: "Harmony Estate • Off Alabata Road",
    headlineTop: "Empowered to",
    rotatingWord: "shine.",
    subtitle:
      "Join us this Sunday at 8:00 AM — Opposite Goodness Castle 2, Musarchy Street, Harmony Estate.",
  },
];

type FullBleedHeroProps = {
  activeSession?: {
    _id: string;
    title: string;
    date: string;
  } | null;
};

export function HeroCarousel({ activeSession }: FullBleedHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = activeIndex % HERO_SLIDES.length;

  const next = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prev = useCallback(() => {
    setActiveIndex(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(next, 5500);
    return () => clearInterval(timer);
  }, [paused, next]);

  const current = HERO_SLIDES[safeIndex];

  return (
    <section
      className="relative w-full h-[90vh] min-h-[640px] max-h-[920px] bg-[#140429] text-white overflow-hidden flex flex-col justify-between"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Full-Bleed 7-Slide Real Church Photography Carousel */}
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === safeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <picture className="block h-full w-full">
              {slide.mobileImageUrl && (
                <source
                  media="(max-width: 767px)"
                  srcSet={slide.mobileImageUrl}
                />
              )}
              <img
                src={slide.imageUrl}
                alt={slide.eyebrow}
                className={`h-full w-full object-cover bg-blend-overlay object-center ${
                  isActive ? "animate-ken-burns" : ""
                }`}
              />
                          {/* Single uniform translucent overlay — zero banding or top/bottom mismatch */}
            <div className="absolute inset-0 bg-purple-900/55" />

            </picture>
          </div>
        );
      })}

      {/* Single continuous cinema radial vignette — zero harsh bands or seams */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(16, 4, 34, 0.34) 0%, rgba(16, 4, 34, 0.62) 100%)",
        }}
      />

      {/* Top spacer for floating transparent navbar */}
      <div className="h-20 shrink-0" />

      {/* Centered Editorial Cinema Title Block with Per-Slide Copy */}
      <div className="relative z-20 max-w-4xl w-full mx-auto px-5 sm:px-8 text-center flex flex-col items-center">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
          <p className="text-xs sm:text-sm uppercase tracking-[0.24em] text-amber-300 font-bold [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]">
            {current.eyebrow}
          </p>
          {activeSession && (
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-xs font-semibold backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live: {activeSession.title}
            </span>
          )}
        </div>

        <div key={current.id} className="animate-fade-in-up">
          <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-[-0.03em] leading-[1.06] text-white [text-shadow:0_4px_24px_rgba(0,0,0,0.45)]">
            {current.headlineTop}{" "}
            <span className="text-amber-300 inline-block">
              {current.rotatingWord}
            </span>
          </h1>

          <p className="mt-5 text-sm sm:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed [text-shadow:0_2px_14px_rgba(0,0,0,0.5)]">
            {current.subtitle}
          </p>
        </div>

        {/* Harmonious Pure White + Frosted Glass CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/check-in"
            className="inline-flex items-center gap-2 bg-white hover:bg-amber-300 text-[#1E063B] font-bold px-7 py-3.5 rounded-full text-sm sm:text-base transition-all duration-200 shadow-xl shadow-black/25 hover:-translate-y-0.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Mark Sunday Attendance
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/35 backdrop-blur-md font-semibold px-7 py-3.5 rounded-full text-sm sm:text-base transition-all duration-200"
          >
            <UserPlus className="w-4 h-4" />
            I&apos;m New Here
          </Link>
        </div>
      </div>

      {/* Minimal Bottom Carousel Bar */}
      <div className="relative z-20 max-w-7xl w-full mx-auto px-5 sm:px-8 pb-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-white/80 tracking-widest">
            0{safeIndex + 1} / 0{HERO_SLIDES.length}
          </span>
          <div className="flex items-center gap-1.5">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}: ${s.headlineTop} ${s.rotatingWord}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1 rounded-full transition-all duration-300 overflow-hidden ${
                  idx === safeIndex
                    ? "w-10 sm:w-12 bg-white/35"
                    : "w-4 bg-white/30 hover:bg-white/60"
                }`}
              >
                {idx === safeIndex && (
                  <span
                    key={`${safeIndex}-${paused}`}
                    className={`block h-full w-full bg-white rounded-full ${
                      paused ? "" : "animate-carousel-progress"
                    }`}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/25 text-white border border-white/25 flex items-center justify-center transition-colors backdrop-blur-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/25 text-white border border-white/25 flex items-center justify-center transition-colors backdrop-blur-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
