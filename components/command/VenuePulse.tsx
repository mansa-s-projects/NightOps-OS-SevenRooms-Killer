"use client";

import { money } from "@/lib/utils";
import { nights, venues } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

interface VenuePulseProps {
  act: (msg: string) => void;
}

export function VenuePulse({ act }: VenuePulseProps) {
  return (
    <article className="card span-2">
      <div className="card-head">
        <div>
          <h3>Venue pulse</h3>
          <p>Live performance across the group</p>
        </div>
        <button onClick={() => act("View analytics opened")}>
          View analytics →
        </button>
      </div>
      <div className="venue-pulse">
        {(["ora", "avenue", "tape"] as VenueKey[]).map((id) => {
          const v = venues[id];
          const n = nights[id];
          return (
            <div key={id}>
              <div
                className="venue-icon"
                style={{ background: v.accent }}
              >
                {v.short}
              </div>
              <div>
                <b>{v.name}</b>
                <small>
                  {n.guests} guests · {n.occupancy}% full
                </small>
              </div>
              <strong>{money(n.revenue)}</strong>
              <div className="bar">
                <i
                  style={{
                    width: `${n.occupancy}%`,
                    background: v.accent,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
