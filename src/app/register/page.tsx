"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import {
  Camera,
  CheckCircle2,
  GraduationCap,
  Loader2,
  UserPlus,
} from "lucide-react";
import { REMEMBERED_MEMBER_KEY, compressImageFile } from "@/lib/utils";

function RegisterFormContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";

  const activeSession = useQuery(api.sessions.getActiveSession);
  const generateUploadUrl = useMutation(api.members.generateUploadUrl);
  const registerAndCheckIn = useMutation(api.members.registerAndCheckIn);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isStudent, setIsStudent] = useState(true);
  const [department, setDepartment] = useState("");
  const [address, setAddress] = useState("");
  const [sundayCode, setSundayCode] = useState(initialCode.toUpperCase());

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    fullName: string;
    checkedIn: boolean;
    message: string;
  } | null>(null);

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      let avatarStorageId: Id<"_storage"> | undefined = undefined;

      if (photoFile) {
        const compressed = await compressImageFile(photoFile, 640, 0.8);
        const uploadUrl = await generateUploadUrl();
        const uploadRes = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": compressed.type || "image/webp" },
          body: compressed,
        });
        if (!uploadRes.ok) {
          throw new Error("Could not upload profile picture.");
        }
        const { storageId } = (await uploadRes.json()) as {
          storageId: Id<"_storage">;
        };
        avatarStorageId = storageId;
      }

      const res = await registerAndCheckIn({
        fullName,
        dob,
        email,
        phone,
        isStudent,
        department: isStudent ? department : undefined,
        address,
        avatarStorageId,
        sundayCode: sundayCode.trim() || undefined,
      });

      localStorage.setItem(REMEMBERED_MEMBER_KEY, res.memberId);
      setResult({
        fullName: res.fullName,
        checkedIn: res.checkedIn,
        message: res.message,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete registration."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-emerald-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#2E0B57]">
            Welcome to the Family, {result.fullName}!
          </h1>
          <p className="text-sm text-slate-600 mt-2">{result.message}</p>
          <p className="text-xs text-slate-500 mt-3">
            Your name is now saved on this device so next Sunday you can check
            in with one tap.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link
              href="/check-in"
              className="flex-1 py-3 rounded-xl bg-[#2E0B57] text-white font-semibold text-sm hover:bg-[#4C1182]"
            >
              Go to Attendance Page
            </Link>
            <Link
              href="/"
              className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-12">
      <div className="text-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2E0B57] tracking-tight">
          Join RCCG Jesus Dynasty
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Register once so you can search your name and mark attendance in
          seconds every Sunday.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-sm space-y-5"
      >
        {/* Optional Profile Picture */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative h-24 w-24 rounded-full border-2 border-dashed border-slate-300 hover:border-amber-500 bg-slate-50 flex items-center justify-center overflow-hidden transition-colors group"
          >
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Profile preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center text-slate-400 group-hover:text-amber-600">
                <Camera className="w-6 h-6" />
                <span className="text-[11px] font-medium mt-1">Add Photo</span>
              </div>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <span className="text-xs text-slate-500 mt-1.5">
            Optional profile picture (helps us recognize you!)
          </span>
        </div>

        {/* Full Name */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Samuel Adeyemi"
            className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        {/* DOB & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Date of Birth *
            </label>
            <input
              type="date"
              required
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 08012345678"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        {/* Student or Non-Student */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">
            Are you a Student? *
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsStudent(true)}
              className={`py-3 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                isStudent
                  ? "bg-[#2E0B57] text-white border-[#2E0B57]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student
            </button>
            <button
              type="button"
              onClick={() => setIsStudent(false)}
              className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-colors ${
                !isStudent
                  ? "bg-[#2E0B57] text-white border-[#2E0B57]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              Non-Student
            </button>
          </div>
        </div>

        {/* Conditional Department */}
        {isStudent && (
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Department *
            </label>
            <input
              type="text"
              required={isStudent}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science, Mass Communication"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
        )}

        {/* Residential Address */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Residential Address *
          </label>
          <textarea
            required
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Hostel / Street / Area"
            className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        {/* Optional Auto Check-In with Today's Sunday Code */}
        {activeSession && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <label className="block text-xs font-bold text-amber-900 uppercase tracking-wide mb-1.5">
              In Church Right Now? (Optional)
            </label>
            <input
              type="text"
              maxLength={8}
              value={sundayCode}
              onChange={(e) => setSundayCode(e.target.value.toUpperCase())}
              placeholder="Enter today's Sunday code to auto check-in"
              className="w-full px-3.5 py-2.5 rounded-lg border border-amber-300 bg-white font-mono uppercase tracking-widest text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl p-3.5">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 rounded-xl bg-[#2E0B57] hover:bg-[#4C1182] disabled:opacity-50 text-white font-bold text-base shadow-sm transition-colors flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving Your Profile...
            </>
          ) : (
            "Complete Registration"
          )}
        </button>

        <p className="text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link
            href="/check-in"
            className="text-[#2E0B57] font-semibold underline"
          >
            Search your name &amp; mark attendance →
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-16 text-center text-slate-500">
          Loading registration form...
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}

