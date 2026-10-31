"use client";

import { useSidebar } from "@/lib/hooks/useSidebar";

interface CommandHeaderProps {
  title: string;
  subtitle: string;
  query?: string;
  onQueryChange?: (q: string) => void;
  onAlertsClick?: () => void;
  onQuickActionClick?: () => void;
  actions?: React.ReactNode;
}

export function CommandHeader({
  title,
  subtitle,
  query = "",
  onQueryChange,
  onAlertsClick,
  onQuickActionClick,
  actions,
}: CommandHeaderProps) {
  const { venueSlug, openMobile } = useSidebar();

  return (
    <header className="ch">
      <button className="ch-mobile-toggle" onClick={openMobile} aria-label="Open menu">
        <span />
        <span />
        <span />
      </button>
      <div className="ch-left">
        <span className="ch-eyebrow">{subtitle}</span>
        <h1 className="ch-title">{title}</h1>
      </div>
      <div className="ch-right">
        {onQueryChange && (
          <label className="ch-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search..."
            />
          </label>
        )}
        {onAlertsClick && (
          <button className="ch-icon-btn" onClick={onAlertsClick} aria-label="Notifications">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </button>
        )}
        {onQuickActionClick && (
          <button className="ch-primary" onClick={onQuickActionClick}>
            ＋ Quick action
          </button>
        )}
        {actions}
      </div>

      <style jsx>{`
        .ch {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
          min-height: 64px;
          gap: 16px;
        }
        .ch-mobile-toggle {
          display: none;
        }
        .ch-left {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .ch-eyebrow {
          font-size: 9px;
          letter-spacing: 1px;
          color: #5d6463;
          text-transform: uppercase;
          font-weight: 600;
        }
        .ch-title {
          font-size: 18px;
          font-weight: 700;
          color: #e0e0e0;
          margin: 0;
          letter-spacing: 0.2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .ch-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .ch-search {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          color: #788080;
          min-width: 200px;
          transition: border-color 0.2s;
        }
        .ch-search:focus-within {
          border-color: rgba(212, 169, 77, 0.4);
          color: #a0b0b0;
        }
        .ch-search input {
          background: transparent;
          border: none;
          outline: none;
          color: #e0e0e0;
          font-size: 12px;
          width: 100%;
        }
        .ch-search input::placeholder { color: #5d6463; }
        .ch-icon-btn {
          background: transparent;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          padding: 7px;
          color: #788080;
          cursor: pointer;
          display: flex;
          align-items: center;
          transition: all 0.15s;
        }
        .ch-icon-btn:hover {
          color: #a0b0b0;
          border-color: rgba(255,255,255,0.15);
        }
        .ch-primary {
          padding: 7px 14px;
          background: rgba(212, 169, 77, 0.12);
          border: 1px solid rgba(212, 169, 77, 0.3);
          border-radius: 6px;
          color: #d4a94d;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .ch-primary:hover {
          background: rgba(212, 169, 77, 0.2);
        }

        @media (max-width: 768px) {
          .ch { padding: 12px 16px; flex-wrap: wrap; }
          .ch-mobile-toggle {
            display: flex;
            flex-direction: column;
            gap: 4px;
            background: rgba(255,255,255,0.04);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 6px;
            padding: 10px;
            cursor: pointer;
            width: 40px;
            height: 40px;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            margin-right: 4px;
          }
          .ch-mobile-toggle span {
            display: block;
            width: 18px;
            height: 2px;
            background: var(--text2, #788080);
            border-radius: 1px;
          }
          .ch-title { font-size: 16px; }
          .ch-search { min-width: 140px; }
          .ch-primary { display: none; }
        }
      `}</style>
    </header>
  );
}