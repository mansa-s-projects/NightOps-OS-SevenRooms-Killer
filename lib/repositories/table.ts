import type { VenueKey } from "@/lib/types";

export type TableStatusValue = "available" | "held" | "reserved" | "arrived" | "seated" | "open" | "service_requested" | "cleaning_required" | "maintenance" | "closed" | "blocked";

export interface Table {
  id: string;
  venueId: VenueKey;
  tableCode: string;
  displayName: string;
  floorObjectId: string; // Links to FloorObject
  zoneId: string;
  tableType: "round" | "square" | "rectangle" | "vip" | "booth" | "bar" | "sofa";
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
  posReference?: string; // POS system reference
  externalReference?: string; // External reservation system reference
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

// In-memory storage
const demoTables: Record<VenueKey, Table[]> = {
  group: [],
  ora: [],
  avenue: [],
  tape: [],
};

const tableStatuses: Record<VenueKey, TableStatusRecord[]> = {
  group: [],
  ora: [],
  avenue: [],
  tape: [],
};

let tablesInitialized = false;

function initializeDemoTables() {
  if (tablesInitialized) return;
  tablesInitialized = true;

  // ORA Tables
  demoTables.ora = [
    // VIP East
    { id: "t_ora_vipe1", venueId: "ora", tableCode: "VIP-E-1", displayName: "VIP-E-1", floorObjectId: "t_vip_e_1", zoneId: "zone_vip_e", tableType: "vip", capacityMin: 4, capacityMax: 8, standingCapacity: 10, minSpend: 2000, currency: "AED", bookable: true, vipOnly: true, accessible: true, combinable: true, defaultServerSection: "VIP", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_vipe2", venueId: "ora", tableCode: "VIP-E-2", displayName: "VIP-E-2", floorObjectId: "t_vip_e_2", zoneId: "zone_vip_e", tableType: "vip", capacityMin: 4, capacityMax: 8, standingCapacity: 10, minSpend: 2000, currency: "AED", bookable: true, vipOnly: true, accessible: true, combinable: true, defaultServerSection: "VIP", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_vipe3", venueId: "ora", tableCode: "VIP-E-3", displayName: "VIP-E-3", floorObjectId: "t_vip_e_3", zoneId: "zone_vip_e", tableType: "vip", capacityMin: 4, capacityMax: 6, standingCapacity: 8, minSpend: 1500, currency: "AED", bookable: true, vipOnly: true, accessible: true, combinable: true, defaultServerSection: "VIP", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },

    // Dance Floor Tables
    { id: "t_ora_df1", venueId: "ora", tableCode: "DF-1", displayName: "DF-1", floorObjectId: "t_df_1", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_df2", venueId: "ora", tableCode: "DF-2", displayName: "DF-2", floorObjectId: "t_df_2", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_df3", venueId: "ora", tableCode: "DF-3", displayName: "DF-3", floorObjectId: "t_df_3", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_df4", venueId: "ora", tableCode: "DF-4", displayName: "DF-4", floorObjectId: "t_df_4", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_df5", venueId: "ora", tableCode: "DF-5", displayName: "DF-5", floorObjectId: "t_df_5", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_ora_df6", venueId: "ora", tableCode: "DF-6", displayName: "DF-6", floorObjectId: "t_df_6", zoneId: "zone_main", tableType: "round", capacityMin: 2, capacityMax: 6, standingCapacity: 8, minSpend: 500, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];

  // Initialize statuses for ORA tables
  demoTables.ora.forEach((table) => {
    tableStatuses.ora.push({
      tableId: table.id,
      venueId: "ora",
      status: "available",
      lastStatusChange: new Date().toISOString(),
      changedBy: "System",
      history: [
        {
          status: "available",
          timestamp: new Date().toISOString(),
          changedBy: "System",
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  // Similar for Avenue
  demoTables.avenue = [
    { id: "t_av_1", venueId: "avenue", tableCode: "AV-1", displayName: "AV-1", floorObjectId: "t_av_1", zoneId: "zone_main_av", tableType: "round", capacityMin: 2, capacityMax: 4, standingCapacity: 6, minSpend: 400, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: false, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];

  tableStatuses.avenue = demoTables.avenue.map((table) => ({
    tableId: table.id,
    venueId: "avenue",
    status: "available" as const,
    lastStatusChange: new Date().toISOString(),
    changedBy: "System",
    history: [
      {
        status: "available" as const,
        timestamp: new Date().toISOString(),
        changedBy: "System",
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  // Similar for Black Tape
  demoTables.tape = [
    { id: "t_bt_1", venueId: "tape", tableCode: "BT-1", displayName: "BT-1", floorObjectId: "t_bt_1", zoneId: "zone_main_bt", tableType: "round", capacityMin: 2, capacityMax: 5, standingCapacity: 7, minSpend: 450, currency: "AED", bookable: true, vipOnly: false, accessible: false, combinable: true, defaultServerSection: "Main", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];

  tableStatuses.tape = demoTables.tape.map((table) => ({
    tableId: table.id,
    venueId: "tape",
    status: "available" as const,
    lastStatusChange: new Date().toISOString(),
    changedBy: "System",
    history: [
      {
        status: "available" as const,
        timestamp: new Date().toISOString(),
        changedBy: "System",
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

export class TableRepository {
  static async list(venue: VenueKey): Promise<Table[]> {
    initializeDemoTables();
    return demoTables[venue] || [];
  }

  static async getById(id: string, venue: VenueKey): Promise<Table | null> {
    const tables = await this.list(venue);
    return tables.find((t) => t.id === id) || null;
  }

  static async getStatus(tableId: string, venue: VenueKey): Promise<TableStatusRecord | null> {
    initializeDemoTables();
    return tableStatuses[venue]?.find((s) => s.tableId === tableId) || null;
  }

  static async updateStatus(tableId: string, venue: VenueKey, status: TableStatusValue, reason?: string, changedBy: string = "user"): Promise<TableStatusRecord> {
    initializeDemoTables();
    const statusRecord = tableStatuses[venue]?.find((s) => s.tableId === tableId);
    if (!statusRecord) throw new Error("Table status not found");

    const historyEntry: StatusHistoryEntry = {
      status,
      timestamp: new Date().toISOString(),
      reason,
      changedBy,
    };

    statusRecord.status = status;
    statusRecord.history.push(historyEntry);
    statusRecord.lastStatusChange = new Date().toISOString();
    statusRecord.updatedAt = new Date().toISOString();
    statusRecord.changedBy = changedBy;

    return statusRecord;
  }

  static async create(input: Omit<Table, "id" | "createdAt" | "updatedAt">): Promise<Table> {
    initializeDemoTables();
    const newTable: Table = {
      ...input,
      id: `t_${input.venueId}_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    demoTables[input.venueId].push(newTable);

    // Create initial status
    tableStatuses[input.venueId].push({
      tableId: newTable.id,
      venueId: input.venueId,
      status: "available",
      lastStatusChange: new Date().toISOString(),
      changedBy: "System",
      history: [
        {
          status: "available",
          timestamp: new Date().toISOString(),
          changedBy: "System",
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return newTable;
  }

  static async update(id: string, venue: VenueKey, updates: Partial<Table>): Promise<Table> {
    initializeDemoTables();
    const index = demoTables[venue].findIndex((t) => t.id === id);
    if (index === -1) throw new Error("Table not found");

    const updated = { ...demoTables[venue][index], ...updates, updatedAt: new Date().toISOString() };
    demoTables[venue][index] = updated;
    return updated;
  }

  static async delete(id: string, venue: VenueKey): Promise<void> {
    initializeDemoTables();
    demoTables[venue] = demoTables[venue].filter((t) => t.id !== id);
    tableStatuses[venue] = tableStatuses[venue].filter((s) => s.tableId !== id);
  }

  static async getByZone(zoneId: string, venue: VenueKey): Promise<Table[]> {
    const tables = await this.list(venue);
    return tables.filter((t) => t.zoneId === zoneId);
  }
}
