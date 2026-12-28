"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAdminAuth, StaffProfile } from "@/components/AdminAuthContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";

type Role = StaffProfile["role"];

const ROLE_INFO: { value: Role; label: string; desc: string }[] = [
  {
    value: "super_admin",
    label: "Super Admin",
    desc: "Full access + create staff, assign roles & reset passwords",
  },
  {
    value: "pastor",
    label: "Pastor",
    desc: "Overview, attendance, members, welfare, media & giving",
  },
  {
    value: "welfare",
    label: "Welfare Team",
    desc: "Members directory & 3-missed-Sunday welfare follow-up queue",
  },
  {
    value: "media",
    label: "Media Team",
    desc: "Sunday photo albums, sermons & church announcements",
  },
  {
    value: "usher",
    label: "Usher",
    desc: "Active Sunday code, QR screen & manual check-in override",
  },
];

function generateRandomPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => chars[b % chars.length])
    .join("");
}

export default function AdminStaffPage() {
  const { token, staff } = useAdminAuth();
  const isSuperAdmin = staff?.role === "super_admin";

  const users = useQuery(
    api.auth.listStaffUsers,
    token && (staff?.role === "super_admin" || staff?.role === "pastor")
      ? { token }
      : "skip"
  );

  const createStaffUser = useMutation(api.auth.createStaffUser);
  const updateStaffRole = useMutation(api.auth.updateStaffRole);
  const resetStaffPassword = useMutation(api.auth.resetStaffPassword);
  const toggleStaffActive = useMutation(api.auth.toggleStaffActive);
  const deleteStaffUser = useMutation(api.auth.deleteStaffUser);

  // Create form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>("welfare");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
    role: Role;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Password reset modal state
  const [resetTarget, setResetTarget] = useState<{
    _id: Id<"staffUsers">;
    name: string;
    email: string;
  } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState<{
    _id: Id<"staffUsers">;
    name: string;
    email: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (staff && staff.role !== "super_admin" && staff.role !== "pastor") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
        <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <h1 className="font-bold text-lg text-[#1E063B]">Access Restricted</h1>
        <p className="text-sm text-slate-500 mt-1">
          Only Super Admins and Pastors can manage team accounts and roles.
        </p>
      </div>
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError(null);
    setCreatedCredentials(null);
    try {
      await createStaffUser({ token, name, email, password, role });
      setCreatedCredentials({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create staff user."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCredentials() {
    if (!createdCredentials) return;
    const text = `RCCG Jesus Dynasty Staff Portal Login\nURL: ${window.location.origin}/admin\nRole: ${createdCredentials.role.replace("_", " ")}\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`;
    await navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !resetTarget) return;
    setResetting(true);
    try {
      await resetStaffPassword({
        token,
        staffId: resetTarget._id,
        newPassword,
      });
      setResetTarget(null);
      setNewPassword("");
    } finally {
      setResetting(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStaffUser({ token, staffId: deleteTarget._id });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1E063B]">
          Team &amp; Role-Based Access
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Create staff accounts with email &amp; password, assign church roles,
          and control access to attendance, welfare, and media tools.
        </p>
      </div>

      {/* Create Staff User Card */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#5B189A]" />
          <h2 className="font-bold text-lg text-[#1E063B]">
            Add Staff Member &amp; Assign Role
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sis. Grace Okafor"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="grace@rccgjesusdynasty.org"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Password (min 8 chars) *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateRandomPassword(12));
                  setShowPassword(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-[#4C1182] text-xs font-bold shrink-0 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Generate
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign Role *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              {ROLE_INFO.filter(
                (r) => r.value !== "super_admin" || isSuperAdmin
              ).map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label} — {r.desc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">
            {error}
          </div>
        )}

        {createdCredentials && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950 space-y-0.5">
              <div className="font-bold text-sm">
                Account created for {createdCredentials.name}!
              </div>
              <div>
                Email:{" "}
                <span className="font-mono font-semibold">
                  {createdCredentials.email}
                </span>{" "}
                • Password:{" "}
                <span className="font-mono font-semibold">
                  {createdCredentials.password}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition-colors"
            >
              {copiedCreds ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied Login!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Login Details
                </>
              )}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 bg-[#2E0B57] hover:bg-[#4C1182] disabled:opacity-50 text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4 text-amber-300" />
          )}
          Create Staff Account
        </button>
      </form>

      {/* Staff Directory Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-bold text-[#1E063B]">Staff Accounts &amp; Roles</h2>
        </div>

        {users === undefined ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading staff accounts...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u._id === staff?._id;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#1E063B]">
                          {u.name}{" "}
                          {isSelf && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-[#4C1182] ml-1">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        {isSuperAdmin && !isSelf ? (
                          <select
                            value={u.role}
                            onChange={(e) =>
                              token &&
                              updateStaffRole({
                                token,
                                staffId: u._id,
                                role: e.target.value as Role,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                          >
                            {ROLE_INFO.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-purple-50 text-[#4C1182] text-xs font-bold capitalize">
                            {u.role.replace("_", " ")}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            token &&
                            toggleStaffActive({
                              token,
                              staffId: u._id,
                              isActive: !u.isActive,
                            })
                          }
                          className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors disabled:opacity-60 ${
                            u.isActive
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                          }`}
                        >
                          {u.isActive ? "Active" : "Suspended"}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isSuperAdmin && (
                            <button
                              type="button"
                              title="Reset Password"
                              onClick={() => {
                                setResetTarget({
                                  _id: u._id,
                                  name: u.name,
                                  email: u.email,
                                });
                                setNewPassword(generateRandomPassword(12));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Reset Password
                            </button>
                          )}
                          {isSuperAdmin && !isSelf && (
                            <button
                              type="button"
                              aria-label={`Delete ${u.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  _id: u._id,
                                  name: u.name,
                                  email: u.email,
                                })
                              }
                              className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !resetting && setResetTarget(null)}
        >
          <form
            onSubmit={handleResetPassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-[#1E063B]">
              Reset Password for {resetTarget.name}
            </h3>
            <p className="text-xs text-slate-500">
              Setting a new password will sign out {resetTarget.email} from all
              existing devices.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setNewPassword(generateRandomPassword(12))}
                className="px-3 py-2 rounded-xl bg-purple-50 text-[#4C1182] text-xs font-bold border border-purple-200"
              >
                Generate
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E0B57] hover:bg-[#4C1182] text-white text-xs font-bold"
              >
                {resetting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save New Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Staff Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Staff Account?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" (${deleteTarget.email}) from the staff portal? They will immediately lose access.`
            : ""
        }
        confirmLabel="Yes, Delete Staff"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

