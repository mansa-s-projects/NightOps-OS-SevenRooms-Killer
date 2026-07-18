import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserAccess } from "@/lib/auth/getUserAccess";

export default async function VenueRootPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Not signed in → venue login
  if (!user) {
    redirect(`/v/${venueSlug}/login`);
  }

  // Signed in — check access
  const access = await getUserAccess(user.id);

  if (access.hasVenueAccess(venueSlug)) {
    redirect(`/v/${venueSlug}/command`);
  }

  // No access → venue login (with error handling for signed-in users)
  redirect(`/v/${venueSlug}/login`);
}