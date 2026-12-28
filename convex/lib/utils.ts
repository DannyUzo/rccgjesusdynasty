import { MutationCtx } from "../_generated/server";

// Unambiguous alphabet (excludes 0/O/1/I/L)
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function generateSundayCode(length = 4): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

/**
 * Returns YYYY-MM-DD in Africa/Lagos (WAT, UTC+1) without relying on ICU locale quirks.
 */
export function getLagosDateString(timestampMs: number = Date.now()): string {
  const watMs = timestampMs + 60 * 60 * 1000;
  const d = new Date(watMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLagosYear(timestampMs: number = Date.now()): number {
  const watMs = timestampMs + 60 * 60 * 1000;
  return new Date(watMs).getUTCFullYear();
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function extractPhoneLast4(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  return digits.slice(-4);
}

export function extractYoutubeId(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

export function randomHex(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(
  password: string,
  salt: string
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}:rccg-jd-v1`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Lightweight database-backed rate limiter for public endpoints.
 */
export async function enforceRateLimit(
  ctx: MutationCtx,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<void> {
  const now = Date.now();
  const existing = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();

  if (!existing) {
    await ctx.db.insert("rateLimits", { key, count: 1, windowStart: now });
    return;
  }

  if (now - existing.windowStart > windowMs) {
    await ctx.db.patch(existing._id, { count: 1, windowStart: now });
    return;
  }

  if (existing.count >= maxRequests) {
    throw new Error(
      "Too many attempts. Please wait a few minutes and try again."
    );
  }

  await ctx.db.patch(existing._id, { count: existing.count + 1 });
}

export function computePercentage(attended: number, eligible: number): number {
  if (eligible <= 0) return attended > 0 ? 100 : 0;
  return Math.min(100, Math.round((attended / eligible) * 100));
}

