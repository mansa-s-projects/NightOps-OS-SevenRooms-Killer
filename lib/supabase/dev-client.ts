import { createServiceRoleClient } from "./serviceRole";

/**
 * In development mode, return service role client to bypass RLS.
 * In production, returns the normal client (which enforces RLS).
 */
export function getDevClient(normalClient: any) {
  if (process.env.NODE_ENV === "development") {
    console.log("[dev-client] Using service role client to bypass RLS in dev mode");
    return createServiceRoleClient();
  }
  return normalClient;
}
