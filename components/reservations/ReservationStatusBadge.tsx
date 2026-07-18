"use client";

interface ReservationStatusBadgeProps {
  status: string;
  size?: "sm" | "md" | "lg";
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; border: string; text: string; dot: string }> = {
  pending: {
    label: "Pending",
    bg: "rgba(234, 179, 8, 0.08)",
    border: "rgba(234, 179, 8, 0.25)",
    text: "#eab308",
    dot: "#eab308",
  },
  deposit_pending: {
    label: "Deposit Pending",
    bg: "rgba(245, 158, 11, 0.08)",
    border: "rgba(245, 158, 11, 0.25)",
    text: "#f59e0b",
    dot: "#f59e0b",
  },
  confirmed: {
    label: "Confirmed",
    bg: "rgba(34, 197, 94, 0.08)",
    border: "rgba(34, 197, 94, 0.25)",
    text: "#22c55e",
    dot: "#22c55e",
  },
  arrived: {
    label: "Arrived",
    bg: "rgba(59, 130, 246, 0.08)",
    border: "rgba(59, 130, 246, 0.25)",
    text: "#3b82f6",
    dot: "#3b82f6",
  },
  seated: {
    label: "Seated",
    bg: "rgba(168, 85, 247, 0.08)",
    border: "rgba(168, 85, 247, 0.25)",
    text: "#a855f7",
    dot: "#a855f7",
  },
  active: {
    label: "Active",
    bg: "rgba(139, 92, 246, 0.08)",
    border: "rgba(139, 92, 246, 0.25)",
    text: "#8b5cf6",
    dot: "#8b5cf6",
  },
  payment_requested: {
    label: "Payment Requested",
    bg: "rgba(249, 115, 22, 0.08)",
    border: "rgba(249, 115, 22, 0.25)",
    text: "#f97316",
    dot: "#f97316",
  },
  paid: {
    label: "Paid",
    bg: "rgba(16, 185, 129, 0.08)",
    border: "rgba(16, 185, 129, 0.25)",
    text: "#10b981",
    dot: "#10b981",
  },
  completed: {
    label: "Completed",
    bg: "rgba(107, 114, 128, 0.08)",
    border: "rgba(107, 114, 128, 0.25)",
    text: "#6b7280",
    dot: "#6b7280",
  },
  cancelled: {
    label: "Cancelled",
    bg: "rgba(239, 68, 68, 0.08)",
    border: "rgba(239, 68, 68, 0.25)",
    text: "#ef4444",
    dot: "#ef4444",
  },
  no_show: {
    label: "No Show",
    bg: "rgba(153, 27, 27, 0.08)",
    border: "rgba(153, 27, 27, 0.25)",
    text: "#991b1b",
    dot: "#991b1b",
  },
};

export function ReservationStatusBadge({ status, size = "md" }: ReservationStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Unknown",
    bg: "rgba(107, 114, 128, 0.08)",
    border: "rgba(107, 114, 128, 0.25)",
    text: "#6b7280",
    dot: "#6b7280",
  };

  const sizeStyles = {
    sm: { padding: "2px 8px", fontSize: "10px", gap: "4px" },
    md: { padding: "4px 10px", fontSize: "11px", gap: "5px" },
    lg: { padding: "6px 14px", fontSize: "12px", gap: "6px" },
  };

  const sz = sizeStyles[size];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: sz.gap,
        padding: sz.padding,
        borderRadius: "4px",
        fontSize: sz.fontSize,
        fontWeight: 600,
        letterSpacing: "0.3px",
        background: config.bg,
        border: `1px solid ${config.border}`,
        color: config.text,
        whiteSpace: "nowrap",
        textTransform: "capitalize",
      }}
    >
      <span
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          background: config.dot,
          flexShrink: 0,
        }}
      />
      {config.label}
    </span>
  );
}

export function getStatusLabel(status: string): string {
  return STATUS_CONFIG[status]?.label || status || "Unknown";
}

export function getStatusColor(status: string): string {
  return STATUS_CONFIG[status]?.text || "#6b7280";
}

export const RESERVATION_STATUSES = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "arrived", label: "Arrived" },
  { id: "seated", label: "Seated" },
  { id: "completed", label: "Completed" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
  { id: "no_show", label: "No Show" },
];

export const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  deposit_pending: ["pending", "confirmed", "cancelled"],
  confirmed: ["arrived", "seated", "cancelled", "no_show"],
  arrived: ["seated", "cancelled"],
  seated: ["paid", "completed", "payment_requested"],
  payment_requested: ["paid", "cancelled"],
  paid: ["completed"],
  completed: [],
  cancelled: [],
  no_show: [],
};