import { createBrowserClient } from "@supabase/ssr";

export type UserRole = "platform_owner" | "organization_owner" | "manager" | "staff" | "none";

export interface UserAuthState {
  role: UserRole;
  venueId?: string; // for staff/manager assigned to single venue
  organizationId?: string;
  isOwner: boolean;
}

export async function getUserAuthState(): Promise<UserAuthState> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return { role: "none", isOwner: false };
    }

    // Check if platform owner
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_platform_owner")
      .eq("id", session.user.id)
      .single();

    if (profile?.is_platform_owner) {
      return {
        role: "platform_owner",
        isOwner: true,
        organizationId: undefined,
      };
    }

    // Check organization memberships (owners/managers)
    const { data: orgMemberships } = await supabase
      .from("organization_memberships")
      .select(
        `
        id,
        organization_id,
        role:roles(key)
      `
      )
      .eq("user_id", session.user.id)
      .eq("status", "active");

    if (orgMemberships && orgMemberships.length > 0) {
      const membership = orgMemberships[0];
      const roleKey = (membership.role as any)?.key;

      if (roleKey === "organization_owner") {
        return {
          role: "organization_owner",
          isOwner: true,
          organizationId: membership.organization_id,
        };
      }

      if (
        roleKey === "group_executive" ||
        roleKey === "finance_controller" ||
        roleKey === "auditor"
      ) {
        return {
          role: "manager",
          isOwner: false,
          organizationId: membership.organization_id,
        };
      }
    }

    // Check venue memberships (staff assigned to specific venue)
    const { data: venueMemberships } = await supabase
      .from("venue_memberships")
      .select("venue_id, organization_id, status")
      .eq("user_id", session.user.id)
      .eq("status", "active");

    if (venueMemberships && venueMemberships.length > 0) {
      const membership = venueMemberships[0];
      return {
        role: "staff",
        isOwner: false,
        venueId: membership.venue_id,
        organizationId: membership.organization_id,
      };
    }

    return { role: "none", isOwner: false };
  } catch (error) {
    console.error("Error fetching auth state:", error);
    return { role: "none", isOwner: false };
  }
}
