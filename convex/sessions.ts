import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { generateSundayCode, getLagosDateString } from "./lib/utils";
import { requireStaff } from "./lib/auth";

/**
 * Public query: returns active Sunday session metadata WITHOUT exposing the secret code.
 */
export const getActiveSession = query({
  args: {},
  handler: async (ctx) => {
    const active = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    if (!active) return null;
    if (active.expiresAt < Date.now()) return null;

    return {
      _id: active._id,
      date: active.date,
      title: active.title,
      startsAt: active.startsAt,
      expiresAt: active.expiresAt,
      status: active.status,
    };
  },
});

/**
 * Staff query: returns active session WITH the code and live attendance count.
 */
export const getActiveSessionAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "welfare",
      "usher",
    ]);
    const active = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    if (!active) return null;
    return active;
  },
});

export const listSessions = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "welfare",
      "usher",
    ]);
    return await ctx.db
      .query("serviceSessions")
      .withIndex("by_date")
      .order("desc")
      .take(30);
  },
});

/**
 * Manually open/create a service session (for Sunday morning or special services).
 */
export const createOrActivateSession = mutation({
  args: {
    token: v.string(),
    title: v.optional(v.string()),
    date: v.optional(v.string()),
    customCode: v.optional(v.string()),
    durationHours: v.optional(v.number()),
  },
  handler: async (ctx, { token, title, date, customCode, durationHours }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "usher"]);

    const now = Date.now();
    const sessionDate = date?.trim() || getLagosDateString(now);
    const hours = Math.min(Math.max(durationHours ?? 8, 1), 18);
    const expiresAt = now + hours * 60 * 60 * 1000;
    const code = (customCode?.trim() || generateSundayCode(4)).toUpperCase();

    // Close any previously active sessions
    const existingActives = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .collect();
    for (const s of existingActives) {
      if (s.expiryJobId) {
        try {
          await ctx.scheduler.cancel(s.expiryJobId);
        } catch {
          // ignore already executed job
        }
      }
      await ctx.db.patch(s._id, { status: "closed", expiryJobId: undefined });
    }

    const existingForDate = await ctx.db
      .query("serviceSessions")
      .withIndex("by_date", (q) => q.eq("date", sessionDate))
      .first();

    if (existingForDate) {
      const expiryJobId = await ctx.scheduler.runAt(
        expiresAt,
        internal.sessions.internalCloseSession,
        { sessionId: existingForDate._id }
      );
      await ctx.db.patch(existingForDate._id, {
        title: title?.trim() || existingForDate.title,
        code,
        startsAt: now,
        expiresAt,
        status: "active",
        expiryJobId,
      });
      return existingForDate._id;
    }

    const sessionId = await ctx.db.insert("serviceSessions", {
      date: sessionDate,
      title: title?.trim() || `Sunday Service — ${sessionDate}`,
      code,
      startsAt: now,
      expiresAt,
      status: "active",
      attendanceCount: 0,
      rollupCompleted: false,
    });

    const expiryJobId = await ctx.scheduler.runAt(
      expiresAt,
      internal.sessions.internalCloseSession,
      { sessionId }
    );
    await ctx.db.patch(sessionId, { expiryJobId });

    return sessionId;
  },
});

export const regenerateCode = mutation({
  args: {
    token: v.string(),
    sessionId: v.id("serviceSessions"),
  },
  handler: async (ctx, { token, sessionId }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "usher"]);
    const session = await ctx.db.get(sessionId);
    if (!session || session.status !== "active") {
      throw new Error("Only active sessions can rotate their code.");
    }
    const code = generateSundayCode(4);
    await ctx.db.patch(sessionId, { code });
    return code;
  },
});

export const closeSession = mutation({
  args: {
    token: v.string(),
    sessionId: v.id("serviceSessions"),
  },
  handler: async (ctx, { token, sessionId }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "usher"]);
    const session = await ctx.db.get(sessionId);
    if (!session) return;
    if (session.expiryJobId) {
      try {
        await ctx.scheduler.cancel(session.expiryJobId);
      } catch {
        // already ran
      }
    }
    await ctx.db.patch(sessionId, {
      status: "closed",
      expiryJobId: undefined,
    });
  },
});

export const internalCloseSession = internalMutation({
  args: { sessionId: v.id("serviceSessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db.get(sessionId);
    if (!session || session.status !== "active") return;
    await ctx.db.patch(sessionId, {
      status: "closed",
      expiryJobId: undefined,
    });
  },
});

/**
 * Cron handler: Sunday 05:00 UTC (06:00 WAT)
 */
export const autoCreateSundaySession = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const date = getLagosDateString(now);

    const existing = await ctx.db
      .query("serviceSessions")
      .withIndex("by_date", (q) => q.eq("date", date))
      .first();
    if (existing) return existing._id;

    // Close any lingering active sessions
    const actives = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .collect();
    for (const s of actives) {
      await ctx.db.patch(s._id, { status: "closed", expiryJobId: undefined });
    }

    const expiresAt = now + 8 * 60 * 60 * 1000; // 06:00 WAT -> 14:00 WAT
    const sessionId = await ctx.db.insert("serviceSessions", {
      date,
      title: `Sunday Worship Service — ${date}`,
      code: generateSundayCode(4),
      startsAt: now,
      expiresAt,
      status: "active",
      attendanceCount: 0,
      rollupCompleted: false,
    });

    const expiryJobId = await ctx.scheduler.runAt(
      expiresAt,
      internal.sessions.internalCloseSession,
      { sessionId }
    );
    await ctx.db.patch(sessionId, { expiryJobId });

    return sessionId;
  },
});

