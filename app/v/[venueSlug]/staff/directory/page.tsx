import { redirect } from "next/navigation";

export default async function StaffDirectoryRedirect({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  // Redirect to the canonical Team Directory page for the ACTUAL venue
  // (previous version hardcoded /v/ora — a venue-isolation bug).
  const { venueSlug } = await params;
  redirect(`/v/${venueSlug}/staff/team`);
}