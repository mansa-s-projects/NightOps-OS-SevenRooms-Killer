import { staff } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function WorkforceCommand({ currentVenue }: { currentVenue: VenueKey }) {
  const filteredStaff = staff.filter(s => currentVenue === 'group' || s.venue.toLowerCase() === currentVenue);
  
  const statusColors: Record<string, string> = {
    online: '#4ade80',
    alert: '#ef4444',
    late: '#f97316',
    break: '#eab308'
  };

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">TOTAL STAFF</span>
          <h2>{filteredStaff.length}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">ON FLOOR</span>
          <h2>{filteredStaff.filter(s => s.status === 'online').length}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">ALERTS / LATE</span>
          <h2 style={{ color: '#ef4444' }}>{filteredStaff.filter(s => s.status === 'alert' || s.status === 'late').length}</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>NAME</th>
              <th style={{ padding: '16px' }}>ROLE</th>
              <th style={{ padding: '16px' }}>VENUE</th>
              <th style={{ padding: '16px' }}>SECTION</th>
              <th style={{ padding: '16px' }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.map((person, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 500 }}>{person.name}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{person.role}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{person.venue}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{person.section}</td>
                <td style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ 
                      width: '6px', 
                      height: '6px', 
                      borderRadius: '50%', 
                      backgroundColor: statusColors[person.status] || '#888' 
                    }} />
                    <span style={{ color: statusColors[person.status] || '#888', textTransform: 'capitalize' }}>
                      {person.status}
                    </span>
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
