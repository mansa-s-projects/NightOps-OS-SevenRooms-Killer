"use client";

import type { ReactNode } from "react";

export interface ReservationRowProps {
  time: string;
  guest: string;
  guestInitials?: string;
  venue: {
    short: string;
    accent: string;
  };
  table: string;
  pax: number;
  value: number;
  host: string;
  status: "Arriving" | "Confirmed" | "Deposit paid" | "Pending";
  onClick?: () => void;
  actions?: ReactNode;
}

export function ReservationRow({
  time,
  guest,
  guestInitials,
  venue,
  table,
  pax,
  value,
  host,
  status,
  onClick,
  actions,
}: ReservationRowProps) {
  const initials =
    guestInitials ||
    guest
      .split(" ")
      .map((x) => x[0])
      .join("");

  const statusClass = status.toLowerCase().replace(" ", "-");

  return (
    <button
      className="reservation-row"
      onClick={onClick}
      style={
        {
          "--venue-accent": venue.accent,
        } as React.CSSProperties
      }
    >
      <span className="res-time">{time}</span>
      <span className="res-guest">
        <i className="mini-avatar">{initials}</i>
        <b>{guest}</b>
      </span>
      <span className="res-pax">{pax} pax</span>
      <span className="res-venue">
        {venue.short} · {table}
      </span>
      <span className="res-host">{host}</span>
      <span className="res-value">AED {value.toLocaleString()}</span>
      <span className={`res-status status ${statusClass}`}>{status}</span>
      {actions && <div className="res-actions">{actions}</div>}
    </button>
  );
}

const styles = `
.reservation-row {
  width: 100%;
  display: grid;
  grid-template-columns: 60px 1.4fr 60px 1.2fr 0.9fr 1fr 0.9fr;
  align-items: center;
  gap: 10px;
  padding: 11px 16px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  font-size: 9px;
  transition: background 140ms ease;
}

.reservation-row:hover {
  background: #121515;
}

.res-time {
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 0.3px;
}

.res-guest {
  display: flex;
  align-items: center;
  gap: 7px;
}

.res-guest b {
  font-size: 9px;
  color: var(--text);
  font-weight: 600;
}

.mini-avatar {
  width: 23px;
  height: 23px;
  border-radius: 50%;
  background: #262a29;
  color: #d9c8a2;
  display: grid;
  place-items: center;
  font-size: 7px;
  font-style: normal;
  flex-shrink: 0;
}

.res-pax {
  color: var(--muted);
  font-size: 8px;
}

.res-venue {
  color: var(--text);
  font-size: 9px;
}

.res-host {
  color: var(--muted);
  font-size: 8px;
}

.res-value {
  font-weight: 600;
  font-size: 10px;
  color: var(--text);
}

.res-status {
  font-size: 7px;
  padding: 4px 6px;
  border: 1px solid #3b4140;
  color: #aaa;
  border-radius: 3px;
  font-weight: 500;
}

.res-status.arriving {
  color: #e8b864;
  border-color: #55472d;
  background: rgba(232, 184, 100, 0.05);
}

.res-status.confirmed,
.res-status.deposit-paid {
  color: #62ca91;
  border-color: #28583d;
  background: rgba(98, 202, 145, 0.05);
}

.res-status.pending {
  color: #aaa;
  border-color: #3b4140;
}

.res-actions {
  margin-left: auto;
}
`;
