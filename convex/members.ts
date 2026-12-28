import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  computePercentage,
  enforceRateLimit,
  extractPhoneLast4,
  getLagosYear,
  normalizeName,
} from "./lib/utils";
import { requireStaff } from "./lib/auth";

/**
 * Public upload URL generator for member profile photos (and staff media).
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Public name search for Sunday check-in.
 * Strictly returns a masked DTO — NEVER returns DOB, address, full phone, or email.
 */
export const searchForCheckIn = query({
  args: { searchText: v.string() },
  handler: async (ctx, { searchText }) => {
    const trimmed = searchText.trim();
    if (trimmed.length < 3) {
      return [];
    }

    const matches = await ctx.db
      .query("members")
      .withSearchIndex("search_name", (q) =>
        q.search("fullName", trimmed).eq("status", "active")
      )
      .take(8);

    return await Promise.all(
      matches.map(async (m) => ({
        _id: m._id,
        fullName: m.fullName,
        isStudent: m.isStudent,
        department: m.department,
        phoneLast4: m.phoneLast4,
        currentStreak: m.currentStreak,
        avatarUrl: m.avatarStorageId
          ? await ctx.storage.getUrl(m.avatarStorageId)
          : null,
      }))
    );
  },
});

/**
 * Public summary for returning device ("Remember Me" card).
 */
export const getPublicMemberSummary = query({
  args: { memberId: v.id("members") },
  handler: async (ctx, { memberId }) => {
    const member = await ctx.db.get(memberId);
    if (!member || member.status !== "active") return null;

    const year = getLagosYear();
    const yearStats = await ctx.db
      .query("memberYearStats")
      .withIndex("by_year_member", (q) =>
        q.eq("year", year).eq("memberId", memberId)
      )
      .unique();

    const activeSession = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    let checkedInToday = false;
    if (activeSession) {
      const existing = await ctx.db
        .query("attendance")
        .withIndex("by_session_member", (q) =>
          q.eq("sessionId", activeSession._id).eq("memberId", memberId)
        )
        .unique();
      checkedInToday = Boolean(existing);
    }

    const avatarUrl = member.avatarStorageId
      ? await ctx.storage.getUrl(member.avatarStorageId)
      : null;

    return {
      _id: member._id,
      fullName: member.fullName,
      isStudent: member.isStudent,
      department: member.department,
      phoneLast4: member.phoneLast4,
      avatarUrl,
      currentStreak: member.currentStreak,
      longestStreak: member.longestStreak,
      attendedCount: yearStats?.attendedCount ?? 0,
      eligibleCount: yearStats?.eligibleCount ?? 0,
      percentage: yearStats?.percentage ?? 0,
      checkedInToday,
    };
  },
});

/**
 * First-time member registration. Optionally checks them in immediately if a valid Sunday code is provided.
 */
export const registerAndCheckIn = mutation({
  args: {
    fullName: v.string(),
    dob: v.string(),
    email: v.string(),
    phone: v.string(),
    isStudent: v.boolean(),
    department: v.optional(v.string()),
    address: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
    sundayCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const cleanPhone = args.phone.trim();
    const cleanEmail = args.email.trim().toLowerCase();
    const cleanName = args.fullName.trim();

    if (cleanName.length < 2) {
      throw new Error("Please enter your full name.");
    }
    if (args.isStudent && !args.department?.trim()) {
      throw new Error("Please enter your department.");
    }

    await enforceRateLimit(
      ctx,
      `register:${cleanPhone}`,
      5,
      15 * 60 * 1000
    );

    // Check duplicate phone
    const existingByPhone = await ctx.db
      .query("members")
      .withIndex("by_phone", (q) => q.eq("phone", cleanPhone))
      .first();
    if (existingByPhone) {
      throw new Error(
        "A member with this phone number is already registered. Please search your name on the Check-In page."
      );
    }

    const now = Date.now();
    const year = getLagosYear(now);

    const memberId = await ctx.db.insert("members", {
      fullName: cleanName,
      normalizedName: normalizeName(cleanName),
      dob: args.dob.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      phoneLast4: extractPhoneLast4(cleanPhone),
      isStudent: args.isStudent,
      department: args.isStudent ? args.department?.trim() : undefined,
      address: args.address.trim(),
      avatarStorageId: args.avatarStorageId,
      status: "active",
      currentStreak: 0,
      longestStreak: 0,
      consecutiveMisses: 0,
      joinedAt: now,
    });

    await ctx.db.insert("memberYearStats", {
      year,
      memberId,
      memberNameSnapshot: cleanName,
      attendedCount: 0,
      eligibleCount: 0,
      percentage: 0,
      currentStreak: 0,
      longestStreak: 0,
    });

    let checkedIn = false;
    let checkInMessage = "Welcome to RCCG Jesus Dynasty! Registration complete.";

    // Auto-check-in if Sunday code was entered
    if (args.sundayCode && args.sundayCode.trim().length > 0) {
      const code = args.sundayCode.trim().toUpperCase();
      const activeSession = await ctx.db
        .query("serviceSessions")
        .withIndex("by_status_date", (q) => q.eq("status", "active"))
        .order("desc")
        .first();

      if (
        activeSession &&
        activeSession.expiresAt >= now &&
        activeSession.code.toUpperCase() === code
      ) {
        await ctx.db.insert("attendance", {
          sessionId: activeSession._id,
          memberId,
          memberNameSnapshot: cleanName,
          sessionDate: activeSession.date,
          checkedInAt: now,
          method: "self_code",
        });

        await ctx.db.patch(activeSession._id, {
          attendanceCount: activeSession.attendanceCount + 1,
        });

        await ctx.db.patch(memberId, {
          currentStreak: 1,
          longestStreak: 1,
          consecutiveMisses: 0,
          lastAttendedDate: activeSession.date,
        });

        const stat = await ctx.db
          .query("memberYearStats")
          .withIndex("by_year_member", (q) =>
            q.eq("year", year).eq("memberId", memberId)
          )
          .unique();

        if (stat) {
          await ctx.db.patch(stat._id, {
            attendedCount: 1,
            eligibleCount: 1,
            percentage: computePercentage(1, 1),
            currentStreak: 1,
            longestStreak: 1,
          });
        }

        checkedIn = true;
        checkInMessage =
          "Registered & checked in for today's service! Your 1-week streak has started.";
      } else {
        checkInMessage =
          "Registered successfully! The Sunday code entered wasn't active, so you can check in on the Check-In page.";
      }
    }

    return {
      memberId,
      fullName: cleanName,
      checkedIn,
      message: checkInMessage,
    };
  },
});

/**
 * Staff Member Directory with full PII & YTD stats.
 */
export const listMembersAdmin = query({
  args: {
    token: v.string(),
    year: v.optional(v.number()),
    filter: v.optional(
      v.union(
        v.literal("all"),
        v.literal("award_90"),
        v.literal("at_risk"),
        v.literal("students"),
        v.literal("flagged")
      )
    ),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { token, year, filter, search }) => {
    await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "welfare",
      "usher",
    ]);

    const targetYear = year ?? getLagosYear();
    const members = await ctx.db.query("members").order("desc").collect();
    const statsList = await ctx.db
      .query("memberYearStats")
      .withIndex("by_year_member", (q) => q.eq("year", targetYear))
      .collect();

    const statsByMember = new Map(statsList.map((s) => [s.memberId, s]));
    const queryLower = search?.trim().toLowerCase() ?? "";

    const enriched = await Promise.all(
      members.map(async (m) => {
        const stat = statsByMember.get(m._id);
        const avatarUrl = m.avatarStorageId
          ? await ctx.storage.getUrl(m.avatarStorageId)
          : null;
        return {
          ...m,
          avatarUrl,
          yearStats: {
            attendedCount: stat?.attendedCount ?? 0,
            eligibleCount: stat?.eligibleCount ?? 0,
            percentage: stat?.percentage ?? 0,
          },
        };
      })
    );

    return enriched.filter((m) => {
      if (queryLower) {
        const hay = `${m.fullName} ${m.email} ${m.phone} ${m.department ?? ""}`.toLowerCase();
        if (!hay.includes(queryLower)) return false;
      }
      if (filter === "award_90") {
        return m.yearStats.eligibleCount > 0 && m.yearStats.percentage >= 90;
      }
      if (filter === "at_risk") {
        return (
          m.yearStats.eligibleCount > 0 &&
          m.yearStats.percentage >= 75 &&
          m.yearStats.percentage < 90
        );
      }
      if (filter === "students") {
        return m.isStudent;
      }
      if (filter === "flagged") {
        return m.consecutiveMisses >= 3;
      }
      return true;
    });
  },
});

export const updateMemberStatus = mutation({
  args: {
    token: v.string(),
    memberId: v.id("members"),
    status: v.union(v.literal("active"), v.literal("inactive")),
  },
  handler: async (ctx, { token, memberId, status }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "welfare"]);
    await ctx.db.patch(memberId, { status });
  },
});

