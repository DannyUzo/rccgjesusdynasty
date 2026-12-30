"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Clock,
  MapPin,
  Pin,
} from "lucide-react";
import { formatReadableDate } from "@/lib/utils";
import { HeroCarousel } from "@/components/HeroCarousel";
import { FacebookIcon, InstagramIcon } from "@/components/SocialIcons";
import { AnonymousSubmissionWidget } from "@/components/AnonymousSubmissionWidget";

export default function HomePage() {
  const hubData = useQuery(api.hub.getHomeHubData);

  return (
    <div className="animate-fade-in bg-white">
      {/* 1. Full-Bleed Royal Purple Hero Carousel (Dedicated Church Photos) */}
      <HeroCarousel activeSession={hubData?.activeSession} />

      {/* 2. Clean 4-Column Quick Action Strip */}
      <section className="bg-[#F8F5FC] border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                href: "/check-in",
                kicker: "01 • Attendance",
                title: "Sunday Check-In",
                desc: "Enter today's unique code & grow your streak",
              },
              {
                href: "/gallery",
                kicker: "02 • Media",
                title: "Sunday Pictures",
                desc: "Browse & download service photo albums",
              },
              {
                href: "/sermons",
                kicker: "03 • Teachings",
                title: "Sermons Archive",
                desc: "Rewatch messages, scriptures & study notes",
              },
              {
                href: "/give",
                kicker: "04 • Generosity",
                title: "Tithe & Offering",
                desc: "Church bank accounts with one-tap copy",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white rounded-2xl p-5 border border-purple-100 hover:border-[#5B189A]/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6D28D9]">
                    {item.kicker}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-purple-300 group-hover:text-[#5B189A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <div className="mt-3">
                  <h2 className="font-display text-lg font-bold text-[#1E063B] group-hover:text-[#5B189A] transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. "Worship. Warmth. Word." Editorial Story Split with Real Church Photo */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A] bg-purple-50 px-3.5 py-1.5 rounded-full">
              Who We Are • The Royal House
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] text-[#1E063B]">
              Worship. Warmth. Word.
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              <strong>RCCG Jesus Dynasty (The Royal House)</strong> is a Young
              Adult and Youth parish under{" "}
              <strong>Youth Province 15 (YP15)</strong>, located right beside
              the Federal University of Agriculture, Abeokuta (FUNAAB).
            </p>
            <p className="text-base text-slate-600 leading-relaxed">
              Known as <em>Kingdom Superstars</em> and led by{" "}
              <strong>Pastor Wale Aboyeji</strong> under Zonal Pastor{" "}
              <strong>Faith Adewole</strong>, we exist to raise spiritually
              vibrant, academically excellent students and young adults—offering
              mentorship, exam support, accommodation assistance for freshers,
              and a loving church family.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-[#4C1182] hover:bg-[#3A0C66] text-white font-semibold text-sm px-6 py-3.5 rounded-full transition-colors shadow-sm"
              >
                Join The Royal House
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://www.instagram.com/rccgjesusdynasty/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#4C1182] hover:text-[#1E063B] transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
                @rccgjesusdynasty
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-3xl overflow-hidden shadow-xl shadow-purple-900/10 border border-purple-100">
              <img
                src="/photos/church-family.jpg"
                alt="RCCG Jesus Dynasty — Raising Kingdom Superstars"
                className="w-full h-auto object-cover"
              />
            </div>
            <p className="text-xs text-slate-500 text-center">
              Kingdom Superstars • RCCG Jesus Dynasty (Youth Province 15)
            </p>
          </div>
        </div>
      </section>

      {/* 4. Deep Royal Purple Band — 90% Annual Attendance & Church Streak */}
      <section className="py-20 sm:py-24 bg-gradient-to-br from-[#1E063B] via-[#340A61] to-[#1E063B] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,183,49,0.18),transparent_50%)]" />
        <div className="max-w-7xl mx-auto px-5 sm:px-8 relative">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              Weekly Attendance &amp; Pastoral Care
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.025em] mt-3 leading-[1.08]">
              Build your church streak. Aim for the 90% Award.
            </h2>
            <p className="text-base text-purple-100/85 mt-4 leading-relaxed">
              Every Sunday has a unique 4-character sanctuary code. Check in
              from your seat in under 10 seconds—we track your streak, celebrate
              90% attendance at year-end, and make sure nobody falls through the
              cracks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            {[
              {
                num: "01",
                title: "Register Once",
                body: "First-timers complete a quick profile with name, contact, student department, and optional photo.",
              },
              {
                num: "02",
                title: "Enter Sunday's Code",
                body: "Search your name or tap your saved profile, type the Sunday code displayed on screen, and you're checked in.",
              },
              {
                num: "03",
                title: "90% Award & Welfare Care",
                body: "Maintain 90%+ annual attendance to qualify for our December award. Miss 3 Sundays in a row and our Welfare team reaches out with love.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl bg-white/[0.06] border border-purple-300/15 p-7 hover:bg-white/[0.1] transition-colors"
              >
                <div className="font-mono text-xs font-bold text-amber-300 tracking-widest">
                  STEP {step.num}
                </div>
                <h3 className="font-display text-xl font-bold text-white mt-3">
                  {step.title}
                </h3>
                <p className="text-sm text-purple-100/80 mt-2 leading-relaxed">
                  {step.body}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <Link
              href="/check-in"
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#1E063B] font-bold text-sm px-7 py-4 rounded-full transition-colors shadow-lg shadow-black/20"
            >
              Mark Your Attendance Today
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Featured Projects, Programs & Notices */}
      <section className="py-20 sm:py-24 bg-[#F8F5FC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A]">
                Happening at The Royal House
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1E063B] mt-2">
                Featured Projects &amp; Programs
              </h2>
            </div>
            <Link
              href="/announcements"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4C1182] hover:text-[#1E063B] transition-colors"
            >
              All announcements <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 4 Official Program & Project Flyers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {[
              {
                image: "/programs/jehosaphat-praise.jpg",
                tag: "End of Year Thanksgiving",
                title: "Jehosaphat Praise 2026",
                meta: "13th Dec 2026 • 8:00 AM WAT • The Royal Voices & Guest Ministers",
                href: "/announcements",
                cta: "Event details",
              },
              {
                image: "/programs/community-service.jpg",
                tag: "Community Outreach",
                title: "Community Service Day",
                meta: "Dec 5th, 2026 • 4:30 PM • Musarchy Street & Environs",
                href: "/announcements",
                cta: "Be a part of this",
              },
              {
                image: "/carousel/slide-1.webp",
                tag: "Campus Service Highlight",
                title: "Freshers' Sunday — Fixed Eyes, Firm Steps",
                meta: "Proverbs 4:25–27 • Sundays at 8:00 AM, Harmony Estate",
                href: "/check-in",
                cta: "Mark attendance",
              },
              {
                image: "/carousel/slide-2.jpg",
                tag: "Student Care & Mentorship",
                title: "FUNAAB Aspirants Support",
                meta: "Exam mentorship, safe accommodation & spiritual growth",
                href: "/register",
                cta: "Join the family",
              },
            ].map((prog) => (
              <Link
                key={prog.title}
                href={prog.href}
                className="group relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#1E063B] shadow-md hover:shadow-2xl transition-all duration-300 block"
              >
                <img
                  src={prog.image}
                  alt={prog.title}
                  className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                {/* Smooth bottom gradient scrim for effortless text contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#140429]/95 via-[#140429]/45 to-transparent transition-opacity duration-300" />

                {/* Top tag pill */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="inline-block px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {prog.tag}
                  </span>
                </div>

                {/* Smoothly overlaid bottom text */}
                <div className="absolute inset-x-0 bottom-0 p-5 text-white transition-transform duration-300 group-hover:-translate-y-1">
                  <h3 className="font-display font-bold text-lg sm:text-xl leading-snug text-white drop-shadow-xs">
                    {prog.title}
                  </h3>
                  <p className="text-xs text-white/80 mt-1.5 leading-relaxed line-clamp-2">
                    {prog.meta}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 mt-3 group-hover:gap-2 transition-all">
                    {prog.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Live Church Notice Board Strip */}
          <div className="bg-white rounded-3xl border border-purple-100 shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#5B189A]">
                Church Notice Board
              </div>
              <Link
                href="/announcements"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4C1182] hover:underline"
              >
                View All Announcements <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!hubData?.announcements || hubData.announcements.length === 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#1E063B]">
                    Sunday Celebration Service — 8:00 AM
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    Join us every Sunday at Opposite Goodness Castle 2, Musarchy
                    Street, Harmony Estate (near FUNAAB Gate). Remember to check
                    in with today&apos;s unique Sunday code!
                  </p>
                </div>
                <Link
                  href="/check-in"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#4C1182] hover:bg-[#3A0C66] text-white font-semibold text-xs shrink-0 transition-colors"
                >
                  Mark Attendance <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-purple-100">
                {hubData.announcements.slice(0, 3).map((item) => (
                  <div
                    key={item._id}
                    className="pt-4 md:pt-0 md:pl-6 first:pt-0 first:md:pl-0"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      {item.isPinned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          <Pin className="w-2.5 h-2.5" /> Pinned
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-purple-700">
                        {item.category}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#1E063B]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. Sermons & Sunday Pictures */}
      <section className="py-20 sm:py-24 bg-white border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
          {/* Latest Sermons */}
          <div>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A]">
                  Listen &amp; Study
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1E063B] mt-1">
                  Latest Sermons
                </h2>
              </div>
              <Link
                href="/sermons"
                className="text-sm font-bold text-[#4C1182] hover:text-[#1E063B] inline-flex items-center gap-1"
              >
                All sermons <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!hubData?.latestSermons || hubData.latestSermons.length === 0 ? (
              <div className="rounded-2xl border border-purple-100 bg-[#F8F5FC]/60 p-8 text-sm text-slate-600">
                Recent Sunday messages and sermon notes published by the media
                team will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {hubData.latestSermons.map((sermon) => (
                  <Link
                    key={sermon._id}
                    href={`/sermons?selected=${sermon._id}`}
                    className="group rounded-2xl border border-purple-100 hover:border-[#5B189A] p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                      <span className="font-bold uppercase tracking-wider text-[#5B189A]">
                        {sermon.series}
                      </span>
                      <span>{formatReadableDate(sermon.date)}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#1E063B] group-hover:text-[#5B189A] transition-colors">
                      {sermon.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2">
                      {sermon.preacher} • {sermon.scripture}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Sunday Pictures */}
          <div>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A]">
                  Captured Moments
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1E063B] mt-1">
                  Sunday Pictures
                </h2>
              </div>
              <Link
                href="/gallery"
                className="text-sm font-bold text-[#4C1182] hover:text-[#1E063B] inline-flex items-center gap-1"
              >
                All photo albums <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {!hubData?.latestAlbums || hubData.latestAlbums.length === 0 ? (
              <div className="rounded-2xl border border-purple-100 bg-[#F8F5FC]/60 p-8 text-sm text-slate-600">
                Sunday photo albums uploaded after service will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {hubData.latestAlbums.map((album) => (
                  <Link
                    key={album._id}
                    href={`/gallery/${album._id}`}
                    className="group relative aspect-[4/3] rounded-3xl overflow-hidden bg-[#1E063B] shadow-md hover:shadow-2xl transition-all duration-300 block"
                  >
                    {album.coverUrl ? (
                      <img
                        src={album.coverUrl}
                        alt={album.title}
                        className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                    ) : (
                      <div className="absolute inset-0 h-full w-full flex items-center justify-center text-purple-300/60">
                        <Camera className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#140429]/95 via-[#140429]/35 to-transparent" />
                    <span className="absolute top-3.5 right-3.5 bg-black/45 backdrop-blur-md border border-white/15 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                      {album.photoCount}{" "}
                      {album.photoCount === 1 ? "photo" : "photos"}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white transition-transform duration-300 group-hover:-translate-y-0.5">
                      <p className="text-[11px] font-semibold text-amber-300">
                        {formatReadableDate(album.serviceDate)}
                      </p>
                      <h3 className="font-display font-bold text-base text-white truncate mt-0.5">
                        {album.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Anonymous Prayer Points & Feedback Section */}
      <section id="prayer-feedback" className="py-20 sm:py-24 bg-[#F8F5FC] border-b border-purple-100">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A]">
              We Are Here For You
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1E063B] mt-2">
              Prayer Points &amp; Anonymous Feedback
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xl mx-auto">
              Need someone to agree with you in prayer, or have a suggestion to
              make our church even better? Both tabs are 100% anonymous.
            </p>
          </div>

          <AnonymousSubmissionWidget />
        </div>
      </section>

      {/* 8. "Worship With Us" Location & Socials Band */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A]">
              Plan Your Visit
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.025em] text-[#1E063B]">
              Worship with us this Sunday.
            </h2>
            <div className="pt-2 space-y-3 text-slate-700">
              <div className="flex items-start gap-3 text-base">
                <MapPin className="w-5 h-5 text-[#5B189A] shrink-0 mt-0.5" />
                <span>
                  Opposite Goodness Castle 2, Musarchy Street, Harmony Estate,
                  off Alabata Road (near FUNAAB Gate), Abeokuta, Ogun State.
                </span>
              </div>
              <div className="flex items-center gap-3 text-base font-semibold text-[#1E063B]">
                <Clock className="w-5 h-5 text-[#5B189A] shrink-0" />
                <span>Sunday Celebration Service — 8:00 AM</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3">
            <a
              href="https://www.instagram.com/rccgjesusdynasty/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-6 py-4 rounded-2xl bg-white border border-purple-100 hover:border-[#5B189A] hover:shadow-md transition-all group"
            >
              <div className="flex items-center gap-3">
                <InstagramIcon className="w-5 h-5 text-[#5B189A]" />
                <div>
                  <div className="font-display font-bold text-sm text-[#1E063B]">
                    Instagram
                  </div>
                  <div className="text-xs text-slate-500">
                    @rccgjesusdynasty
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-purple-300 group-hover:text-[#5B189A]" />
            </a>

            <a
              href="https://www.facebook.com/Rccgjesusdynasty/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-6 py-4 rounded-2xl bg-white border border-purple-100 hover:border-[#5B189A] hover:shadow-md transition-all group"
            >
              <div className="flex items-center gap-3">
                <FacebookIcon className="w-5 h-5 text-[#5B189A]" />
                <div>
                  <div className="font-display font-bold text-sm text-[#1E063B]">
                    Facebook
                  </div>
                  <div className="text-xs text-slate-500">
                    RCCG JESUS DYNASTY TRH
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-purple-300 group-hover:text-[#5B189A]" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
