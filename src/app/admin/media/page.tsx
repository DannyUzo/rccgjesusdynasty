"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth } from "@/components/AdminAuthContext";
import {
  Camera,
  HeartHandshake,
  Loader2,
  Megaphone,
  PlayCircle,
  Trash2,
  Upload,
} from "lucide-react";
import { compressImageFile } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type PendingDelete = {
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
};

type Tab = "gallery" | "sermons" | "announcements" | "giving";

export default function AdminMediaPage() {
  const { token } = useAdminAuth();
  const [tab, setTab] = useState<Tab>("gallery");

  const albums = useQuery(api.hub.listAlbumsAdmin, token ? { token } : "skip");
  const sermons = useQuery(
    api.hub.listSermonsAdmin,
    token ? { token } : "skip"
  );
  const announcements = useQuery(
    api.hub.listAnnouncementsAdmin,
    token ? { token } : "skip"
  );
  const accounts = useQuery(
    api.hub.listGivingAccountsAdmin,
    token ? { token } : "skip"
  );

  const generateUploadUrl = useMutation(api.members.generateUploadUrl);
  const createAlbum = useMutation(api.hub.createAlbum);
  const addPhotosToAlbum = useMutation(api.hub.addPhotosToAlbum);
  const deleteAlbum = useMutation(api.hub.deleteAlbum);
  const createSermon = useMutation(api.hub.createSermon);
  const deleteSermon = useMutation(api.hub.deleteSermon);
  const createAnnouncement = useMutation(api.hub.createAnnouncement);
  const deleteAnnouncement = useMutation(api.hub.deleteAnnouncement);
  const createGivingAccount = useMutation(api.hub.createGivingAccount);
  const deleteGivingAccount = useMutation(api.hub.deleteGivingAccount);

  // Gallery state
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumDate, setAlbumDate] = useState("");
  const [albumDesc, setAlbumDesc] = useState("");
  const [uploadingAlbumId, setUploadingAlbumId] = useState<string | null>(null);

  // Sermon state
  const [sermonTitle, setSermonTitle] = useState("");
  const [preacher, setPreacher] = useState("Pastor-in-Charge");
  const [series, setSeries] = useState("Sunday Service");
  const [sermonDate, setSermonDate] = useState("");

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setAlbumDate(today);
    setSermonDate(today);
  }, []);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [scripture, setScripture] = useState("");
  const [notes, setNotes] = useState("");

  // Announcement state
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annCategory, setAnnCategory] = useState("Church Life");
  const [annPinned, setAnnPinned] = useState(false);

  // Giving state
  const [category, setCategory] = useState("Tithe & Offering");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("RCCG Jesus Dynasty");
  const [accountNumber, setAccountNumber] = useState("");
  const [givingNote, setGivingNote] = useState("");

  // Delete confirmation modal state
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await pendingDelete.onConfirm();
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleBulkPhotoUpload(
    albumId: Id<"photoAlbums">,
    files: FileList | null
  ) {
    if (!token || !files || files.length === 0) return;
    setUploadingAlbumId(albumId);
    try {
      const uploadedItems: { storageId: Id<"_storage"> }[] = [];
      for (const file of Array.from(files)) {
        const compressed = await compressImageFile(file, 1600, 0.8);
        const url = await generateUploadUrl();
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": compressed.type || "image/webp" },
          body: compressed,
        });
        if (res.ok) {
          const { storageId } = (await res.json()) as {
            storageId: Id<"_storage">;
          };
          uploadedItems.push({ storageId });
        }
      }
      if (uploadedItems.length > 0) {
        await addPhotosToAlbum({ token, albumId, items: uploadedItems });
      }
    } finally {
      setUploadingAlbumId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57]">
          Church Hub CMS &amp; Giving
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Publish Sunday picture albums, sermons, church announcements, and
          tithe &amp; offering accounts.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "gallery", label: "Sunday Pictures", icon: Camera },
            { id: "sermons", label: "Sermons", icon: PlayCircle },
            { id: "announcements", label: "Announcements", icon: Megaphone },
            { id: "giving", label: "Tithe & Offering", icon: HeartHandshake },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id
                  ? "bg-[#2E0B57] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* GALLERY TAB */}
      {tab === "gallery" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await createAlbum({
                token,
                title: albumTitle,
                serviceDate: albumDate,
                description: albumDesc || undefined,
                isPublished: true,
              });
              setAlbumTitle("");
              setAlbumDesc("");
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <h2 className="font-bold text-[#2E0B57]">
              Create Sunday Photo Album
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={albumTitle}
                onChange={(e) => setAlbumTitle(e.target.value)}
                placeholder="Album title (e.g. Thanksgiving Sunday)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="date"
                required
                value={albumDate}
                onChange={(e) => setAlbumDate(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <input
              type="text"
              value={albumDesc}
              onChange={(e) => setAlbumDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="bg-[#2E0B57] hover:bg-[#4C1182] text-white font-bold text-xs px-5 py-2.5 rounded-xl"
            >
              Create Album
            </button>
          </form>

          <div className="space-y-3">
            {albums?.map((album) => (
              <div
                key={album._id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-bold text-[#2E0B57]">{album.title}</h3>
                  <p className="text-xs text-slate-500">
                    {album.serviceDate} • {album.photoCount} photos
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#2E0B57] font-bold text-xs px-3.5 py-2 rounded-xl">
                    {uploadingAlbumId === album._id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        Upload Photos
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleBulkPhotoUpload(album._id, e.target.files)
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Delete album ${album.title}`}
                    onClick={() =>
                      token &&
                      setPendingDelete({
                        title: "Delete Photo Album?",
                        description: `This will permanently delete "${album.title}" and all ${album.photoCount} photo(s) inside it. This action cannot be undone.`,
                        onConfirm: async () => {
                          await deleteAlbum({ token, albumId: album._id });
                        },
                      })
                    }
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERMONS TAB */}
      {tab === "sermons" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await createSermon({
                token,
                title: sermonTitle,
                preacher,
                series,
                date: sermonDate,
                youtubeUrl: youtubeUrl || undefined,
                scripture,
                notesMarkdown: notes || undefined,
                isPublished: true,
              });
              setSermonTitle("");
              setYoutubeUrl("");
              setScripture("");
              setNotes("");
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
          >
            <h2 className="font-bold text-[#2E0B57]">Publish Sermon</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={sermonTitle}
                onChange={(e) => setSermonTitle(e.target.value)}
                placeholder="Sermon title"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                value={preacher}
                onChange={(e) => setPreacher(e.target.value)}
                placeholder="Preacher"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                placeholder="Series name"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="date"
                required
                value={sermonDate}
                onChange={(e) => setSermonDate(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                value={scripture}
                onChange={(e) => setScripture(e.target.value)}
                placeholder="Scripture text (e.g. Romans 8:28)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="YouTube URL (optional)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sermon notes / key points (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="bg-[#2E0B57] hover:bg-[#4C1182] text-white font-bold text-xs px-5 py-2.5 rounded-xl"
            >
              Publish Sermon
            </button>
          </form>

          <div className="space-y-2">
            {sermons?.map((s) => (
              <div
                key={s._id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-[#2E0B57]">
                    {s.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {s.preacher} • {s.date} • {s.scripture}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete sermon ${s.title}`}
                  onClick={() =>
                    token &&
                    setPendingDelete({
                      title: "Delete Sermon?",
                      description: `Are you sure you want to permanently delete "${s.title}"? This action cannot be undone.`,
                      onConfirm: async () => {
                        await deleteSermon({ token, id: s._id });
                      },
                    })
                  }
                  className="p-2 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {tab === "announcements" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await createAnnouncement({
                token,
                title: annTitle,
                body: annBody,
                category: annCategory,
                isPinned: annPinned,
                isPublished: true,
              });
              setAnnTitle("");
              setAnnBody("");
              setAnnPinned(false);
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
          >
            <h2 className="font-bold text-[#2E0B57]">Post Announcement</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement headline"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                placeholder="Category (e.g. Church Life, Event)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <textarea
              required
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Announcement details..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
              />
              Pin to top of announcements
            </label>
            <button
              type="submit"
              className="bg-[#2E0B57] hover:bg-[#4C1182] text-white font-bold text-xs px-5 py-2.5 rounded-xl"
            >
              Publish Announcement
            </button>
          </form>

          <div className="space-y-2">
            {announcements?.map((a) => (
              <div
                key={a._id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-[#2E0B57]">
                    {a.isPinned ? "📌 " : ""}
                    {a.title}
                  </div>
                  <div className="text-xs text-slate-500 line-clamp-1">
                    {a.body}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete announcement ${a.title}`}
                  onClick={() =>
                    token &&
                    setPendingDelete({
                      title: "Delete Announcement?",
                      description: `Are you sure you want to permanently remove "${a.title}" from the notice board?`,
                      onConfirm: async () => {
                        await deleteAnnouncement({ token, id: a._id });
                      },
                    })
                  }
                  className="p-2 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GIVING TAB */}
      {tab === "giving" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await createGivingAccount({
                token,
                category,
                bankName,
                accountName,
                accountNumber,
                currency: "NGN",
                note: givingNote || undefined,
                sortOrder: (accounts?.length ?? 0) + 1,
              });
              setBankName("");
              setAccountNumber("");
              setGivingNote("");
            }}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
          >
            <h2 className="font-bold text-[#2E0B57]">
              Add Tithe / Offering Bank Account
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category (e.g. Tithe & Offering)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Bank Name (e.g. GTBank)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Account Name"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="10-digit Account Number"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>
            <input
              type="text"
              value={givingNote}
              onChange={(e) => setGivingNote(e.target.value)}
              placeholder="Optional transfer narration tip"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="bg-[#2E0B57] hover:bg-[#4C1182] text-white font-bold text-xs px-5 py-2.5 rounded-xl"
            >
              Save Bank Account
            </button>
          </form>

          <div className="space-y-2">
            {accounts?.map((acc) => (
              <div
                key={acc._id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-[#2E0B57]">
                    {acc.category} — {acc.bankName}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    {acc.accountNumber} • {acc.accountName}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete giving account ${acc.category}`}
                  onClick={() =>
                    token &&
                    setPendingDelete({
                      title: "Delete Bank Account?",
                      description: `Are you sure you want to remove "${acc.category} — ${acc.bankName} (${acc.accountNumber})" from the Giving page?`,
                      onConfirm: async () => {
                        await deleteGivingAccount({ token, id: acc._id });
                      },
                    })
                  }
                  className="p-2 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? "Confirm Delete"}
        description={pendingDelete?.description ?? ""}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
