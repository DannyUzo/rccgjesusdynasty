import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { extractYoutubeId, getLagosDateString } from "./lib/utils";
import { requireStaff } from "./lib/auth";

// ============================================================================
// HOME HUB SUMMARY (Public)
// ============================================================================
export const getHomeHubData = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const activeSession = await ctx.db
      .query("serviceSessions")
      .withIndex("by_status_date", (q) => q.eq("status", "active"))
      .order("desc")
      .first();

    const sermons = await ctx.db
      .query("sermons")
      .withIndex("by_published_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(3);

    const allAnnouncements = await ctx.db
      .query("announcements")
      .withIndex("by_published_pinned_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(12);

    const activeAnnouncements = allAnnouncements
      .filter((a) => !a.expiresAt || a.expiresAt > now)
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      .slice(0, 4);

    const albums = await ctx.db
      .query("photoAlbums")
      .withIndex("by_published_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(4);

    const albumsWithCovers = await Promise.all(
      albums.map(async (album) => ({
        ...album,
        coverUrl: album.coverStorageId
          ? await ctx.storage.getUrl(album.coverStorageId)
          : album.coverExternalUrl ?? null,
      }))
    );

    return {
      activeSession:
        activeSession && activeSession.expiresAt >= now
          ? {
              _id: activeSession._id,
              title: activeSession.title,
              date: activeSession.date,
              expiresAt: activeSession.expiresAt,
            }
          : null,
      latestSermons: sermons,
      announcements: activeAnnouncements,
      latestAlbums: albumsWithCovers,
    };
  },
});

// ============================================================================
// SUNDAY PICTURES GALLERY
// ============================================================================
export const listPublishedAlbums = query({
  args: {},
  handler: async (ctx) => {
    const albums = await ctx.db
      .query("photoAlbums")
      .withIndex("by_published_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(50);

    return await Promise.all(
      albums.map(async (album) => ({
        ...album,
        coverUrl: album.coverStorageId
          ? await ctx.storage.getUrl(album.coverStorageId)
          : album.coverExternalUrl ?? null,
      }))
    );
  },
});

export const getAlbumWithPhotos = query({
  args: { albumId: v.id("photoAlbums") },
  handler: async (ctx, { albumId }) => {
    const album = await ctx.db.get(albumId);
    if (!album) return null;

    const photos = await ctx.db
      .query("photos")
      .withIndex("by_album_sortOrder", (q) => q.eq("albumId", albumId))
      .order("asc")
      .take(200);

    const resolvedPhotos = await Promise.all(
      photos.map(async (p) => ({
        ...p,
        url: p.storageId
          ? await ctx.storage.getUrl(p.storageId)
          : p.externalUrl ?? null,
      }))
    );

    const coverUrl = album.coverStorageId
      ? await ctx.storage.getUrl(album.coverStorageId)
      : album.coverExternalUrl ?? resolvedPhotos[0]?.url ?? null;

    return {
      ...album,
      coverUrl,
      photos: resolvedPhotos,
    };
  },
});

export const listAlbumsAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    const albums = await ctx.db.query("photoAlbums").order("desc").take(100);
    return await Promise.all(
      albums.map(async (album) => ({
        ...album,
        coverUrl: album.coverStorageId
          ? await ctx.storage.getUrl(album.coverStorageId)
          : album.coverExternalUrl ?? null,
      }))
    );
  },
});

export const createAlbum = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    serviceDate: v.string(),
    description: v.optional(v.string()),
    isPublished: v.boolean(),
  },
  handler: async (ctx, { token, title, serviceDate, description, isPublished }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    return await ctx.db.insert("photoAlbums", {
      title: title.trim(),
      serviceDate: serviceDate.trim(),
      description: description?.trim(),
      photoCount: 0,
      isPublished,
      createdAt: Date.now(),
    });
  },
});

export const addPhotosToAlbum = mutation({
  args: {
    token: v.string(),
    albumId: v.id("photoAlbums"),
    items: v.array(
      v.object({
        storageId: v.optional(v.id("_storage")),
        externalUrl: v.optional(v.string()),
        caption: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, { token, albumId, items }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    const album = await ctx.db.get(albumId);
    if (!album) throw new Error("Album not found.");

    let order = album.photoCount;
    const now = Date.now();
    for (const item of items) {
      await ctx.db.insert("photos", {
        albumId,
        storageId: item.storageId,
        externalUrl: item.externalUrl,
        caption: item.caption,
        sortOrder: order++,
        createdAt: now,
      });
    }

    const patch: {
      photoCount: number;
      coverStorageId?: typeof album.coverStorageId;
      coverExternalUrl?: string;
    } = {
      photoCount: album.photoCount + items.length,
    };

    if (!album.coverStorageId && !album.coverExternalUrl && items[0]) {
      if (items[0].storageId) patch.coverStorageId = items[0].storageId;
      if (items[0].externalUrl) patch.coverExternalUrl = items[0].externalUrl;
    }

    await ctx.db.patch(albumId, patch);
  },
});

export const deleteAlbum = mutation({
  args: { token: v.string(), albumId: v.id("photoAlbums") },
  handler: async (ctx, { token, albumId }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    const photos = await ctx.db
      .query("photos")
      .withIndex("by_album_sortOrder", (q) => q.eq("albumId", albumId))
      .collect();
    for (const p of photos) {
      if (p.storageId) await ctx.storage.delete(p.storageId);
      await ctx.db.delete(p._id);
    }
    await ctx.db.delete(albumId);
  },
});

// ============================================================================
// SERMONS ARCHIVE
// ============================================================================
export const listPublishedSermons = query({
  args: {
    search: v.optional(v.string()),
    series: v.optional(v.string()),
  },
  handler: async (ctx, { search, series }) => {
    if (search && search.trim().length >= 2) {
      const results = await ctx.db
        .query("sermons")
        .withSearchIndex("search_title", (q) => {
          let s = q.search("title", search.trim()).eq("isPublished", true);
          if (series && series !== "all") {
            s = s.eq("series", series);
          }
          return s;
        })
        .take(40);
      return results;
    }

    const list = await ctx.db
      .query("sermons")
      .withIndex("by_published_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(60);

    if (series && series !== "all") {
      return list.filter((s) => s.series === series);
    }
    return list;
  },
});

export const getSermonById = query({
  args: { id: v.id("sermons") },
  handler: async (ctx, { id }) => {
    return await ctx.db.get(id);
  },
});

export const listSermonsAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    return await ctx.db.query("sermons").order("desc").take(100);
  },
});

export const createSermon = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    preacher: v.string(),
    series: v.string(),
    date: v.string(),
    youtubeUrl: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
    scripture: v.string(),
    notesMarkdown: v.optional(v.string()),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.token, ["super_admin", "pastor", "media"]);
    return await ctx.db.insert("sermons", {
      title: args.title.trim(),
      preacher: args.preacher.trim(),
      series: args.series.trim() || "Sunday Service",
      date: args.date.trim(),
      youtubeUrl: args.youtubeUrl?.trim() || undefined,
      youtubeId: extractYoutubeId(args.youtubeUrl),
      audioUrl: args.audioUrl?.trim() || undefined,
      scripture: args.scripture.trim(),
      notesMarkdown: args.notesMarkdown?.trim() || undefined,
      isPublished: args.isPublished,
      createdAt: Date.now(),
    });
  },
});

export const deleteSermon = mutation({
  args: { token: v.string(), id: v.id("sermons") },
  handler: async (ctx, { token, id }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    await ctx.db.delete(id);
  },
});

// ============================================================================
// ANNOUNCEMENTS
// ============================================================================
export const listPublishedAnnouncements = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const list = await ctx.db
      .query("announcements")
      .withIndex("by_published_pinned_date", (q) => q.eq("isPublished", true))
      .order("desc")
      .take(50);

    return list
      .filter((a) => !a.expiresAt || a.expiresAt > now)
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  },
});

export const listAnnouncementsAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    return await ctx.db.query("announcements").order("desc").take(100);
  },
});

export const createAnnouncement = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    body: v.string(),
    category: v.string(),
    eventDate: v.optional(v.string()),
    isPinned: v.boolean(),
    ctaLabel: v.optional(v.string()),
    ctaUrl: v.optional(v.string()),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.token, ["super_admin", "pastor", "media"]);
    return await ctx.db.insert("announcements", {
      title: args.title.trim(),
      body: args.body.trim(),
      category: args.category.trim() || "General",
      eventDate: args.eventDate?.trim() || undefined,
      isPinned: args.isPinned,
      ctaLabel: args.ctaLabel?.trim() || undefined,
      ctaUrl: args.ctaUrl?.trim() || undefined,
      isPublished: args.isPublished,
      createdAt: Date.now(),
    });
  },
});

export const deleteAnnouncement = mutation({
  args: { token: v.string(), id: v.id("announcements") },
  handler: async (ctx, { token, id }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor", "media"]);
    await ctx.db.delete(id);
  },
});

// ============================================================================
// TITHE & OFFERING (GIVING ACCOUNTS)
// ============================================================================
export const listActiveGivingAccounts = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("givingAccounts")
      .withIndex("by_active_sortOrder", (q) => q.eq("isActive", true))
      .order("asc")
      .collect();
  },
});

export const listGivingAccountsAdmin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor"]);
    return await ctx.db.query("givingAccounts").collect();
  },
});

export const createGivingAccount = mutation({
  args: {
    token: v.string(),
    category: v.string(),
    bankName: v.string(),
    accountName: v.string(),
    accountNumber: v.string(),
    currency: v.string(),
    note: v.optional(v.string()),
    sortOrder: v.number(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.token, ["super_admin", "pastor"]);
    return await ctx.db.insert("givingAccounts", {
      category: args.category.trim(),
      bankName: args.bankName.trim(),
      accountName: args.accountName.trim(),
      accountNumber: args.accountNumber.trim(),
      currency: args.currency.trim() || "NGN",
      note: args.note?.trim() || undefined,
      sortOrder: args.sortOrder,
      isActive: true,
    });
  },
});

export const deleteGivingAccount = mutation({
  args: { token: v.string(), id: v.id("givingAccounts") },
  handler: async (ctx, { token, id }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor"]);
    await ctx.db.delete(id);
  },
});

/**
 * One-click starter data seeder for presenting a live demo to Pastor.
 */
export const seedStarterContent = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireStaff(ctx, token, ["super_admin", "pastor"]);
    const today = getLagosDateString();
    const now = Date.now();

    const existingGiving = await ctx.db.query("givingAccounts").first();
    if (!existingGiving) {
      await ctx.db.insert("givingAccounts", {
        category: "Tithe & Offering",
        bankName: "Guaranty Trust Bank (GTBank)",
        accountName: "RCCG Jesus Dynasty Parish",
        accountNumber: "0123456789",
        currency: "NGN",
        note: "Use 'Tithe' or 'Offering' as transfer narration.",
        sortOrder: 1,
        isActive: true,
      });
      await ctx.db.insert("givingAccounts", {
        category: "Building & Media Project",
        bankName: "Zenith Bank",
        accountName: "RCCG Jesus Dynasty Project Account",
        accountNumber: "2098765432",
        currency: "NGN",
        note: "Supporting our sanctuary expansion and media equipment.",
        sortOrder: 2,
        isActive: true,
      });
      await ctx.db.insert("givingAccounts", {
        category: "Welfare & Outreach",
        bankName: "Access Bank",
        accountName: "RCCG Jesus Dynasty Welfare",
        accountNumber: "0789123456",
        currency: "NGN",
        note: "Supporting students, families, and community outreach.",
        sortOrder: 3,
        isActive: true,
      });
    }

    const existingAnnouncement = await ctx.db.query("announcements").first();
    if (!existingAnnouncement) {
      await ctx.db.insert("announcements", {
        title: "90% Annual Attendance Award Challenge",
        body: "Check in every Sunday using the unique service code displayed on screen! Members who maintain 90% or higher attendance this year will be honored at our December Thanksgiving Service.",
        category: "Church Life",
        eventDate: today,
        isPinned: true,
        ctaLabel: "Mark Attendance Now",
        ctaUrl: "/check-in",
        isPublished: true,
        createdAt: now,
      });
      await ctx.db.insert("announcements", {
        title: "Midweek Digging Deep & Faith Clinic",
        body: "Join us every Tuesday (6:00 PM) for Bible Study and Thursday (6:00 PM) for Faith Clinic as we grow deeper in the Word and prayer.",
        category: "Weekly Service",
        isPinned: false,
        isPublished: true,
        createdAt: now - 10000,
      });
    }

    const existingSermon = await ctx.db.query("sermons").first();
    if (!existingSermon) {
      await ctx.db.insert("sermons", {
        title: "Walking in Covenant Dominion",
        preacher: "Pastor-in-Charge",
        series: "Dynasty of Grace",
        date: today,
        scripture: "Romans 5:17, Genesis 1:28",
        notesMarkdown:
          "Key takeaways:\n- Dominion begins with identity in Christ.\n- Consistency in fellowship builds spiritual momentum.\n- Carry the presence of God into your campus and workplace.",
        isPublished: true,
        createdAt: now,
      });
    }

    return { seeded: true };
  },
});

