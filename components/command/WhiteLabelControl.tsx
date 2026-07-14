import type { VenueKey } from "@/lib/types";

export function WhiteLabelControl({ currentVenue }: { currentVenue: VenueKey }) {
  return (
    <div className="page command-page">
      <div style={{ maxWidth: '600px' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>White Label Settings</h2>
          <p style={{ color: '#888', margin: 0 }}>Configure the operating system branding and terminology for your venues.</p>
        </div>

        <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '8px', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '16px' }}>Brand Identity</h3>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#aaa', marginBottom: '8px' }}>Organization Name</label>
            <input type="text" defaultValue="NightOps Group" style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px' }} />
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#aaa', marginBottom: '8px' }}>Primary Accent Color</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <input type="color" defaultValue="#d8aa55" style={{ width: '50px', height: '40px', border: 'none', background: 'none', cursor: 'pointer' }} />
              <input type="text" defaultValue="#d8aa55" style={{ flex: 1, padding: '10px', backgroundColor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px' }} />
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '8px' }}>
          <h3 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '16px' }}>Terminology Overrides</h3>
          <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '16px' }}>Customize how sections are labeled throughout the dashboard to match your internal language.</p>

          <div style={{ display: 'grid', gap: '16px' }}>
             <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#aaa', marginBottom: '8px' }}>"Promoters" translates to:</label>
              <input type="text" defaultValue="Promoters" style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#aaa', marginBottom: '8px' }}>"Staff" translates to:</label>
              <input type="text" defaultValue="Workforce" style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px' }} />
            </div>
          </div>
        </div>
        
        <button style={{ marginTop: '24px', padding: '12px 24px', backgroundColor: '#d8aa55', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}>
          Save Configuration
        </button>
      </div>
    </div>
  );
}
