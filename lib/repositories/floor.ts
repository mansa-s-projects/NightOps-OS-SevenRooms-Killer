import type { VenueKey } from "@/lib/types";

export interface FloorObject {
  id: string;
  objectType: "table" | "zone" | "wall" | "door" | "stage" | "bar" | "area" | "label";
  code: string;
  displayName: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  rotation: number;
  geometry?: any; // polygon for zones, etc.
  properties: Record<string, any>;
  zIndex: number;
  locked: boolean;
  hidden: boolean;
  layer: string;
  sourceConfidence?: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface FloorPlanVersion {
  id: string;
  organizationId: string;
  venueId: VenueKey;
  floorLevel: number;
  name: string;
  description: string;
  status: "draft" | "in_review" | "approved" | "published" | "archived";
  isActive: boolean;
  versionNumber: number;
  objects: FloorObject[];
  backgroundUrl?: string;
  scaleCalibration?: {
    pixelsPerMeter: number;
    calibratedAt: string;
  };
  changeNotes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  publishedAt?: string;
  publishedBy?: string;
  archivedAt?: string;
  archivedBy?: string;
}

// In-memory storage for demo mode
const demoFloors: Record<VenueKey, FloorPlanVersion[]> = {
  group: [],
  ora: [],
  avenue: [],
  tape: [],
};

let floorInitialized = false;

function initializeDemoFloors() {
  if (floorInitialized) return;
  floorInitialized = true;

  // Initialize ORA
  demoFloors.ora = [
    {
      id: "floor_ora_v1",
      organizationId: "nightops-group",
      venueId: "ora",
      floorLevel: 1,
      name: "ORA Main Floor",
      description: "Main dancing and dining floor",
      status: "published",
      isActive: true,
      versionNumber: 1,
      objects: generateOraFloorPlan(),
      backgroundUrl: undefined,
      scaleCalibration: { pixelsPerMeter: 50, calibratedAt: new Date().toISOString() },
      changeNotes: "Initial published version",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "System",
      updatedBy: "System",
      publishedAt: new Date().toISOString(),
      publishedBy: "System",
    },
  ];

  // Initialize Avenue
  demoFloors.avenue = [
    {
      id: "floor_avenue_v1",
      organizationId: "nightops-group",
      venueId: "avenue",
      floorLevel: 1,
      name: "Avenue Main Floor",
      description: "Main floor with VIP section",
      status: "published",
      isActive: true,
      versionNumber: 1,
      objects: generateAvenueFloorPlan(),
      backgroundUrl: undefined,
      scaleCalibration: { pixelsPerMeter: 50, calibratedAt: new Date().toISOString() },
      changeNotes: "Initial published version",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "System",
      updatedBy: "System",
      publishedAt: new Date().toISOString(),
      publishedBy: "System",
    },
  ];

  // Initialize Black Tape
  demoFloors.tape = [
    {
      id: "floor_tape_v1",
      organizationId: "nightops-group",
      venueId: "tape",
      floorLevel: 1,
      name: "Black Tape Main Floor",
      description: "Main floor layout",
      status: "published",
      isActive: true,
      versionNumber: 1,
      objects: generateBlackTapeFloorPlan(),
      backgroundUrl: undefined,
      scaleCalibration: { pixelsPerMeter: 50, calibratedAt: new Date().toISOString() },
      changeNotes: "Initial published version",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "System",
      updatedBy: "System",
      publishedAt: new Date().toISOString(),
      publishedBy: "System",
    },
  ];
}

function generateOraFloorPlan(): FloorObject[] {
  return [
    // Zones
    { id: "zone_main", objectType: "zone", code: "MAIN", displayName: "Main Floor", positionX: 100, positionY: 100, width: 800, height: 600, rotation: 0, properties: { color: "#3b82f640", capacity: 200 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "zone_vip_e", objectType: "zone", code: "VIP_E", displayName: "VIP East", positionX: 50, positionY: 50, width: 200, height: 300, rotation: 0, properties: { color: "#d4a94d40", capacity: 40 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "zone_vip_w", objectType: "zone", code: "VIP_W", displayName: "VIP West", positionX: 800, positionY: 50, width: 200, height: 300, rotation: 0, properties: { color: "#d4a94d40", capacity: 40 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },

    // VIP East Tables
    { id: "t_vip_e_1", objectType: "table", code: "VIP-E-1", displayName: "VIP-E-1", positionX: 60, positionY: 80, width: 60, height: 60, rotation: 0, properties: { type: "vip", capacity: 8, minSpend: 2000 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_vip_e_2", objectType: "table", code: "VIP-E-2", displayName: "VIP-E-2", positionX: 60, positionY: 160, width: 60, height: 60, rotation: 0, properties: { type: "vip", capacity: 8, minSpend: 2000 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_vip_e_3", objectType: "table", code: "VIP-E-3", displayName: "VIP-E-3", positionX: 60, positionY: 240, width: 60, height: 60, rotation: 0, properties: { type: "vip", capacity: 6, minSpend: 1500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },

    // Main Floor Tables
    { id: "t_df_1", objectType: "table", code: "DF-1", displayName: "DF-1", positionX: 300, positionY: 200, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_df_2", objectType: "table", code: "DF-2", displayName: "DF-2", positionX: 380, positionY: 200, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_df_3", objectType: "table", code: "DF-3", displayName: "DF-3", positionX: 460, positionY: 200, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_df_4", objectType: "table", code: "DF-4", displayName: "DF-4", positionX: 300, positionY: 280, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_df_5", objectType: "table", code: "DF-5", displayName: "DF-5", positionX: 380, positionY: 280, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_df_6", objectType: "table", code: "DF-6", displayName: "DF-6", positionX: 460, positionY: 280, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 6, minSpend: 500 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },

    // Bar area
    { id: "area_bar", objectType: "area", code: "BAR", displayName: "Main Bar", positionX: 400, positionY: 550, width: 300, height: 80, rotation: 0, properties: { type: "bar", capacity: 50 }, zIndex: 1, locked: true, hidden: false, layer: "areas", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },

    // Stage
    { id: "area_stage", objectType: "stage", code: "STAGE", displayName: "Stage", positionX: 450, positionY: 30, width: 200, height: 80, rotation: 0, properties: { type: "stage" }, zIndex: 1, locked: true, hidden: false, layer: "areas", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];
}

function generateAvenueFloorPlan(): FloorObject[] {
  // Similar to ORA but simpler
  return [
    { id: "zone_main_av", objectType: "zone", code: "MAIN", displayName: "Main Floor", positionX: 100, positionY: 100, width: 700, height: 500, rotation: 0, properties: { color: "#3b82f640", capacity: 150 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "zone_vip_av", objectType: "zone", code: "VIP", displayName: "VIP Section", positionX: 50, positionY: 50, width: 150, height: 250, rotation: 0, properties: { color: "#d4a94d40", capacity: 30 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    // Tables...
    { id: "t_av_1", objectType: "table", code: "AV-1", displayName: "AV-1", positionX: 300, positionY: 200, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 4, minSpend: 400 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];
}

function generateBlackTapeFloorPlan(): FloorObject[] {
  // Similar pattern
  return [
    { id: "zone_main_bt", objectType: "zone", code: "MAIN", displayName: "Main Floor", positionX: 100, positionY: 100, width: 700, height: 500, rotation: 0, properties: { color: "#3b82f640", capacity: 180 }, zIndex: 0, locked: false, hidden: false, layer: "zones", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "t_bt_1", objectType: "table", code: "BT-1", displayName: "BT-1", positionX: 300, positionY: 200, width: 50, height: 50, rotation: 0, properties: { type: "round", capacity: 5, minSpend: 450 }, zIndex: 2, locked: false, hidden: false, layer: "tables", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];
}

export class FloorRepository {
  static async getActiveFloorPlan(venue: VenueKey, floor: number = 1): Promise<FloorPlanVersion | null> {
    initializeDemoFloors();
    const floors = demoFloors[venue] || [];
    return floors.find((f) => f.isActive && f.floorLevel === floor && f.status === "published") || null;
  }

  static async getAllFloorVersions(venue: VenueKey, floor: number = 1): Promise<FloorPlanVersion[]> {
    initializeDemoFloors();
    return (demoFloors[venue] || []).filter((f) => f.floorLevel === floor).sort((a, b) => b.versionNumber - a.versionNumber);
  }

  static async createVersion(venue: VenueKey, data: Partial<FloorPlanVersion>): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const newVersion: FloorPlanVersion = {
      id: `floor_${venue}_v${Date.now()}`,
      organizationId: "nightops-group",
      venueId: venue,
      floorLevel: 1,
      name: data.name || "Untitled Floor Plan",
      description: data.description || "",
      status: "draft",
      isActive: false,
      versionNumber: (demoFloors[venue]?.length || 0) + 1,
      objects: data.objects || [],
      backgroundUrl: data.backgroundUrl,
      scaleCalibration: data.scaleCalibration,
      changeNotes: data.changeNotes || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "user",
      updatedBy: "user",
    };

    demoFloors[venue].push(newVersion);
    return newVersion;
  }

  static async updateVersion(id: string, venue: VenueKey, data: Partial<FloorPlanVersion>): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const index = demoFloors[venue].findIndex((f) => f.id === id);
    if (index === -1) throw new Error("Floor plan not found");

    const updated = { ...demoFloors[venue][index], ...data, updatedAt: new Date().toISOString() };
    demoFloors[venue][index] = updated;
    return updated;
  }

  static async publishVersion(id: string, venue: VenueKey): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const version = await this.updateVersion(id, venue, {
      status: "published",
      isActive: true,
      publishedAt: new Date().toISOString(),
      publishedBy: "user",
    });

    // Deactivate other versions
    demoFloors[venue].forEach((f) => {
      if (f.id !== id) f.isActive = false;
    });

    return version;
  }

  static async addObject(id: string, venue: VenueKey, object: FloorObject): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const version = demoFloors[venue].find((f) => f.id === id);
    if (!version) throw new Error("Floor plan not found");

    version.objects.push(object);
    version.updatedAt = new Date().toISOString();
    return version;
  }

  static async updateObject(id: string, venue: VenueKey, objectId: string, updates: Partial<FloorObject>): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const version = demoFloors[venue].find((f) => f.id === id);
    if (!version) throw new Error("Floor plan not found");

    const obj = version.objects.find((o) => o.id === objectId);
    if (!obj) throw new Error("Object not found");

    Object.assign(obj, updates, { updatedAt: new Date().toISOString() });
    version.updatedAt = new Date().toISOString();
    return version;
  }

  static async deleteObject(id: string, venue: VenueKey, objectId: string): Promise<FloorPlanVersion> {
    initializeDemoFloors();
    const version = demoFloors[venue].find((f) => f.id === id);
    if (!version) throw new Error("Floor plan not found");

    version.objects = version.objects.filter((o) => o.id !== objectId);
    version.updatedAt = new Date().toISOString();
    return version;
  }
}
