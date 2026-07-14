"use client";

import type { ReactNode } from "react";

export interface EventCardProps {
  title: string;
  subtitle?: string;
  venue?: {
    name: string;
    short: string;
    accent: string;
  };
  time?: string;
  date?: string;
  details?: Array<{
    label: string;
    value: string | number;
  }>;
  actions?: ReactNode;
  accent?: string;
}

export function EventCard({
  title,
  subtitle,
  venue,
  time,
  date,
  details,
  actions,
  accent,
}: EventCardProps) {
  return (
    <article className="event-card" style={{ "--accent": accent } as React.CSSProperties}>
      <div className="event-card-head">
        <div className="event-card-title">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions && <div className="event-card-actions">{actions}</div>}
      </div>

      {venue && (
        <div className="event-card-venue">
          <div
            className="event-venue-icon"
            style={{ background: venue.accent }}
          >
            {venue.short}
          </div>
          <div>
            <b>{venue.name}</b>
            {time && <small>{time}</small>}
          </div>
        </div>
      )}

      {date && <div className="event-card-date">{date}</div>}

      {details && details.length > 0 && (
        <div className="event-card-details">
          {details.map((detail, idx) => (
            <div key={idx} className="event-detail-item">
              <span>{detail.label}</span>
              <strong>{detail.value}</strong>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

const styles = `
.event-card {
  border: 1px solid var(--line);
  background: var(--panel);
  border-radius: 4px;
  overflow: hidden;
  min-height: 120px;
  display: flex;
  flex-direction: column;
}

.event-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
  gap: 12px;
}

.event-card-title h3 {
  font-size: 11px;
  margin: 0;
  font-weight: 600;
  color: var(--text);
}

.event-card-title p {
  font-size: 8px;
  color: var(--muted);
  margin: 5px 0 0;
}

.event-card-actions {
  margin-left: auto;
}

.event-card-venue {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--line);
}

.event-venue-icon {
  width: 30px;
  height: 30px;
  border-radius: 4px;
  color: #090909;
  display: grid;
  place-items: center;
  font: bold 12px Georgia;
  flex-shrink: 0;
}

.event-card-venue b {
  font-size: 10px;
  display: block;
}

.event-card-venue small {
  font-size: 7px;
  color: var(--muted);
  display: block;
  margin-top: 3px;
}

.event-card-date {
  padding: 8px 18px;
  font-size: 7px;
  color: var(--muted);
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--line);
}

.event-card-details {
  padding: 12px 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 12px 16px;
}

.event-detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.event-detail-item span {
  font-size: 7px;
  color: var(--muted);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.event-detail-item strong {
  font-size: 11px;
  color: var(--text);
  font-weight: 600;
}
`;
