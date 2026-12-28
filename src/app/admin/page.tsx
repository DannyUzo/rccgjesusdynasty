"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAdminAuth } from "@/components/AdminAuthContext";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  QrCode,
  Sparkles,
  Users,
} from "lucide-react";

export default function AdminOverviewPage() {
  const { token, staff } = useAdminAuth();
  const stats = useQuery(
    api.attendance.getDashboardStats,
    token ? { token } : "skip"
  );
  const seedStarter = useMutation(api.hub.seedStarterContent);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  async function handleSeed() {
    if (!token) return;
    setSeeding(true);
    setSeedMessage(null);
    try {
      await seedStarter({ token });
      setSeedMessage(
        "Starter giving accounts, sample sermon, and announcements added!"
      );
    } catch (err) {
      setSeedMessage(
        err instanceof Error ? err.message : "Could not seed content."
      );
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57]">
            Pastor &amp; Leadership Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time Sunday attendance, 90% award tracking, and welfare alerts.
          </p>
        </div>

        {/* {(staff?.role === "super_admin" || staff?.role === "pastor") && (
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#2E0B57] font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Load Starter Church Content
          </button>
        )} */}
      </div>

      {seedMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm rounded-xl p-3.5">
          {seedMessage}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Latest Sunday Attendance</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-[#2E0B57] mt-2">
            {stats?.currentSessionAttendance ?? "—"}
          </div>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {stats?.currentSessionTitle ?? "Loading..."}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Registered Members</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-black text-[#2E0B57] mt-2">
            {stats?.totalActiveMembers ?? "—"}
          </div>
          <p className="text-xs text-slate-500 mt-1">Active church directory</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>90% Award On-Track</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-[#2E0B57] mt-2">
            {stats?.awardEligibleCount ?? "—"}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Eligible in {stats?.year ?? 2026}
          </p>
        </div>

        <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Welfare Alerts (3+ Misses)</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-3xl font-black text-rose-700 mt-2">
            {stats?.openWelfareCases ?? "—"}
          </div>
          <p className="text-xs text-rose-600 mt-1">
            {stats?.flaggedWelfareCases ?? 0} awaiting first call
          </p>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/attendance"
          className="bg-[#2E0B57] text-white rounded-2xl p-6 hover:bg-[#4C1182] transition-colors"
        >
          <QrCode className="w-7 h-7 text-amber-400 mb-3" />
          <h2 className="font-bold text-lg">Open Sunday Code &amp; QR</h2>
          <p className="text-xs text-slate-300 mt-1">
            Generate today&apos;s unique code, project QR code on screen, and
            watch live check-ins.
          </p>
        </Link>

        <Link
          href="/admin/welfare"
          className="bg-white border border-slate-200 hover:border-rose-300 rounded-2xl p-6 transition-colors"
        >
          <AlertTriangle className="w-7 h-7 text-rose-600 mb-3" />
          <h2 className="font-bold text-lg text-[#2E0B57]">
            Welfare Follow-Up Queue
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            View members who missed 3 consecutive Sundays, call them, and log
            pastoral notes.
          </p>
        </Link>

        <Link
          href="/admin/members"
          className="bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-6 transition-colors"
        >
          <Award className="w-7 h-7 text-amber-600 mb-3" />
          <h2 className="font-bold text-lg text-[#2E0B57]">
            90% Annual Award List
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Filter members by attendance percentage, view streaks, and export
            CSV reports.
          </p>
        </Link>
      </div>
    </div>
  );
}

