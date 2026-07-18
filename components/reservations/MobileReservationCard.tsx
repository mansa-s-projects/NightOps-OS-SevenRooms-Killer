"use client";

import { useState } from "react";
import { ReservationStatusBadge } from "./ReservationStatusBadge";
import { ActionMenu } from "./ActionMenu";

interface MobileReservationCardProps {
  reservation: any;
  onAction: (action: string, reservation: any) => void;
  onView: (reservation: any) => void;
}

function formatDate(dateString: string) {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "-";
  }
}

function formatTime(dateString: string) {
  try {
    const d = new Date(dateString);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  } catch {
    return "-";
  }
}

export function MobileReservationCard({ reservation, onAction, onView }: MobileReservationCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const guestName = reservation.guest_name || reservation.contact_phone?.split(",")[0]?.trim() || "Unknown Guest";
  const phone = reservation.contact_phone || "-";
  const guestCount = reservation.guest_count ?? "-";
  const tableName = reservation.table_name || reservation.table_code || "Unassigned";
  const depositAmount = reservation.deposit_amount;

  return (
    <div
      style={{
        background: "#111414",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: "8px",
        padding: "14px",
        cursor: "pointer",
        transition: "border-color 0.12s",
      }}
      onClick={() => onView(reservation)}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "rgba(216, 170, 85, 0.2)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: "13px", fontWeight: 600, color: "#e0e0e0", marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {guestName}
          </div>
          <div style={{ fontSize: "10px", color: "#5d6463" }}>{phone}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
          <ReservationStatusBadge status={reservation.status} size="sm" />
          <div style={{ position: "relative" }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
              style={{
                background: "none",
                border: "none",
                color: "#5d6463",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "4px",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            {menuOpen && (
              <ActionMenu
                reservation={reservation}
                onAction={onAction}
                onClose={() => setMenuOpen(false)}
              />
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
        <div>
          <span style={{ fontSize: "9px", color: "#5d6463", display: "block", marginBottom: "1px" }}>DATE & TIME</span>
          <span style={{ fontSize: "11px", color: "#a0b0b0" }}>{formatDate(reservation.reservation_date)} {formatTime(reservation.reservation_date)}</span>
        </div>
        <div>
          <span style={{ fontSize: "9px", color: "#5d6463", display: "block", marginBottom: "1px" }}>GUESTS</span>
          <span style={{ fontSize: "11px", color: "#a0b0b0", fontWeight: 600 }}>{guestCount}</span>
        </div>
        <div>
          <span style={{ fontSize: "9px", color: "#5d6463", display: "block", marginBottom: "1px" }}>TABLE</span>
          <span style={{ fontSize: "11px", color: "#a0b0b0" }}>{tableName}</span>
        </div>
        <div>
          <span style={{ fontSize: "9px", color: "#5d6463", display: "block", marginBottom: "1px" }}>DEPOSIT</span>
          <span style={{ fontSize: "11px", color: depositAmount ? "#22c55e" : "#5d6463" }}>
            {depositAmount ? `AED ${depositAmount.toLocaleString()}` : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}