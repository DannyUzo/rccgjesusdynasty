"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Calendar, Loader2, Megaphone, Pin } from "lucide-react";
import { formatReadableDate } from "@/lib/utils";

export default function AnnouncementsPage() {
  const announcements = useQuery(api.hub.listPublishedAnnouncements);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#2E0B57] tracking-tight">
          Church Announcements
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Stay updated on upcoming programs, vigils, student fellowships, and
          special services.
        </p>
      </div>

      {announcements === undefined ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading announcements...
        </div>
      ) : announcements.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-bold text-slate-800">No Active Announcements</h2>
          <p className="text-sm text-slate-500 mt-1">
            Check back soon for church updates and upcoming events.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((item) => (
            <div
              key={item._id}
              className={`bg-white border rounded-2xl p-6 shadow-xs ${
                item.isPinned
                  ? "border-amber-300 ring-1 ring-amber-200/70"
                  : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {item.isPinned && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                    <Pin className="w-3 h-3" /> Pinned
                  </span>
                )}
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {item.category}
                </span>
                {item.eventDate && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 ml-auto">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatReadableDate(item.eventDate)}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-[#2E0B57]">{item.title}</h2>
              <p className="text-sm text-slate-700 mt-2 whitespace-pre-line leading-relaxed">
                {item.body}
              </p>

              {item.ctaUrl && item.ctaLabel && (
                <div className="mt-4">
                  <Link
                    href={item.ctaUrl}
                    className="inline-flex items-center gap-1.5 bg-[#2E0B57] hover:bg-[#4C1182] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
                  >
                    {item.ctaLabel} →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

