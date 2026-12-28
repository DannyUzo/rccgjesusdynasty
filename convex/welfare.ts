import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireStaff } from "./lib/auth";

export const listCases = query({
  args: {
    token: v.string(),
    status: v.optional(
      v.union(
        v.literal("flagged"),
        v.literal("contacted"),
        v.literal("resolved"),
        v.literal("all")
      )
    ),
  },
  handler: async (ctx, { token, status }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "welfare"]);

    let cases;
    if (!status || status === "all") {
      cases = await ctx.db.query("welfareCases").order("desc").take(200);
    } else {
      cases = await ctx.db
        .query("welfareCases")
        .withIndex("by_status_openedAt", (q) => q.eq("status", status))
        .order("desc")
        .take(200);
    }

    return await Promise.all(
      cases.map(async (c) => {
        const member = await ctx.db.get(c.memberId);
        const avatarUrl = member?.avatarStorageId
          ? await ctx.storage.getUrl(member.avatarStorageId)
          : null;
        return {
          ...c,
          member: member
            ? {
                _id: member._id,
                fullName: member.fullName,
                phone: member.phone,
                email: member.email,
                address: member.address,
                isStudent: member.isStudent,
                department: member.department,
                lastAttendedDate: member.lastAttendedDate,
                consecutiveMisses: member.consecutiveMisses,
                avatarUrl,
              }
            : null,
        };
      })
    );
  },
});

export const updateCase = mutation({
  args: {
    token: v.string(),
    caseId: v.id("welfareCases"),
    status: v.union(
      v.literal("flagged"),
      v.literal("contacted"),
      v.literal("resolved")
    ),
    notes: v.string(),
    resolvedReason: v.optional(v.string()),
  },
  handler: async (ctx, { token, caseId, status, notes, resolvedReason }) => {
    const staff = await requireStaff(ctx, token, [
      "super_admin",
      "pastor",
      "welfare",
    ]);

    const now = Date.now();
    await ctx.db.patch(caseId, {
      status,
      notes,
      assignedStaffId: staff._id,
      assignedStaffName: staff.name,
      resolvedReason: status === "resolved" ? resolvedReason : undefined,
      resolvedAt: status === "resolved" ? now : undefined,
      updatedAt: now,
    });
  },
});

