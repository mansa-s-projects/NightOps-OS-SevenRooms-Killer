"use client";

import { useEffect, useState } from "react";

export interface TimeInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  format?: "12h" | "24h";
}

export function TimeInput({
  value,
  onChange,
  placeholder = "00:00",
  min,
  max,
  disabled = false,
  format = "24h",
}: TimeInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hours, setHours] = useState(
    value ? parseInt(value.split(":")[0]) : 0
  );
  const [minutes, setMinutes] = useState(
    value ? parseInt(value.split(":")[1]) : 0
  );
  const [display, setDisplay] = useState(value || "");

  useEffect(() => {
    const h = String(hours).padStart(2, "0");
    const m = String(minutes).padStart(2, "0");
    const formatted = `${h}:${m}`;
    setDisplay(formatted);
  }, [hours, minutes]);

  const handleApply = () => {
    onChange?.(display);
    setIsOpen(false);
  };

  const handleQuickSet = (h: number, m: number = 0) => {
    setHours(h);
    setMinutes(m);
    const formatted =
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    onChange?.(formatted);
    setIsOpen(false);
  };

  return (
    <div className="time-input">
      <button
        className="time-trigger"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        type="button"
      >
        🕐 {display || placeholder}
      </button>

      {isOpen && (
        <div className="time-picker">
          <div className="time-presets">
            <button
              className="time-preset"
              onClick={() => handleQuickSet(20, 0)}
              type="button"
            >
              20:00
            </button>
            <button
              className="time-preset"
              onClick={() => handleQuickSet(22, 0)}
              type="button"
            >
              22:00
            </button>
            <button
              className="time-preset"
              onClick={() => handleQuickSet(0, 0)}
              type="button"
            >
              00:00
            </button>
            <button
              className="time-preset"
              onClick={() => handleQuickSet(2, 0)}
              type="button"
            >
              02:00
            </button>
          </div>

          <div className="time-controls">
            <div className="time-column">
              <label>Hours</label>
              <div className="spinner">
                <button
                  onClick={() => setHours((h) => (h + 1) % 24)}
                  type="button"
                >
                  ▲
                </button>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={String(hours).padStart(2, "0")}
                  onChange={(e) =>
                    setHours(Math.min(23, Math.max(0, parseInt(e.target.value) || 0)))
                  }
                />
                <button
                  onClick={() => setHours((h) => (h - 1 + 24) % 24)}
                  type="button"
                >
                  ▼
                </button>
              </div>
            </div>

            <div className="time-separator">:</div>

            <div className="time-column">
              <label>Minutes</label>
              <div className="spinner">
                <button
                  onClick={() => setMinutes((m) => (m + 15) % 60)}
                  type="button"
                >
                  ▲
                </button>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={String(minutes).padStart(2, "0")}
                  onChange={(e) =>
                    setMinutes(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))
                  }
                />
                <button
                  onClick={() => setMinutes((m) => (m - 15 + 60) % 60)}
                  type="button"
                >
                  ▼
                </button>
              </div>
            </div>
          </div>

          <div className="time-actions">
            <button
              className="time-btn-cancel"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button className="time-btn-apply" onClick={handleApply} type="button">
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = `
.time-input {
  position: relative;
  display: inline-block;
}

.time-trigger {
  padding: 8px 12px;
  border: 1px solid var(--line);
  background: #0b0d0d;
  color: #888;
  border-radius: 4px;
  font-size: 9px;
  cursor: pointer;
  transition: all 140ms ease;
  white-space: nowrap;
  font-family: monospace;
}

.time-trigger:hover:not(:disabled) {
  border-color: #3d4442;
  color: #aaa;
}

.time-trigger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.time-picker {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 6px;
  background: #0b0d0d;
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 12px;
  min-width: 200px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  z-index: 100;
}

.time-presets {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}

.time-preset {
  padding: 6px 10px;
  border: 1px solid #292d2d;
  background: transparent;
  color: #888;
  border-radius: 3px;
  font-size: 8px;
  cursor: pointer;
  transition: all 140ms ease;
  font-weight: 600;
  font-family: monospace;
}

.time-preset:hover {
  border-color: #3d4442;
  color: #aaa;
  background: #121515;
}

.time-controls {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 10px;
  margin-bottom: 12px;
}

.time-column {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
}

.time-column label {
  font-size: 6px;
  color: #777;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  font-weight: 600;
}

.spinner {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
}

.spinner input {
  width: 40px;
  padding: 4px;
  border: 1px solid var(--line);
  background: #121515;
  color: #ddd;
  border-radius: 3px;
  font-size: 9px;
  text-align: center;
  font-weight: 600;
  font-family: monospace;
}

.spinner input:focus {
  outline: 0;
  border-color: var(--accent);
}

.spinner button {
  width: 28px;
  height: 20px;
  border: 1px solid #292d2d;
  background: #121515;
  color: #888;
  border-radius: 3px;
  font-size: 8px;
  cursor: pointer;
  transition: all 140ms ease;
}

.spinner button:hover {
  border-color: #3d4442;
  color: #aaa;
}

.time-separator {
  font-size: 18px;
  font-weight: 700;
  color: #888;
  align-self: center;
  margin: 0 2px;
}

.time-actions {
  display: flex;
  gap: 8px;
}

.time-btn-cancel,
.time-btn-apply {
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

.time-btn-cancel {
  background: transparent;
  color: #888;
}

.time-btn-cancel:hover {
  background: #121515;
  color: #aaa;
}

.time-btn-apply {
  background: var(--accent);
  color: #090909;
  border-color: var(--accent);
}

.time-btn-apply:hover {
  background: #e8ba65;
}
`;
