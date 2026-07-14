import type { VenueKey } from "@/lib/types";

// Mock Incident Data
const incidents = [
  { id: 'i1', venue: 'ora', type: 'Medical', location: 'Main Bar', status: 'Resolved', severity: 'High', description: 'Guest fainted, EMTs called and assisted.', time: '23:45' },
  { id: 'i2', venue: 'tape', type: 'Altercation', location: 'VIP Entrance', status: 'Active', severity: 'Critical', description: 'Verbal dispute between two groups. Security deployed.', time: '01:12' },
  { id: 'i3', venue: 'avenue', type: 'Lost & Found', location: 'Restrooms', status: 'Resolved', severity: 'Low', description: 'Rolex watch found and secured in safe.', time: '02:05' },
  { id: 'i4', venue: 'ora', type: 'Facility', location: 'East AC Unit', status: 'Active', severity: 'Medium', description: 'AC unit leaking water, maintenance notified.', time: '02:30' },
];

export function IncidentCommand({ currentVenue }: { currentVenue: VenueKey }) {
  const activeIncidents = incidents.filter(i => currentVenue === 'group' || i.venue === currentVenue);

  const severityColors: Record<string, string> = {
    'Critical': '#ef4444',
    'High': '#f97316',
    'Medium': '#eab308',
    'Low': '#4ade80'
  };

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">ACTIVE INCIDENTS</span>
          <h2 style={{ color: '#ef4444' }}>{activeIncidents.filter(i => i.status === 'Active').length}</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">RESOLVED TONIGHT</span>
          <h2 style={{ color: '#4ade80' }}>{activeIncidents.filter(i => i.status === 'Resolved').length}</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>TIME</th>
              <th style={{ padding: '16px' }}>VENUE / LOCATION</th>
              <th style={{ padding: '16px' }}>TYPE</th>
              <th style={{ padding: '16px' }}>DESCRIPTION</th>
              <th style={{ padding: '16px' }}>SEVERITY</th>
              <th style={{ padding: '16px' }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {activeIncidents.map((inc, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 600 }}>{inc.time}</td>
                <td style={{ padding: '16px', color: '#aaa', textTransform: 'capitalize' }}>
                  <span style={{ color: '#fff' }}>{inc.venue}</span><br/>
                  <span style={{ fontSize: '0.75rem' }}>{inc.location}</span>
                </td>
                <td style={{ padding: '16px', color: '#aaa' }}>{inc.type}</td>
                <td style={{ padding: '16px', color: '#aaa', maxWidth: '300px' }}>{inc.description}</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ color: severityColors[inc.severity] || '#fff' }}>{inc.severity}</span>
                </td>
                <td style={{ padding: '16px' }}>
                   <div style={{ 
                    display: 'inline-block',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    backgroundColor: inc.status === 'Active' ? '#ef444420' : '#4ade8020',
                    color: inc.status === 'Active' ? '#ef4444' : '#4ade80',
                    border: `1px solid ${inc.status === 'Active' ? '#ef444440' : '#4ade8040'}`
                  }}>
                    {inc.status}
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
