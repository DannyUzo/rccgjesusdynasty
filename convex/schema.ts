import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  members: defineTable({
    fullName: v.string(),
    normalizedName: v.string(),
    dob: v.string(), // YYYY-MM-DD
    email: v.string(),
    phone: v.string(),
    phoneLast4: v.string(),
    isStudent: v.boolean(),
    department: v.optional(v.string()),
    address: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
    status: v.union(v.literal("active"), v.literal("inactive")),
    currentStreak: v.number(),
    longestStreak: v.number(),
    consecutiveMisses: v.number(),
    lastAttendedDate: v.optional(v.string()), // YYYY-MM-DD
    joinedAt: v.number(),
  })
    .searchIndex("search_name", {
      searchField: "fullName",
      filterFields: ["status"],
    })
    .index("by_phone", ["phone"])
    .index("by_email", ["email"])
    .index("by_status", ["status"])
    .index("by_status_consecutiveMisses", ["status", "consecutiveMisses"]),

  serviceSessions: defineTable({
    date: v.string(), // YYYY-MM-DD (Africa/Lagos)
    title: v.string(),
    code: v.string(), // 4-char uppercase code
    startsAt: v.number(),
    expiresAt: v.number(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("active"),
      v.literal("closed")
    ),
    attendanceCount: v.number(),
    rollupCompleted: v.optional(v.boolean()),
    expiryJobId: v.optional(v.id("_scheduled_functions")),
  })
    .index("by_date", ["date"])
    .index("by_status_date", ["status", "date"])
    .index("by_code", ["code"]),

  attendance: defineTable({
    sessionId: v.id("serviceSessions"),
    memberId: v.id("members"),
    memberNameSnapshot: v.string(),
    sessionDate: v.string(),
    checkedInAt: v.number(),
    method: v.union(
      v.literal("self_code"),
      v.literal("qr"),
      v.literal("admin_manual")
    ),
  })
    .index("by_session_member", ["sessionId", "memberId"])
    .index("by_member_checkedInAt", ["memberId", "checkedInAt"])
    .index("by_session_checkedInAt", ["sessionId", "checkedInAt"]),

  memberYearStats: defineTable({
    year: v.number(),
    memberId: v.id("members"),
    memberNameSnapshot: v.string(),
    attendedCount: v.number(),
    eligibleCount: v.number(),
    percentage: v.number(), // 0 - 100
    currentStreak: v.number(),
    longestStreak: v.number(),
  })
    .index("by_year_member", ["year", "memberId"])
    .index("by_year_percentage", ["year", "percentage"]),

  welfareCases: defineTable({
    memberId: v.id("members"),
    memberNameSnapshot: v.string(),
    triggeredSessionId: v.id("serviceSessions"),
    status: v.union(
      v.literal("flagged"),
      v.literal("contacted"),
      v.literal("resolved")
    ),
    missedCount: v.number(),
    assignedStaffId: v.optional(v.id("staffUsers")),
    assignedStaffName: v.optional(v.string()),
    notes: v.string(),
    resolvedReason: v.optional(v.string()),
    returnedToChurch: v.optional(v.boolean()),
    openedAt: v.number(),
    updatedAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_status_openedAt", ["status", "openedAt"])
    .index("by_member_status", ["memberId", "status"]),

  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    windowStart: v.number(),
  }).index("by_key", ["key"]),

  staffUsers: defineTable({
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    salt: v.string(),
    role: v.union(
      v.literal("super_admin"),
      v.literal("pastor"),
      v.literal("welfare"),
      v.literal("media"),
      v.literal("usher")
    ),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  staffSessions: defineTable({
    token: v.string(),
    staffId: v.id("staffUsers"),
    expiresAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_staffId", ["staffId"]),

  photoAlbums: defineTable({
    title: v.string(),
    serviceDate: v.string(),
    description: v.optional(v.string()),
    coverStorageId: v.optional(v.id("_storage")),
    coverExternalUrl: v.optional(v.string()),
    photoCount: v.number(),
    isPublished: v.boolean(),
    createdAt: v.number(),
  }).index("by_published_date", ["isPublished", "serviceDate"]),

  photos: defineTable({
    albumId: v.id("photoAlbums"),
    storageId: v.optional(v.id("_storage")),
    externalUrl: v.optional(v.string()),
    caption: v.optional(v.string()),
    sortOrder: v.number(),
    createdAt: v.number(),
  }).index("by_album_sortOrder", ["albumId", "sortOrder"]),

  sermons: defineTable({
    title: v.string(),
    preacher: v.string(),
    series: v.string(),
    date: v.string(),
    youtubeUrl: v.optional(v.string()),
    youtubeId: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
    scripture: v.string(),
    notesMarkdown: v.optional(v.string()),
    isPublished: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_published_date", ["isPublished", "date"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["isPublished", "series", "preacher"],
    }),

  announcements: defineTable({
    title: v.string(),
    body: v.string(),
    category: v.string(),
    eventDate: v.optional(v.string()),
    isPinned: v.boolean(),
    expiresAt: v.optional(v.number()),
    ctaLabel: v.optional(v.string()),
    ctaUrl: v.optional(v.string()),
    bannerStorageId: v.optional(v.id("_storage")),
    isPublished: v.boolean(),
    createdAt: v.number(),
  }).index("by_published_pinned_date", ["isPublished", "isPinned", "createdAt"]),

  givingAccounts: defineTable({
    category: v.string(),
    bankName: v.string(),
    accountName: v.string(),
    accountNumber: v.string(),
    currency: v.string(),
    note: v.optional(v.string()),
    sortOrder: v.number(),
    isActive: v.boolean(),
  }).index("by_active_sortOrder", ["isActive", "sortOrder"]),

  submissions: defineTable({
    type: v.union(v.literal("prayer"), v.literal("feedback")),
    category: v.optional(v.string()),
    message: v.string(),
    status: v.union(v.literal("new"), v.literal("reviewed")),
    createdAt: v.number(),
  })
    .index("by_type_createdAt", ["type", "createdAt"])
    .index("by_type_status", ["type", "status"]),
});

