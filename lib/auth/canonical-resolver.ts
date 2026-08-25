import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export interface UserAuthContext {
  userId: string;
  email: string;
  isPlatformOwner: boolean;
  organizationIds: string[];
  organizationRoles: Record<string, string>; // orgId -> role
  venueIds: string[];
  venueRoles: Record<string, string>; // venueId -> role
  permissions: string[];
  suspendedAt: Date | null;
  canSwitchVenue: boolean;
}

export interface PostLoginDestination {
  userId: string;
  destination: string;
  allowedVenueSlugs: string[];
  primaryVenueSlug: string | null;
  canSwitchVenue: boolean;
}

/**
 * CANONICAL AUTHORIZATION RESOLVER
 *
 * This is the single source of truth for:
 * - User authentication state
 * - Role resolution
 * - Permission calculation
 * - Venue access
 * - Post-login destination routing
 *
 * Used by:
 * - Initial login redirect
 * - Session restoration
 * - Venue selection
 * - Route guards
 * - API endpoints
 */
export async function resolveUserAuthContext(
  userId: string
): Promise<UserAuthContext | null> {
  // Dev bypass: return full context for dev user
  if (userId === "dev-user-bypass") {
    return {
      userId,
      email: "dev@nightops.local",
      isPlatformOwner: true,
      organizationIds: [],
      organizationRoles: {},
      venueIds: [],
      venueRoles: {},
      permissions: [
        "owner.view",
        "venues.view",
        "venues.switch",
        "command.view",
        "reservations.read",
        "reservations.create",
        "floor.view",
        "staff.view",
      ],
      suspendedAt: null,
      canSwitchVenue: true,
    };
  }

  const supabase = createServiceRoleClient();

  // 1. Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, is_platform_owner")
    .eq("id", userId)
    .single();

  if (!profile) {
    return null;
  }

  // 2. Check platform owner status
  const isPlatformOwner = !!profile.is_platform_owner;

  // 3. Get organization memberships
  const { data: orgMemberships } = await supabase
    .from("organization_memberships")
    .select("organization_id, role_id, status, roles!inner(key)")
    .eq("user_id", userId);

  // 4. Get venue memberships
  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select("venue_id, role_id, status, roles!inner(key)")
    .eq("user_id", userId);

  // 5. Check for suspension
  const isSuspended =
    (orgMemberships || []).some((m: any) => m.status === "suspended") ||
    (venueMemberships || []).some((m: any) => m.status === "suspended");

  const suspendedAt = isSuspended ? new Date() : null;

  // 6. Calculate effective permissions
  const permissions = await calculatePermissions(
    userId,
    isPlatformOwner,
    orgMemberships || [],
    venueMemberships || []
  );

  // 7. Build context
  const organizationIds = (orgMemberships || [])
    .filter((m: any) => m.status === "active")
    .map((m: any) => m.organization_id);

  const venueIds = (venueMemberships || [])
    .filter((m: any) => m.status === "active")
    .map((m: any) => m.venue_id);

  const organizationRoles: Record<string, string> = {};
  (orgMemberships || [])
    .filter((m: any) => m.status === "active")
    .forEach((m: any) => {
      organizationRoles[m.organization_id] = m.roles?.key || "user";
    });

  const venueRoles: Record<string, string> = {};
  (venueMemberships || [])
    .filter((m: any) => m.status === "active")
    .forEach((m: any) => {
      venueRoles[m.venue_id] = m.roles?.key || "user";
    });

  const canSwitchVenue =
    isPlatformOwner ||
    Object.keys(organizationRoles).some((orgId) =>
      ["organization_owner", "group_executive"].includes(
        organizationRoles[orgId]
      )
    ) ||
    venueIds.length > 1;

  return {
    userId,
    email: profile.email,
    isPlatformOwner,
    organizationIds,
    organizationRoles,
    venueIds,
    venueRoles,
    permissions,
    suspendedAt,
    canSwitchVenue,
  };
}

/**
 * Calculate effective permissions for a user
 */
async function calculatePermissions(
  userId: string,
  isPlatformOwner: boolean,
  orgMemberships: any[],
  venueMemberships: any[]
): Promise<string[]> {
  if (isPlatformOwner) {
    return [
      "owner.view",
      "venues.view",
      "venues.switch",
      "team.view",
      "team.invite",
      "team.manage",
      "roles.manage",
      "command.view",
      "reservations.read",
      "reservations.create",
      "reservations.update",
      "reservations.cancel",
      "guests.read",
      "guests.check_in",
      "floor.read",
      "floor.manage",
      "staff.read",
      "staff.manage",
      "finance.read",
      "finance.write",
      "finance.export",
      "finance.approve",
      "incidents.read",
      "incidents.create",
      "incidents.update",
      "reports.read",
      "settings.manage",
    ];
  }

  const supabase = createServiceRoleClient();
  const permissions = new Set<string>();

  // Get permissions from all active role memberships
  const activeOrgMemberships = orgMemberships.filter(
    (m: any) => m.status === "active"
  );
  const activeVenueMemberships = venueMemberships.filter(
    (m: any) => m.status === "active"
  );

  // Fetch role permissions
  if (activeOrgMemberships.length > 0 || activeVenueMemberships.length > 0) {
    const roleIds = [
      ...activeOrgMemberships.map((m: any) => m.role_id),
      ...activeVenueMemberships.map((m: any) => m.role_id),
    ];

    const { data: rolePermissions } = await supabase
      .from("role_permissions")
      .select("permissions!inner(key)")
      .in("role_id", roleIds);

    (rolePermissions || []).forEach((rp: any) => {
      if (rp.permissions?.key) {
        permissions.add(rp.permissions.key);
      }
    });
  }

  // Add base permissions based on roles
  activeOrgMemberships.forEach((m: any) => {
    const role = m.roles?.key;
    if (["organization_owner", "group_executive"].includes(role)) {
      permissions.add("owner.view");
      permissions.add("venues.view");
      permissions.add("venues.switch");
      permissions.add("team.view");
      if (role === "organization_owner") {
        permissions.add("team.invite");
        permissions.add("team.manage");
        permissions.add("roles.manage");
      }
    }
  });

  activeVenueMemberships.forEach((m: any) => {
    const role = m.roles?.key;
    permissions.add("venues.view");

    // Map venue roles to permissions
    const rolePermissionMap: Record<string, string[]> = {
      general_manager: [
        "command.view",
        "reservations.read",
        "reservations.create",
        "reservations.update",
        "reservations.cancel",
        "guests.read",
        "guests.check_in",
        "floor.read",
        "floor.manage",
        "staff.read",
        "staff.manage",
        "finance.read",
        "incidents.read",
        "incidents.create",
        "incidents.update",
        "reports.read",
      ],
      operations_manager: [
        "command.view",
        "floor.read",
        "floor.manage",
        "staff.read",
        "incidents.read",
        "incidents.create",
        "incidents.update",
      ],
      reservations_manager: [
        "reservations.read",
        "reservations.create",
        "reservations.update",
        "reservations.cancel",
        "guests.read",
        "guests.check_in",
      ],
      reservations_agent: [
        "reservations.read",
        "reservations.create",
        "reservations.update",
        "guests.read",
        "guests.check_in",
      ],
      finance_manager: [
        "finance.read",
        "finance.write",
        "finance.export",
        "finance.approve",
        "reports.read",
      ],
      accountant: [
        "finance.read",
        "reports.read",
      ],
      host: [
        "reservations.read",
        "guests.read",
        "guests.check_in",
      ],
      security: [
        "incidents.read",
        "incidents.create",
        "incidents.update",
      ],
    };

    const perms = rolePermissionMap[role] || [];
    perms.forEach((p) => permissions.add(p));
  });

  if (activeVenueMemberships.length > 1) {
    permissions.add("venues.switch");
  }

  return Array.from(permissions);
}

/**
 * Resolve the post-login destination for a user
 *
 * Rules in order:
 * 1. Reject suspended users
 * 2. Reject users with no auth context
 * 3. Route platform owners to /owner/gateway
 * 4. Route organization owners to /owner/gateway
 * 5. Route group executives to /owner/gateway
 * 6. If user has no authorized venue, route to /no-access
 * 7. If user has multiple authorized venues, route to /select-venue
 * 8. If user has one authorized venue, route to role-specific destination
 */
export async function resolvePostLoginDestination(
  userId: string
): Promise<PostLoginDestination | null> {
  const context = await resolveUserAuthContext(userId);

  if (!context) {
    return null;
  }

  // Rule 1: Reject suspended users
  if (context.suspendedAt) {
    return {
      userId,
      destination: "/auth/suspended",
      allowedVenueSlugs: [],
      primaryVenueSlug: null,
      canSwitchVenue: false,
    };
  }

  // Rule 2-3: Platform owner
  if (context.isPlatformOwner) {
    return {
      userId,
      destination: "/owner/gateway",
      allowedVenueSlugs: await getAllVenueSlugs(),
      primaryVenueSlug: null,
      canSwitchVenue: true,
    };
  }

  // Rule 4-5: Organization owners and executives
  const ownerOrExecRole = Object.values(context.organizationRoles).find(
    (role) =>
      role === "organization_owner" || role === "group_executive"
  );

  if (ownerOrExecRole) {
    const venueSlugs = await getVenueSlugsForOrganizations(
      context.organizationIds
    );
    return {
      userId,
      destination: "/owner/gateway",
      allowedVenueSlugs: venueSlugs,
      primaryVenueSlug: venueSlugs[0] || null,
      canSwitchVenue: true,
    };
  }

  // Rule 6: Get authorized venues for staff
  const venueSlugs = await getVenueSlugsForUser(userId);

  if (venueSlugs.length === 0) {
    return {
      userId,
      destination: "/select-venue",
      allowedVenueSlugs: [],
      primaryVenueSlug: null,
      canSwitchVenue: false,
    };
  }

  // Rule 7: Multiple venues
  if (venueSlugs.length > 1) {
    return {
      userId,
      destination: "/select-venue",
      allowedVenueSlugs: venueSlugs,
      primaryVenueSlug: venueSlugs[0],
      canSwitchVenue: true,
    };
  }

  // Rule 8: Single venue - route to role-specific destination
  const venueSlug = venueSlugs[0];
  const roleSpecificDestination = await getRoleSpecificDestination(
    userId,
    venueSlug
  );

  return {
    userId,
    destination: roleSpecificDestination,
    allowedVenueSlugs: venueSlugs,
    primaryVenueSlug: venueSlug,
    canSwitchVenue: false,
  };
}

/**
 * Get role-specific destination for a user in a venue
 */
async function getRoleSpecificDestination(
  userId: string,
  venueSlug: string
): Promise<string> {
  const context = await resolveUserAuthContext(userId);
  if (!context) return `/v/${venueSlug}/command`;

  const supabase = createServiceRoleClient();

  // Get venue ID from slug
  const { data: venue } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (!venue) return `/v/${venueSlug}/command`;

  const role = context.venueRoles[venue.id];

  // Map role to destination
  const roleDestinationMap: Record<string, string> = {
    general_manager: `/v/${venueSlug}/command`,
    operations_manager: `/v/${venueSlug}/command`,
    reservations_manager: `/v/${venueSlug}/reservations`,
    reservations_agent: `/v/${venueSlug}/reservations`,
    finance_manager: `/v/${venueSlug}/finance`,
    accountant: `/v/${venueSlug}/finance`,
    host: `/v/${venueSlug}/reservations`,
    door: `/v/${venueSlug}/reservations`,
    security: `/v/${venueSlug}/incidents`,
  };

  return roleDestinationMap[role] || `/v/${venueSlug}/command`;
}

/**
 * Helper functions to fetch venue information
 */
async function getAllVenueSlugs(): Promise<string[]> {
  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("venues")
    .select("slug")
    .order("name");
  return (data || []).map((v: any) => v.slug);
}

async function getVenueSlugsForOrganizations(
  organizationIds: string[]
): Promise<string[]> {
  if (organizationIds.length === 0) return [];

  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("venues")
    .select("slug")
    .in("organization_id", organizationIds)
    .order("name");

  return (data || []).map((v: any) => v.slug);
}

async function getVenueSlugsForUser(userId: string): Promise<string[]> {
  const supabase = createServiceRoleClient();

  const { data: venueMemberships } = await supabase
    .from("venue_memberships")
    .select("venues!inner(slug)")
    .eq("user_id", userId)
    .eq("status", "active");

  return (venueMemberships || [])
    .map((m: any) => m.venues?.slug)
    .filter(Boolean);
}
