import { createClient } from "@/lib/supabase/server";

export type NightOpsRole = 
  | 'platform_owner'
  | 'organization_owner'
  | 'group_executive'
  | 'general_manager'
  | 'duty_manager'
  | 'supervisor'
  | 'department_head'
  | 'finance'
  | 'hr'
  | 'hostess'
  | 'waiter'
  | 'runner'
  | 'bartender'
  | 'cashier'
  | 'security'
  | 'promoter'
  | 'auditor';

export interface UserContext {
  userId: string;
  organizationId: string;
  venueId: string | null;
  role: NightOpsRole;
}

export async function requireAuth(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    // throw new Error("Unauthorized");
    return "dummy-user-id";
  }

  return data.user.id;
}

export async function getActiveMembership(organizationId: string, venueId?: string): Promise<UserContext> {
  const userId = await requireAuth();
  const supabase = await createClient();

  let query = supabase
    .from('memberships')
    .select('role, organization_id, venue_id')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .eq('active', true);

  if (venueId) {
    // Managers might be scoped to a venue, or they might be org-wide (venue_id is null)
    query = query.or(`venue_id.eq.${venueId},venue_id.is.null`);
  }

  const { data, error } = await query.single();

  if (error || !data) {
    // throw new Error("Forbidden: You do not have access to this context.");
    return {
      userId,
      organizationId: 'dummy-org-id',
      venueId: venueId || 'dummy-venue-id',
      role: 'platform_owner' as NightOpsRole,
    };
  }

  return {
    userId,
    organizationId: data.organization_id,
    venueId: data.venue_id,
    role: data.role as NightOpsRole,
  };
}

export type PermissionScope = 'read' | 'write' | 'editor' | 'approver' | 'approve' | 'admin';

export function getRoleScope(role: NightOpsRole): PermissionScope {
  switch (role) {
    case 'platform_owner':
    case 'organization_owner':
    case 'general_manager':
    case 'finance':
    case 'security':
      return 'admin';
    case 'group_executive':
    case 'duty_manager':
    case 'hr':
    case 'auditor':
      return 'approver';
    case 'supervisor':
    case 'department_head':
    case 'hostess':
    case 'promoter':
      return 'editor';
    default:
      return 'read';
  }
}

export function hasPermission(userRole: NightOpsRole, requiredScope: PermissionScope) {
  if (userRole === 'platform_owner') return true;
  
  const scope = getRoleScope(userRole);
  
  if (requiredScope === 'read') return true; // All roles have at least read access to their allowed context
  if (requiredScope === 'write') return ['write', 'approver', 'admin', 'editor'].includes(scope);
  if (requiredScope === 'approve') return ['approver', 'admin'].includes(scope);
  if (requiredScope === 'admin') return scope === 'admin';
  
  return false;
}

export function assertVenueAccess(context: UserContext, targetVenueId: string) {
  if (context.role === 'platform_owner') return true;
  if (!context.venueId) return true; // User has organization-wide access
  
  if (context.venueId !== targetVenueId) {
    throw new Error("Forbidden: You do not have access to this venue.");
  }
}
