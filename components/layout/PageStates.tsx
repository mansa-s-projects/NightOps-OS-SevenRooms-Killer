"use client";

import { getVenueBrand } from "@/lib/venue-branding";

interface PageSkeletonProps {
  venue?: string;
  lines?: number;
}

export function PageSkeleton({ venue = "ora", lines = 6 }: PageSkeletonProps) {
  const brand = getVenueBrand(venue);
  return (
    <div className="page-skeleton" style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="sk-bone" style={{ width: "200px", height: "20px", background: "rgba(255,255,255,0.04)", borderRadius: "4px" }} />
      <div className="sk-bone" style={{ width: "140px", height: "14px", background: "rgba(255,255,255,0.03)", borderRadius: "4px" }} />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="sk-bone"
          style={{
            width: `${70 + Math.random() * 30}%`,
            height: "32px",
            background: "rgba(255,255,255,0.03)",
            borderRadius: "4px",
            animation: "shimmer 1.5s ease-in-out infinite",
          }}
        />
      ))}
      <style jsx>{`
        @keyframes shimmer {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}

export function PageError({
  message = "Something went wrong.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="page-error" style={{ padding: "60px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <p style={{ color: "#ef4444", fontSize: "13px", fontWeight: 500, margin: 0 }}>{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            padding: "8px 20px",
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "6px",
            color: "#ef4444",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PageEmpty({
  message = "No data found.",
  action,
  actionLabel,
}: {
  message?: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="page-empty" style={{ padding: "60px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5d6463" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <polyline points="13 2 13 9 20 9" />
      </svg>
      <p style={{ color: "#5d6463", fontSize: "13px", fontWeight: 400, margin: 0 }}>{message}</p>
      {action && actionLabel && (
        <button
          onClick={action}
          style={{
            padding: "8px 20px",
            background: "rgba(212, 169, 77, 0.1)",
            border: "1px solid rgba(212, 169, 77, 0.3)",
            borderRadius: "6px",
            color: "#d4a94d",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function IntegrationRequired({
  integration,
  description,
}: {
  integration: string;
  description?: string;
}) {
  return (
    <div className="page-integration" style={{ padding: "60px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d4a94d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </svg>
      <p style={{ color: "#d4a94d", fontSize: "14px", fontWeight: 600, margin: 0 }}>{integration} integration required</p>
      {description && <p style={{ color: "#5d6463", fontSize: "12px", margin: 0, maxWidth: "400px" }}>{description}</p>}
      <button
        disabled
        style={{
          padding: "8px 20px",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "6px",
          color: "#5d6463",
          fontSize: "12px",
          fontWeight: 600,
          cursor: "not-allowed",
          opacity: 0.6,
        }}
      >
        Setup required
      </button>
    </div>
  );
}