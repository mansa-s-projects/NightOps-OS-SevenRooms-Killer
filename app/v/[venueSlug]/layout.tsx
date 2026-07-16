import { requireUser } from "@/lib/auth/guards";

/**
 * Venue layout: server-side auth guard wrapper.
 * Ensures the user is authenticated before entering a venue workspace.
 * Data access and privileged actions remain protected by Supabase RLS and
 * the permission guards used by individual server operations.
 */
export default async function VenueLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ venueSlug: string }>;
}) {
  await params;

  // Guard: require authentication
  await requireUser();

  return children;
}
