"use client";

import { useState, useMemo, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import Image from "next/image";
import { motion } from "framer-motion";
import { WWAnimatedLight } from "@/components/auth/WWAnimatedLight";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    console.log("[login] submitting");

    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Login request timed out. Please try again.")), 15000)
    );

    try {
      const loginPromise = async () => {
        const processedEmail = email.trim().toLowerCase();

        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: processedEmail,
          password,
        });

        if (signInError) {
          throw new Error(signInError.message);
        }

        console.log("[login] auth completed");

        const { getUserAuthState } = await import("@/lib/auth-helpers");
        const authState = await getUserAuthState();

        console.log("[login] auth state:", authState);

        if (!authState.isOwner && !authState.venueId && !authState.organizationId) {
          throw new Error("Your account is authenticated but has not been assigned to a venue. Contact your administrator.");
        }

        console.log("[login] redirecting");

        let redirectPath = "/venues"; // default fallback

        if (authState.isOwner) {
          redirectPath = "/owner";
        } else if (authState.venueId) {
          const { data: venue } = await supabase.from('venues').select('slug').eq('id', authState.venueId).single();
          if (venue?.slug) {
            redirectPath = `/v/${venue.slug}`;
          }
        }

        console.log("[login] redirecting to:", redirectPath);

        // Use push instead of replace to ensure navigation works
        router.push(redirectPath);
      };

      await Promise.race([loginPromise(), timeoutPromise]);
      
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-black">
      <Image
        src="/W_W/ww-login-background-clean.png"
        alt="W&W Lounge"
        fill
        priority
        unoptimized
        sizes="100vw"
        className="absolute inset-0 z-0 object-cover object-center"
      />

      <div className="absolute inset-0 z-10 bg-gradient-to-r from-black/20 via-black/40 to-black/80" />

      <WWAnimatedLight />

      <motion.div
        className="pointer-events-none absolute left-[13%] top-[21%] z-20 w-[min(39vw,580px)]"
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: [0, -5, 0],
        }}
        transition={{
          opacity: { duration: 1 },
          scale: {
            duration: 1.2,
            ease: [0.22, 1, 0.36, 1],
          },
          y: {
            delay: 1.2,
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut",
          },
        }}
      >
        <Image
          src="/logos/Main/ww-logo-transparent-3d.png"
          alt="W&W Lounge"
          width={1738}
          height={905}
          priority
          unoptimized
          className="h-auto w-full object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.55)]"
        />
      </motion.div>

      <div className="relative z-30 min-h-screen">
        <main className="relative min-h-screen overflow-x-hidden">
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1800px] flex-col items-center justify-center px-6 py-10 md:px-12 lg:flex-row lg:items-center lg:justify-end lg:px-20 xl:px-28">
          {/* Login form card */}
          <div className="w-full max-w-[440px] rounded-3xl border border-[#c99a4b]/35 bg-[#061820]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-10">
            {/* Header */}
            <div className="mb-8 text-center">
              <h1 className="text-[28px] font-semibold text-[#f4eee6] sm:text-[32px]">
                SIGN IN
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#8fa1a8] sm:text-[15px]">
                Access your authorized operations workspace.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-6 rounded-lg border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-200"
              >
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-2">
                <label htmlFor="email" className="block text-xs font-medium tracking-wide text-[#c9a86a]">
                  EMAIL ADDRESS
                </label>
                <div className="group relative">
                  <svg className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8fa1a8] transition-colors group-focus-within:text-[#c99a4b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="h-[52px] w-full rounded-xl border border-[#8fa1a8]/20 bg-[#08202b] pl-12 pr-4 text-[#f4eee6] placeholder-[#8fa1a8]/60 transition-all duration-300 focus:border-[#c99a4b] focus:bg-[#0a2734] focus:outline-none focus:ring-1 focus:ring-[#c99a4b]"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-xs font-medium tracking-wide text-[#c9a86a]">
                  PASSWORD
                </label>
                <div className="group relative">
                  <svg className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8fa1a8] transition-colors group-focus-within:text-[#c99a4b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="h-[52px] w-full rounded-xl border border-[#8fa1a8]/20 bg-[#08202b] pl-12 pr-12 text-[#f4eee6] placeholder-[#8fa1a8]/60 transition-all duration-300 focus:border-[#c99a4b] focus:bg-[#0a2734] focus:outline-none focus:ring-1 focus:ring-[#c99a4b]"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8fa1a8] transition-colors hover:text-[#c99a4b] disabled:opacity-50"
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

              {/* Remember & Forgot */}
              <div className="flex items-center justify-between pt-1">
                <label className="group flex cursor-pointer items-center gap-3 text-xs text-[#8fa1a8] transition-colors hover:text-[#f4eee6]">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      disabled={loading}
                      className="peer sr-only"
                    />
                    <div className="h-4 w-4 rounded-[4px] border border-[#8fa1a8]/40 bg-[#061820] transition-colors peer-checked:border-[#c99a4b] peer-checked:bg-[#c99a4b] peer-focus-visible:ring-2 peer-focus-visible:ring-[#c99a4b] peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-[#061820]" />
                    <svg className="pointer-events-none absolute h-3 w-3 text-[#061820] opacity-0 transition-opacity peer-checked:opacity-100" viewBox="0 0 14 14" fill="none">
                      <path d="M3 8L6 11L11 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  Keep me signed in
                </label>
                <a
                  href="/auth/reset-password"
                  className="text-xs text-[#c99a4b] transition-colors hover:text-[#e4be7a]"
                >
                  Forgot password?
                </a>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={loading || !email || !password}
                className="mt-6 flex h-[52px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#b98432] via-[#d4aa61] to-[#b98432] font-semibold tracking-[0.12em] text-[#04151d] shadow-[0_10px_30px_rgba(201,154,75,0.20)] transition hover:-translate-y-px hover:brightness-110 hover:shadow-[0_14px_38px_rgba(201,154,75,0.30)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center gap-3">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#04151d]/30 border-t-[#04151d]" />
                    <span>VERIFYING ACCESS...</span>
                  </div>
                ) : (
                  "ACCESS OPERATIONS"
                )}
              </button>
            </form>

            {/* Security Message */}
            <div className="mt-8 flex flex-col items-center justify-center text-center">
              <div className="flex items-center justify-center gap-2 text-xs text-[#8fa1a8]">
                <svg className="h-4 w-4 text-[#c99a4b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Protected access · Authorized personnel only</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="relative z-10 border-t border-[#8fa1a8]/10 bg-[#061820]/40 px-6 py-8 text-center text-xs text-[#8fa1a8] backdrop-blur-sm md:px-12 lg:px-20">
          <div className="mx-auto max-w-[1800px]">
            <div className="mb-4">
              <p>© 2026 W&W Lounge. All rights reserved.</p>
            </div>
            <div className="flex items-center justify-center gap-6">
              <a href="#privacy" className="hover:text-[#c9a86a] transition-colors">
                Privacy
              </a>
              <span className="text-[#8fa1a8]/30">|</span>
              <a href="#support" className="hover:text-[#c9a86a] transition-colors">
                Support
              </a>
            </div>
          </div>
        </footer>
      </main>
      </div>
    </div>
  );
}
