/**
 * Workforce Command Permissions
 * Role-based access control for staff management features
 * Enforced at both server (RLS) and client levels
 */

export type UserRole = "platform_owner" | "organization_owner" | "group_executive" | "general_manager" | "duty_manager" | "supervisor" | "department_head" | "finance" | "hr" | "hostess" | "waiter" | "runner" | "bartender" | "cashier" | "security" | "promoter" | "auditor";

export type Permission =
  | "workforce.view"
  | "workforce.manage"
  | "staff.view"
  | "staff.create"
  | "staff.edit"
  | "staff.archive"
  | "staff.assign_venue"
  | "schedule.view"
  | "schedule.manage"
  | "schedule.publish"
  | "attendance.view"
  | "attendance.correct"
  | "deployment.view"
  | "deployment.manage"
  | "performance.view"
  | "performance.manage"
  | "payroll.view"
  | "payroll.manage"
  | "payroll.approve"
  | "documents.view"
  | "documents.manage"
  | "compliance.manage";

/**
 * Permission matrix by role
 * Determines what actions each role can perform
 */
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  platform_owner: [
    "workforce.view", "workforce.manage",
    "staff.view", "staff.create", "staff.edit", "staff.archive", "staff.assign_venue",
    "schedule.view", "schedule.manage", "schedule.publish",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view", "performance.manage",
    "payroll.view", "payroll.manage", "payroll.approve",
    "documents.view", "documents.manage",
    "compliance.manage",
  ],
  organization_owner: [
    "workforce.view", "workforce.manage",
    "staff.view", "staff.create", "staff.edit", "staff.archive", "staff.assign_venue",
    "schedule.view", "schedule.manage", "schedule.publish",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view", "performance.manage",
    "payroll.view", "payroll.manage", "payroll.approve",
    "documents.view", "documents.manage",
    "compliance.manage",
  ],
  group_executive: [
    "workforce.view", "workforce.manage",
    "staff.view", "staff.create", "staff.edit",
    "schedule.view", "schedule.manage",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view", "performance.manage",
    "payroll.view",
    "documents.view",
  ],
  general_manager: [
    "workforce.view", "workforce.manage",
    "staff.view", "staff.create", "staff.edit",
    "schedule.view", "schedule.manage", "schedule.publish",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view",
    "payroll.view",
    "documents.view",
  ],
  duty_manager: [
    "workforce.view",
    "staff.view", "staff.edit",
    "schedule.view",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view",
    "documents.view",
  ],
  supervisor: [
    "workforce.view",
    "staff.view",
    "schedule.view",
    "attendance.view", "attendance.correct",
    "deployment.view", "deployment.manage",
    "performance.view",
  ],
  department_head: [
    "workforce.view",
    "staff.view", "staff.edit",
    "schedule.view", "schedule.manage",
    "attendance.view",
    "performance.view", "performance.manage",
  ],
  finance: [
    "payroll.view", "payroll.manage", "payroll.approve",
    "staff.view",
  ],
  hr: [
    "staff.view", "staff.create", "staff.edit",
    "documents.view", "documents.manage",
    "compliance.manage",
  ],
  hostess: [
    "staff.view",
  ],
  waiter: [
    "staff.view",
  ],
  runner: [
    "staff.view",
  ],
  bartender: [
    "staff.view",
  ],
  cashier: [
    "staff.view",
  ],
  security: [
    "staff.view",
    "deployment.view",
  ],
  promoter: [
    "staff.view",
  ],
  auditor: [
    "workforce.view", "staff.view",
    "attendance.view",
    "payroll.view",
  ],
};

/**
 * Check if a user role has a specific permission
 */
export function hasPermission(userRole: UserRole, permission: Permission): boolean {
  const permissions = ROLE_PERMISSIONS[userRole] || [];
  return permissions.includes(permission);
}

/**
 * Check if a user role has ANY of the given permissions
 */
export function hasAnyPermission(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(userRole, p));
}

/**
 * Check if a user role has ALL of the given permissions
 */
export function hasAllPermissions(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(userRole, p));
}

/**
 * Get all permissions for a user role
 */
export function getPermissions(userRole: UserRole): Permission[] {
  return ROLE_PERMISSIONS[userRole] || [];
}

/**
 * Check if a user can manage staff in a specific department
 * Rules:
 * - Platform/Organization owners can manage any department
 * - General managers can manage any department in their venue
 * - Department heads can only manage their own department
 * - Others cannot manage staff
 */
export function canManageDepartment(
  userRole: UserRole,
  userDepartmentId?: string,
  targetDepartmentId?: string
): boolean {
  if (userRole === "platform_owner" || userRole === "organization_owner") {
    return true;
  }

  if (userRole === "general_manager" || userRole === "duty_manager") {
    return true;
  }

  if (userRole === "department_head" && userDepartmentId === targetDepartmentId) {
    return true;
  }

  return false;
}

/**
 * Check if a user can view sensitive employee information
 * Rules:
 * - Managers and above can view all employee info
 * - Staff can only view their own info and basic team info
 */
export function canViewSensitiveStaffInfo(userRole: UserRole, isOwnProfile = false): boolean {
  if (isOwnProfile) {
    return true; // Everyone can view their own info
  }

  const managerRoles: UserRole[] = [
    "platform_owner",
    "organization_owner",
    "group_executive",
    "general_manager",
    "duty_manager",
    "supervisor",
    "department_head",
    "hr",
    "finance",
  ];

  return managerRoles.includes(userRole);
}

/**
 * Check if a user can correct attendance
 * Rules:
 * - Only managers can correct attendance
 * - Must have attendance.correct permission
 */
export function canCorrectAttendance(userRole: UserRole): boolean {
  return hasPermission(userRole, "attendance.correct");
}

/**
 * Check if a user can publish a schedule
 * Rules:
 * - Only general managers and above can publish
 * - Must have schedule.publish permission
 */
export function canPublishSchedule(userRole: UserRole): boolean {
  return hasPermission(userRole, "schedule.publish");
}

/**
 * Check if a user can approve payroll
 * Rules:
 * - Only finance team and owners can approve
 * - Must have payroll.approve permission
 */
export function canApprovePayroll(userRole: UserRole): boolean {
  return hasPermission(userRole, "payroll.approve");
}

/**
 * Get visibility rules for a user viewing staff data
 * Returns fields that should be masked/hidden based on role
 */
export function getDataVisibilityRules(userRole: UserRole) {
  const hiddenFields: Record<UserRole, string[]> = {
    platform_owner: [],
    organization_owner: [],
    group_executive: ["salary", "commission_rate", "bank_details"],
    general_manager: ["salary", "commission_rate", "bank_details"],
    duty_manager: ["salary", "commission_rate", "bank_details"],
    supervisor: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    department_head: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    finance: [], // Finance sees financial info
    hr: [], // HR sees all info
    hostess: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    waiter: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    runner: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    bartender: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    cashier: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    security: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    promoter: ["salary", "commission_rate", "bank_details", "emergency_contact"],
    auditor: ["salary", "commission_rate", "bank_details", "emergency_contact"],
  };

  return {
    hiddenFields: hiddenFields[userRole] || [],
    canViewPayroll: hasPermission(userRole, "payroll.view"),
    canViewDocuments: hasPermission(userRole, "documents.view"),
  };
}

/**
 * Venue access control
 * Determines which venues a user can access
 */
export type VenueAccess = "all_venues" | "assigned_venues" | "own_venue_only" | "no_access";

export function getVenueAccess(userRole: UserRole): VenueAccess {
  switch (userRole) {
    case "platform_owner":
    case "organization_owner":
      return "all_venues";

    case "group_executive":
      return "assigned_venues";

    case "general_manager":
    case "duty_manager":
    case "supervisor":
    case "department_head":
      return "assigned_venues";

    default:
      return "own_venue_only";
  }
}

/**
 * Check if user can access a specific venue
 * This is a client-side check; server-side RLS enforces this at database level
 */
export function canAccessVenue(
  userRole: UserRole,
  userVenues: string[],
  targetVenueId: string
): boolean {
  const access = getVenueAccess(userRole);

  switch (access) {
    case "all_venues":
      return true;
    case "assigned_venues":
      return userVenues.includes(targetVenueId);
    case "own_venue_only":
      return userVenues.length > 0 && userVenues[0] === targetVenueId;
    case "no_access":
      return false;
  }
}
