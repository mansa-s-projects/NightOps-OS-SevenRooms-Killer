"use client";

interface CommandHeaderProps {
  title: string;
  subtitle: string;
  query: string;
  onQueryChange: (query: string) => void;
  onAlertsClick: () => void;
  onQuickActionClick: () => void;
}

export function CommandHeader({
  title,
  subtitle,
  query,
  onQueryChange,
  onAlertsClick,
  onQuickActionClick,
}: CommandHeaderProps) {
  return (
    <header>
      <div>
        <span className="eyebrow">{subtitle}</span>
        <h1>{title}</h1>
      </div>
      <div className="header-actions">
        <label className="search">
          ⌕
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search guests, staff, bookings..."
          />
        </label>
        <button className="icon-btn" onClick={onAlertsClick}>
          ♢<b>12</b>
        </button>
        <button className="primary" onClick={onQuickActionClick}>
          ＋ Quick action
        </button>
      </div>
    </header>
  );
}
