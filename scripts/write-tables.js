const fs = require('fs');
const content = `import { supabase } from '@/lib/supabase/client';
import type { VenueKey } from '@/lib/types';

export type TableStatusValue = 'available' | 'held' | 'reserved' | 'arrived' | 'seated' | 'open' | 'service_requested' | 'cleaning_required' | 'maintenance' | 'closed' | 'blocked';

export interface Table {
  id: string;
  venueId: VenueKey;
  tableCode: string;
  displayName: string;
  floorObjectId: string;
  zoneId: string;
  tableType: 'round' | 'square' | 'rectangle' | 'vip' | 'booth' | 'bar' | 'sofa';
  capacityMin: number;
  capacityMax: number;
  standingCapacity: number;
  minSpend: number;
  currency: string;
  bookable: boolean;
  vipOnly: boolean;
  accessible: boolean;
  combinable: boolean;
  defaultServerSection: string;
  posReference?: string;
  externalReference?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface TableStatusRecord {
  tableId: string;
  venueId: VenueKey;
  status: TableStatusValue;
  reservationId?: string;
  guestName?: string;
  partySize?: number;
  assignedWaiter?: string;
  assignedHostess?: string;
  currentSpend?: number;
  lastStatusChange: string;
  statusChangeReason?: string;
  changedBy?: string;
  history: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryEntry {
  status: TableStatusValue;
  timestamp: string;
  reason?: string;
  changedBy: string;
  metadata?: Record<string, any>;
}
`;
fs.writeFileSync('c:\\WORKSPACE\\ACTIVE\\NightOps-OS-SevenRooms-Killer\\lib\\repositories\\tables.ts', content);
console.log('Written tables.ts part 1');