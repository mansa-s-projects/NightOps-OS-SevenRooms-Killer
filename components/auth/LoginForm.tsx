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

        setTransitioning(true);
        await new Promise(r => setTimeout(r, 100));
        // Redirect to auth/complete for server-side destination resolution
        window.location.assign("/auth/complete");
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
    <div className="luxury-login-card">
      <div className="luxury-card-inner">
        {/* Header */}
        <div className="luxury-form-header">
          <h2 className="luxury-form-title">Sign In</h2>
          <p className="luxury-form-subtitle">Enter your credentials to access the operations portal.</p>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="luxury-error-alert"
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="luxury-form">
          {/* Email Input */}
          <div className="luxury-form-group">
            <label htmlFor="email" className="luxury-form-label">
              Email Address
            </label>
            <div className="luxury-input-wrapper">
              <svg
                className="luxury-input-icon"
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
                className="luxury-form-input"
                placeholder="name@example.com"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="luxury-form-group">
            <label htmlFor="password" className="luxury-form-label">
              Password
            </label>
            <div className="luxury-input-wrapper">
              <svg
                className="luxury-input-icon"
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
                className="luxury-form-input"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="luxury-input-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-4.803m5.596-3.856a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM19.5 13a8.971 8.971 0 01-1.07 3.6m0 0a8.025 8.025 0 01-6.18 2.98m6.18-2.98c.07-.468.147-.930.21-1.385m0 0a9.04 9.04 0 00-.418-1.946m0 0L19.5 7.125M18.75 9.75l.008-.008m-12 0l.008.008M12 5a7 7 0 100 14 7 7 0 000-14z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Remember & Forgot */}
          <div className="luxury-form-options">
            <label className="luxury-checkbox">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={loading}
              />
              <span>Keep me signed in</span>
            </label>
            <a href="/auth/forgot-password" className="luxury-forgot-link">
              Forgot password?
            </a>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || transitioning}
            className="luxury-submit-button"
          >
            {loading ? "Authenticating..." : "Enter Portal"}
          </button>

          {/* Dev Bypass (only in development or preview) */}
          {(process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_ENABLE_DEV_BYPASS === "true") && (
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                setError("");
                try {
                  console.log("[dev-bypass-ui] Calling /api/auth/dev-bypass");
                  const res = await fetch("/api/auth/dev-bypass", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({}),
                  });

                  const data = await res.json();
                  console.log("[dev-bypass-ui] Response:", data);

                  if (!res.ok) {
                    console.error("[dev-bypass-ui] Error response:", data);
                    const errorMsg = data.details || data.error || `HTTP ${res.status}`;
                    const helpMsg = data.help ? `\n\n${data.help}` : "";
                    throw new Error(`${errorMsg}${helpMsg}`);
                  }

                  console.log("[dev-bypass-ui] Success, redirecting to:", data.nextUrl);

                  setTransitioning(true);
                  await new Promise((r) => setTimeout(r, 100));

                  // Use the server-side resolver to determine correct destination
                  window.location.assign(data.nextUrl || "/auth/complete");
                } catch (err) {
                  const errorMsg =
                    err instanceof Error ? err.message : "Dev bypass failed";
                  console.error("[dev-bypass-ui] Error:", errorMsg);
                  setError(errorMsg);
                } finally {
                  setLoading(false);
                }
              }}
              className="luxury-bypass-button"
            >
              Dev Bypass (Owner)
            </button>
          )}
        </form>

        {/* Security Note */}
        <div className="luxury-security-note">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          <span>Protected access · Authorized personnel only</span>
        </div>
      </div>
    </div>
  );
}
