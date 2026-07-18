"use client";

import { useState, useEffect } from "react";
import { ReservationStatusBadge, getStatusLabel } from "./ReservationStatusBadge";

interface ReservationDetailDrawerProps {
  reservation: any;
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: string, reservation: any) => void;
  onEdit: (reservation: any) => void;
}

function formatDateTime(dateString: string) {
  try {
    const d = new Date(dateString);
    return d.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "-";
  }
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

export function ReservationDetailDrawer({ reservation, isOpen, onClose, onAction, onEdit }: ReservationDetailDrawerProps) {
  if (!isOpen || !reservation) return null;

  const guestName = reservation.guest_name || reservation.contact_phone?.split(",")[0]?.trim() || "Unknown Guest";
  const phone = reservation.contact_phone || "-";
  const email = reservation.contact_email || "-";
  const guestCount = reservation.guest_count ?? "-";
  const tableName = reservation.table_name || reservation.table_code || "Unassigned";
  const promoterName = reservation.promoter_name || "Direct";
  const eventName = reservation.event_name || "-";
  const minSpend = reservation.minimum_spend;
  const depositAmount = reservation.deposit_amount;
  const notes = reservation.notes || reservation.conversation_summary || "";
  const staffNotes = reservation.staff_notes || "";
  const specialRequests = reservation.special_requests || "";
  const source = reservation.source || "-";
  const confirmationStatus = reservation.confirmation_status || "not_sent";

  const CONFIRMATION_CONFIG: Record<string, { label: string; color: string }> = {
    not_sent: { label: "Not Sent", color: "#5d6463" },
    queued: { label: "Queued", color: "#eab308" },
    sent: { label: "Sent", color: "#3b82f6" },
    delivered: { label: "Delivered", color: "#22c55e" },
    failed: { label: "Failed", color: "#ef4444" },
  };

  const confConfig = CONFIRMATION_CONFIG[confirmationStatus] || CONFIRMATION_CONFIG.not_sent;

  const infoRows = [
    { label: "Phone", value: phone },
    { label: "Email", value: email },
    { label: "Guests", value: guestCount },
    { label: "Date", value: formatDate(reservation.reservation_date) },
    { label: "Time", value: formatTime(reservation.reservation_date) },
    { label: "Table", value: tableName },
    { label: "Promoter", value: promoterName },
    { label: "Event", value: eventName },
    { label: "Source", value: source },
    { label: "Min Spend", value: minSpend ? `AED ${minSpend.toLocaleString()}` : "—" },
    { label: "Deposit", value: depositAmount ? `AED ${depositAmount.toLocaleString()}` : "—" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        width: "420px",
        maxWidth: "100vw",
        background: "#0d0f0f",
        borderLeft: "1px solid rgba(255,255,255,0.08)",
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        boxShadow: "-8px 0 30px rgba(0,0,0,0.4)",
        animation: "drawerSlideIn 0.2s ease-out",
      }}
    >
      <style>{`
        @keyframes drawerSlideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: "20px 20px 16px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexShrink: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2
            style={{
              fontSize: "16px",
              fontWeight: 700,
              color: "#e0e0e0",
              margin: "0 0 6px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {guestName}
          </h2>
          <ReservationStatusBadge status={reservation.status} size="sm" />
        </div>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "#5d6463",
            cursor: "pointer",
            fontSize: "20px",
            padding: "4px",
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          ×
        </button>
      </div>

      {/* Scrollable Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0" }}>
        {/* Guest Info & Details */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: "9px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
            Reservation Details
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {infoRows.map((row) => (
              <div key={row.label}>
                <div style={{ fontSize: "9px", color: "#5d6463", marginBottom: "2px" }}>{row.label}</div>
                <div style={{ fontSize: "12px", color: "#e0e0e0", fontWeight: 500 }}>{row.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Confirmation Status */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: "9px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
            Confirmation
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                padding: "3px 8px",
                borderRadius: "4px",
                fontSize: "10px",
                fontWeight: 600,
                background: `${confConfig.color}15`,
                border: `1px solid ${confConfig.color}30`,
                color: confConfig.color,
              }}
            >
              {confConfig.label}
            </span>
            {confirmationStatus === "failed" && (
              <button
                onClick={() => onAction("resend", reservation)}
                style={{
                  padding: "4px 10px",
                  fontSize: "10px",
                  background: "rgba(59, 130, 246, 0.1)",
                  border: "1px solid rgba(59, 130, 246, 0.25)",
                  borderRadius: "4px",
                  color: "#3b82f6",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontFamily: "inherit",
                }}
              >
                Resend
              </button>
            )}
          </div>
        </div>

        {/* Notes */}
        {(notes || staffNotes || specialRequests) && (
          <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: "9px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
              Notes
            </div>
            {notes && (
              <div style={{ marginBottom: "8px" }}>
                <div style={{ fontSize: "9px", color: "#5d6463", marginBottom: "3px" }}>GUEST NOTES</div>
                <div style={{ fontSize: "11px", color: "#a0b0b0", lineHeight: 1.5 }}>{notes}</div>
              </div>
            )}
            {specialRequests && (
              <div style={{ marginBottom: "8px" }}>
                <div style={{ fontSize: "9px", color: "#5d6463", marginBottom: "3px" }}>SPECIAL REQUESTS</div>
                <div style={{ fontSize: "11px", color: "#a0b0b0", lineHeight: 1.5 }}>{specialRequests}</div>
              </div>
            )}
            {staffNotes && (
              <div>
                <div style={{ fontSize: "9px", color: "#5d6463", marginBottom: "3px" }}>STAFF NOTES</div>
                <div style={{ fontSize: "11px", color: "#a0b0b0", lineHeight: 1.5 }}>{staffNotes}</div>
              </div>
            )}
          </div>
        )}

        {/* Status Timeline */}
        {reservation.status_changed_at && (
          <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: "9px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
              Status Timeline
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#d8aa55", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: "11px", color: "#e0e0e0" }}>{getStatusLabel(reservation.status)}</div>
                  <div style={{ fontSize: "9px", color: "#5d6463" }}>
                    {formatDateTime(reservation.status_changed_at)}
                    {reservation.status_changed_by && ` by ${reservation.status_changed_by}`}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#5d6463", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: "11px", color: "#a0b0b0" }}>Created</div>
                  <div style={{ fontSize: "9px", color: "#5d6463" }}>{formatDateTime(reservation.created_at)}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions Footer */}
      <div
        style={{
          padding: "12px 20px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          flexShrink: 0,
          background: "#0d0f0f",
        }}
      >
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            onClick={() => onEdit(reservation)}
            style={{
              flex: 1,
              padding: "8px 12px",
              background: "rgba(216, 170, 85, 0.12)",
              border: "1px solid rgba(216, 170, 85, 0.3)",
              borderRadius: "6px",
              color: "#d8aa55",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Edit
          </button>
          <button
            onClick={() => onAction("assign_table", reservation)}
            style={{
              flex: 1,
              padding: "8px 12px",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "6px",
              color: "#e0e0e0",
              fontSize: "11px",
              fontWeight: 500,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Assign Table
          </button>
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {["confirmed", "arrived", "seated", "paid"].map((targetStatus) => {
            const statusLabels: Record<string, string> = {
              confirmed: "Confirm",
              arrived: "Arrived",
              seated: "Seated",
              paid: "Paid",
            };
            const statusColors: Record<string, string> = {
              confirmed: "#22c55e",
              arrived: "#3b82f6",
              seated: "#a855f7",
              paid: "#10b981",
            };
            return (
              <button
                key={targetStatus}
                onClick={() => onAction(`mark_${targetStatus}`, reservation)}
                style={{
                  flex: 1,
                  padding: "8px 8px",
                  background: `${statusColors[targetStatus]}10`,
                  border: `1px solid ${statusColors[targetStatus]}25`,
                  borderRadius: "6px",
                  color: statusColors[targetStatus],
                  fontSize: "9px",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  textTransform: "uppercase",
                  letterSpacing: "0.3px",
                }}
              >
                {statusLabels[targetStatus]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}