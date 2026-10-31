import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolvePostLoginDestination } from "@/lib/auth/canonical-resolver";

/**
 * /auth/complete
 *
 * Reliable server-side post-login redirect.
 * Called after successful password authentication on /auth/login.
 *
 * This route:
 * 1. Verifies the user is authenticated
 * 2. Uses the canonical resolver to determine destination
 * 3. Performs server-side redirect (no fragile client-side fetch)
 * 4. Handles all redirect scenarios (owner, single venue, multi venue, no access, suspended)
 */
export const dynamic = "force-dynamic";

export default async function AuthCompletePage() {
  const supabase = await createClient();

  // Check if user is authenticated
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  // Not authenticated - redirect back to login
  if (authError || !user) {
    redirect("/auth/login");
  }

  // User is authenticated - resolve destination
  const result = await resolvePostLoginDestination(user.id);

  // Redirect to destination
  redirect(result?.destination || "/select-venue");
}
