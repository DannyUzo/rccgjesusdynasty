import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  computePercentage,
  enforceRateLimit,
  getLagosDateString,
  getLagosYear,
} from "./lib/utils";
import { requireStaff } from "./lib/auth";
import { Id } from "./_generated/dataModel";

/**
 * Public Sunday check-in mutation (code-verified, rate-limited, idempotent).
 */
export const checkIn = mutation({
  args: {
    memberId: v.id("members"),
    code: v.string(),
    method: v.optional(v.union(v.literal("self_code"), v.literal("qr"))),
  },
  handler: async (ctx, { memberId, code, method }) => {
    const now = Date.now();
    await enforceRateLimit(ctx, `checkin:${memberId}`, 10, 5 * 60 * 1000);

    const member = await ctx.db.get(memberId);
    if (!member || member.status !== "active") {
      throw new Error("Member record not found or inactive.");
    }

    const activeSession = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    if (!activeSession || activeSession.expiresAt < now) {
      throw new Error(
        "Sunday check-in is currently closed. Please ask an usher for help."
      );
    }

    if (activeSession.code.toUpperCase() !== code.trim().toUpperCase()) {
      throw new Error(
        "Invalid Sunday code. Please double-check the code displayed in church."
      );
    }

    // Idempotency check
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_session_member", (q) =>
        q.eq("sessionId", activeSession._id).eq("memberId", memberId)
      )
      .unique();

    const year = getLagosYear(now);
    const existingStat = await ctx.db
      .query("memberYearStats")
      .withIndex("by_year_member", (q) =>
        q.eq("year", year).eq("memberId", memberId)
      )
      .unique();

    if (existing) {
      return {
        alreadyCheckedIn: true,
        memberName: member.fullName,
        sessionTitle: activeSession.title,
        currentStreak: member.currentStreak,
        longestStreak: member.longestStreak,
        percentage: existingStat?.percentage ?? 100,
        attendedCount: existingStat?.attendedCount ?? 1,
        eligibleCount: existingStat?.eligibleCount ?? 1,
      };
    }

    await ctx.db.insert("attendance", {
      sessionId: activeSession._id,
      memberId,
      memberNameSnapshot: member.fullName,
      sessionDate: activeSession.date,
      checkedInAt: now,
      method: method ?? "self_code",
    });

    await ctx.db.patch(activeSession._id, {
      attendanceCount: activeSession.attendanceCount + 1,
    });

    const nextStreak = member.currentStreak + 1;
    const nextLongest = Math.max(member.longestStreak, nextStreak);

    await ctx.db.patch(memberId, {
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      consecutiveMisses: 0,
      lastAttendedDate: activeSession.date,
    });

    // Update yearly stats
    let attendedCount = 1;
    let eligibleCount = 1;
    if (existingStat) {
      attendedCount = existingStat.attendedCount + 1;
      eligibleCount = existingStat.eligibleCount + 1;
      const percentage = computePercentage(attendedCount, eligibleCount);
      await ctx.db.patch(existingStat._id, {
        attendedCount,
        eligibleCount,
        percentage,
        currentStreak: nextStreak,
        longestStreak: nextLongest,
      });
    } else {
      await ctx.db.insert("memberYearStats", {
        year,
        memberId,
        memberNameSnapshot: member.fullName,
        attendedCount: 1,
        eligibleCount: 1,
        percentage: 100,
        currentStreak: nextStreak,
        longestStreak: nextLongest,
      });
    }

    // If the member had an open welfare case, mark that they returned!
    const openCases = await ctx.db
      .query("welfareCases")
      .withIndex("by_member_status", (q) => q.eq("memberId", memberId))
      .collect();
    for (const c of openCases) {
      if (c.status !== "resolved") {
        await ctx.db.patch(c._id, {
          returnedToChurch: true,
          updatedAt: now,
        });
      }
    }

    return {
      alreadyCheckedIn: false,
      memberName: member.fullName,
      sessionTitle: activeSession.title,
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      percentage: computePercentage(attendedCount, eligibleCount),
      attendedCount,
      eligibleCount,
    };
  },
});

/**
 * Staff manual check-in override (e.g., for members without a smartphone).
 */
export const manualCheckIn = mutation({
  args: {
    token: v.string(),
    memberId: v.id("members"),
    sessionId: v.id("serviceSessions"),
  },
  handler: async (ctx, { token, memberId, sessionId }) => {
    await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "usher",
      "welfare",
    ]);

    const member = await ctx.db.get(memberId);
    const session = await ctx.db.get(sessionId);
    if (!member || !session) {
      throw new Error("Member or service session not found.");
    }

    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_session_member", (q) =>
        q.eq("sessionId", sessionId).eq("memberId", memberId)
      )
      .unique();
    if (existing) {
      return { alreadyCheckedIn: true };
    }

    const now = Date.now();
    await ctx.db.insert("attendance", {
      sessionId,
      memberId,
      memberNameSnapshot: member.fullName,
      sessionDate: session.date,
      checkedInAt: now,
      method: "admin_manual",
    });

    await ctx.db.patch(sessionId, {
      attendanceCount: session.attendanceCount + 1,
    });

    const nextStreak = member.currentStreak + 1;
    const nextLongest = Math.max(member.longestStreak, nextStreak);
    await ctx.db.patch(memberId, {
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      consecutiveMisses: 0,
      lastAttendedDate: session.date,
    });

    const year = getLagosYear(now);
    const stat = await ctx.db
      .query("memberYearStats")
      .withIndex("by_year_member", (q) =>
        q.eq("year", year).eq("memberId", memberId)
      )
      .unique();
    if (stat) {
      const attended = stat.attendedCount + 1;
      const eligible = stat.eligibleCount + 1;
      await ctx.db.patch(stat._id, {
        attendedCount: attended,
        eligibleCount: eligible,
        percentage: computePercentage(attended, eligible),
        currentStreak: nextStreak,
        longestStreak: nextLongest,
      });
    } else {
      await ctx.db.insert("memberYearStats", {
        year,
        memberId,
        memberNameSnapshot: member.fullName,
        attendedCount: 1,
        eligibleCount: 1,
        percentage: 100,
        currentStreak: nextStreak,
        longestStreak: nextLongest,
      });
    }

    return { alreadyCheckedIn: false };
  },
});

export const getLiveFeed = query({
  args: {
    token: v.string(),
    sessionId: v.id("serviceSessions"),
  },
  handler: async (ctx, { token, sessionId }) => {
    await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "usher",
      "welfare",
    ]);
    return await ctx.db
      .query("attendance")
      .withIndex("by_session_checkedInAt", (q) => q.eq("sessionId", sessionId))
      .order("desc")
      .take(40);
  },
});

export const getDashboardStats = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token);
    const year = getLagosYear();

    const activeMembers = await ctx.db
      .query("members")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    const activeSession = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    const latestSession =
      activeSession ??
      (await ctx.db
        .query("serviceSessions")
        .withIndex("by_date")
        .order("desc")
        .first());

    const flaggedCases = await ctx.db
      .query("welfareCases")
      .withIndex("by_status_openedAt", (q) => q.eq("status", "flagged"))
      .collect();
    const contactedCases = await ctx.db
      .query("welfareCases")
      .withIndex("by_status_openedAt", (q) => q.eq("status", "contacted"))
      .collect();

    const yearStats = await ctx.db
      .query("memberYearStats")
      .withIndex("by_year_percentage", (q) =>
        q.eq("year", year).gte("percentage", 90)
      )
      .collect();

    const awardEligibleCount = yearStats.filter(
      (s) => s.eligibleCount > 0
    ).length;

    return {
      totalActiveMembers: activeMembers.length,
      currentSessionAttendance: latestSession?.attendanceCount ?? 0,
      currentSessionTitle: latestSession?.title ?? "No service yet",
      hasActiveSession: Boolean(activeSession),
      openWelfareCases: flaggedCases.length + contactedCases.length,
      flaggedWelfareCases: flaggedCases.length,
      awardEligibleCount,
      year,
    };
  },
});

/**
 * Self-paginating Sunday-night rollup:
 * Closes the Sunday session, increments consecutiveMisses for absent active members,
 * resets their streak, updates YTD percentage, and creates Welfare cases at >= 3 misses.
 */
export const runWeeklyWelfareRollup = internalMutation({
  args: {
    sessionId: v.optional(v.id("serviceSessions")),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, { sessionId, cursor }) => {
    const now = Date.now();
    let targetSessionId: Id<"serviceSessions"> | undefined = sessionId;

    if (!targetSessionId) {
      const today = getLagosDateString(now);
      const todaysSession = await ctx.db
        .query("serviceSessions")
        .withIndex("by_date", (q) => q.eq("date", today))
        .first();
      if (!todaysSession) return;
      targetSessionId = todaysSession._id;
    }

    const session = await ctx.db.get(targetSessionId);
    if (!session) return;
    if (session.rollupCompleted && !cursor) return;

    if (session.status === "active") {
      await ctx.db.patch(session._id, {
        status: "closed",
        expiryJobId: undefined,
      });
    }

    const year = getLagosYear(session.startsAt);
    const page = await ctx.db
      .query("members")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .paginate({ numItems: 100, cursor: cursor ?? null });

    for (const member of page.page) {
      // Only count members who joined before the session ended
      if (member.joinedAt > session.expiresAt) continue;

      const attended = await ctx.db
        .query("attendance")
        .withIndex("by_session_member", (q) =>
          q.eq("sessionId", session._id).eq("memberId", member._id)
        )
        .unique();

      if (attended) continue;

      // Member missed this Sunday
      const newMisses = member.consecutiveMisses + 1;
      await ctx.db.patch(member._id, {
        currentStreak: 0,
        consecutiveMisses: newMisses,
      });

      const stat = await ctx.db
        .query("memberYearStats")
        .withIndex("by_year_member", (q) =>
          q.eq("year", year).eq("memberId", member._id)
        )
        .unique();

      if (stat) {
        const eligible = stat.eligibleCount + 1;
        await ctx.db.patch(stat._id, {
          eligibleCount: eligible,
          percentage: computePercentage(stat.attendedCount, eligible),
          currentStreak: 0,
        });
      } else {
        await ctx.db.insert("memberYearStats", {
          year,
          memberId: member._id,
          memberNameSnapshot: member.fullName,
          attendedCount: 0,
          eligibleCount: 1,
          percentage: 0,
          currentStreak: 0,
          longestStreak: member.longestStreak,
        });
      }

      if (newMisses >= 3) {
        const openCases = await ctx.db
          .query("welfareCases")
          .withIndex("by_member_status", (q) => q.eq("memberId", member._id))
          .collect();
        const existingOpen = openCases.find((c) => c.status !== "resolved");

        if (existingOpen) {
          await ctx.db.patch(existingOpen._id, {
            missedCount: newMisses,
            updatedAt: now,
          });
        } else {
          await ctx.db.insert("welfareCases", {
            memberId: member._id,
            memberNameSnapshot: member.fullName,
            triggeredSessionId: session._id,
            status: "flagged",
            missedCount: newMisses,
            notes: `Automatically flagged after missing ${newMisses} consecutive Sundays.`,
            openedAt: now,
            updatedAt: now,
          });
        }
      }
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.attendance.runWeeklyWelfareRollup,
        {
          sessionId: session._id,
          cursor: page.continueCursor,
        }
      );
    } else {
      await ctx.db.patch(session._id, { rollupCompleted: true });
    }
  },
});

export const triggerWelfareRollupAdmin = mutation({
  args: {
    token: v.string(),
    sessionId: v.id("serviceSessions"),
  },
  handler: async (ctx, { token, sessionId }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor"]);
    await ctx.scheduler.runAfter(
      0,
      internal.attendance.runWeeklyWelfareRollup,
      { sessionId }
    );
    return { scheduled: true };
  },
});

