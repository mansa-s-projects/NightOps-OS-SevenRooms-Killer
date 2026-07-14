"use client";

import { money } from "@/lib/utils";
import { reservations, venues } from "@/lib/demo-data";

interface VipArrivalRunwayProps {
  act: (msg: string) => void;
}

export function VipArrivalRunway({ act }: VipArrivalRunwayProps) {
  return (
    <article className="card span-2">
      <div className="card-head">
        <div>
          <h3>VIP arrival runway</h3>
          <p>Next arrivals across active venues</p>
        </div>
        <button onClick={() => act("Open guest list opened")}>
          Open guest list →
        </button>
      </div>
      <div className="vip-table">
        <div className="table-head">
          <span>ARRIVAL</span>
          <span>GUEST</span>
          <span>VENUE / TABLE</span>
          <span>HOST</span>
          <span>VALUE</span>
          <span>STATUS</span>
        </div>
        {reservations.slice(0, 5).map((r) => (
          <div key={r.id}>
            <span>{r.time}</span>
            <span>
              <i className="mini-avatar">
                {r.guest
                  .split(" ")
                  .map((x) => x[0])
                  .join("")}
              </i>
              <b>{r.guest}</b>
            </span>
            <span>
              {venues[r.venue].short} · {r.table}
            </span>
            <span>{r.host}</span>
            <span>{money(r.minimum)}</span>
            <span>
              <em
                className={`status ${r.status
                  .toLowerCase()
                  .replace(" ", "-")}`}
              >
                {r.status}
              </em>
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}
