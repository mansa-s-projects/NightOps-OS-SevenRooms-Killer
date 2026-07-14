"use client";

import { useState } from "react";

export interface DateRangeProps {
  start?: Date;
  end?: Date;
  onChange?: (start: Date | undefined, end: Date | undefined) => void;
  minDate?: Date;
  maxDate?: Date;
  preset?: "today" | "week" | "month" | "custom";
  presets?: boolean;
}

export function DateRange({
  start,
  end,
  onChange,
  minDate,
  maxDate,
  preset = "custom",
  presets = true,
}: DateRangeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempStart, setTempStart] = useState(start?.toISOString().split("T")[0]);
  const [tempEnd, setTempEnd] = useState(end?.toISOString().split("T")[0]);

  const handleApply = () => {
    onChange?.(
      tempStart ? new Date(tempStart) : undefined,
      tempEnd ? new Date(tempEnd) : undefined
    );
    setIsOpen(false);
  };

  const handlePreset = (type: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (type === "today") {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      setTempStart(today.toISOString().split("T")[0]);
      setTempEnd(tomorrow.toISOString().split("T")[0]);
    } else if (type === "week") {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      setTempStart(weekStart.toISOString().split("T")[0]);
      setTempEnd(weekEnd.toISOString().split("T")[0]);
    } else if (type === "month") {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      setTempStart(monthStart.toISOString().split("T")[0]);
      setTempEnd(monthEnd.toISOString().split("T")[0]);
    }
  };

  const formatDisplay = (s?: Date, e?: Date) => {
    if (!s || !e) return "Select dates";
    const sStr = s.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const eStr = e.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    return `${sStr} — ${eStr}`;
  };

  return (
    <div className="date-range">
      <button
        className="date-range-trigger"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        📅 {formatDisplay(start, end)}
      </button>

      {isOpen && (
        <div className="date-range-dropdown">
          {presets && (
            <div className="date-presets">
              <button
                className="preset-btn"
                onClick={() => handlePreset("today")}
                type="button"
              >
                Today
              </button>
              <button
                className="preset-btn"
                onClick={() => handlePreset("week")}
                type="button"
              >
                This week
              </button>
              <button
                className="preset-btn"
                onClick={() => handlePreset("month")}
                type="button"
              >
                This month
              </button>
            </div>
          )}

          <div className="date-inputs">
            <div className="date-input-group">
              <label>Start</label>
              <input
                type="date"
                value={tempStart || ""}
                onChange={(e) => setTempStart(e.target.value)}
                min={minDate?.toISOString().split("T")[0]}
                max={maxDate?.toISOString().split("T")[0]}
              />
            </div>
            <div className="date-input-group">
              <label>End</label>
              <input
                type="date"
                value={tempEnd || ""}
                onChange={(e) => setTempEnd(e.target.value)}
                min={minDate?.toISOString().split("T")[0]}
                max={maxDate?.toISOString().split("T")[0]}
              />
            </div>
          </div>

          <div className="date-actions">
            <button
              className="date-btn-cancel"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button className="date-btn-apply" onClick={handleApply} type="button">
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = `
.date-range {
  position: relative;
  display: inline-block;
}

.date-range-trigger {
  padding: 8px 12px;
  border: 1px solid var(--line);
  background: #0b0d0d;
  color: #888;
  border-radius: 4px;
  font-size: 9px;
  cursor: pointer;
  transition: all 140ms ease;
  white-space: nowrap;
}

.date-range-trigger:hover {
  border-color: #3d4442;
  color: #aaa;
}

.date-range-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 6px;
  background: #0b0d0d;
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 12px;
  min-width: 220px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  z-index: 100;
}

.date-presets {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}

.preset-btn {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid #292d2d;
  background: transparent;
  color: #888;
  border-radius: 3px;
  font-size: 7px;
  cursor: pointer;
  transition: all 140ms ease;
}

.preset-btn:hover {
  border-color: #3d4442;
  color: #aaa;
  background: #121515;
}

.date-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}

.date-input-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.date-input-group label {
  font-size: 7px;
  color: #777;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  font-weight: 600;
}

.date-input-group input {
  padding: 6px 8px;
  border: 1px solid var(--line);
  background: #121515;
  color: #aaa;
  border-radius: 3px;
  font-size: 8px;
}

.date-input-group input:focus {
  outline: 0;
  border-color: var(--accent);
  color: #ddd;
}

.date-actions {
  display: flex;
  gap: 8px;
}

.date-btn-cancel,
.date-btn-apply {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--line);
  border-radius: 3px;
  font-size: 7px;
  cursor: pointer;
  transition: all 140ms ease;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.date-btn-cancel {
  background: transparent;
  color: #888;
}

.date-btn-cancel:hover {
  background: #121515;
  color: #aaa;
}

.date-btn-apply {
  background: var(--accent);
  color: #090909;
  border-color: var(--accent);
}

.date-btn-apply:hover {
  background: #e8ba65;
}
`;
