import type { VenueKey } from "@/lib/types";

// Mock data for Guest Intelligence
const guests = [
  { id: 'g1', name: 'Amir Al Khalifa', tier: 'VVIP', totalSpend: 450000, visits: 24, lastVisit: '10 July 2026', preference: 'Dom Perignon Luminous', venue: 'ora' },
  { id: 'g2', name: 'Leila Moreau', tier: 'VIP', totalSpend: 185000, visits: 18, lastVisit: '02 July 2026', preference: 'Grey Goose 3L', venue: 'tape' },
  { id: 'g3', name: 'Omar Benali', tier: 'Regular', totalSpend: 42000, visits: 8, lastVisit: '28 June 2026', preference: 'Tequila Don Julio', venue: 'avenue' },
  { id: 'g4', name: 'Sofia Martins', tier: 'VIP', totalSpend: 110000, visits: 12, lastVisit: '05 July 2026', preference: 'Laurent Perrier Rose', venue: 'ora' },
  { id: 'g5', name: 'Khaled Mansour', tier: 'VVIP', totalSpend: 890000, visits: 56, lastVisit: '11 July 2026', preference: 'Ace of Spades', venue: 'group' },
];

export function GuestIntelligence({ currentVenue }: { currentVenue: VenueKey }) {
  const activeGuests = guests.filter(g => currentVenue === 'group' || g.venue === currentVenue || g.venue === 'group');
  
  const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

  const tierColors: Record<string, string> = {
    'VVIP': '#d8aa55',
    'VIP': '#c9cbd0',
    'Regular': '#888'
  };

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">DATABASE SIZE</span>
          <h2>42,851</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">ACTIVE VVIPs</span>
          <h2 style={{ color: '#d8aa55' }}>184</h2>
        </div>
        <div className="metric">
          <span className="eyebrow">RETENTION RATE</span>
          <h2 style={{ color: '#4ade80' }}>68%</h2>
        </div>
      </div>

      <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', overflow: 'hidden' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#888', fontSize: '0.75rem' }}>
              <th style={{ padding: '16px' }}>GUEST NAME</th>
              <th style={{ padding: '16px' }}>TIER</th>
              <th style={{ padding: '16px' }}>LIFETIME SPEND</th>
              <th style={{ padding: '16px' }}>VISITS</th>
              <th style={{ padding: '16px' }}>LAST VISIT</th>
              <th style={{ padding: '16px' }}>PREFERENCES</th>
            </tr>
          </thead>
          <tbody>
            {activeGuests.map((guest, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.85rem' }}>
                <td style={{ padding: '16px', color: '#fff', fontWeight: 500 }}>{guest.name}</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ color: tierColors[guest.tier] || '#fff', fontWeight: 600 }}>{guest.tier}</span>
                </td>
                <td style={{ padding: '16px', color: '#aaa' }}>{money(guest.totalSpend)}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{guest.visits}</td>
                <td style={{ padding: '16px', color: '#aaa' }}>{guest.lastVisit}</td>
                <td style={{ padding: '16px', color: '#aaa', fontSize: '0.75rem' }}>{guest.preference}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
