"use client";

import { money } from "@/lib/utils";
import type { NightData } from "@/lib/types";

interface NightSessionStripProps {
  night: NightData;
  onManageClick: () => void;
}

export function NightSessionStrip({
  night,
  onManageClick,
}: NightSessionStripProps) {
  return (
    <div className="night-strip">
      <div>
        <i />
        <span>LIVE NIGHT SESSION</span>
        <b>{night.event}</b>
      </div>
      <div>
        <span>{night.date}</span>
        <span>23:00 — 04:00</span>
        <button onClick={onManageClick}>Manage session ↗</button>
      </div>
    </div>
  );
}

interface CommandMetricProps {
  label: string;
  value: string;
  subtitle: string;
  trend?: "up" | "warn" | "";
}

export function CommandMetric({
  label,
  value,
  subtitle,
  trend = "",
}: CommandMetricProps) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={trend}>{subtitle}</small>
      <div className="spark">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    </article>
  );
}
