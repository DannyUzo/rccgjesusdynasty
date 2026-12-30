import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { enforceRateLimit } from "./lib/utils";
import { requireStaff } from "./lib/auth";

/**
 * Public 100% anonymous submission for Prayer Points & Church Feedback.
 * Stores NO name, email, phone, or member identifier.
 */
export const submitAnonymous = mutation({
  args: {
    type: v.union(v.literal("prayer"), v.literal("feedback")),
    category: v.optional(v.string()),
    message: v.string(),
    rateKey: v.optional(v.string()),
  },
  handler: async (ctx, { type, category, message, rateKey }) => {
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      throw new Error("Please write a short message (at least 5 characters).");
    }
    if (trimmed.length > 2000) {
      throw new Error("Message is too long (maximum 2,000 characters).");
    }

    await enforceRateLimit(
      ctx,
      `anon_submit:${rateKey || "global"}`,
      10,
      15 * 60 * 1000
    );

    const id = await ctx.db.insert("submissions", {
      type,
      category: category?.trim() || undefined,
      message: trimmed,
      status: "new",
      createdAt: Date.now(),
    });

    return { id, ok: true };
  },
});

/**
 * Staff dashboard query: returns Prayer Points and Feedback separately on the same page.
 */
export const listSubmissionsAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "welfare"]);

    const prayers = await ctx.db
      .query("submissions")
      .withIndex("by_type_createdAt", (q) => q.eq("type", "prayer"))
      .order("desc")
      .take(150);

    const feedbacks = await ctx.db
      .query("submissions")
      .withIndex("by_type_createdAt", (q) => q.eq("type", "feedback"))
      .order("desc")
      .take(150);

    return {
      prayers,
      feedbacks,
      newPrayerCount: prayers.filter((p) => p.status === "new").length,
      newFeedbackCount: feedbacks.filter((f) => f.status === "new").length,
    };
  },
});

export const updateSubmissionStatus = mutation({
  args: {
    token: v.string(),
    id: v.id("submissions"),
    status: v.union(v.literal("new"), v.literal("reviewed")),
  },
  handler: async (ctx, { token, id, status }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "welfare"]);
    await ctx.db.patch(id, { status });
  },
});

export const deleteSubmission = mutation({
  args: {
    token: v.string(),
    id: v.id("submissions"),
  },
  handler: async (ctx, { token, id }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "welfare"]);
    await ctx.db.delete(id);
  },
});

