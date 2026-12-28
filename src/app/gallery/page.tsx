"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Camera, Loader2 } from "lucide-react";
import { formatReadableDate } from "@/lib/utils";

export default function GalleryPage() {
  const albums = useQuery(api.hub.listPublishedAlbums);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#2E0B57] tracking-tight">
          Photo Gallery
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Relive our worship moments, thanksgiving services, and fellowship
          highlights.
        </p>
      </div>

      {albums === undefined ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading Sunday photo albums...
        </div>
      ) : albums.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Camera className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-bold text-slate-800">No Photo Albums Yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Sunday pictures uploaded by the media team will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {albums.map((album) => (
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
              <div className="absolute inset-0 bg-gradient-to-t from-[#140429]/95 via-[#140429]/40 to-transparent" />
              <span className="absolute top-4 right-4 bg-black/45 backdrop-blur-md border border-white/15 text-white text-xs font-semibold px-3 py-1 rounded-full">
                {album.photoCount} {album.photoCount === 1 ? "photo" : "photos"}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5 text-white transition-transform duration-300 group-hover:-translate-y-1">
                <div className="text-xs font-semibold text-amber-300">
                  {formatReadableDate(album.serviceDate)}
                </div>
                <h2 className="font-display font-bold text-xl text-white mt-0.5 leading-snug">
                  {album.title}
                </h2>
                {album.description && (
                  <p className="text-xs text-white/80 mt-1 line-clamp-2 leading-relaxed">
                    {album.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

