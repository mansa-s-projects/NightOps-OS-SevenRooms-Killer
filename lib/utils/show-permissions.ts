// ============================================================
// Show Command Permissions & Role-Based Workflow Helper
// Configurable per role and venue
// ============================================================

export type StaffRole =
  | "platform_owner"
  | "venue_manager"
  | "show_manager"
  | "floor_manager"
  | "dj"
  | "champagne_team"
  | "host"
  | "promoter"
  | "waiter"
  | "guest";

export interface PermissionRule {
  canSubmitRequest: boolean;
  requiresApproval: boolean;
  canApproveRequest: boolean;
  canReorderQueue: boolean;
  canControlScreens: boolean;
  canTriggerChampagne: boolean;
  canBroadcastIntercom: boolean;
}

export function getRolePermissions(role: StaffRole): PermissionRule {
  switch (role) {
    case "platform_owner":
    case "venue_manager":
    case "show_manager":
      return {
        canSubmitRequest: true,
        requiresApproval: false,
        canApproveRequest: true,
        canReorderQueue: true,
        canControlScreens: true,
        canTriggerChampagne: true,
        canBroadcastIntercom: true,
      };
    case "floor_manager":
      return {
        canSubmitRequest: true,
        requiresApproval: false,
        canApproveRequest: true,
        canReorderQueue: true,
        canControlScreens: false,
        canTriggerChampagne: true,
        canBroadcastIntercom: true,
      };
    case "dj":
      return {
        canSubmitRequest: true,
        requiresApproval: false,
        canApproveRequest: true,
        canReorderQueue: true,
        canControlScreens: false,
        canTriggerChampagne: false,
        canBroadcastIntercom: true,
      };
    case "champagne_team":
    case "host":
    case "promoter":
    case "waiter":
      return {
        canSubmitRequest: true,
        requiresApproval: true,
        canApproveRequest: false,
        canReorderQueue: false,
        canControlScreens: false,
        canTriggerChampagne: false,
        canBroadcastIntercom: true,
      };
    case "guest":
    default:
      return {
        canSubmitRequest: true,
        requiresApproval: true,
        canApproveRequest: false,
        canReorderQueue: false,
        canControlScreens: false,
        canTriggerChampagne: false,
        canBroadcastIntercom: false,
      };
  }
}
