"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import {
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  Search,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { REMEMBERED_MEMBER_KEY, formatReadableDate } from "@/lib/utils";

type SelectedMember = {
  _id: Id<"members">;
  fullName: string;
  isStudent: boolean;
  department?: string;
  phoneLast4: string;
  avatarUrl?: string | null;
};

type CheckInReceipt = {
  alreadyCheckedIn: boolean;
  memberName: string;
  sessionTitle: string;
  currentStreak: number;
  longestStreak: number;
  percentage: number;
  attendedCount: number;
  eligibleCount: number;
};

function CheckInContent() {
  const searchParams = useSearchParams();
  const qrCode = searchParams.get("code") ?? "";

  const [rememberedId, setRememberedId] = useState<Id<"members"> | null>(null);
  const [selectedMember, setSelectedMember] = useState<SelectedMember | null>(
    null
  );
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [code, setCode] = useState(qrCode.toUpperCase().slice(0, 6));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<CheckInReceipt | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBERED_MEMBER_KEY);
    if (saved) {
      setRememberedId(saved as Id<"members">);
    }
  }, []);

  useEffect(() => {
    if (qrCode) {
      setCode(qrCode.toUpperCase().slice(0, 6));
    }
  }, [qrCode]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchText.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchText]);

  const activeSession = useQuery(api.sessions.getActiveSession);
  const rememberedProfile = useQuery(
    api.members.getPublicMemberSummary,
    rememberedId ? { memberId: rememberedId } : "skip"
  );
  const searchResults = useQuery(
    api.members.searchForCheckIn,
    debouncedSearch.length >= 3 ? { searchText: debouncedSearch } : "skip"
  );

  const checkInMutation = useMutation(api.attendance.checkIn);

  const activeMember: SelectedMember | null =
    selectedMember ??
    (rememberedProfile
      ? {
          _id: rememberedProfile._id,
          fullName: rememberedProfile.fullName,
          isStudent: rememberedProfile.isStudent,
          department: rememberedProfile.department,
          phoneLast4: rememberedProfile.phoneLast4,
          avatarUrl: rememberedProfile.avatarUrl,
        }
      : null);

  function handleSelectMember(m: SelectedMember) {
    setSelectedMember(m);
    setSearchText("");
    setError(null);
  }

  function handleClearMember() {
    setSelectedMember(null);
    setRememberedId(null);
    localStorage.removeItem(REMEMBERED_MEMBER_KEY);
    setReceipt(null);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMember) {
      setError("Please select your name first.");
      return;
    }
    if (code.trim().length < 3) {
      setError("Please enter today's Sunday code.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await checkInMutation({
        memberId: activeMember._id,
        code: code.trim().toUpperCase(),
        method: qrCode ? "qr" : "self_code",
      });
      localStorage.setItem(REMEMBERED_MEMBER_KEY, activeMember._id);
      setRememberedId(activeMember._id);
      setReceipt(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete check-in."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57] tracking-tight">
          Mark Your Attendance
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Search your name, enter today&apos;s unique Sunday code, and keep your
          church streak alive.
        </p>
      </div>

      {/* Active Session Status Pill */}
      <div className="mb-6">
        {activeSession === undefined ? (
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking today&apos;s service status...
          </div>
        ) : activeSession ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <p className="text-sm font-semibold text-emerald-950">
                  {activeSession.title}
                </p>
                <p className="text-xs text-emerald-700">
                  Check-in is LIVE • {formatReadableDate(activeSession.date)}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-600 text-white">
              OPEN
            </span>
          </div>
        ) : (
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Sunday Check-In is Currently Closed
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Check-in opens every Sunday at 6:00 AM WAT. First time here? You
              can still{" "}
              <Link
                href="/register"
                className="text-[#2E0B57] font-semibold underline"
              >
                register your membership profile
              </Link>{" "}
              ahead of Sunday.
            </p>
          </div>
        )}
      </div>

      {/* Success Receipt View */}
      {receipt ? (
        <div className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-sm text-center">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-[#2E0B57]">
            {receipt.alreadyCheckedIn
              ? "You're Already Checked In!"
              : "Attendance Recorded!"}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Welcome to church,{" "}
            <span className="font-semibold text-slate-900">
              {receipt.memberName}
            </span>
            .
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{receipt.sessionTitle}</p>

          {/* Streak & 90% Award Progress */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center justify-center gap-1.5 text-amber-700 font-semibold text-xs uppercase tracking-wide">
                <Flame className="w-4 h-4" />
                Church Streak
              </div>
              <div className="text-2xl font-black text-[#2E0B57] mt-1">
                {receipt.currentStreak}{" "}
                <span className="text-sm font-medium text-slate-600">
                  {receipt.currentStreak === 1 ? "week" : "weeks"}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Best: {receipt.longestStreak} wks
              </div>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
              <div className="flex items-center justify-center gap-1.5 text-indigo-700 font-semibold text-xs uppercase tracking-wide">
                <Award className="w-4 h-4" />
                Year Record
              </div>
              <div className="text-2xl font-black text-[#2E0B57] mt-1">
                {receipt.percentage}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {receipt.attendedCount} of {receipt.eligibleCount} Sundays
              </div>
            </div>
          </div>

          <div className="mt-4 bg-slate-50 rounded-xl p-3.5 text-left border border-slate-200">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-700">90% End-of-Year Award Goal</span>
              <span
                className={
                  receipt.percentage >= 90
                    ? "text-emerald-700"
                    : "text-amber-700"
                }
              >
                {receipt.percentage >= 90
                  ? "On Track for Prize!"
                  : `${Math.max(0, 90 - receipt.percentage)}% to target`}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  receipt.percentage >= 90 ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{ width: `${Math.min(100, receipt.percentage)}%` }}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <Link
              href="/"
              className="flex-1 bg-[#2E0B57] hover:bg-[#4C1182] text-white font-semibold text-sm py-3 rounded-xl transition-colors"
            >
              Explore Church Hub
            </Link>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setSelectedMember(null);
                setRememberedId(null);
              }}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm py-3 rounded-xl transition-colors"
            >
              Check In Another Member
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-sm space-y-6"
        >
          {/* Step 1: Identify Member */}
          <div>
            <label className="block text-sm font-semibold text-[#2E0B57] mb-2">
              1. Find Your Name
            </label>

            {activeMember ? (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-300">
                <div className="flex items-center gap-3 min-w-0">
                  {activeMember.avatarUrl ? (
                    <img
                      src={activeMember.avatarUrl}
                      alt={activeMember.fullName}
                      className="h-11 w-11 rounded-full object-cover border border-amber-300 shrink-0"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-full bg-[#2E0B57] text-amber-300 font-bold flex items-center justify-center shrink-0">
                      {activeMember.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-[#2E0B57] truncate">
                      {activeMember.fullName}
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {activeMember.isStudent
                        ? `Student • ${activeMember.department || "General"}`
                        : "Non-Student"}{" "}
                      • Phone •••• {activeMember.phoneLast4}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearMember}
                  className="text-xs font-medium text-slate-600 hover:text-red-600 flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-white transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  Switch
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Type at least 3 letters of your name..."
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                  />
                </div>

                {debouncedSearch.length >= 3 && (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden bg-slate-50/50">
                    {searchResults === undefined ? (
                      <div className="p-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Searching directory...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-4 text-center">
                        <p className="text-sm font-medium text-slate-700">
                          No member found matching &ldquo;{debouncedSearch}&rdquo;
                        </p>
                        <Link
                          href="/register"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 mt-1.5 underline"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Register as a first-time member →
                        </Link>
                      </div>
                    ) : (
                      searchResults.map((member) => (
                        <button
                          key={member._id}
                          type="button"
                          onClick={() => handleSelectMember(member)}
                          className="w-full flex items-center justify-between gap-3 p-3.5 hover:bg-amber-50 text-left transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {member.avatarUrl ? (
                              <img
                                src={member.avatarUrl}
                                alt={member.fullName}
                                className="h-9 w-9 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div className="h-9 w-9 rounded-full bg-[#2E0B57]/10 text-[#2E0B57] font-bold text-sm flex items-center justify-center shrink-0">
                                {member.fullName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-slate-900 truncate">
                                {member.fullName}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {member.isStudent
                                  ? `Student (${member.department || "Dept"})`
                                  : "Member"}{" "}
                                • •••• {member.phoneLast4}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full shrink-0">
                            Select
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Unique Sunday Code */}
          <div>
            <label
              htmlFor="sunday-code"
              className="block text-sm font-semibold text-[#2E0B57] mb-2"
            >
              2. Enter Today&apos;s Unique Sunday Code
            </label>
            <input
              id="sunday-code"
              type="text"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. UKWQ or 1246"
              className="w-full text-center font-mono text-2xl sm:text-3xl font-bold tracking-[0.35em] uppercase py-4 px-4 rounded-xl border-2 border-slate-300 focus:outline-none focus:border-[#2E0B57] focus:ring-2 focus:ring-amber-400/50 bg-slate-50"
            />
            <p className="text-xs text-slate-500 mt-1.5 text-center">
              Ask an usher or look at the sanctuary screen for today&apos;s code.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl p-3.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !activeSession}
            className="w-full py-4 rounded-xl bg-[#2E0B57] hover:bg-[#4C1182] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-base shadow-sm transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Recording Attendance...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-amber-400" />
                Mark My Attendance
              </>
            )}
          </button>

          {/* First-Timer CTA */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              First time using the app or new to Jesus Dynasty?
            </p>
            <Link
              href={code ? `/register?code=${encodeURIComponent(code)}` : "/register"}
              className="mt-2 inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-amber-400 bg-amber-50 hover:bg-amber-100 text-[#2E0B57] font-semibold text-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Register Membership Profile
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}

export default function CheckInPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-16 text-center text-slate-500">
          Loading attendance check-in...
        </div>
      }
    >
      <CheckInContent />
    </Suspense>
  );
}

