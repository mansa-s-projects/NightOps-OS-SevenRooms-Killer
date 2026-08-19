"use client";

import { useEffect, useState, useCallback } from "react";

interface HealthData {
  status: string;
  database: string;
  uptime?: number;
  latencyMs?: number;
  timestamp?: string;
  message?: string;
}

function StatusBadge({ value }: { value: string }) {
  const isOk = value === "ok" || value === "connected";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "99px",
        fontSize: "12px",
        fontWeight: 600,
        letterSpacing: "0.04em",
        background: isOk ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)",
        color: isOk ? "#4ade80" : "#f87171",
        border: `1px solid ${isOk ? "rgba(74,222,128,0.25)" : "rgba(248,113,113,0.25)"}`,
      }}
    >
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: isOk ? "#4ade80" : "#f87171", display: "inline-block" }} />
      {value.toUpperCase()}
    </span>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ padding: "20px 24px", background: "#0b0e0e", border: "1px solid #1e2424", borderRadius: "14px" }}>
      <p style={{ fontSize: "11px", letterSpacing: "0.08em", color: "#7a9090", marginBottom: 6, textTransform: "uppercase" }}>{label}</p>
      <p style={{ fontSize: "24px", fontWeight: 700, color: "#f2f2ed" }}>{value}</p>
      {sub && <p style={{ fontSize: "12px", color: "#788080", marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

export default function HealthPage() {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const fetchHealthData = useCallback(async (): Promise<HealthData> => {
    try {
      const res = await fetch("/api/health");
      return await res.json();
    } catch {
      return { status: "error", database: "unknown", message: "Could not reach health endpoint." } as HealthData;
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchHealthData().then((json) => {
      setData(json);
      setLastChecked(new Date());
      setLoading(false);
    });
    const interval = setInterval(() => {
      fetchHealthData().then((json) => {
        setData(json);
        setLastChecked(new Date());
      });
    }, 30_000);
    return () => clearInterval(interval);
  }, [fetchHealthData]);

  const uptime = data?.uptime != null
    ? `${Math.floor(data.uptime / 3600)}h ${Math.floor((data.uptime % 3600) / 60)}m ${Math.floor(data.uptime % 60)}s`
    : "—";

  return (
    <main style={{ minHeight: "100vh", background: "#050808", color: "#f2f2ed", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px" }}>

        <header style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 700, color: "#d9ad61", margin: 0 }}>Integration Health</h1>
              <p style={{ color: "#788080", fontSize: 14, marginTop: 6 }}>
                Live status of NightOps services and database connectivity.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {lastChecked && (
                <span style={{ fontSize: 12, color: "#555f5f" }}>
                  Last checked: {lastChecked.toLocaleTimeString()}
                </span>
              )}
              <button
                onClick={fetchHealth}
                disabled={loading}
                style={{
                  padding: "8px 18px",
                  borderRadius: 8,
                  border: "1px solid #d9ad61",
                  background: "transparent",
                  color: "#d9ad61",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                  transition: "all 0.2s",
                }}
              >
                {loading ? "Checking…" : "↻ Refresh"}
              </button>
            </div>
          </div>
        </header>

        {loading && !data ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#788080" }}>
            <p style={{ fontSize: 16 }}>Checking system health…</p>
          </div>
        ) : data ? (
          <>
            {/* Overall Status Banner */}
            <div
              style={{
                padding: "20px 24px",
                borderRadius: 14,
                border: `1px solid ${data.status === "ok" ? "rgba(74,222,128,0.2)" : "rgba(248,113,113,0.2)"}`,
                background: data.status === "ok" ? "rgba(74,222,128,0.05)" : "rgba(248,113,113,0.05)",
                marginBottom: 24,
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: 16, color: "#f2f2ed" }}>
                  {data.status === "ok" ? "All Systems Operational" : "System Degraded"}
                </p>
                {data.message && <p style={{ margin: "4px 0 0", fontSize: 13, color: "#9eb0b5" }}>{data.message}</p>}
              </div>
              <div style={{ marginLeft: "auto" }}>
                <StatusBadge value={data.status} />
              </div>
            </div>

            {/* Metrics Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
              <MetricCard label="API Status" value={data.status === "ok" ? "Online" : "Degraded"} />
              <MetricCard label="Database" value={data.database === "connected" ? "Connected" : "Disconnected"} />
              <MetricCard label="DB Latency" value={data.latencyMs != null ? `${data.latencyMs}ms` : "—"} sub={data.latencyMs != null && data.latencyMs < 100 ? "Excellent" : data.latencyMs != null && data.latencyMs < 300 ? "Good" : "Slow"} />
              <MetricCard label="Uptime" value={uptime} sub="Since last deploy" />
            </div>

            {/* Service Status Table */}
            <div style={{ border: "1px solid #1e2424", borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "16px 24px", background: "#0b0e0e", borderBottom: "1px solid #1e2424" }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#f2f2ed" }}>Service Checks</h2>
              </div>
              {[
                { name: "Next.js API Server", status: data.status === "ok" ? "ok" : "error", detail: "REST + SSE endpoints" },
                { name: "Supabase (PostgreSQL)", status: data.database, detail: "Primary data store" },
                { name: "Stripe Checkout", status: "not-configured", detail: "Awaiting STRIPE_SECRET_KEY" },
                { name: "OpenRouter AI", status: "not-configured", detail: "Awaiting OPENROUTER_API_KEY" },
                { name: "WhatsApp Messaging", status: "not-configured", detail: "Awaiting WHATSAPP_ACCESS_TOKEN" },
              ].map((svc) => (
                <div
                  key={svc.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "14px 24px",
                    borderBottom: "1px solid #1a1f1f",
                    gap: 16,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 500, fontSize: 14, color: "#f2f2ed" }}>{svc.name}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#788080" }}>{svc.detail}</p>
                  </div>
                  {svc.status === "not-configured" ? (
                    <span style={{ fontSize: 12, padding: "3px 10px", borderRadius: 99, background: "rgba(251,191,36,0.1)", color: "#fbbf24", border: "1px solid rgba(251,191,36,0.25)", fontWeight: 600 }}>
                      PENDING CONFIG
                    </span>
                  ) : (
                    <StatusBadge value={svc.status} />
                  )}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
