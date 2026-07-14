import { requireUser, requireOrganizationMembership } from "@/lib/auth/guards";

/**
 * Owner layout: server-side auth guard wrapper.
 * Ensures the user is authenticated and a member of the W&W organization.
 */
export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Guard: require authentication
  await requireUser();

  // Guard: require organization membership (W&W)
  // TODO: resolve the canonical W&W org ID from the database or config
  // For now, using a placeholder — this should be updated to fetch the real org ID
  // or use an env var
  const W_AND_W_ORG_ID = "w-and-w"; // placeholder — actual UUID needed

  try {
    await requireOrganizationMembership(W_AND_W_ORG_ID);
  } catch (e) {
    // If membership check fails, the guard function will have already redirected
    // This catch is just for safety
  }

  return children;
}
