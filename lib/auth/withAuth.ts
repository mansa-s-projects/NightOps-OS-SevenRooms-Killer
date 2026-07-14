import { getActiveMembership, hasPermission, PermissionScope, UserContext } from "./permissions";

type ServerAction<T, Args extends any[]> = (context: UserContext, ...args: Args) => Promise<T>;

export function withAuth<T, Args extends any[]>(
  requiredScope: PermissionScope,
  action: ServerAction<T, Args>
) {
  return async (organizationId: string, venueId: string | undefined, ...args: Args): Promise<T> => {
    // 1. Fetch active membership and implicitly assert the user is logged in
    const context = await getActiveMembership(organizationId, venueId);
    
    // 2. Assert global permission scope (Viewer, Editor, Approver, Admin)
    if (!hasPermission(context.role, requiredScope)) {
      throw new Error(`Forbidden: Role '${context.role}' does not have '${requiredScope}' permission.`);
    }

    // 3. Execute action
    return action(context, ...args);
  };
}
