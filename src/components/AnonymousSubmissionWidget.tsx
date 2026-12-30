"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  MessageSquareHeart,
  Send,
} from "lucide-react";

type SubmissionType = "prayer" | "feedback";

const PRAYER_CATEGORIES = [
  "Spiritual Growth",
  "Academics & Exams",
  "Healing & Health",
  "Family",
  "Provision & Career",
  "Thanksgiving",
  "Other",
];

const FEEDBACK_CATEGORIES = [
  "Sunday Service",
  "Worship & Sound",
  "Hospitality & Welfare",
  "Suggestion",
  "Campus Fellowship",
  "Other",
];

function getAnonRateKey(): string {
  if (typeof window === "undefined") return "anon";
  const key = "rccg_jd_anon_bucket";
  let existing = sessionStorage.getItem(key);
  if (!existing) {
    existing = Math.random().toString(36).slice(2, 12);
    sessionStorage.setItem(key, existing);
  }
  return existing;
}

export function AnonymousSubmissionWidget() {
  const [activeTab, setActiveTab] = useState<SubmissionType>("prayer");
  const [category, setCategory] = useState<string>("Spiritual Growth");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedType, setSubmittedType] = useState<SubmissionType | null>(
    null
  );

  const submitAnonymous = useMutation(api.submissions.submitAnonymous);

  const categories =
    activeTab === "prayer" ? PRAYER_CATEGORIES : FEEDBACK_CATEGORIES;

  function handleTabChange(next: SubmissionType) {
    setActiveTab(next);
    setCategory(
      next === "prayer" ? PRAYER_CATEGORIES[0] : FEEDBACK_CATEGORIES[0]
    );
    setError(null);
    setSubmittedType(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await submitAnonymous({
        type: activeTab,
        category,
        message,
        rateKey: getAnonRateKey(),
      });
      setSubmittedType(activeTab);
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send submission."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-purple-100 shadow-sm overflow-hidden">
      {/* 2-Tab Switcher */}
      <div className="grid grid-cols-2 bg-[#F8F5FC] p-1.5 gap-1.5 border-b border-purple-100">
        <button
          type="button"
          onClick={() => handleTabChange("prayer")}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
            activeTab === "prayer"
              ? "bg-[#4C1182] text-white shadow-sm"
              : "text-slate-600 hover:text-[#1E063B] hover:bg-white/60"
          }`}
        >
          <Heart className="w-4 h-4 shrink-0" />
          Prayer Point
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("feedback")}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
            activeTab === "feedback"
              ? "bg-[#4C1182] text-white shadow-sm"
              : "text-slate-600 hover:text-[#1E063B] hover:bg-white/60"
          }`}
        >
          <MessageSquareHeart className="w-4 h-4 shrink-0" />
          Anonymous Feedback
        </button>
      </div>

      {/* Form or Confirmation */}
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1E063B]">
              {activeTab === "prayer"
                ? "Share a Prayer Point"
                : "Share Anonymous Feedback"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {activeTab === "prayer"
                ? "Let our pastoral & intercessory team stand in agreement with you."
                : "Help us serve you better — share honest thoughts, ideas, or suggestions."}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
            <Lock className="w-3 h-3" />
            100% Anonymous
          </span>
        </div>

        {submittedType ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3 animate-fade-in">
            <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-display font-bold text-lg text-[#1E063B]">
              {submittedType === "prayer"
                ? "Prayer Point Received"
                : "Feedback Submitted"}
            </h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {submittedType === "prayer"
                ? "Thank you for trusting us. Our pastoral team will lift your request before God in prayer."
                : "Thank you for helping RCCG Jesus Dynasty grow stronger. Your feedback has been shared anonymously with leadership."}
            </p>
            <button
              type="button"
              onClick={() => setSubmittedType(null)}
              className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#4C1182] hover:bg-[#3A0C66] text-white text-xs font-bold transition-colors"
            >
              Send Another{" "}
              {submittedType === "prayer" ? "Prayer Point" : "Feedback"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Topic Pills */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Topic (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      category === cat
                        ? "bg-amber-400 text-[#1E063B]"
                        : "bg-purple-50 text-slate-700 hover:bg-purple-100"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {activeTab === "prayer"
                  ? "Your Prayer Request *"
                  : "Your Feedback / Suggestion *"}
              </label>
              <textarea
                required
                minLength={5}
                maxLength={2000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  activeTab === "prayer"
                    ? "Write your prayer point here... (No name or contact details are collected)"
                    : "Share your thoughts on our services, welcome experience, sound, or ideas..."
                }
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400 resize-y"
              />
              <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                <span>No personal information is stored with this message.</span>
                <span>{message.length}/2000</span>
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#4C1182] hover:bg-[#3A0C66] disabled:opacity-50 text-white font-bold text-sm px-7 py-3.5 rounded-full transition-colors shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Anonymously...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-amber-300" />
                  {activeTab === "prayer"
                    ? "Submit Prayer Point"
                    : "Submit Anonymous Feedback"}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

