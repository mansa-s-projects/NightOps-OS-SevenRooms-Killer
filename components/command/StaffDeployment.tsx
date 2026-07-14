"use client";

import { staff } from "@/lib/demo-data";

interface StaffDeploymentProps {
  act: (msg: string) => void;
}

export function StaffDeployment({ act }: StaffDeploymentProps) {
  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h3>Staff deployment</h3>
          <p>Live floor coverage</p>
        </div>
        <button onClick={() => act("Deploy staff opened")}>
          Deploy staff →
        </button>
      </div>
      <div className="deployment">
        {staff.slice(0, 5).map((s) => (
          <div key={s.name}>
            <span className={`presence ${s.status}`} />
            <div>
              <b>{s.name}</b>
              <small>
                {s.role} · {s.venue}
              </small>
            </div>
            <em>{s.section}</em>
          </div>
        ))}
      </div>
    </article>
  );
}
