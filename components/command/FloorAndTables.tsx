import { reservations } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function FloorAndTables({ currentVenue }: { currentVenue: VenueKey }) {
  const activeReservations = reservations.filter(r => currentVenue === 'group' || r.venue === currentVenue);

  const statusColors: Record<string, string> = {
    'Arriving': '#f97316',
    'Confirmed': '#4ade80',
    'Deposit paid': '#eab308',
    'Pending': '#ef4444'
  };

  const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">RESERVATIONS</span>
          <h2>{activeReservations.length}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">TOTAL MINIMUM SPEND</span>
          <h2>{money(activeReservations.reduce((sum, r) => sum + r.minimum, 0))}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">PENDING ARRIVAL</span>
          <h2 style={{ color: '#f97316' }}>{activeReservations.filter(r => r.status === 'Arriving').length}</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>TABLE</th>
              <th style={{ padding: '16px' }}>GUEST</th>
              <th style={{ padding: '16px' }}>PAX</th>
              <th style={{ padding: '16px' }}>MIN SPEND</th>
              <th style={{ padding: '16px' }}>HOST</th>
              <th style={{ padding: '16px' }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {activeReservations.map((res, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 600 }}>{res.table}</td>
                <td style={{ padding: '16px', color: '#fff' }}>
                  {res.guest}
                  <div style={{ fontSize: '0.7rem', color: '#888' }}>{res.time} · {res.source}</div>
                </td>
                <td style={{ padding: '16px', color: '#aaa' }}>{res.pax}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{money(res.minimum)}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{res.host}</td>
                <td style={{ padding: '16px' }}>
                  <div style={{ 
                    display: 'inline-block',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    backgroundColor: `${statusColors[res.status] || '#888'}20`,
                    color: statusColors[res.status] || '#888',
                    border: `1px solid ${statusColors[res.status] || '#888'}40`
                  }}>
                    {res.status}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
