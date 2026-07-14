import { socialRows } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function SocialCommand({ currentVenue }: { currentVenue: VenueKey }) {
  const activeSocials = socialRows.filter(s => currentVenue === 'group' || s.venue.toLowerCase() === currentVenue);

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">SOCIAL LEADS (24H)</span>
          <h2 style={{ color: '#d8aa55' }}>{activeSocials.reduce((sum, s) => sum + s.leads, 0)}</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>NETWORK</th>
              <th style={{ padding: '16px' }}>ACCOUNT</th>
              <th style={{ padding: '16px' }}>VENUE</th>
              <th style={{ padding: '16px' }}>FOLLOWERS</th>
              <th style={{ padding: '16px' }}>LEADS GENERATED</th>
            </tr>
          </thead>
          <tbody>
            {activeSocials.map((social, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 500 }}>{social.network}</td>
                <td style={{ padding: '16px', color: '#d8aa55' }}>{social.account}</td>
                <td style={{ padding: '16px', color: '#aaa', textTransform: 'capitalize' }}>{social.venue}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{social.followers}</td>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 600 }}>{social.leads}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
