"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  BookOpen,
  Headphones,
  Loader2,
  PlayCircle,
  Search,
} from "lucide-react";
import { formatReadableDate } from "@/lib/utils";

export default function SermonsPage() {
  const [search, setSearch] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const sermons = useQuery(api.hub.listPublishedSermons, {
    search: search.trim() || undefined,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#2E0B57] tracking-tight">
            Sermons Archive
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Rewatch Sunday messages, study scripture references, and review
            sermon notes.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sermon title..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      {sermons === undefined ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading sermons...
        </div>
      ) : sermons.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <PlayCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-bold text-slate-800">No Sermons Found</h2>
          <p className="text-sm text-slate-500 mt-1">
            Try a different search term or check back after Sunday service.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sermons.map((sermon) => (
            <article
              key={sermon._id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col"
            >
              {/* YouTube Lite Embed */}
              {sermon.youtubeId && (
                <div className="aspect-video bg-slate-900 relative">
                  {playingId === sermon._id ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${sermon.youtubeId}?autoplay=1`}
                      title={sermon.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingId(sermon._id)}
                      className="w-full h-full relative group"
                    >
                      <img
                        src={`https://img.youtube.com/vi/${sermon.youtubeId}/hqdefault.jpg`}
                        alt={sermon.title}
                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="h-14 w-14 rounded-full bg-amber-400 text-[#2E0B57] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <PlayCircle className="w-8 h-8" />
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              )}

              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800">
                    {sermon.series}
                  </span>
                  <span className="text-slate-500">
                    {formatReadableDate(sermon.date)}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-[#2E0B57]">
                  {sermon.title}
                </h2>
                <p className="text-xs font-medium text-slate-600 mt-1">
                  Preacher: {sermon.preacher}
                </p>

                <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg w-fit">
                  <BookOpen className="w-3.5 h-3.5" />
                  {sermon.scripture}
                </div>

                {sermon.notesMarkdown && (
                  <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                    {sermon.notesMarkdown}
                  </div>
                )}

                {sermon.audioUrl && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <a
                      href={sermon.audioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E0B57] hover:text-amber-700"
                    >
                      <Headphones className="w-4 h-4" />
                      Listen / Download Audio →
                    </a>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

