import { redirect } from 'next/navigation';

export default async function VenueRootPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  redirect(`/v/${venueSlug}/command`);
}
