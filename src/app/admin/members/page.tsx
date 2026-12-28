"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useAdminAuth } from "@/components/AdminAuthContext";
import { Award, Download, Flame, Loader2, Search } from "lucide-react";

type FilterType = "all" | "award_90" | "at_risk" | "students" | "flagged";

export default function AdminMembersPage() {
  const { token } = useAdminAuth();
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const members = useQuery(
    api.members.listMembersAdmin,
    token
      ? { token, filter, search: search.trim() || undefined }
      : "skip"
  );

  function exportCsv() {
    if (!members || members.length === 0) return;
    const headers = [
      "Full Name",
      "Phone",
      "Email",
      "DOB",
      "Student",
      "Department",
      "Address",
      "Streak",
      "Attended",
      "Eligible",
      "Attendance %",
      "Consecutive Misses",
    ];
    const rows = members.map((m) => [
      m.fullName,
      m.phone,
      m.email,
      m.dob,
      m.isStudent ? "Yes" : "No",
      m.department ?? "",
      m.address,
      String(m.currentStreak),
      String(m.yearStats.attendedCount),
      String(m.yearStats.eligibleCount),
      `${m.yearStats.percentage}%`,
      String(m.consecutiveMisses),
    ]);
    const csv = [headers, ...rows]
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rccg-jesus-dynasty-members-${filter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filterTabs: { id: FilterType; label: string }[] = [
    { id: "all", label: "All Members" },
    { id: "award_90", label: "90%+ Award Eligible" },
    { id: "at_risk", label: "Almost There (75–89%)" },
    { id: "students", label: "Students" },
    { id: "flagged", label: "3+ Misses" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57]">
            Members Directory &amp; 90% Awards
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track weekly streaks, annual attendance percentages, and export
            reports for end-of-year awards.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={!members || members.length === 0}
          className="inline-flex items-center gap-2 bg-[#2E0B57] hover:bg-[#4C1182] disabled:opacity-50 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? "bg-amber-400 text-[#2E0B57]"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, dept..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {members === undefined ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading member records...
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No members match this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Streak</th>
                  <th className="py-3 px-4">YTD Attendance</th>
                  <th className="py-3 px-4">Missed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {m.avatarUrl ? (
                          <img
                            src={m.avatarUrl}
                            alt={m.fullName}
                            className="h-9 w-9 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-[#2E0B57]/10 text-[#2E0B57] font-bold text-xs flex items-center justify-center shrink-0">
                            {m.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-[#2E0B57]">
                            {m.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            DOB: {m.dob}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-medium text-slate-800">
                        {m.phone}
                      </div>
                      <div className="text-slate-500">{m.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {m.isStudent ? (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-semibold">
                          Student • {m.department}
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                          Non-Student
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Flame className="w-3.5 h-3.5" />
                        {m.currentStreak} wks
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                            m.yearStats.percentage >= 90 &&
                            m.yearStats.eligibleCount > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {m.yearStats.percentage >= 90 &&
                            m.yearStats.eligibleCount > 0 && (
                              <Award className="w-3 h-3" />
                            )}
                          {m.yearStats.percentage}%
                        </span>
                        <span className="text-xs text-slate-500">
                          ({m.yearStats.attendedCount}/
                          {m.yearStats.eligibleCount})
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-bold ${
                          m.consecutiveMisses >= 3
                            ? "text-rose-600"
                            : "text-slate-500"
                        }`}
                      >
                        {m.consecutiveMisses}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
