import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export const dynamic = "force-dynamic";

/**
 * Health check endpoint.
 *
 * Uses the server-only service-role client for the connectivity probe so the
 * check does NOT depend on anon/authenticated row-level grants (the previous
 * anon-based probe returned 503 with "permission denied for table
 * organizations" whenever RLS grants were stricter than the probe).
 *
 * No data is exposed: we only `.limit(1)` on an id column and return status.
 */
export async function GET() {
  const start = performance.now();
  try {
    const supabase = createServiceRoleClient();

    // Lightweight connectivity probe (service role bypasses RLS)
    const { error } = await supabase.from("venues").select("id").limit(1);
    const latency = performance.now() - start;

    if (error) {
      console.error("Health check DB error:", error);
      return NextResponse.json(
        {
          status: "error",
          message: "Database connectivity issue",
          database: "disconnected",
          error: error.message,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        database: "connected",
        latencyMs: Math.round(latency),
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("Health check failed:", err);
    return NextResponse.json(
      {
        status: "error",
        message: "Internal server error during health check",
        database: "unknown",
      },
      { status: 500 }
    );
  }
}
