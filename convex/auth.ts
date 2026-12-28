import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { hashPassword, randomHex } from "./lib/utils";
import { getStaffByToken, requireStaff } from "./lib/auth";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export const hasAnyAdmin = query({
  args: {},
  handler: async (ctx) => {
    const first = await ctx.db.query("staffUsers").first();
    return Boolean(first);
  },
});

export const me = query({
  args: { token: v.optional(v.string()) },
  handler: async (ctx, { token }) => {
    const staff = await getStaffByToken(ctx, token);
    if (!staff) return null;
    return {
      _id: staff._id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
    };
  },
});

/**
 * One-time bootstrap to create the initial Super Admin when no staff exist yet.
 */
export const bootstrapAdmin = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { name, email, password }) => {
    const existing = await ctx.db.query("staffUsers").first();
    if (existing) {
      throw new Error("Admin account already initialized. Please sign in.");
    }
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const salt = randomHex(16);
    const passwordHash = await hashPassword(password, salt);

    const staffId = await ctx.db.insert("staffUsers", {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      salt,
      role: "super_admin",
      isActive: true,
      createdAt: Date.now(),
    });

    const token = randomHex(32);
    await ctx.db.insert("staffSessions", {
      token,
      staffId,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return {
      token,
      staff: {
        _id: staffId,
        name: name.trim(),
        email: normalizedEmail,
        role: "super_admin" as const,
      },
    };
  },
});

export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const staff = await ctx.db
      .query("staffUsers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();

    if (!staff || !staff.isActive) {
      throw new Error("Invalid email or password.");
    }

    const candidateHash = await hashPassword(password, staff.salt);
    if (candidateHash !== staff.passwordHash) {
      throw new Error("Invalid email or password.");
    }

    const token = randomHex(32);
    await ctx.db.insert("staffSessions", {
      token,
      staffId: staff._id,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return {
      token,
      staff: {
        _id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    };
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const session = await ctx.db
      .query("staffSessions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});

export const listStaffUsers = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor"]);
    const users = await ctx.db.query("staffUsers").collect();
    return users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
    }));
  },
});

export const createStaffUser = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    email: v.string(),
    password: v.string(),
    role: v.union(
      v.literal("super_admin"),
      v.literal("pastor"),
      v.literal("welfare"),
      v.literal("media"),
      v.literal("usher")
    ),
  },
  handler: async (ctx, { token, name, email, password, role }) => {
    const caller = await requireStaff(ctx, token, ["super_admin", "pastor"]);
    if (role === "super_admin" && caller.role !== "super_admin") {
      throw new Error("Only a Super Admin can assign the Super Admin role.");
    }
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const exists = await ctx.db
      .query("staffUsers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();
    if (exists) {
      throw new Error("A staff account with that email already exists.");
    }

    const salt = randomHex(16);
    const passwordHash = await hashPassword(password, salt);

    return await ctx.db.insert("staffUsers", {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      salt,
      role,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const updateStaffRole = mutation({
  args: {
    token: v.string(),
    staffId: v.id("staffUsers"),
    role: v.union(
      v.literal("super_admin"),
      v.literal("pastor"),
      v.literal("welfare"),
      v.literal("media"),
      v.literal("usher")
    ),
  },
  handler: async (ctx, { token, staffId, role }) => {
    const caller = await requireStaff(ctx, token, ["super_admin"]);
    if (caller._id === staffId && role !== "super_admin") {
      throw new Error("You cannot demote your own Super Admin account.");
    }
    await ctx.db.patch(staffId, { role });
  },
});

export const resetStaffPassword = mutation({
  args: {
    token: v.string(),
    staffId: v.id("staffUsers"),
    newPassword: v.string(),
  },
  handler: async (ctx, { token, staffId, newPassword }) => {
    await requireStaff(ctx, token, ["super_admin"]);
    if (newPassword.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }
    const salt = randomHex(16);
    const passwordHash = await hashPassword(newPassword, salt);
    await ctx.db.patch(staffId, { salt, passwordHash });

    // Invalidate existing sessions for that user
    const sessions = await ctx.db
      .query("staffSessions")
      .withIndex("by_staffId", (q) => q.eq("staffId", staffId))
      .collect();
    for (const s of sessions) {
      await ctx.db.delete(s._id);
    }
  },
});

export const toggleStaffActive = mutation({
  args: {
    token: v.string(),
    staffId: v.id("staffUsers"),
    isActive: v.boolean(),
  },
  handler: async (ctx, { token, staffId, isActive }) => {
    const caller = await requireStaff(ctx, token, ["super_admin", "pastor"]);
    if (caller._id === staffId && !isActive) {
      throw new Error("You cannot deactivate your own account.");
    }
    await ctx.db.patch(staffId, { isActive });
  },
});

export const deleteStaffUser = mutation({
  args: {
    token: v.string(),
    staffId: v.id("staffUsers"),
  },
  handler: async (ctx, { token, staffId }) => {
    const caller = await requireStaff(ctx, token, ["super_admin"]);
    if (caller._id === staffId) {
      throw new Error("You cannot delete your own account.");
    }
    const sessions = await ctx.db
      .query("staffSessions")
      .withIndex("by_staffId", (q) => q.eq("staffId", staffId))
      .collect();
    for (const s of sessions) {
      await ctx.db.delete(s._id);
    }
    await ctx.db.delete(staffId);
  },
});

