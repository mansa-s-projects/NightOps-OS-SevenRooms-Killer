import type { VenueKey } from "@/lib/types";
import { venues } from "@/lib/demo-data";

export function PerformanceReports({ currentVenue }: { currentVenue: VenueKey }) {
  const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;
  
  // Fake chart bars
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
  const values = [450000, 520000, 480000, 610000, 590000, 720000, 850000];
  const maxVal = Math.max(...values);

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">YTD REVENUE</span>
          <h2>{money(4220000)}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">AVG OCCUPANCY</span>
          <h2 style={{ color: '#4ade80' }}>88%</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">PER HEAD SPEND</span>
          <h2>{money(650)}</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '8px' }}>
        <h3 style={{ marginTop: 0, marginBottom: '24px', fontSize: '1rem', fontWeight: 500 }}>Revenue Trend (2026)</h3>
        
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', height: '200px' }}>
          {months.map((month, idx) => {
            const height = (values[idx] / maxVal) * 100;
            return (
              <div key={month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  width: '100%', 
                  height: `${height}%`, 
                  backgroundColor: venues[currentVenue === 'group' ? 'ora' : currentVenue].accent,
                  borderRadius: '4px 4px 0 0',
                  opacity: 0.8
                }} />
                <span style={{ fontSize: '0.75rem', color: '#888' }}>{month}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}
