import { createServerClient, serializeCookieHeader, parseCookieHeader } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware to protect authenticated routes and maintain Supabase session.
 *
 * DISABLE_AUTH_GATE env var (local dev only): set to "true" to bypass route protection.
 * This allows browsing the app without authentication during development.
 * MUST NEVER be set in production.
 */
export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(request.headers.get("cookie") ?? "");
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Check if auth gate is disabled (local dev only)
  const authGateDisabled = process.env.DISABLE_AUTH_GATE === "true";

  // Routes that require authentication
  const PROTECTED_PREFIXES = ["/owner", "/v/", "/select-venue"];
  const isProtected = !authGateDisabled &&
    PROTECTED_PREFIXES.some(prefix => request.nextUrl.pathname.startsWith(prefix));

  if (isProtected && !user) {
    // Redirect to login, preserving the original path for post-login redirect
    const url = new URL("/login", request.url);
    url.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
