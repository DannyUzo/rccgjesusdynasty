"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  HeartHandshake,
  Home,
  Megaphone,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isConvexConfigured } from "./ConvexClientProvider";
import { ChurchLogoLockup } from "./ChurchLogoLockup";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/check-in", label: "Check-In", icon: CheckCircle2 },
  { href: "/gallery", label: "Pictures", icon: Camera },
  { href: "/sermons", label: "Sermons", icon: PlayCircle },
  { href: "/announcements", label: "Notices", icon: Megaphone },
  { href: "/give", label: "Give", icon: HeartHandshake },
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname?.startsWith("/admin")) return null;

  const isHome = pathname === "/";

  return (
    <>
      {!isConvexConfigured && (
        <div className="relative z-50 bg-amber-400 text-[#1E063B] text-xs font-semibold px-4 py-2 text-center">
          Run{" "}
          <code className="font-mono bg-black/10 px-1.5 py-0.5 rounded">
            npx convex dev
          </code>{" "}
          to connect live attendance, gallery, and admin features.
        </div>
      )}

      <header
        className={cn(
          "z-40 w-full transition-all duration-300",
          isHome ? "fixed top-0 inset-x-0" : "sticky top-0",
          isHome && !scrolled
            ? "bg-transparent text-white"
            : "bg-[#1E063B]/95 backdrop-blur-xl text-white border-b border-purple-300/15 shadow-lg shadow-[#1E063B]/20"
        )}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3.5 group">
            <ChurchLogoLockup variant="navbar" />
            <div className="leading-tight">
              <div className="font-display font-bold tracking-tight text-base sm:text-lg text-white">
                RCCG Jesus Dynasty
              </div>
              <div className="text-[11px] uppercase tracking-[0.16em] text-amber-300 font-bold">
                The Royal House • YP15
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
                    active
                      ? "text-white font-semibold underline underline-offset-6"
                      : "text-purple-100/80 hover:text-white hover:bg-white/10"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/check-in"
              className="hidden sm:inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#1E063B] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full transition-all duration-200 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark Attendance
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-purple-100 shadow-[0_-4px_20px_rgba(30,6,59,0.08)]">
        <div className="grid grid-cols-5 h-16">
          {[
            NAV_ITEMS[0],
            NAV_ITEMS[1],
            NAV_ITEMS[2],
            NAV_ITEMS[3],
            NAV_ITEMS[5],
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-[#4C1182] font-bold" : "text-slate-500"
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5 transition-transform duration-200",
                    active ? "text-[#5B189A] scale-110" : "text-slate-400"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
