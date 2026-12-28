"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { ArrowLeft, Download, Loader2, X } from "lucide-react";
import { formatReadableDate } from "@/lib/utils";

function AlbumDetailContent({
  params,
}: {
  params: Promise<{ albumId: string }>;
}) {
  const { albumId } = use(params);
  const album = useQuery(api.hub.getAlbumWithPhotos, {
    albumId: albumId as Id<"photoAlbums">,
  });
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  if (album === undefined) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        Loading album...
      </div>
    );
  }

  if (!album) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#2E0B57]">Album not found</h1>
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 mt-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Link
        href="/gallery"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2E0B57] mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all albums
      </Link>

      <div className="mb-8">
        <p className="text-xs font-semibold text-amber-700">
          {formatReadableDate(album.serviceDate)} • {album.photos.length} photos
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57] mt-1">
          {album.title}
        </h1>
        {album.description && (
          <p className="text-sm text-slate-600 mt-1.5">{album.description}</p>
        )}
      </div>

      {album.photos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          No photos have been added to this album yet.
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
          {album.photos.map((photo) =>
            photo.url ? (
              <div
                key={photo._id}
                onClick={() => setLightboxUrl(photo.url)}
                className="break-inside-avoid rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer group relative"
              >
                <img
                  src={photo.url}
                  alt={photo.caption || album.title}
                  loading="lazy"
                  className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
            ) : null
          )}
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-end gap-2 mb-3">
              <a
                href={lightboxUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#2E0B57] font-semibold text-xs px-3.5 py-2 rounded-lg"
              >
                <Download className="w-4 h-4" />
                Download Photo
              </a>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="bg-white/15 hover:bg-white/25 text-white p-2 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxUrl}
              alt="Enlarged Sunday photo"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function AlbumDetailPage({
  params,
}: {
  params: Promise<{ albumId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading album...
        </div>
      }
    >
      <AlbumDetailContent params={params} />
    </Suspense>
  );
}
