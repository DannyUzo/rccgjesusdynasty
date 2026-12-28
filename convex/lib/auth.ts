import { MutationCtx, QueryCtx } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

export type StaffRole =
  | "super_admin"
  | "pastor"
  | "welfare"
  | "media"
  | "usher";

export async function getStaffByToken(
  ctx: QueryCtx | MutationCtx,
  token: string | undefined
): Promise<Doc<"staffUsers"> | null> {
  if (!token) return null;
  const session = await ctx.db
    .query("staffSessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.expiresAt < Date.now()) {
    return null;
  }
  const staff = await ctx.db.get(session.staffId);
  if (!staff || !staff.isActive) return null;
  return staff;
}

export async function requireStaff(
  ctx: QueryCtx | MutationCtx,
  token: string | undefined,
  allowedRoles?: StaffRole[]
): Promise<Doc<"staffUsers">> {
  const staff = await getStaffByToken(ctx, token);
  if (!staff) {
    throw new Error("Unauthorized: please sign in to the staff portal.");
  }
  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(staff.role)
  ) {
    throw new Error(
      `Forbidden: your role (${staff.role}) does not have permission for this action.`
    );
  }
  return staff;
}

