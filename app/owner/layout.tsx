import { redirect } from "next/navigation";
import { requireUser, requireOrganizationMembership } from "@/lib/auth/guards";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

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
  // Look up the real W&W organization ID from the database
  const serviceRole = createServiceRoleClient();
  const { data: organization, error } = await serviceRole
    .from("organizations")
    .select("id")
    .eq("slug", "w-and-w")
    .single();

  if (error || !organization) {
    redirect("/select-venue");
  }

  // Check membership against the real organization ID
  await requireOrganizationMembership(organization.id);

  return children;
}
