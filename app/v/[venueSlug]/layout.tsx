import { requireUser, requireVenueMembership } from "@/lib/auth/guards";

/**
 * Venue layout: server-side auth guard wrapper.
 * Ensures the user is authenticated and a member of the specific venue.
 */
export default async function VenueLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;

  // Guard: require authentication
  await requireUser();

  // Guard: require venue membership
  await requireVenueMembership(venueSlug);

  return children;
}