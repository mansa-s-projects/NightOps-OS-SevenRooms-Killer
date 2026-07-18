"use client";

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  dateFrom: string;
  dateTo: string;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  statusCounts: Record<string, number>;
  activeStatus: string;
  onStatusTabChange: (status: string) => void;
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "arrived", label: "Arrived" },
  { id: "seated", label: "Seated" },
  { id: "completed", label: "Completed" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
  { id: "no_show", label: "No Show" },
];

const STATUS_COLORS: Record<string, string> = {
  all: "#d8aa55",
  pending: "#eab308",
  confirmed: "#22c55e",
  arrived: "#3b82f6",
  seated: "#a855f7",
  completed: "#6b7280",
  paid: "#10b981",
  cancelled: "#ef4444",
  no_show: "#991b1b",
};

export function FilterToolbar({
  searchQuery,
  onSearchChange,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  statusFilter,
  onStatusFilterChange,
  onClearFilters,
  hasActiveFilters,
  statusCounts,
  activeStatus,
  onStatusTabChange,
}: FilterToolbarProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Status Tabs */}
      <div
        style={{
          display: "flex",
          gap: "4px",
          background: "#0d0f0f",
          border: "1px solid rgba(255,255,255,0.05)",
          borderRadius: "8px",
          padding: "4px",
          overflowX: "auto",
          flexShrink: 0,
        }}
      >
        {STATUS_TABS.map((tab) => {
          const count = statusCounts[tab.id] ?? 0;
          const isActive = activeStatus === tab.id;
          const color = STATUS_COLORS[tab.id] || "#6b7280";
          return (
            <button
              key={tab.id}
              onClick={() => onStatusTabChange(tab.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "6px",
                border: "none",
                background: isActive ? "rgba(255,255,255,0.06)" : "transparent",
                color: isActive ? "#e0e0e0" : "#5d6463",
                fontSize: "11px",
                fontWeight: isActive ? 600 : 400,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.12s",
                fontFamily: "inherit",
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.03)";
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.background = "transparent";
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: color,
                  flexShrink: 0,
                }}
              />
              {tab.label}
              {count > 0 && (
                <span
                  style={{
                    fontSize: "10px",
                    color: isActive ? "#788080" : "#4a5050",
                    fontWeight: 500,
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Controls */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        {/* Search */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 10px",
            background: "#0d0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "6px",
            minWidth: "220px",
            flex: "1 1 auto",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5d6463" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search guest, phone, reference..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              background: "transparent",
              border: "none",
              outline: "none",
              color: "#e0e0e0",
              fontSize: "11px",
              width: "100%",
              fontFamily: "inherit",
            }}
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              style={{
                background: "none",
                border: "none",
                color: "#5d6463",
                cursor: "pointer",
                padding: "0",
                fontSize: "14px",
                lineHeight: 1,
              }}
            >
              ×
            </button>
          )}
        </div>

        {/* Date From */}
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          placeholder="From"
          style={{
            padding: "6px 10px",
            background: "#0d0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "6px",
            color: "#e0e0e0",
            fontSize: "11px",
            fontFamily: "inherit",
            minWidth: "130px",
            colorScheme: "dark",
          }}
        />

        {/* Date To */}
        <input
          type="date"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          placeholder="To"
          style={{
            padding: "6px 10px",
            background: "#0d0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "6px",
            color: "#e0e0e0",
            fontSize: "11px",
            fontFamily: "inherit",
            minWidth: "130px",
            colorScheme: "dark",
          }}
        />

        {/* Status Select */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          style={{
            padding: "6px 10px",
            background: "#0d0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "6px",
            color: "#e0e0e0",
            fontSize: "11px",
            fontFamily: "inherit",
            minWidth: "120px",
          }}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="arrived">Arrived</option>
          <option value="seated">Seated</option>
          <option value="paid">Paid</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no_show">No Show</option>
        </select>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            style={{
              padding: "6px 12px",
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              borderRadius: "6px",
              color: "#ef4444",
              fontSize: "10px",
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
              fontFamily: "inherit",
              transition: "all 0.12s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(239, 68, 68, 0.15)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(239, 68, 68, 0.08)";
            }}
          >
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}