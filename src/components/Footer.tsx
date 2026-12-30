"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { ChurchLogoLockup } from "./ChurchLogoLockup";
import { FacebookIcon, InstagramIcon } from "./SocialIcons";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="bg-[#1E063B] text-purple-100/80 mt-auto pb-24 lg:pb-12 pt-20 border-t border-purple-400/15">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          <div className="lg:col-span-5 space-y-5">
            <ChurchLogoLockup variant="full" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                RCCG Jesus Dynasty
              </h2>
              <p className="text-xs uppercase tracking-[0.18em] text-amber-300 font-semibold mt-1">
                The Royal House • Youth Province 15 (YP15)
              </p>
            </div>
            <p className="text-sm text-purple-200/75 leading-relaxed max-w-md">
             The place where Kingdom Superstars are raised.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="https://www.instagram.com/rccgjesusdynasty/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-amber-400 hover:text-[#1E063B] text-xs font-semibold text-white transition-all duration-200"
              >
                <InstagramIcon className="w-4 h-4" />
                @rccgjesusdynasty
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
              </a>
              <a
                href="https://www.facebook.com/Rccgjesusdynasty/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-amber-400 hover:text-[#1E063B] text-xs font-semibold text-white transition-all duration-200"
              >
                <FacebookIcon className="w-4 h-4" />
                RCCG Jesus Dynasty TRH
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs uppercase tracking-[0.18em] text-purple-300/80 font-bold">
              Worship With Us
            </h3>
            <div className="flex items-start gap-3 text-sm text-purple-100/85 leading-relaxed">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
              <span>
                Opposite Goodness Castle 2, Musarchy Street, Harmony Estate, off
                Alabata Road (near FUNAAB Gate), Abeokuta, Ogun State.
              </span>
            </div>
            <div className="pt-1">
              <div className="text-xs uppercase tracking-wider text-purple-300/75">
                Services
              </div>
              <div className="text-base font-display font-bold text-white mt-0.5">
                Sundays at 8:00 AM
              </div>
               <div className="text-base font-display font-bold text-white mt-0.5">
                Wednesdays at 5:30 PM
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-purple-200/80 pt-1">
              <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <a
                href="tel:+2348161824624"
                className="hover:text-amber-300 transition-colors"
              >
                +234 816 182 4624
              </a>
              <span>/</span>
              <a
                href="tel:+2349011899546"
                className="hover:text-amber-300 transition-colors"
              >
                +234 901 189 9546
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs uppercase tracking-[0.18em] text-purple-300/80 font-bold">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/check-in", label: "Sunday Check-In" },
                { href: "/register", label: "First-Timer Registration" },
                { href: "/gallery", label: "Sunday Pictures" },
                { href: "/sermons", label: "Sermons Archive" },
                { href: "/announcements", label: "Announcements" },
                { href: "/prayer-feedback", label: "Prayer & Feedback" },
                { href: "/give", label: "Tithe & Offering" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-purple-100/80 hover:text-amber-300 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-purple-300/60">
          <span>
            © 2026 RCCG Jesus Dynasty (The Royal House) — YP15. All rights
            reserved.
          </span>
          <Link
            href="/admin"
            className="text-purple-200/75 hover:text-amber-300 transition-colors font-medium"
          >
            Pastor &amp; Welfare Staff Portal →
          </Link>
        </div>
      </div>
    </footer>
  );
}
