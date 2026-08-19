import { NextRequest, NextResponse } from "next/server";

/**
 * DEV-ONLY: Bypass login for local testing
 * Only works when NODE_ENV=development or DISABLE_AUTH_GATE=true
 *
 * Usage: POST /api/auth/dev-bypass
 * Body: { email?: string, userId?: string }
 *
 * Creates a fake session cookie for testing
 */
export async function POST(request: NextRequest) {
  // Security: Only allow in development
  if (process.env.NODE_ENV !== "development" && process.env.DISABLE_AUTH_GATE !== "true") {
    return NextResponse.json(
      { error: "Dev bypass only available in development mode" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const email = body.email || "dev@example.com";
    const userId = body.userId || "110e7400-e29b-41d4-a706-426655440000";

    // Create response
    const response = NextResponse.json(
      {
        success: true,
        message: "Dev bypass login successful",
        user: { id: userId, email },
      },
      { status: 200 }
    );

    // Set a fake session cookie (expires in 7 days)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    response.cookies.set({
      name: "sb-auth-token",
      value: Buffer.from(
        JSON.stringify({
          access_token: "dev-token-" + userId,
          user: { id: userId, email },
          expires_at: expiresAt.getTime(),
        })
      ).toString("base64"),
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      expires: expiresAt,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { error: "Dev bypass error: " + String(error) },
      { status: 500 }
    );
  }
}

/**
 * GET: Returns available test accounts
 */
export async function GET() {
  if (process.env.NODE_ENV !== "development" && process.env.DISABLE_AUTH_GATE !== "true") {
    return NextResponse.json(
      { error: "Dev bypass only available in development mode" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    testAccounts: [
      {
        email: "dev@example.com",
        password: "dev-bypass",
        role: "admin",
        description: "Default dev account",
      },
      {
        email: "manager@example.com",
        password: "dev-bypass",
        role: "manager",
        description: "Manager account",
      },
      {
        email: "staff@example.com",
        password: "dev-bypass",
        role: "staff",
        description: "Staff account",
      },
    ],
    instructions: {
      method: "POST /api/auth/dev-bypass",
      body: {
        email: "dev@example.com",
        userId: "110e7400-e29b-41d4-a706-426655440000",
      },
      response: "Sets session cookie and redirects to dashboard",
    },
  });
}
