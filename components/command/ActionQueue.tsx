"use client";

import { alerts } from "@/lib/demo-data";

interface ActionQueueProps {
  act: (msg: string) => void;
}

export function ActionQueue({ act }: ActionQueueProps) {
  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h3>Action required</h3>
          <p>Prioritized operational queue</p>
        </div>
        <button onClick={() => act("View all opened")}>View all →</button>
      </div>
      <div className="alert-list">
        {alerts.slice(0, 4).map((a) => (
          <button
            key={a.title}
            onClick={() => act(`${a.title} assigned`)}
          >
            <i className={a.level} />
            <div>
              <b>{a.title}</b>
              <small>{a.detail}</small>
            </div>
            <span>{a.time}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
