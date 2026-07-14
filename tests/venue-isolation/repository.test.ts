import { describe, it, expect } from 'vitest';
import { createRepositories } from '@/lib/repositories';

describe('Repository Multi-Tenancy & Fallback Logic', () => {
  // Use useDemo = true to force the fallback logic for tests without needing a real DB
  const repos = createRepositories(true);

  it('filters events by organization_id', async () => {
    // Both 'org-demo' and 'org-other' should be isolated
    const eventsDemo = await repos.events.getAll('org-demo', 'ora');
    
    // In our demo data, all events are assigned to 'org-demo', so 'org-other' should return empty or not contain 'org-demo' events
    const eventsOther = await repos.events.getAll('org-other', 'ora');
    console.log("eventsOther:", eventsOther);
    
    expect(eventsDemo.length).toBeGreaterThan(0);
    expect(eventsOther.length).toBe(0);
    
    // Ensure no leaked data
    eventsDemo.forEach(event => {
      expect(event.organization_id).toBe('org-demo');
    });
  });

  it('filters reservations by venue_id within an organization', async () => {
    const reservationsOra = await repos.reservations.getAll('org-demo', 'ora');
    const reservationsOmnia = await repos.reservations.getAll('org-demo', 'omnia');
    
    expect(reservationsOra.length).toBeGreaterThan(0);
    
    reservationsOra.forEach(res => {
      expect(res.venue_id).toBe('ora');
    });
    
    reservationsOmnia.forEach(res => {
      expect(res.venue_id).toBe('omnia');
    });
  });

  it('returns null when fetching a non-existent entity by ID', async () => {
    const event = await repos.events.getById('org-demo', 'non-existent-id');
    expect(event).toBeNull();
  });

  it('staff repository isolates staff by venue_id', async () => {
    const staffOra = await repos.staff.getAll('org-demo', 'ora');
    const staffOmnia = await repos.staff.getAll('org-demo', 'omnia');
    
    // Staff are venue specific in the demo data
    expect(staffOra.some(s => s.venue_id === 'omnia')).toBe(false);
    expect(staffOmnia.some(s => s.venue_id === 'ora')).toBe(false);
    
    // We should have some staff at ora
    expect(staffOra.length).toBeGreaterThan(0);
  });
});
