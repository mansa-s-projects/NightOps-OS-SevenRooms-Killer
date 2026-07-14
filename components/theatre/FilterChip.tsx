"use client";

export interface FilterChipProps {
  label: string;
  active?: boolean;
  icon?: string;
  count?: number;
  onRemove?: () => void;
  onClick?: () => void;
  variant?: "default" | "accent" | "success" | "alert";
}

export function FilterChip({
  label,
  active = false,
  icon,
  count,
  onRemove,
  onClick,
  variant = "default",
}: FilterChipProps) {
  return (
    <button
      className={`filter-chip ${variant} ${active ? "active" : ""}`}
      onClick={onClick}
      type="button"
    >
      {icon && <i className="chip-icon">{icon}</i>}
      {label}
      {count !== undefined && <span className="chip-count">{count}</span>}
      {onRemove && (
        <button
          className="chip-close"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          type="button"
          aria-label={`Remove ${label}`}
        >
          ✕
        </button>
      )}
    </button>
  );
}

const styles = `
.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #0a0c0c;
  border: 1px solid #292d2d;
  border-radius: 14px;
  color: #888;
  font-size: 8px;
  cursor: pointer;
  transition: all 140ms ease;
  white-space: nowrap;
  position: relative;
}

.filter-chip:hover {
  border-color: #3d4442;
  background: #121515;
  color: #aaa;
}

.chip-icon {
  font-size: 7px;
  font-style: normal;
}

.chip-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #1a1d1c;
  font-size: 6px;
  font-weight: 600;
  color: #aaa;
}

.chip-close {
  border: 0;
  background: transparent;
  color: #666;
  padding: 0;
  margin-left: 2px;
  cursor: pointer;
  font-size: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 14px;
  transition: color 140ms ease;
}

.chip-close:hover {
  color: #aaa;
}

.filter-chip.active {
  background: linear-gradient(
    90deg,
    rgba(216, 170, 85, 0.15),
    transparent
  );
  border-color: #5b4a28;
  color: #d8aa55;
}

.filter-chip.active .chip-count {
  background: rgba(216, 170, 85, 0.2);
  color: #d8aa55;
}

.filter-chip.accent {
  color: #d8aa55;
  border-color: #5b4a28;
}

.filter-chip.accent:hover {
  background: rgba(216, 170, 85, 0.08);
}

.filter-chip.accent.active {
  background: rgba(216, 170, 85, 0.15);
  border-color: #6b5a30;
}

.filter-chip.success {
  color: #7ac8a3;
  border-color: #3a5a47;
}

.filter-chip.success:hover {
  background: rgba(122, 200, 163, 0.08);
}

.filter-chip.success.active {
  background: rgba(122, 200, 163, 0.15);
  border-color: #4a6a57;
}

.filter-chip.alert {
  color: #eb5b5b;
  border-color: #5a3030;
}

.filter-chip.alert:hover {
  background: rgba(235, 91, 91, 0.08);
}

.filter-chip.alert.active {
  background: rgba(235, 91, 91, 0.15);
  border-color: #6a4040;
}
`;
