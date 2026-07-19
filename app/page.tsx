import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolvePostLoginDestination } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { PointerGlow } from "@/components/landing/PointerGlow";
import { Reveal } from "@/components/landing/Reveal";
import "@/components/landing/landing.css";

const venues = [
  {
    index: "01",
    name: "ORA",
    location: "Al Habtoor City",
    note: "The flagship — dinner-to-dance theatre above the canal.",
    accent: "#d9ad61",
    logo: "/logos/venues/ora.webp.png",
    alt: "ORA venue logo",
  },
  {
    index: "02",
    name: "AVENUE",
    location: "Shangri-La, Sheikh Zayed Road",
    note: "The late-night address above the city’s main artery.",
    accent: "#d64949",
    logo: "/logos/venues/avenue.webp.png",
    alt: "Avenue venue logo",
  },
  {
    index: "03",
    name: "BLACK TAPE",
    location: "Al Habtoor City",
    note: "The underground room — hip-hop, unfiltered.",
    accent: "#c9cbd0",
    logo: "/logos/venues/tape.webp.png",
    alt: "Black Tape venue logo",
  },
] as const;

const capabilities = [
  {
    index: "01",
    title: "Live Floor Twin",
    description:
      "Every table, hold and spend rendered as it happens — the room, mirrored in real time.",
  },
  {
    index: "02",
    title: "Guest 360 CRM",
    description:
      "One profile per guest across all three venues: visits, preferences, value, notes.",
  },
  {
    index: "03",
    title: "Show Command",
    description:
      "Light, sound and stage cues called to the second from a single console.",
  },
  {
    index: "04",
    title: "Workforce Command",
    description:
      "Rosters, presence and deployment across the floor, minute by minute.",
  },
  {
    index: "05",
    title: "Owner Console",
    description:
      "Pacing, P&L and exceptions distilled for ownership — anywhere, any hour.",
  },
  {
    index: "06",
    title: "AI Concierge",
    description:
      "An always-on concierge that books, answers and upsells in the group’s voice.",
  },
] as const;

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(await resolvePostLoginDestination(user.id));
  }

  return (
    <div className="nl-root nl-sans relative h-dvh overflow-y-auto overflow-x-hidden bg-[#070808] text-[#f2f2ed]">
      <a href="#main-content" className="nl-skip">
        Skip to content
      </a>

      <PointerGlow />
      <div className="nl-noise" aria-hidden="true" />

      {/* Slim top bar ----------------------------------------------------- */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[#202424]/80 bg-[#070808]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            aria-label="NightOps OS — home"
            className="flex min-h-[44px] items-center gap-4"
          >
            <span className="nl-serif text-xl italic leading-none text-[#d8aa55]">
              W&amp;W
            </span>
            <span className="h-4 w-px bg-[#202424]" aria-hidden="true" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#f2f2ed]">
              NightOps OS
            </span>
          </Link>
          <nav aria-label="Primary">
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center border border-[#d8aa55]/45 px-6 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#d8aa55] transition-colors duration-500 hover:bg-[#d8aa55]/10"
            >
              Enter
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="relative z-10">
        {/* Hero ----------------------------------------------------------- */}
        <section
          aria-label="NightOps OS introduction"
          className="relative flex min-h-dvh flex-col overflow-hidden"
        >
          <div className="absolute inset-0" aria-hidden="true">
            <Image
              src="/logos/Venue_Picker/venue-picker-background.webp"
              alt=""
              fill
              priority
              sizes="100vw"
              className="scale-110 object-cover opacity-35 blur-2xl brightness-[0.55]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070808]/85 via-[#070808]/55 to-[#070808]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070808]/85 via-transparent to-[#070808]/45" />
          </div>

          <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-12 px-5 pb-14 pt-32 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pt-24">
            <div className="relative z-10 lg:col-span-7">
              <Reveal>
                <p className="nl-eyebrow flex items-center gap-4">
                  <span
                    className="inline-block h-px w-10 bg-[#d8aa55]/70"
                    aria-hidden="true"
                  />
                  W&amp;W Luxe Group · Dubai
                </p>
              </Reveal>

              <Reveal delay={120}>
                <h1 className="nl-serif mt-8 max-w-[15ch] text-[clamp(2.5rem,8vw,7rem)] font-medium leading-[0.98] tracking-[-0.015em]">
                  The Night,
                  <br />
                  <span className="nl-sheen italic">Orchestrated.</span>
                </h1>
              </Reveal>

              <Reveal delay={240}>
                <p className="mt-8 max-w-xl text-base leading-relaxed text-[#f2f2ed]/70 sm:text-lg">
                  One command layer for ORA, Avenue &amp; Black Tape —
                  reservations, live floor twin, guest intelligence, show
                  command, workforce.
                </p>
              </Reveal>

              <Reveal delay={340}>
                <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-4">
                  <p className="nl-eyebrow flex items-center gap-3">
                    <span className="nl-live-dot" aria-hidden="true" />
                    Live · Three Venues · One System
                  </p>
                  <p className="nl-eyebrow hidden sm:block">
                    25.1857° N — 55.2664° E
                  </p>
                </div>
              </Reveal>
            </div>

            <div className="relative z-0 mx-auto w-3/4 max-w-[360px] lg:col-span-5 lg:-ml-16 lg:w-full lg:max-w-[540px]">
              <div
                className="nl-halo absolute -inset-10 rounded-full"
                aria-hidden="true"
              />
              <Reveal className="relative" delay={200}>
                <Image
                  src="/logos/Main/ww-logo-transparent-3d.png"
                  alt="W&W luxe group three-dimensional gold mark"
                  width={1738}
                  height={905}
                  priority
                  sizes="(min-width: 1024px) 38vw, 75vw"
                  className="nl-float h-auto w-full"
                />
              </Reveal>
            </div>
          </div>

          <div
            className="relative z-10 mx-auto hidden w-full max-w-[1440px] items-center gap-5 px-5 pb-9 sm:flex sm:px-8 lg:px-12"
            aria-hidden="true"
          >
            <span className="nl-eyebrow">Scroll</span>
            <span className="h-px flex-1 bg-[#202424]" />
            <span className="nl-eyebrow">Est. Dubai</span>
          </div>
        </section>

        {/* Venue trio ------------------------------------------------------ */}
        <section
          id="venues"
          aria-labelledby="venues-heading"
          className="relative border-t border-[#202424]"
        >
          <div className="mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-8 md:py-36 lg:px-12">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
              <Reveal className="md:col-span-7">
                <p className="nl-eyebrow">The Rooms</p>
                <h2
                  id="venues-heading"
                  className="nl-serif mt-6 text-[clamp(2rem,5vw,4.5rem)] font-medium leading-[1.02]"
                >
                  Three rooms.
                  <br />
                  <span className="italic text-[#f2f2ed]/60">One command.</span>
                </h2>
              </Reveal>
              <Reveal className="md:col-span-4 md:col-start-9" delay={150}>
                <p className="max-w-sm text-sm leading-relaxed text-[#788080] md:ml-auto md:text-right">
                  Every door, table and cue across the group runs on the same
                  layer — one night, seen whole.
                </p>
              </Reveal>
            </div>

            <div className="mt-14 md:mt-24">
              {venues.map((venue, position) => (
                <Reveal key={venue.name} delay={position * 80}>
                  <article
                    className={`nl-venue relative flex flex-col gap-6 border-t border-[#202424] py-10 md:flex-row md:items-center md:gap-12 md:py-14${
                      position === venues.length - 1 ? " border-b" : ""
                    }`}
                  >
                    <span
                      className="nl-venue-line absolute left-0 top-0 h-px w-full"
                      style={{ backgroundColor: venue.accent }}
                      aria-hidden="true"
                    />
                    <span
                      className={`nl-serif select-none text-[clamp(3.25rem,7vw,6.25rem)] leading-none text-[#f2f2ed]/10 md:w-[22%] md:flex-none${
                        position % 2 === 1 ? " md:order-3 md:text-right" : ""
                      }`}
                      aria-hidden="true"
                    >
                      {venue.index}
                    </span>
                    <div
                      className={`flex items-center gap-6 md:w-[15%] md:flex-none${
                        position % 2 === 1 ? " md:order-1" : ""
                      }`}
                    >
                      <Image
                        src={venue.logo}
                        alt={venue.alt}
                        width={1254}
                        height={1254}
                        sizes="(min-width: 768px) 80px, 64px"
                        className="nl-venue-logo h-16 w-16 object-contain md:h-20 md:w-20"
                      />
                      <span
                        className="hidden h-12 w-px bg-[#202424] md:block"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`md:flex-1${
                        position % 2 === 1 ? " md:order-2" : ""
                      }`}
                    >
                      <h3 className="nl-serif text-[clamp(1.75rem,3.4vw,2.9rem)] font-medium leading-none tracking-[0.01em]">
                        {venue.name}
                      </h3>
                      <p className="nl-eyebrow mt-4 flex items-center gap-3">
                        <span
                          className="inline-block h-[7px] w-[7px]"
                          style={{ backgroundColor: venue.accent }}
                          aria-hidden="true"
                        />
                        {venue.location}
                      </p>
                      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#788080]">
                        {venue.note}
                      </p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities ---------------------------------------------------- */}
        <section
          id="capabilities"
          aria-labelledby="capabilities-heading"
          className="relative border-t border-[#202424] bg-[#0d0f0f]/40"
        >
          <div className="mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-8 md:py-36 lg:px-12">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
              <Reveal className="md:col-span-7 md:col-start-4">
                <p className="nl-eyebrow">The Layer</p>
                <h2
                  id="capabilities-heading"
                  className="nl-serif mt-6 text-[clamp(2rem,5vw,4.5rem)] font-medium leading-[1.02]"
                >
                  Command, in{" "}
                  <span className="nl-sheen italic">six movements.</span>
                </h2>
              </Reveal>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-x-20 md:mt-24 md:grid-cols-2">
              {capabilities.map((capability, position) => (
                <Reveal key={capability.title} delay={(position % 2) * 100}>
                  <div className="border-t border-[#202424] py-9 md:py-11">
                    <div className="flex items-center gap-5">
                      <span className="nl-serif text-base italic leading-none text-[#d8aa55]">
                        {capability.index}
                      </span>
                      <span
                        className="h-px w-9 bg-[#d8aa55]/50"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="nl-serif mt-5 text-2xl font-medium leading-snug">
                      {capability.title}
                    </h3>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-[#788080]">
                      {capability.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Statement band --------------------------------------------------- */}
        <section
          aria-label="Statement"
          className="relative overflow-hidden border-t border-[#202424]"
        >
          <div className="absolute inset-0" aria-hidden="true">
            <Image
              src="/logos/Venue_Picker/venue-picker-unified.png"
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070808] via-[#070808]/72 to-[#070808]" />
          </div>
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-28 sm:px-8 md:py-44 lg:px-12">
            <Reveal>
              <div className="nl-rule-gold w-24" aria-hidden="true" />
              <blockquote className="nl-serif mt-10 max-w-5xl text-[clamp(1.9rem,4.6vw,4rem)] font-medium leading-[1.16]">
                “The night is not managed.
                <br className="hidden md:block" /> It is{" "}
                <span className="nl-sheen italic">conducted.</span>”
              </blockquote>
              <p className="nl-eyebrow mt-10">
                W&amp;W Luxe Group — Operating Principle
              </p>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer ------------------------------------------------------------- */}
      <footer className="relative z-10 border-t border-[#202424]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <p className="nl-eyebrow">W&amp;W © 2026 · NightOps OS</p>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-10 gap-y-2"
          >
            <Link
              href="/auth/login"
              className="nl-link inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.28em] text-[#f2f2ed]/80"
            >
              Enter
            </Link>
            <Link
              href="/book/ora"
              className="nl-link inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.28em] text-[#d8aa55]"
            >
              Book a table
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
