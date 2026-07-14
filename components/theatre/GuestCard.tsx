"use client";

import type { ReactNode } from "react";

export interface GuestCardProps {
  name: string;
  initials?: string;
  title?: string;
  subtitle?: string;
  profile?: string;
  status?: "regular" | "vip" | "high-value" | "blacklist";
  contact?: string;
  details?: Array<{
    icon?: string;
    label: string;
    value: string;
  }>;
  tags?: Array<string>;
  actions?: ReactNode;
  onClick?: () => void;
}

export function GuestCard({
  name,
  initials,
  title,
  subtitle,
  profile,
  status,
  contact,
  details,
  tags,
  actions,
  onClick,
}: GuestCardProps) {
  const avatarText =
    initials ||
    name
      .split(" ")
      .map((x) => x[0])
      .join("");

  const statusClass = status ? `guest-${status}` : "";

  return (
    <div
      className={`guest-card ${statusClass}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <div className="guest-card-header">
        <div className="guest-avatar">{avatarText}</div>
        <div className="guest-info">
          <h3>{name}</h3>
          {title && <p className="guest-title">{title}</p>}
          {subtitle && <p className="guest-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="guest-actions">{actions}</div>}
      </div>

      {profile && <p className="guest-profile">{profile}</p>}

      {contact && <div className="guest-contact">{contact}</div>}

      {details && details.length > 0 && (
        <div className="guest-details">
          {details.map((detail, idx) => (
            <div key={idx} className="guest-detail">
              {detail.icon && <span className="detail-icon">{detail.icon}</span>}
              <div>
                <span className="detail-label">{detail.label}</span>
                <b className="detail-value">{detail.value}</b>
              </div>
            </div>
          ))}
        </div>
      )}

      {tags && tags.length > 0 && (
        <div className="guest-tags">
          {tags.map((tag, idx) => (
            <span key={idx} className="guest-tag">
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = `
.guest-card {
  border: 1px solid var(--line);
  background: var(--panel);
  border-radius: 4px;
  padding: 16px;
  min-height: 140px;
  transition: border-color 140ms ease, background 140ms ease;
}

.guest-card:hover {
  border-color: var(--accent);
  background: var(--panel2);
}

.guest-card-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}

.guest-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #262a29;
  color: #d9c8a2;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 600;
  flex-shrink: 0;
}

.guest-info {
  flex: 1;
  min-width: 0;
}

.guest-info h3 {
  font-size: 10px;
  font-weight: 600;
  color: var(--text);
  margin: 0;
}

.guest-title {
  font-size: 8px;
  color: var(--accent);
  margin: 3px 0 0;
  font-weight: 500;
}

.guest-subtitle {
  font-size: 7px;
  color: var(--muted);
  margin: 2px 0 0;
}

.guest-actions {
  margin-left: auto;
}

.guest-profile {
  font-size: 8px;
  color: #888;
  line-height: 1.4;
  margin: 0 0 10px;
  padding: 8px;
  background: #0a0c0c;
  border-radius: 3px;
}

.guest-contact {
  font-size: 7px;
  color: var(--muted);
  letter-spacing: 0.3px;
  margin-bottom: 10px;
  padding: 6px 0;
}

.guest-details {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 10px;
}

.guest-detail {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 8px;
  background: #0a0c0c;
  border-radius: 3px;
}

.detail-icon {
  font-size: 11px;
  color: var(--accent);
  flex-shrink: 0;
}

.guest-detail > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.detail-label {
  font-size: 6px;
  color: var(--muted);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.detail-value {
  font-size: 9px;
  color: var(--text);
  font-weight: 600;
}

.guest-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.guest-tag {
  font-size: 7px;
  color: var(--accent);
  border: 1px solid var(--accent);
  padding: 3px 8px;
  border-radius: 10px;
  background: rgba(216, 170, 85, 0.08);
}

.guest-vip .guest-avatar {
  background: #6b5a20;
  color: #d9c8a2;
  box-shadow: 0 0 12px rgba(217, 173, 97, 0.3);
}

.guest-high-value .guest-info h3 {
  color: #86ce9a;
}

.guest-blacklist .guest-card {
  border-color: #7b3636;
}
`;
