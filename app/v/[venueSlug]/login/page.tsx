"use client";

import { useState, FormEvent, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

const VENUE_META: Record<string, { name: string; accent: string; logo: string }> = {
  ora: {
    name: "ORA",
    accent: "#d9ad61",
    logo: "/logos/venues/ora.webp.png",
  },
  avenue: {
    name: "AVENUE",
    accent: "#d64949",
    logo: "/logos/venues/avenue.webp.png",
  },
  "black-tape": {
    name: "BLACK TAPE",
    accent: "#c9cbd0",
    logo: "/logos/venues/tape.webp.png",
  },
};

export default function VenueLoginPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const meta = VENUE_META[venueSlug] || VENUE_META.ora;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // If already authenticated, check access immediately
  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
      );
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.user) return;
      if (cancelled) return;

      // User has a session — check if they have access to this venue
      const res = await fetch(`/api/auth/venue-access?slug=${venueSlug}`);
      if (res.ok) {
        const { authorized } = await res.json();
        if (authorized) {
          router.replace(`/v/${venueSlug}`);
          return;
        }
      }
      // Not authorized — stay on login page
    }
    void checkSession();
    return () => { cancelled = true; };
  }, [venueSlug, router]);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
      );

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        throw new Error(signInError.message);
      }

      // Check venue access
      const res = await fetch(`/api/auth/venue-access?slug=${venueSlug}`);
      const { authorized, reason } = await res.json();

      if (authorized) {
        window.location.assign(`/v/${venueSlug}`);
      } else {
        // Show error and allow sign-out
        setError(
          reason === "no_access"
            ? "This account does not have access to this venue. Please sign in with a different account."
            : "You do not have permission to access this venue."
        );
        // Sign out so they can try another account
        await supabase.auth.signOut();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    setLoading(true);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
      );
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: "#070808" }}
    >
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[46rem] h-[46rem] rounded-full blur-[140px]"
          style={{ background: `radial-gradient(circle, ${meta.accent}1c, transparent 70%)` }}
        />
        <div className="absolute inset-0 opacity-[0.035]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.6) 1px,transparent 1px)", backgroundSize: "54px 54px" }}
        />
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse 120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,0.55) 100%)" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* ORA Branding */}
        <div className="flex flex-col items-center mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meta.logo}
            alt={`${meta.name} logo`}
            className="h-24 w-24 rounded-full object-cover mb-4 shadow-[0_0_40px_rgba(0,0,0,0.6)]"
            style={{ border: `2px solid ${meta.accent}`, boxShadow: `0 0 34px ${meta.accent}55, inset 0 0 0 4px #070808` }}
          />
          <h1
            className="text-2xl font-bold tracking-[0.12em] text-center"
            style={{ color: meta.accent }}
          >
            {meta.name} STAFF LOGIN
          </h1>
          <p className="mt-2 text-sm text-gray-500 text-center">
            Sign in to manage {meta.name} operations
          </p>
        </div>

        {/* Login Card */}
        <div
          className="rounded-2xl border p-6 sm:p-8"
          style={{
            borderColor: `${meta.accent}26`,
            backgroundColor: "#0a0b0d",
            boxShadow: `0 30px 80px rgba(0,0,0,0.65), 0 0 40px ${meta.accent}0c`,
          }}
        >
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Error */}
            {error && (
              <div
                className="rounded-lg border p-4 text-sm"
                style={{
                  borderColor: `${meta.accent}40`,
                  backgroundColor: `${meta.accent}14`,
                  color: meta.accent,
                }}
              >
                <p>{error}</p>
                {error.includes("different account") && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-2 text-xs underline hover:no-underline"
                    style={{ color: meta.accent }}
                  >
                    Sign out and try another account
                  </button>
                )}
              </div>
            )}

            {/* Email */}
            <div className="space-y-2">
              <label
                htmlFor="venue-email"
                className="block text-[11px] font-normal tracking-[0.16em]"
                style={{ color: meta.accent }}
              >
                EMAIL ADDRESS
              </label>
              <input
                id="venue-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="h-[52px] w-full rounded-xl border bg-black/25 pl-4 pr-4 font-sans text-[#f7f0e5] shadow-[inset_0_1px_12px_rgba(0,0,0,0.22)] placeholder-[#82959a]/65 transition-all duration-300 focus:outline-none focus:ring-1"
                style={{
                  borderColor: `${meta.accent}30`,
                  ...(loading ? { opacity: 0.5 } : {}),
                }}
                placeholder="you@example.com"
                onFocus={(e) => e.target.style.borderColor = `${meta.accent}70`}
                onBlur={(e) => e.target.style.borderColor = `${meta.accent}30`}
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label
                htmlFor="venue-password"
                className="block text-[11px] font-normal tracking-[0.16em]"
                style={{ color: meta.accent }}
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="venue-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="h-[52px] w-full rounded-xl border bg-black/25 pl-4 pr-12 font-sans text-[#f7f0e5] shadow-[inset_0_1px_12px_rgba(0,0,0,0.22)] placeholder-[#82959a]/65 transition-all duration-300 focus:outline-none focus:ring-1"
                  style={{
                    borderColor: `${meta.accent}30`,
                    ...(loading ? { opacity: 0.5 } : {}),
                  }}
                  placeholder="Enter your password"
                  onFocus={(e) => e.target.style.borderColor = `${meta.accent}70`}
                  onBlur={(e) => e.target.style.borderColor = `${meta.accent}30`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-4.803m5.596-3.856a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM19.5 13a8.971 8.971 0 01-1.07 3.6m0 0a8.025 8.025 0 01-6.18 2.98m6.18-2.98c.07-.468.147-.930.21-1.385m0 0a9.04 9.04 0 00-.418-1.946m0 0L19.5 7.125M18.75 9.75l.008-.008m-12 0l.008.008M12 5a7 7 0 100 14 7 7 0 000-14z" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="mt-2 flex h-[52px] w-full items-center justify-center rounded-xl border font-semibold tracking-[0.08em] transition-all duration-300 disabled:opacity-50"
              style={{
                borderColor: `${meta.accent}60`,
                color: "#070808",
                background: `linear-gradient(105deg, ${meta.accent}dd, ${meta.accent}, ${meta.accent}cc)`,
                boxShadow: `0 12px 34px ${meta.accent}40, inset 0 1px 0 ${meta.accent}88`,
              }}
            >
              {loading ? (
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  <span>AUTHENTICATING...</span>
                </div>
              ) : (
                `ENTER ${meta.name}`
              )}
            </button>
          </form>

          {/* Back to venue selection */}
          <div className="mt-6 text-center">
            <a
              href="/select-venue"
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              ← Back to venue selection
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}