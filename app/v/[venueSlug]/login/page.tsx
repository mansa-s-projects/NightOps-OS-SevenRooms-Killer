import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * /v/[venueSlug]/login
 *
 * REDIRECT ONLY - No login form
 *
 * This route handles redirects for authentication and authorization:
 * - Unauthenticated users → /auth/login
 * - Authenticated & authorized → /v/[slug]/[module]
 * - Authenticated & unauthorized → /select-venue
 *
 * This prevents the double-login broken flow where users were sent to a
 * second login page after already signing in at /auth/login.
 */
export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ venueSlug: string }>;
}

export default async function VenueLoginRedirectPage({ params }: PageProps) {
  const { venueSlug } = await params;
  const supabase = await createClient();

  // Check if user is authenticated
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  // Not authenticated - send to W&W login
  if (authError || !user) {
    redirect("/auth/login");
  }

  // User is authenticated - check venue access
  const accessResponse = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/check_venue_access`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        p_user_id: user.id,
        p_venue_slug: venueSlug,
      }),
    }
  ).catch(() => null);

  const accessData = accessResponse?.ok
    ? await accessResponse.json()
    : null;

  if (!accessData?.authorized) {
    // User is authenticated but not authorized for this venue
    redirect("/select-venue");
  }

  // User is authorized - send to their correct workspace
  // The /v/[venueSlug] page will handle role-based routing
  redirect(`/v/${venueSlug}`);
}
