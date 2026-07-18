"use client";

import { useState, useRef, useEffect } from "react";
import { STATUS_TRANSITIONS } from "./ReservationStatusBadge";

interface ActionMenuProps {
  reservation: any;
  onAction: (action: string, reservation: any) => void;
  onClose?: () => void;
}

const ACTION_GROUPS = [
  {
    label: "View & Edit",
    actions: [
      { id: "view", label: "View Reservation", icon: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" },
      { id: "edit", label: "Edit Reservation", icon: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" },
    ],
  },
  {
    label: "Status",
    actions: [
      { id: "confirm", label: "Confirm", icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z", status: "confirmed" },
      { id: "mark_arrived", label: "Mark Arrived", icon: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z", status: "arrived" },
      { id: "mark_seated", label: "Mark Seated", icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z", status: "seated" },
      { id: "mark_paid", label: "Mark Paid", icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z", status: "paid" },
    ],
  },
  {
    label: "Table",
    actions: [
      { id: "assign_table", label: "Assign Table", icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" },
    ],
  },
  {
    label: "Communication",
    actions: [
      { id: "send_confirmation", label: "Send Confirmation", icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
      { id: "resend", label: "Resend", icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15", status: "resend" },
    ],
  },
  {
    label: "Danger Zone",
    actions: [
      { id: "duplicate", label: "Duplicate", icon: "M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" },
      { id: "cancel", label: "Cancel Reservation", icon: "M6 18L18 6M6 6l12 12", danger: true },
      { id: "delete", label: "Delete Reservation", icon: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16", danger: true },
    ],
  },
];

export function ActionMenu({ reservation, onAction, onClose }: ActionMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const status = reservation?.status || "pending";
  const availableTransitions = STATUS_TRANSITIONS[status] || [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose?.();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Filter actions based on status transitions
  const isActionAvailable = (actionId: string) => {
    const statusActionMap: Record<string, string> = {
      confirm: "confirmed",
      mark_arrived: "arrived",
      mark_seated: "seated",
      mark_paid: "paid",
    };
    const targetStatus = statusActionMap[actionId];
    if (targetStatus && !availableTransitions.includes(targetStatus)) {
      // Always show but grayed out
      return false;
    }
    return true;
  };

  return (
    <div
      ref={menuRef}
      style={{
        position: "absolute",
        right: "0",
        top: "100%",
        zIndex: 50,
        minWidth: "220px",
        background: "#111414",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "8px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
        overflow: "hidden",
        padding: "4px",
      }}
    >
      {ACTION_GROUPS.map((group, gi) => (
        <div key={group.label}>
          {gi > 0 && (
            <div style={{ height: "1px", background: "rgba(255,255,255,0.05)", margin: "4px 8px" }} />
          )}
          <div style={{ padding: "4px 8px 2px", fontSize: "9px", color: "#5d6463", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {group.label}
          </div>
          {group.actions.map((action) => {
            const available = isActionAvailable(action.id);

            return (
              <button
                key={action.id}
                onClick={() => {
                  if ((action as any).danger) {
                    if (action.id === "delete") {
                      if (!window.confirm(`Delete reservation for ${reservation.guest_name || reservation.contact_phone}?`)) return;
                    }
                    if (action.id === "cancel") {
                      if (!window.confirm(`Cancel reservation for ${reservation.guest_name || reservation.contact_phone}?`)) return;
                    }
                  }
                  onAction(action.id, reservation);
                  onClose?.();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  width: "100%",
                  padding: "8px 10px",
                  border: "none",
                  background: "transparent",
                  color: (action as any).danger ? "#ef4444" : "#e0e0e0",
                  fontSize: "11px",
                  fontWeight: 500,
                  cursor: "pointer",
                  borderRadius: "4px",
                  transition: "background 0.1s",
                  opacity: available ? 1 : 0.35,
                  fontFamily: "inherit",
                  textAlign: "left",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = (action as any).danger
                    ? "rgba(239, 68, 68, 0.1)"
                    : "rgba(255,255,255,0.04)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ flexShrink: 0 }}
                >
                  <path d={action.icon} />
                </svg>
                {action.label}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}