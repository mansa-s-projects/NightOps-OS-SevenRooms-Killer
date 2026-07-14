import { createServerClient, serializeCookieHeader, parseCookieHeader } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware to protect authenticated routes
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

  // Protect /owner and /v/* routes
  const isProtected = false; // BYPASS LOGIN: request.nextUrl.pathname.startsWith("/owner") || request.nextUrl.pathname.startsWith("/v/");
  
  if (isProtected) {
    if (!user) {
      return NextResponse.redirect(new URL("/auth/login", request.url));
    }

    // Fetch user memberships to determine role and 2FA requirements
    const { data: memberships } = await supabase
      .from('memberships')
      .select('role')
      .eq('user_id', user.id)
      .eq('active', true);
      
    // Define roles that require 2FA
    const rolesRequiring2FA = [
      'platform_owner', 'organization_owner', 'group_executive', 
      'general_manager', 'duty_manager', 'finance', 'hr', 
      'cashier', 'security_manager', 'auditor'
    ];
    
    // Check if any of the user's active roles require 2FA
    const requires2FA = memberships?.some(m => rolesRequiring2FA.includes(m.role)) || false;

    // MFA Verification Check
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const hasVerifiedMfa = factors?.some(f => f.status === 'verified');
      
      const isMfaPath = request.nextUrl.pathname.startsWith("/auth/mfa");

      if (requires2FA && !isMfaPath) {
        if (!hasVerifiedMfa) {
          // Requires 2FA but hasn't enrolled yet
          return NextResponse.redirect(new URL("/auth/mfa/setup", request.url));
        } else if (session.aal === 'aal1') {
          // Enrolled but not verified in this session
          return NextResponse.redirect(new URL("/auth/mfa/verify", request.url));
        }
      } else if (!requires2FA && hasVerifiedMfa && session.aal === 'aal1' && !isMfaPath) {
        // Not required by role, but user chose to enroll, so enforce it anyway
        return NextResponse.redirect(new URL("/auth/mfa/verify", request.url));
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
