import { notFound } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { BookingForm } from "./BookingForm";

export const dynamic = "force-dynamic";

const PLATFORM_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  twitter: "X / Twitter",
  website: "Website",
};

export default async function BioPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createServiceRoleClient();
  const { data: venue } = await supabase
    .from("venues")
    .select("id, name, slug, branding, social_links, max_capacity")
    .eq("slug", params.slug)
    .single();

  if (!venue) notFound();

  const branding: { accent?: string } = (venue.branding as any) || {};
  const accent = branding.accent || "#d9ad61";
  const socialLinks: Record<string, string> =
    (venue.social_links as Record<string, string>) || {};

  return (
    <main
      className="min-h-screen flex flex-col items-center px-5 py-12"
      style={{
        background:
          "radial-gradient(120% 80% at 50% 0%, #15110a 0%, #0a0c0c 60%, #050606 100%)",
        color: "#f2f2ed",
      }}
    >
      <div className="w-full max-w-md text-center">
        {/* Brand mark */}
        <div
          className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border"
          style={{ borderColor: `${accent}55`, background: `${accent}14` }}
        >
          <span className="text-2xl font-bold" style={{ color: accent }}>
            {venue.name.charAt(0)}
          </span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{venue.name}</h1>
        <p className="mt-1 text-sm text-[#9eb0b5]">Dubai · Reserve your night</p>

        {/* Social links */}
        {Object.keys(socialLinks).length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-3">
            {Object.entries(socialLinks).map(([platform, url]) => (
              <a
                key={platform}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium transition hover:border-white/25"
              >
                {PLATFORM_LABELS[platform] || platform}
              </a>
            ))}
          </div>
        )}

        {/* Booking */}
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-left">
          <h2 className="mb-1 text-lg font-semibold">Book a table</h2>
          <p className="mb-5 text-xs text-[#9eb0b5]">
            Request a reservation — we confirm by message.
          </p>
          <BookingForm venueSlug={venue.slug} accent={accent} />
        </div>

        <p className="mt-10 text-[11px] text-[#5c6a6b]">
          Powered by NightOps OS
        </p>
      </div>
    </main>
  );
}
