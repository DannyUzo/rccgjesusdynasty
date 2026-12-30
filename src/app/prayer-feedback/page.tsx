import { AnonymousSubmissionWidget } from "@/components/AnonymousSubmissionWidget";

export default function PrayerFeedbackPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center mb-8">
        <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-[#5B189A] bg-purple-50 px-3.5 py-1.5 rounded-full mb-3">
          100% Anonymous &amp; Confidential
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E063B] tracking-tight">
          Prayer Points &amp; Church Feedback
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xl mx-auto">
          Switch between tabs below to send an anonymous prayer request or share
          candid feedback directly with church leadership.
        </p>
      </div>

      <AnonymousSubmissionWidget />
    </div>
  );
}

