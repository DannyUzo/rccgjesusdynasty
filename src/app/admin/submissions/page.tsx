"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth } from "@/components/AdminAuthContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  MessageSquareHeart,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { formatTimeAgo } from "@/lib/utils";

type FilterStatus = "all" | "new" | "reviewed";

export default function AdminSubmissionsPage() {
  const { token, staff } = useAdminAuth();
  const data = useQuery(
    api.submissions.listSubmissionsAdmin,
    token &&
      (staff?.role === "super_admin" ||
        staff?.role === "pastor" ||
        staff?.role === "welfare")
      ? { token }
      : "skip"
  );

  const updateStatus = useMutation(api.submissions.updateSubmissionStatus);
  const deleteSubmission = useMutation(api.submissions.deleteSubmission);

  const [prayerFilter, setPrayerFilter] = useState<FilterStatus>("all");
  const [feedbackFilter, setFeedbackFilter] = useState<FilterStatus>("all");

  const [deleteTarget, setDeleteTarget] = useState<{
    id: Id<"submissions">;
    type: "prayer" | "feedback";
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (
    staff &&
    staff.role !== "super_admin" &&
    staff.role !== "pastor" &&
    staff.role !== "welfare"
  ) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
        <Lock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <h1 className="font-bold text-lg text-[#1E063B]">Access Restricted</h1>
        <p className="text-sm text-slate-500 mt-1">
          Only Pastors, Super Admins, and Welfare leaders can view anonymous
          prayer points and feedback.
        </p>
      </div>
    );
  }

  const filteredPrayers = (data?.prayers ?? []).filter((p) =>
    prayerFilter === "all" ? true : p.status === prayerFilter
  );

  const filteredFeedbacks = (data?.feedbacks ?? []).filter((f) =>
    feedbackFilter === "all" ? true : f.status === feedbackFilter
  );

  async function handleConfirmDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSubmission({ token, id: deleteTarget.id });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E063B]">
            Anonymous Prayer Points &amp; Feedback
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            All submissions are 100% anonymous. Prayer requests and church
            feedback are separated below for easy pastoral review.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-100 text-[#4C1182] text-xs font-bold w-fit">
          <Lock className="w-3.5 h-3.5" />
          Confidential Pastoral Inbox
        </span>
      </div>

      {data === undefined ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading submissions...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT PANEL: PRAYER POINTS */}
          <section className="bg-white border border-purple-200/80 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-5 bg-[#2E0B57] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Heart className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg leading-tight">
                    Prayer Points
                  </h2>
                  <p className="text-xs text-purple-200">
                    {data.prayers.length} total • {data.newPrayerCount} new
                  </p>
                </div>
              </div>
              {data.newPrayerCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-400 text-[#1E063B] text-xs font-extrabold">
                  {data.newPrayerCount} New
                </span>
              )}
            </div>

            {/* Filter Bar */}
            <div className="px-5 py-3 bg-[#F8F5FC] border-b border-purple-100 flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "new", label: "New" },
                  { id: "reviewed", label: "Prayed Over" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPrayerFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    prayerFilter === f.id
                      ? "bg-[#4C1182] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Prayer List */}
            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredPrayers.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No prayer points in this view yet.
                </div>
              ) : (
                filteredPrayers.map((item) => (
                  <div key={item._id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.category && (
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-[#4C1182] text-[11px] font-bold">
                            {item.category}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === "new"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {item.status === "new" ? "New" : "Prayed Over"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          token &&
                          updateStatus({
                            token,
                            id: item._id,
                            status:
                              item.status === "new" ? "reviewed" : "new",
                          })
                        }
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
                          item.status === "new"
                            ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {item.status === "new" ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark as Prayed Over
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            Mark as New
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label="Delete prayer point"
                        onClick={() =>
                          setDeleteTarget({ id: item._id, type: "prayer" })
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* RIGHT PANEL: ANONYMOUS FEEDBACK */}
          <section className="bg-white border border-amber-200/90 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-5 bg-[#1E063B] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-amber-400/20 flex items-center justify-center">
                  <MessageSquareHeart className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg leading-tight">
                    Anonymous Feedback
                  </h2>
                  <p className="text-xs text-purple-200">
                    {data.feedbacks.length} total • {data.newFeedbackCount} new
                  </p>
                </div>
              </div>
              {data.newFeedbackCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-400 text-[#1E063B] text-xs font-extrabold">
                  {data.newFeedbackCount} New
                </span>
              )}
            </div>

            {/* Filter Bar */}
            <div className="px-5 py-3 bg-amber-50/60 border-b border-amber-100 flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "new", label: "New" },
                  { id: "reviewed", label: "Reviewed" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFeedbackFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    feedbackFilter === f.id
                      ? "bg-[#1E063B] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Feedback List */}
            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredFeedbacks.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No anonymous feedback in this view yet.
                </div>
              ) : (
                filteredFeedbacks.map((item) => (
                  <div key={item._id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.category && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                            {item.category}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === "new"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {item.status === "new" ? "New" : "Reviewed"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          token &&
                          updateStatus({
                            token,
                            id: item._id,
                            status:
                              item.status === "new" ? "reviewed" : "new",
                          })
                        }
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
                          item.status === "new"
                            ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {item.status === "new" ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark as Reviewed
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            Mark as New
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label="Delete feedback"
                        onClick={() =>
                          setDeleteTarget({ id: item._id, type: "feedback" })
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === "prayer"
            ? "Delete Prayer Point?"
            : "Delete Anonymous Feedback?"
        }
        description="This anonymous submission will be permanently removed from the pastoral inbox. This action cannot be undone."
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

