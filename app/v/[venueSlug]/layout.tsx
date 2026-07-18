/**
 * Venue layout: server-side auth guard wrapper.
 * Auth is enforced by individual pages (/v/[slug]/page.tsx via getUserAccess)
 * and client components. The /login sub-route must remain accessible without
 * authentication, so we do NOT call requireUser() at the layout level.
 */
export default async function VenueLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
