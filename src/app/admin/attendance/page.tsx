"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth } from "@/components/AdminAuthContext";
import {
  CheckCircle2,
  Loader2,
  Maximize2,
  Play,
  RefreshCw,
  Square,
  UserCheck,
  X,
} from "lucide-react";
import { formatTimeAgo } from "@/lib/utils";
import { ChurchLogoLockup } from "@/components/ChurchLogoLockup";

export default function AdminAttendancePage() {
  const { token } = useAdminAuth();
  const activeSession = useQuery(
    api.sessions.getActiveSessionAdmin,
    token ? { token } : "skip"
  );
  const sessions = useQuery(
    api.sessions.listSessions,
    token ? { token } : "skip"
  );
  const liveFeed = useQuery(
    api.attendance.getLiveFeed,
    token && activeSession
      ? { token, sessionId: activeSession._id }
      : "skip"
  );

  const createSession = useMutation(api.sessions.createOrActivateSession);
  const rotateCode = useMutation(api.sessions.regenerateCode);
  const closeSession = useMutation(api.sessions.closeSession);
  const triggerRollup = useMutation(api.attendance.triggerWelfareRollupAdmin);
  const manualCheckIn = useMutation(api.attendance.manualCheckIn);

  const [title, setTitle] = useState("Sunday Celebration Service");
  const [customCode, setCustomCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);

  // Manual check-in search
  const [manualQuery, setManualQuery] = useState("");
  const manualMatches = useQuery(
    api.members.searchForCheckIn,
    manualQuery.trim().length >= 3
      ? { searchText: manualQuery.trim() }
      : "skip"
  );
  const [manualMsg, setManualMsg] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const qrUrl = activeSession
    ? `${origin}/check-in?code=${activeSession.code}`
    : "";

  async function handleOpenSession(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      await createSession({
        token,
        title: title.trim() || undefined,
        customCode: customCode.trim() || undefined,
        durationHours: 8,
      });
      setCustomCode("");
    } finally {
      setBusy(false);
    }
  }

  async function handleManualCheckIn(memberId: Id<"members">, name: string) {
    if (!token || !activeSession) return;
    const res = await manualCheckIn({
      token,
      memberId,
      sessionId: activeSession._id,
    });
    setManualMsg(
      res.alreadyCheckedIn
        ? `${name} was already checked in.`
        : `Checked in ${name} manually!`
    );
    setManualQuery("");
    setTimeout(() => setManualMsg(null), 3500);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57]">
          Sunday Attendance &amp; Code Control
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Open today&apos;s Sunday session, display the unique code on church
          screens, and monitor live check-ins.
        </p>
      </div>

      {/* Active Session Banner OR Create Session Card */}
      {activeSession ? (
        <div className="bg-[#2E0B57] text-white rounded-2xl p-6 sm:p-8 shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Service Session
              </span>
              <h2 className="text-xl sm:text-2xl font-bold mt-3">
                {activeSession.title}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Date: {activeSession.date} • Live Count:{" "}
                <strong className="text-amber-300 text-sm">
                  {activeSession.attendanceCount}
                </strong>{" "}
                members checked in
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setProjectorMode(true)}
                  className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-[#2E0B57] font-bold text-xs px-4 py-2.5 rounded-xl transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                  Fullscreen Screen Mode
                </button>
                <button
                  type="button"
                  onClick={() =>
                    token &&
                    rotateCode({ token, sessionId: activeSession._id })
                  }
                  className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Rotate Code
                </button>
                <button
                  type="button"
                  onClick={() =>
                    token &&
                    closeSession({ token, sessionId: activeSession._id })
                  }
                  className="inline-flex items-center gap-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors"
                >
                  <Square className="w-3.5 h-3.5" />
                  Close Check-In
                </button>
              </div>
            </div>

            {/* Code + QR Preview */}
            <div className="flex items-center gap-5 bg-white text-[#2E0B57] rounded-2xl p-4 sm:p-5 shrink-0">
              <div className="text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sunday Code
                </div>
                <div className="font-mono text-4xl font-black tracking-[0.2em] text-[#2E0B57] mt-1">
                  {activeSession.code}
                </div>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                <QRCodeSVG value={qrUrl} size={96} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleOpenSession}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4"
        >
          <h2 className="font-bold text-lg text-[#2E0B57]">
            Open a New Service Check-In Session
          </h2>
          <p className="text-xs text-slate-500">
            Note: Sunday sessions open automatically every Sunday at 6:00 AM
            WAT. Use this form to open one early or for a special midweek/demo
            service.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Service Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Code (leave blank to auto-generate)
              </label>
              <input
                type="text"
                maxLength={6}
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                placeholder="e.g. UKWQ or 1246"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono uppercase text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 bg-[#2E0B57] hover:bg-[#4C1182] text-white font-bold text-sm px-5 py-3 rounded-xl transition-colors"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 text-amber-400" />
            )}
            Generate Sunday Code &amp; Open Check-In
          </button>
        </form>
      )}

      {/* Manual Usher Check-In + Live Feed */}
      {activeSession && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Manual Override */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-[#2E0B57] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-600" />
              Usher Manual Check-In
            </h3>
            <p className="text-xs text-slate-500">
              For members without a phone or internet access in church.
            </p>
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="Search member name (min 3 chars)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            {manualMsg && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                {manualMsg}
              </div>
            )}
            {manualMatches && manualMatches.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {manualMatches.map((m) => (
                  <div
                    key={m._id}
                    className="flex items-center justify-between p-3 bg-slate-50/50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {m.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        •••• {m.phoneLast4}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleManualCheckIn(m._id, m.fullName)}
                      className="text-xs font-bold bg-[#2E0B57] text-white px-3 py-1.5 rounded-lg hover:bg-[#4C1182]"
                    >
                      Check In
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Feed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="font-bold text-[#2E0B57] mb-3 flex items-center justify-between">
              <span>Live Check-In Feed</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                Real-Time
              </span>
            </h3>
            {!liveFeed || liveFeed.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Waiting for the first check-in...
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {liveFeed.map((row) => (
                  <div
                    key={row._id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-medium text-slate-900">
                        {row.memberNameSnapshot}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatTimeAgo(row.checkedInAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Past Sessions History & Rollup Trigger */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <h3 className="font-bold text-[#2E0B57] mb-3">
          Recent Service Sessions
        </h3>
        {!sessions || sessions.length === 0 ? (
          <p className="text-sm text-slate-500">No service sessions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Attendance</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Welfare Rollup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{s.date}</td>
                    <td className="py-2.5 pr-4 font-medium">{s.title}</td>
                    <td className="py-2.5 pr-4 font-mono font-bold">
                      {s.code}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">
                      {s.attendanceCount}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          s.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {s.rollupCompleted ? (
                        <span className="text-xs text-emerald-700 font-medium">
                          Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            token &&
                            triggerRollup({ token, sessionId: s._id })
                          }
                          className="text-xs font-semibold text-amber-700 hover:underline"
                        >
                          Run Rollup Now
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fullscreen Sanctuary Projector Overlay */}
      {projectorMode && activeSession && (
        <div className="fixed inset-0 z-50 bg-[#2E0B57] text-white flex flex-col items-center justify-center p-8 text-center">
          <button
            type="button"
            onClick={() => setProjectorMode(false)}
            className="absolute top-6 right-6 bg-white/10 hover:bg-white/20 p-3 rounded-xl"
          >
            <X className="w-6 h-6" />
          </button>
          <ChurchLogoLockup variant="projector" className="mb-5" />
          <p className="text-amber-300 font-bold tracking-widest uppercase text-sm sm:text-base">
            RCCG Jesus Dynasty • {activeSession.title}
          </p>
          <h2 className="text-3xl sm:text-5xl font-extrabold mt-2">
            Mark Your Sunday Attendance
          </h2>

          <div className="mt-10 flex flex-col md:flex-row items-center gap-10 bg-white text-[#2E0B57] rounded-3xl p-8 sm:p-12 shadow-2xl">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <QRCodeSVG value={qrUrl} size={220} />
            </div>
            <div className="text-center md:text-left">
              <p className="text-sm font-bold uppercase tracking-widest text-slate-500">
                Today&apos;s Unique Code
              </p>
              <div className="font-mono text-7xl sm:text-8xl font-black tracking-[0.2em] text-[#2E0B57] mt-2">
                {activeSession.code}
              </div>
              <p className="text-sm text-slate-600 mt-4">
                Scan the QR code or visit{" "}
                <span className="font-mono font-bold text-[#2E0B57]">
                  {origin}/check-in
                </span>
              </p>
            </div>
          </div>

          <p className="mt-8 text-lg text-emerald-300 font-semibold">
            {activeSession.attendanceCount} members checked in so far
          </p>
        </div>
      )}
    </div>
  );
}
