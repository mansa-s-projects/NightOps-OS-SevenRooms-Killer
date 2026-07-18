"use client";

interface SummaryCardsProps {
  stats: {
    total: number;
    pending: number;
    confirmed: number;
    seated: number;
    cancelled: number;
    noShow: number;
    paid: number;
    expectedGuests: number;
    estimatedRevenue: number;
  } | null;
  loading: boolean;
}

const CARD_CONFIG = [
  {
    key: "total",
    label: "Total Reservations",
    format: (v: number) => v.toLocaleString(),
    color: "#d8aa55",
    icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z",
  },
  {
    key: "pending",
    label: "Pending",
    format: (v: number) => v.toLocaleString(),
    color: "#eab308",
    icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    format: (v: number) => v.toLocaleString(),
    color: "#22c55e",
    icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    key: "expectedGuests",
    label: "Expected Guests",
    format: (v: number) => v.toLocaleString(),
    color: "#3b82f6",
    icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  },
  {
    key: "seated",
    label: "Seated",
    format: (v: number) => v.toLocaleString(),
    color: "#a855f7",
    icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z",
  },
  {
    key: "paid",
    label: "Paid",
    format: (v: number) => v.toLocaleString(),
    color: "#10b981",
    icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    format: (v: number) => v.toLocaleString(),
    color: "#ef4444",
    icon: "M6 18L18 6M6 6l12 12",
  },
  {
    key: "estimatedRevenue",
    label: "Est. Revenue",
    format: (v: number) => `AED ${v.toLocaleString()}`,
    color: "#d8aa55",
    icon: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z",
  },
];

function SkeletonCard() {
  return (
    <div
      style={{
        background: "#111414",
        border: "1px solid rgba(255,255,255,0.05)",
        borderRadius: "8px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        minHeight: "90px",
      }}
    >
      <div
        style={{
          width: "60%",
          height: "10px",
          background: "rgba(255,255,255,0.04)",
          borderRadius: "4px",
          animation: "shimmer 1.5s ease-in-out infinite",
        }}
      />
      <div
        style={{
          width: "40%",
          height: "24px",
          background: "rgba(255,255,255,0.04)",
          borderRadius: "4px",
          animation: "shimmer 1.5s ease-in-out infinite 0.2s",
        }}
      />
    </div>
  );
}

export function SummaryCards({ stats, loading }: SummaryCardsProps) {
  if (loading) {
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: "12px",
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!stats) {
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: "12px",
        }}
      >
        {CARD_CONFIG.map((cfg) => (
          <div
            key={cfg.key}
            style={{
              background: "#111414",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: "8px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              minHeight: "90px",
            }}
          >
            <span style={{ fontSize: "10px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {cfg.label}
            </span>
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#5d6463" }}>—</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
        gap: "12px",
      }}
    >
      {CARD_CONFIG.map((cfg) => {
        const value = (stats as any)[cfg.key];
        return (
          <div
            key={cfg.key}
            style={{
              background: "#111414",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: "8px",
              padding: "16px 16px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              transition: "border-color 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = `${cfg.color}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)";
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke={cfg.color}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={cfg.icon} />
              </svg>
              <span
                style={{
                  fontSize: "10px",
                  color: "#5d6463",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                {cfg.label}
              </span>
            </div>
            <span
              style={{
                fontSize: "22px",
                fontWeight: 700,
                color: "#e0e0e0",
                lineHeight: 1.1,
              }}
            >
              {cfg.format(value)}
            </span>
            <div
              style={{
                width: "24px",
                height: "2px",
                background: cfg.color,
                borderRadius: "1px",
                opacity: 0.5,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}