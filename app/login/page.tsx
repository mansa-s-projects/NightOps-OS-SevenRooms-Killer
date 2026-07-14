import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GROUP_BRAND, getVenueBrand } from "@/lib/config/brand";
import { Suspense } from "react";

async function LoginForm({
  venueSlug,
  redirectTo,
}: {
  venueSlug?: string;
  redirectTo?: string;
}) {
  const login = async (formData: FormData) => {
    "use server";

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const redirectParam = formData.get("redirect") as string;

    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      redirect("/login?error=invalid_credentials");
    }

    // Resolve post-login destination server-side
    // In a real implementation, this would call resolvePostLoginDestination()
    // For now, redirect to owner as a safe default
    const destination = redirectParam || "/owner/gateway";
    redirect(destination);
  };

  const venueBrand = getVenueBrand(venueSlug);

  return (
    <form action={login} className="w-full max-w-md space-y-4">
      {/* Hidden redirect param */}
      <input type="hidden" name="redirect" value={redirectTo || ""} />

      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm font-medium text-gray-200">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="your@email.com"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:outline-none focus:border-[#d8aa55] text-white"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm font-medium text-gray-200">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          placeholder="••••••••"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:outline-none focus:border-[#d8aa55] text-white"
        />
      </div>

      <button
        type="submit"
        className="w-full py-2 px-4 rounded font-medium transition-colors"
        style={{ backgroundColor: "#d8aa55", color: "#000" }}
      >
        Sign In
      </button>

      <div className="text-center text-sm text-gray-400">
        <Link href="/auth/forgot-password" className="hover:text-[#d8aa55]">
          Forgot password?
        </Link>
      </div>
    </form>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const { venue, redirect: redirectTo, error } = searchParams;

  const venueBrand = getVenueBrand(venue);

  return (
    <div
      className="flex min-h-screen items-center justify-center text-white"
      style={{ backgroundColor: "#0a0a0a" }}
    >
      <div className="w-full max-w-md space-y-8 px-4">
        {/* Logo & Branding */}
        <div className="text-center space-y-3">
          {/* W&W Logo or Mark */}
          <div className="flex justify-center mb-4">
            <img
              src={GROUP_BRAND.markLogo}
              alt={GROUP_BRAND.shortName}
              className="h-16 w-16"
              onError={(e) => {
                // Fallback: text initials
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
              }}
            />
          </div>

          <h1 className="text-2xl font-bold">{GROUP_BRAND.shortName}</h1>
          <p className="text-gray-400 text-sm">
            {venueBrand
              ? `${venueBrand.name} · ${GROUP_BRAND.name}`
              : GROUP_BRAND.name}
          </p>

          {/* Venue-specific branding hint (if provided) */}
          {venueBrand && (
            <div className="pt-2 border-t border-gray-700">
              <p className="text-xs text-gray-500">Signing in to:</p>
              <p className="text-sm font-medium" style={{ color: venueBrand.accent }}>
                {venueBrand.name}
              </p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-900 border border-red-700 rounded text-sm text-red-100">
            {error === "invalid_credentials"
              ? "Invalid email or password. Please try again."
              : "An error occurred. Please try again."}
          </div>
        )}

        {/* Login Form */}
        <Suspense
          fallback={
            <div className="p-4 text-center text-gray-400">Loading...</div>
          }
        >
          <LoginForm venueSlug={venue} redirectTo={redirectTo} />
        </Suspense>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500">
          <p>{GROUP_BRAND.poweredBy}</p>
        </div>
      </div>
    </div>
  );
}
