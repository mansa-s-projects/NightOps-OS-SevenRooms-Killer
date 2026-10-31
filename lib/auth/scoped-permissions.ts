import "server-only";
import type { UserAuthContext } from "./canonical-resolver";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

/** Check only roles attached to the target scope, never the context's union of permissions. */
export async function assertScopedPermission(
  context: UserAuthContext | null,
  organizationId: string,
  venueId: string | null,
  permission: string,
) {
  if (!context || context.userId === "dev-user-bypass" || context.suspendedAt) {
    throw new Error("Unauthorized: Invalid or suspended user");
  }
  if (context.isPlatformOwner) return;
  const db = createServiceRoleClient();
  const { data: org, error: orgError } = await db.from("organization_memberships")
    .select("role_id").eq("user_id", context.userId)
    .eq("organization_id", organizationId).eq("status", "active");
  if (orgError) throw new Error("Unauthorized: Permission lookup failed");
  const roleIds = (org || []).map((m: { role_id: string }) => m.role_id);
  if (venueId) {
    const { data: venue, error } = await db.from("venue_memberships")
      .select("role_id").eq("user_id", context.userId)
      .eq("organization_id", organizationId).eq("venue_id", venueId).eq("status", "active");
    if (error) throw new Error("Unauthorized: Permission lookup failed");
    roleIds.push(...(venue || []).map((m: { role_id: string }) => m.role_id));
  }
  if (!roleIds.length) throw new Error("Unauthorized: Permission denied");
  const { data, error } = await db.from("role_permissions")
    .select("permissions!inner(key)").in("role_id", roleIds)
    .eq("permissions.key", permission);
  if (error || !data?.length) throw new Error("Unauthorized: Permission denied");
}
