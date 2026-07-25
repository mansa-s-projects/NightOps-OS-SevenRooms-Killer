import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    
    // Perform a lightweight query to check database connectivity
    const start = performance.now();
    const { error } = await supabase.from('organizations').select('id').limit(1);
    const latency = performance.now() - start;

    if (error) {
      console.error("Health check DB error:", error);
      return NextResponse.json({
        status: "error",
        message: "Database connectivity issue",
        database: "disconnected",
        error: error.message
      }, { status: 503 });
    }

    return NextResponse.json({
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: "connected",
      latencyMs: Math.round(latency)
    }, { status: 200 });

  } catch (err: any) {
    console.error("Health check failed:", err);
    return NextResponse.json({
      status: "error",
      message: "Internal server error during health check",
      database: "unknown"
    }, { status: 500 });
  }
}