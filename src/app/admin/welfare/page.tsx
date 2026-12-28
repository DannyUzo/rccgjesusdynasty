"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth } from "@/components/AdminAuthContext";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Save,
} from "lucide-react";

type CaseStatus = "flagged" | "contacted" | "resolved";

export default function AdminWelfarePage() {
  const { token } = useAdminAuth();
  const [statusFilter, setStatusFilter] = useState<CaseStatus | "all">(
    "flagged"
  );
  const cases = useQuery(
    api.welfare.listCases,
    token ? { token, status: statusFilter } : "skip"
  );
  const updateCase = useMutation(api.welfare.updateCase);

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftStatus, setDraftStatus] = useState<Record<string, CaseStatus>>(
    {}
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  async function handleSave(
    caseId: Id<"welfareCases">,
    currentStatus: CaseStatus,
    currentNotes: string
  ) {
    if (!token) return;
    setSavingId(caseId);
    try {
      const nextStatus = draftStatus[caseId] ?? currentStatus;
      const nextNotes = draftNotes[caseId] ?? currentNotes;
      await updateCase({
        token,
        caseId,
        status: nextStatus,
        notes: nextNotes,
        resolvedReason:
          nextStatus === "resolved" ? "followed_up" : undefined,
      });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57]">
          Welfare Follow-Up Queue
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Members automatically flagged after missing{" "}
          <strong>3 consecutive Sundays</strong>. Reach out, pray with them, and
          track follow-up status.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "flagged", label: "Flagged (Needs Call)" },
            { id: "contacted", label: "Contacted" },
            { id: "resolved", label: "Resolved" },
            { id: "all", label: "All Cases" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              statusFilter === tab.id
                ? "bg-rose-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {cases === undefined ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading welfare queue...
        </div>
      ) : cases.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <h2 className="font-bold text-[#2E0B57]">All Clear!</h2>
          <p className="text-sm text-slate-500 mt-1">
            No welfare cases in this category right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((c) => {
            const currentNotes = draftNotes[c._id] ?? c.notes;
            const currentStatus = draftStatus[c._id] ?? c.status;

            return (
              <div
                key={c._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {c.member?.avatarUrl ? (
                      <img
                        src={c.member.avatarUrl}
                        alt={c.memberNameSnapshot}
                        className="h-12 w-12 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center shrink-0">
                        {c.memberNameSnapshot.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-lg text-[#2E0B57]">
                          {c.memberNameSnapshot}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
                          <AlertTriangle className="w-3 h-3" />
                          {c.missedCount} Sundays Missed
                        </span>
                        {c.returnedToChurch && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            Returned to Church!
                          </span>
                        )}
                      </div>

                      {c.member && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          <a
                            href={`tel:${c.member.phone}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#2E0B57] hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            {c.member.phone}
                          </a>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {c.member.address}
                          </span>
                          {c.member.isStudent && (
                            <span className="font-medium text-indigo-700">
                              Student ({c.member.department})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        setDraftStatus((prev) => ({
                          ...prev,
                          [c._id]: e.target.value as CaseStatus,
                        }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    >
                      <option value="flagged">Flagged</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      disabled={savingId === c._id}
                      onClick={() => handleSave(c._id, c.status, c.notes)}
                      className="inline-flex items-center gap-1.5 bg-[#2E0B57] hover:bg-[#4C1182] text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
                    >
                      {savingId === c._id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Save
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Welfare Follow-Up Notes
                  </label>
                  <textarea
                    rows={2}
                    value={currentNotes}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({
                        ...prev,
                        [c._id]: e.target.value,
                      }))
                    }
                    placeholder="Record call/visit outcome, prayer requests, or travel updates..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  {c.assignedStaffName && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Last updated by {c.assignedStaffName}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
