"use client";

import type { ReactNode } from "react";

export interface StaffMemberProps {
  name: string;
  initials?: string;
  role: string;
  venue: string;
  section: string;
  status: "online" | "break" | "alert" | "late" | "offline";
  avatar?: string;
  performance?: {
    label: string;
    value: string | number;
  }[];
  actions?: ReactNode;
  onClick?: () => void;
}

export function StaffMember({
  name,
  initials,
  role,
  venue,
  section,
  status,
  avatar,
  performance,
  actions,
  onClick,
}: StaffMemberProps) {
  const memberInitials =
    initials ||
    name
      .split(" ")
      .map((x) => x[0])
      .join("");

  const statusClass = `staff-${status}`;
  const isAlert = status === "alert" || status === "late";

  return (
    <button
      className={`staff-member ${statusClass}`}
      onClick={onClick}
      style={{
        "--presence-color":
          status === "online"
            ? "#57c98a"
            : status === "alert"
              ? "#eb5b5b"
              : status === "break"
                ? "#e4a94d"
                : "#788080",
      } as React.CSSProperties}
    >
      <div className="staff-avatar-wrapper">
        <div className="staff-avatar">{memberInitials}</div>
        <div className={`staff-presence ${status}`} />
        {isAlert && <div className="staff-alert-badge">!</div>}
      </div>

      <div className="staff-info">
        <div>
          <b className="staff-name">{name}</b>
          <p className="staff-role">{role}</p>
        </div>
        <div className="staff-location">
          <small className="staff-venue">{venue}</small>
          <small className="staff-section">{section}</small>
        </div>
      </div>

      {performance && performance.length > 0 && (
        <div className="staff-performance">
          {performance.map((perf, idx) => (
            <div key={idx} className="perf-item">
              <span className="perf-label">{perf.label}</span>
              <strong className="perf-value">{perf.value}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="staff-status-label">{status}</div>

      {actions && <div className="staff-actions">{actions}</div>}
    </button>
  );
}

const styles = `
.staff-member {
  width: 100%;
  display: grid;
  grid-template-columns: 50px 1fr auto auto;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 140ms ease;
}

.staff-member:hover {
  background: #121515;
}

.staff-avatar-wrapper {
  position: relative;
  flex-shrink: 0;
}

.staff-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #262a29;
  color: #d9c8a2;
  display: grid;
  place-items: center;
  font-size: 9px;
  font-weight: 600;
}

.staff-presence {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--presence-color);
  border: 2px solid var(--panel);
  box-shadow: 0 0 5px var(--presence-color);
}

.staff-presence.offline {
  background: #788080;
  box-shadow: none;
}

.staff-alert-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #eb5b5b;
  color: white;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
  box-shadow: 0 0 8px rgba(235, 91, 91, 0.5);
}

.staff-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.staff-info > div:first-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.staff-name {
  font-size: 9px;
  color: var(--text);
  font-weight: 600;
  margin: 0;
}

.staff-role {
  font-size: 7px;
  color: var(--muted);
  margin: 0;
}

.staff-location {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.staff-venue,
.staff-section {
  font-size: 7px;
  color: #666;
  display: block;
}

.staff-performance {
  display: flex;
  gap: 16px;
  margin: 0 12px;
}

.perf-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  min-width: 50px;
}

.perf-label {
  font-size: 6px;
  color: var(--muted);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.perf-value {
  font-size: 10px;
  color: var(--text);
  font-weight: 600;
}

.staff-status-label {
  font-size: 7px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  min-width: 50px;
  text-align: center;
}

.staff-actions {
  margin-left: 8px;
}

.staff-online .staff-presence {
  background: #57c98a;
  box-shadow: 0 0 5px #57c98a;
}

.staff-break .staff-presence {
  background: #e4a94d;
  box-shadow: 0 0 5px #e4a94d;
}

.staff-alert .staff-presence {
  background: #eb5b5b;
  box-shadow: 0 0 5px #eb5b5b;
}

.staff-late .staff-presence {
  background: #eb5b5b;
  box-shadow: 0 0 5px #eb5b5b;
}
`;
