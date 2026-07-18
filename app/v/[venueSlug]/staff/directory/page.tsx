import { redirect } from "next/navigation";

export default function StaffDirectoryRedirect({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  // Redirect to the canonical Team Directory page
  // which has the full staff management UI including Add Staff modal
  redirect(`/v/ora/staff/team`);
}