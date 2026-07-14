import { calendarEvents, venues } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

export function GroupCalendar({ currentVenue }: { currentVenue: VenueKey }) {
  // Generate a mock month grid (e.g., 30 days)
  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="page command-page">
      <div className="metric-grid" style={{ gridTemplateColumns: '1fr', marginBottom: '2rem' }}>
        <div className="metric">
          <span className="eyebrow">GROUP CALENDAR</span>
          <h2>July 2026</h2>
        </div>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)', 
        gap: '8px',
        backgroundColor: 'rgba(255,255,255,0.02)',
        padding: '16px',
        borderRadius: '8px'
      }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
          <div key={d} style={{ color: '#888', fontSize: '0.75rem', fontWeight: 600, paddingBottom: '8px' }}>{d}</div>
        ))}
        {days.map(day => {
          const dayEvents = calendarEvents.filter(e => e.day === day && (currentVenue === 'group' || e.venue === currentVenue));
          
          return (
            <div key={day} style={{
              minHeight: '100px',
              backgroundColor: 'rgba(255,255,255,0.03)',
              borderRadius: '4px',
              padding: '8px',
              border: '1px solid rgba(255,255,255,0.05)'
            }}>
              <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '8px' }}>{day}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {dayEvents.map((evt, idx) => {
                  const venueData = venues[evt.venue as VenueKey] || venues.group;
                  return (
                    <div key={idx} style={{
                      fontSize: '0.75rem',
                      backgroundColor: 'rgba(0,0,0,0.4)',
                      padding: '4px 6px',
                      borderRadius: '4px',
                      borderLeft: `2px solid ${venueData.accent}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#aaa', fontSize: '0.65rem' }}>
                        <span>{evt.time}</span>
                        <span>{venueData.short}</span>
                      </div>
                      <div style={{ color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {evt.title}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
