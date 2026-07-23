"use client";

import type { ReactNode } from "react";

export interface TableColumn {
  key: string;
  label: string;
  width?: string;
  align?: "left" | "center" | "right";
}

export interface TableRow {
  id: string;
  [key: string]: any;
}

export interface TableProps {
  columns: TableColumn[];
  rows: TableRow[];
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  onRowClick?: (row: TableRow) => void;
  renderCell?: (row: TableRow, column: TableColumn) => ReactNode;
  compact?: boolean;
  striped?: boolean;
}

export function Table({
  columns,
  rows,
  title,
  subtitle,
  actions,
  onRowClick,
  renderCell,
  compact = false,
  striped = false,
}: TableProps) {
  const gridCols = columns.map((col) => col.width || "1fr").join(" ");

  return (
    <div className={`table-wrapper ${compact ? "compact" : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      {(title || subtitle || actions) && (
        <div className="table-header">
          <div className="table-header-title">
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="table-header-actions">{actions}</div>}
        </div>
      )}

      <div className="table-container">
        <div
          className="table-head"
          style={{ gridTemplateColumns: gridCols } as React.CSSProperties}
        >
          {columns.map((col) => (
            <div
              key={col.key}
              className="table-header-cell"
              style={{ textAlign: col.align || "left" } as React.CSSProperties}
            >
              {col.label}
            </div>
          ))}
        </div>

        <div className="table-body">
          {rows.length === 0 ? (
            <div className="table-empty">
              <small>No records found</small>
            </div>
          ) : (
            rows.map((row, rowIdx) => {
              const clickable = !!onRowClick;
              return (
                <div
                  key={row.id}
                  role={clickable ? "button" : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  className={`table-row ${striped && rowIdx % 2 ? "striped" : ""}`}
                  style={{ gridTemplateColumns: gridCols } as React.CSSProperties}
                  onClick={clickable ? () => onRowClick?.(row) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick?.(row);
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((col) => (
                    <div
                      key={`${row.id}-${col.key}`}
                      className="table-cell"
                      data-label={col.label}
                      style={{ textAlign: col.align || "left" } as React.CSSProperties}
                    >
                      {renderCell
                        ? renderCell(row, col)
                        : row[col.key] ?? "—"}
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const styles = `
.table-wrapper {
  border: 1px solid var(--line);
  background: var(--panel);
  border-radius: 4px;
  overflow: hidden;
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
  gap: 12px;
}

.table-header-title h3 {
  font-size: 11px;
  margin: 0;
  color: var(--text);
  font-weight: 600;
}

.table-header-title p {
  font-size: 8px;
  color: var(--muted);
  margin: 5px 0 0;
}

.table-header-actions {
  margin-left: auto;
}

.table-container {
  overflow-x: auto;
}

.table-head {
  display: grid;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: #0a0c0c;
  border-bottom: 1px solid var(--line);
  font-size: 7px;
  color: #5d6463;
  letter-spacing: 1px;
  text-transform: uppercase;
  font-weight: 600;
  min-width: min-content;
  position: sticky;
  top: 0;
}

.table-header-cell {
  white-space: nowrap;
}

.table-body {
  display: flex;
  flex-direction: column;
}

.table-row {
  display: grid;
  gap: 12px;
  padding: 11px 16px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  font-size: 9px;
  transition: background 140ms ease;
  min-width: min-content;
  min-height: 44px;
  align-content: center;
}

.table-row:hover {
  background: #121515;
}

.table-row:last-child {
  border-bottom: 0;
}

.table-row.striped {
  background: #0a0c0c;
}

.table-row.striped:hover {
  background: #121515;
}

.table-cell {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-empty {
  padding: 40px 16px;
  text-align: center;
  color: var(--muted);
}

.table-empty small {
  font-size: 8px;
  letter-spacing: 0.5px;
}

.table-wrapper.compact .table-head,
.table-wrapper.compact .table-row {
  padding: 8px 14px;
  gap: 10px;
}

.table-wrapper.compact .table-head {
  font-size: 6px;
}

.table-wrapper.compact .table-row {
  font-size: 8px;
}

/* Mobile Responsive - 390px and below */
@media (max-width: 768px) {
  .table-head {
    display: none;
  }

  .table-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    min-height: 44px;
    border: 1px solid var(--line);
    border-radius: 4px;
    margin-bottom: 8px;
  }

  .table-row:last-child {
    border-bottom: 1px solid var(--line);
    margin-bottom: 0;
  }

  .table-body {
    padding: 8px;
  }

  .table-cell {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 0;
    white-space: normal;
    word-break: break-word;
  }

  .table-cell::before {
    content: attr(data-label);
    font-weight: 600;
    font-size: 7px;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-right: 8px;
    min-width: 60px;
  }

  .table-wrapper.compact {
    padding: 0;
  }

  .table-wrapper.compact .table-row {
    padding: 10px 12px;
  }
}

/* Extra small screens (390px) */
@media (max-width: 480px) {
  .table-header {
    flex-direction: column;
    align-items: flex-start;
    padding: 12px 14px;
  }

  .table-header-actions {
    width: 100%;
    margin-left: 0;
  }

  .table-row {
    padding: 10px 12px;
  }

  .table-cell {
    font-size: 13px;
  }

  .table-row {
    min-height: 48px;
  }
}
`;
