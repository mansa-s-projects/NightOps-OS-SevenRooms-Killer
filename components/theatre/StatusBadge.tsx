"use client";

export type StatusType =
  | "active"
  | "pending"
  | "confirmed"
  | "arriving"
  | "completed"
  | "cancelled"
  | "error"
  | "warning"
  | "info";

export interface StatusBadgeProps {
  status: StatusType;
  label: string;
  size?: "sm" | "md" | "lg";
  icon?: string;
}

export function StatusBadge({
  status,
  label,
  size = "md",
  icon,
}: StatusBadgeProps) {
  const sizeClass = `status-${size}`;

  return (
    <span className={`status-badge ${status} ${sizeClass}`}>
      {icon && <i className="status-icon">{icon}</i>}
      {label}
    </span>
  );
}

const styles = `
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: 7px;
  font-weight: 500;
  border: 1px solid currentColor;
  white-space: nowrap;
}

.status-icon {
  font-size: 6px;
  font-style: normal;
}

.status-badge.sm {
  padding: 2px 6px;
  font-size: 6px;
}

.status-badge.md {
  padding: 4px 8px;
  font-size: 7px;
}

.status-badge.lg {
  padding: 6px 12px;
  font-size: 8px;
}

.status-badge.active {
  color: #62ca91;
  border-color: #28583d;
  background: rgba(98, 202, 145, 0.08);
}

.status-badge.pending {
  color: #aaa;
  border-color: #3b4140;
  background: transparent;
}

.status-badge.confirmed {
  color: #62ca91;
  border-color: #28583d;
  background: rgba(98, 202, 145, 0.08);
}

.status-badge.arriving {
  color: #e8b864;
  border-color: #55472d;
  background: rgba(232, 184, 100, 0.05);
}

.status-badge.completed {
  color: #75c896;
  border-color: #2c5a3d;
  background: rgba(117, 200, 150, 0.08);
}

.status-badge.cancelled {
  color: #f17b7b;
  border-color: #5a3030;
  background: rgba(241, 123, 123, 0.08);
}

.status-badge.error {
  color: #eb5b5b;
  border-color: #7b3636;
  background: rgba(235, 91, 91, 0.08);
}

.status-badge.warning {
  color: #e4a94d;
  border-color: #6a5a2a;
  background: rgba(228, 169, 77, 0.08);
}

.status-badge.info {
  color: #77ade8;
  border-color: #3d5a7a;
  background: rgba(119, 173, 232, 0.08);
}
`;
