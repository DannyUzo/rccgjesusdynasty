"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  AdminAuthProvider,
  useAdminAuth,
} from "@/components/AdminAuthContext";
import {
  AlertTriangle,
  ArrowLeft,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquareHeart,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ChurchLogoLockup } from "@/components/ChurchLogoLockup";
import type { StaffProfile } from "@/components/AdminAuthContext";

const ADMIN_NAV: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: StaffProfile["role"][];
}[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    roles: ["super_admin", "pastor", "welfare", "media", "usher"],
  },
  {
    href: "/admin/attendance",
    label: "Sunday Attendance",
    icon: QrCode,
    roles: ["super_admin", "pastor", "welfare", "usher"],
  },
  {
    href: "/admin/members",
    label: "Members & 90% Award",
    icon: Users,
    roles: ["super_admin", "pastor", "welfare", "usher"],
  },
  {
    href: "/admin/welfare",
    label: "Welfare Alerts",
    icon: AlertTriangle,
    roles: ["super_admin", "pastor", "welfare"],
  },
  {
    href: "/admin/submissions",
    label: "Prayer & Feedback",
    icon: MessageSquareHeart,
    roles: ["super_admin", "pastor", "welfare"],
  },
  {
    href: "/admin/media",
    label: "Hub CMS & Giving",
    icon: FolderKanban,
    roles: ["super_admin", "pastor", "media"],
  },
  {
    href: "/admin/staff",
    label: "Team & Roles",
    icon: ShieldCheck,
    roles: ["super_admin", "pastor"],
  },
];

function StaffLoginGate() {
  const { setSession } = useAdminAuth();
  const hasAnyAdmin = useQuery(api.auth.hasAnyAdmin);
  const login = useMutation(api.auth.login);
  const bootstrapAdmin = useMutation(api.auth.bootstrapAdmin);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetupMode = hasAnyAdmin === false;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isSetupMode) {
        const res = await bootstrapAdmin({ name, email, password });
        setSession(res.token);
      } else {
        const res = await login({ email, password });
        setSession(res.token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#2E0B57] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl p-7 sm:p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <img
            src="/logos/rccg-logo.png"
            alt="RCCG Logo"
            className="h-11 w-11 object-contain rounded-full border border-slate-200 p-0.5"
          />
          <div>
            <h1 className="font-bold text-lg text-[#2E0B57]">
              {isSetupMode ? "Initialize Pastor / Admin Portal" : "Staff Portal Sign In"}
            </h1>
            <p className="text-xs text-slate-500">RCCG Jesus Dynasty</p>
          </div>
        </div>

        {isSetupMode && (
          <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl p-3.5">
            No staff accounts exist yet. Create the initial{" "}
            <strong>Super Admin</strong> account below to unlock the dashboard.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSetupMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pastor / Church President"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@rccgjesusdynasty.org"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || hasAnyAdmin === undefined}
            className="w-full py-3 rounded-xl bg-[#2E0B57] hover:bg-[#4C1182] disabled:opacity-50 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isSetupMode ? (
              "Create Super Admin Account"
            ) : (
              "Sign In to Dashboard"
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#2E0B57]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Church Website
          </Link>
        </div>
      </div>
    </div>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { staff, loading, logout } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-slate-500 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" />
        Loading staff portal...
      </div>
    );
  }

  if (!staff) {
    return <StaffLoginGate />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-100">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-[#1E063B] text-white flex flex-col shrink-0 border-r border-white/10">
        <div className="p-5 border-b border-white/10 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <ChurchLogoLockup variant="navbar" />
            <Link
              href="/"
              title="View public site"
              className="text-xs font-semibold text-purple-200 hover:text-amber-300 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-full transition-colors shrink-0"
            >
              View Site ↗
            </Link>
          </div>
          <div>
            <div className="font-display font-bold text-base tracking-tight text-white">
              RCCG Jesus Dynasty
            </div>
            <div className="text-xs text-amber-300 font-medium capitalize mt-0.5">
              {staff.name} • {staff.role.replace("_", " ")}
            </div>
          </div>
        </div>

        <nav className="p-4 flex md:flex-col gap-1.5 overflow-x-auto">
          {ADMIN_NAV.filter((item) => item.roles.includes(staff.role)).map(
            (item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-amber-400 text-[#1E063B] font-bold shadow-xs"
                    : "text-purple-100/80 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:block mt-auto p-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-6xl w-full mx-auto">
        {children}
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminAuthProvider>
      <AdminShell>{children}</AdminShell>
    </AdminAuthProvider>
  );
}

