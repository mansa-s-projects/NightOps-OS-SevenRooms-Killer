import { promotersData } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function PromoterCommand({ currentVenue }: { currentVenue: VenueKey }) {
  const activePromoters = promotersData.filter(p => currentVenue === 'group' || p.venue === currentVenue);
  const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">ACTIVE PROMOTERS</span>
          <h2>{activePromoters.length}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">TOTAL GUEST LIST</span>
          <h2>{activePromoters.reduce((sum, p) => sum + p.guestListCount, 0)}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">AVG CONVERSION</span>
          <h2 style={{ color: '#4ade80' }}>
            {activePromoters.length ? (activePromoters.reduce((sum, p) => sum + p.conversionRate, 0) / activePromoters.length).toFixed(1) : 0}%
          </h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>PROMOTER</th>
              <th style={{ padding: '16px' }}>VENUE</th>
              <th style={{ padding: '16px' }}>GUESTLIST (ARRIVED)</th>
              <th style={{ padding: '16px' }}>TABLES</th>
              <th style={{ padding: '16px' }}>REVENUE</th>
              <th style={{ padding: '16px' }}>COMMISSION</th>
            </tr>
          </thead>
          <tbody>
            {activePromoters.sort((a, b) => b.revenue - a.revenue).map((promoter, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 500 }}>
                  {promoter.name}
                  <div style={{ fontSize: '0.7rem', color: '#888' }}>{promoter.instagram}</div>
                </td>
                <td style={{ padding: '16px', color: '#aaa', textTransform: 'capitalize' }}>{promoter.venue}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>
                  {promoter.guestListCount} <span style={{ color: '#4ade80' }}>({promoter.arrived})</span>
                </td>
                <td style={{ padding: '16px', color: '#aaa' }}>{promoter.tables}</td>
                <td style={{ padding: '16px', color: '#fff' }}>{money(promoter.revenue)}</td>
                <td style={{ padding: '16px', color: '#d8aa55' }}>{money(promoter.commission)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
