'use client';

import React, { ReactNode } from 'react';

export interface TableColumn {
  key: string;
  label: string;
  flex?: number;
  className?: string;
  hideOnMobile?: boolean;
  render?: (value: any, row: any) => ReactNode;
}

export interface ResponsiveTableProps {
  columns: TableColumn[];
  data: any[];
  emptyMessage?: string;
}

/**
 * Responsive table that adapts between card view (mobile) and table view (desktop).
 * Mobile: Shows cards with key information
 * Tablet+: Shows full table with all columns
 */
export const ResponsiveTable: React.FC<ResponsiveTableProps> = ({
  columns,
  data,
  emptyMessage = 'No data available',
}) => {
  if (data.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-zinc-500 text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      {/* Mobile Card View */}
      <div className="lg:hidden space-y-3">
        {data.map((row, idx) => (
          <div
            key={idx}
            className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-2"
          >
            {columns.map((col) => (
              <div key={col.key} className="flex justify-between items-start">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  {col.label}
                </span>
                <span className="text-sm text-zinc-200 text-right">
                  {col.render ? col.render(row[col.key], row) : row[col.key] || '—'}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block data-table-wrap">
        <div className="data-table">
          {/* Header */}
          <div className="flex items-center gap-4 px-4 py-3 text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
            {columns.map((col) => (
              <div
                key={col.key}
                style={{ flex: col.flex || 1 }}
                className={`text-center ${col.className || ''}`}
              >
                {col.label}
              </div>
            ))}
          </div>

          {/* Rows */}
          {data.map((row, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 px-4 py-3 text-sm border-b border-zinc-800/50 hover:bg-white/[.02] transition-colors"
            >
              {columns.map((col) => (
                <div
                  key={col.key}
                  style={{ flex: col.flex || 1 }}
                  className={`text-center ${col.className || ''}`}
                >
                  {col.render ? col.render(row[col.key], row) : row[col.key] || '—'}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
