import { approvals } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function ApprovalCenter({ currentVenue }: { currentVenue: VenueKey }) {
  const activeApprovals = approvals.filter(a => currentVenue === 'group' || a.venue.toLowerCase() === currentVenue);

  const typeColors: Record<string, string> = {
    'refund': '#ef4444',
    'discount': '#f97316',
    'comp': '#eab308'
  };

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">PENDING APPROVALS</span>
          <h2 style={{ color: '#ef4444' }}>{activeApprovals.length}</h2>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))' }}>
        {activeApprovals.map((approval, idx) => (
          <div key={idx} style={{ 
            backgroundColor: 'rgba(255,255,255,0.03)', 
            borderRadius: '8px', 
            padding: '20px',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: typeColors[approval.type] || '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  {approval.type}
                </div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 500 }}>{approval.title}</h3>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#888' }}>{approval.time}</div>
            </div>
            
            <div style={{ color: '#aaa', fontSize: '0.85rem', marginBottom: '16px', lineHeight: 1.5 }}>
              {approval.reason}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '4px', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#888' }}>REQUESTER</div>
                <div style={{ fontSize: '0.85rem', color: '#fff' }}>{approval.requester}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: '#888' }}>VALUE</div>
                <div style={{ fontSize: '0.9rem', color: '#fff', fontWeight: 600 }}>{approval.value}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button style={{ 
                padding: '10px', 
                backgroundColor: 'transparent', 
                border: '1px solid rgba(255,255,255,0.2)', 
                color: '#fff', 
                borderRadius: '4px',
                cursor: 'pointer'
              }}>Reject</button>
              <button style={{ 
                padding: '10px', 
                backgroundColor: '#d8aa55', 
                border: 'none', 
                color: '#000', 
                borderRadius: '4px',
                fontWeight: 600,
                cursor: 'pointer'
              }}>Approve</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
