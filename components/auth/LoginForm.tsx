"use client";

import { useState, useMemo, FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
      ),
    []
  );

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    console.log("[login] submitting");

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Login request timed out. Please try again.")),
        15000
      )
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

        const destinationResponse = await fetch("/api/auth/destination", {
          cache: "no-store",
        });
        const result = (await destinationResponse.json()) as {
          destination?: string;
        };

        if (!destinationResponse.ok || !result.destination) {
          throw new Error("We could not open your workspace. Please try again.");
        }

        // Full navigation after auth avoids a race between client router
        // refreshes and Supabase's newly-written session cookies.
        setTransitioning(true);
                // Brief delay so React renders the loading overlay before navigation
                await new Promise(r => setTimeout(r, 100));
                window.location.assign(result.destination);
      };

      await Promise.race([loginPromise(), timeoutPromise]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div
        className="login-card"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 4%, rgba(218,174,93,.07), transparent 32%), linear-gradient(145deg, rgba(4,27,36,.98), rgba(1,12,17,.99))",
          fontFamily: "Georgia, 'Times New Roman', serif",
        }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#e0b45e]/5 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#f1ca83]/60 to-transparent" />

        <div className="relative">
          {/* Header */}
          <div className="mb-6 text-center sm:mb-8">
            <div className="mx-auto mb-4 h-px w-12 bg-gradient-to-r from-transparent via-[#d9ad61] to-transparent" />
            <h1 className="text-2xl font-normal tracking-[0.16em] text-[#fff8eb] drop-shadow-[0_2px_12px_rgba(216,170,85,0.18)] sm:text-[32px]">
              SIGN IN
            </h1>
            <p className="mt-3 font-sans text-[13px] leading-relaxed tracking-[0.025em] text-[#9eb0b5] sm:text-[14px]">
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
          <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5">
            {/* Email Input */}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-[11px] font-normal tracking-[0.16em] text-[#e3bd70]"
              >
                EMAIL ADDRESS
              </label>
              <div className="group relative">
                <svg
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8fa1a8] transition-colors group-focus-within:text-[#c99a4b]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="h-[52px] w-full rounded-xl border border-[#8ea5aa]/20 bg-black/25 pl-12 pr-4 font-sans text-[#f7f0e5] shadow-[inset_0_1px_12px_rgba(0,0,0,0.22)] placeholder-[#82959a]/65 transition-all duration-300 focus:border-[#d8ad60]/70 focus:bg-[#061b22]/80 focus:outline-none focus:ring-1 focus:ring-[#d8ad60]/35"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-[11px] font-normal tracking-[0.16em] text-[#e3bd70]"
              >
                PASSWORD
              </label>
              <div className="group relative">
                <svg
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8fa1a8] transition-colors group-focus-within:text-[#c99a4b]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="h-[52px] w-full rounded-xl border border-[#8ea5aa]/20 bg-black/25 pl-12 pr-12 font-sans text-[#f7f0e5] shadow-[inset_0_1px_12px_rgba(0,0,0,0.22)] placeholder-[#82959a]/65 transition-all duration-300 focus:border-[#d8ad60]/70 focus:bg-[#061b22]/80 focus:outline-none focus:ring-1 focus:ring-[#d8ad60]/35"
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
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-4.803m5.596-3.856a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM19.5 13a8.971 8.971 0 01-1.07 3.6m0 0a8.025 8.025 0 01-6.18 2.98m6.18-2.98c.07-.468.147-.930.21-1.385m0 0a9.04 9.04 0 00-.418-1.946m0 0L19.5 7.125M18.75 9.75l.008-.008m-12 0l.008.008M12 5a7 7 0 100 14 7 7 0 000-14z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember & Forgot */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-sans">
              <label className="group flex cursor-pointer items-center gap-3 text-xs text-[#9aabb0] transition-colors hover:text-[#f4eee6]">
                <div className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                    className="peer sr-only"
                  />
                  <div className="h-4 w-4 rounded-[4px] border border-[#8fa1a8]/40 bg-[#061820] transition-colors peer-checked:border-[#c99a4b] peer-checked:bg-[#c99a4b] peer-focus-visible:ring-2 peer-focus-visible:ring-[#c99a4b] peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-[#061820]" />
                  <svg
                    className="pointer-events-none absolute h-3 w-3 text-[#061820] opacity-0 transition-opacity peer-checked:opacity-100"
                    viewBox="0 0 14 14"
                    fill="none"
                  >
                    <path
                      d="M3 8L6 11L11 3.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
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
              className="mt-6 flex h-[52px] w-full items-center justify-center rounded-xl border border-[#f1d294]/35 bg-[linear-gradient(105deg,#9a6b27_0%,#e0b866_48%,#a8782f_100%)] font-normal tracking-[0.18em] text-[#06151a] shadow-[0_12px_34px_rgba(201,154,75,0.26),inset_0_1px_0_rgba(255,247,220,0.48)] transition hover:-translate-y-px hover:brightness-110 hover:shadow-[0_16px_42px_rgba(201,154,75,0.36)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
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
          <div className="mt-6 flex flex-col items-center justify-center text-center sm:mt-8">
            <div className="flex items-center justify-center gap-2 font-sans text-xs text-[#8fa1a8]">
              <svg
                className="h-4 w-4 text-[#c99a4b]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Protected access · Authorized personnel only</span>
            </div>
          </div>
        </div>
      </div>

      {/* Post-login loading overlay — covers raw HTML flash during full-page navigation */}
      {transitioning && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#000",
            gap: "20px",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              border: "3px solid rgba(216,170,85,0.15)",
              borderTopColor: "#d8aa55",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p
            style={{
              color: "#d8aa55",
              fontSize: "14px",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Loading your workspace...
          </p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}
    </>
  );
}