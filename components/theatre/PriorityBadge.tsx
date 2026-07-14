"use client";

export type PriorityLevel = "critical" | "high" | "medium" | "low";

export interface PriorityBadgeProps {
  priority: PriorityLevel;
  label?: string;
  size?: "sm" | "md" | "lg";
  icon?: string;
}

export function PriorityBadge({
  priority,
  label,
  size = "md",
  icon,
}: PriorityBadgeProps) {
  const sizeClass = `priority-${size}`;
  const displayLabel =
    label ||
    priority.charAt(0).toUpperCase() + priority.slice(1);

  return (
    <span className={`priority-badge priority-${priority} ${sizeClass}`}>
      {icon && <i className="priority-icon">{icon}</i>}
      {displayLabel}
    </span>
  );
}

const styles = `
.priority-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.3px;
  border: 1px solid currentColor;
  white-space: nowrap;
  text-transform: uppercase;
}

.priority-icon {
  font-size: 6px;
  font-style: normal;
}

.priority-badge.sm {
  padding: 2px 6px;
  font-size: 6px;
}

.priority-badge.md {
  padding: 4px 8px;
  font-size: 7px;
}

.priority-badge.lg {
  padding: 6px 12px;
  font-size: 8px;
}

.priority-badge.priority-critical {
  color: #fb6f67;
  border-color: #7b3636;
  background: rgba(251, 111, 103, 0.1);
  box-shadow: 0 0 8px rgba(251, 111, 103, 0.2);
}

.priority-badge.priority-high {
  color: #eb5b5b;
  border-color: #5a3030;
  background: rgba(235, 91, 91, 0.08);
}

.priority-badge.priority-medium {
  color: #e4a94d;
  border-color: #6a5a2a;
  background: rgba(228, 169, 77, 0.08);
}

.priority-badge.priority-low {
  color: #77ade8;
  border-color: #3d5a7a;
  background: rgba(119, 173, 232, 0.08);
}
`;
