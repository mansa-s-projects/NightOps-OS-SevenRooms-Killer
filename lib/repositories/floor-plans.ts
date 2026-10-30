import { supabase } from '@/lib/supabase/client';
import type { VenueKey } from '@/lib/types';

export interface FloorObject {
  id: string;
  objectType: 'table' | 'zone' | 'wall' | 'door' | 'stage' | 'bar' | 'area' | 'label';
  code: string;
  displayName: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  rotation: number;
  geometry?: any;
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
  status: 'draft' | 'in_review' | 'approved' | 'published' | 'archived';
  isActive: boolean;
  versionNumber: number;
  objects: FloorObject[];
  backgroundUrl?: string;
  scaleCalibration?: { pixelsPerMeter: number; calibratedAt: string };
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

interface FloorPlanRow {
  id: string;
  organization_id: string;
  venue_id: string;
  floor_level: number;
  name: string;
  description: string;
  status: string;
  is_active: boolean;
  version_number: number;
  objects: FloorObject[];
  background_url: string | null;
  scale_calibration: any;
  change_notes: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  published_at: string | null;
  published_by: string | null;
  archived_at: string | null;
  archived_by: string | null;
  venue_slug?: string;
}

function mapRowToFloorPlan(row: FloorPlanRow): FloorPlanVersion {
  return {
    id: row.id,
    organizationId: row.organization_id,
    venueId: row.venue_slug as VenueKey || row.venue_id as VenueKey,
    floorLevel: row.floor_level,
    name: row.name,
    description: row.description,
    status: row.status as FloorPlanVersion['status'],
    isActive: row.is_active,
    versionNumber: row.version_number,
    objects: row.objects || [],
    backgroundUrl: row.background_url || undefined,
    scaleCalibration: row.scale_calibration,
    changeNotes: row.change_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    publishedAt: row.published_at || undefined,
    publishedBy: row.published_by || undefined,
    archivedAt: row.archived_at || undefined,
    archivedBy: row.archived_by || undefined,
  };
}

export class FloorPlanRepository {
  static async getActiveFloorPlan(venue: VenueKey, floor = 1): Promise<FloorPlanVersion | null> {
    const { data, error } = await supabase
      .from('floor_plans')
      .select('*, venues!inner(slug)')
      .eq('venues.slug', venue)
      .eq('floor_level', floor)
      .eq('status', 'published')
      .eq('is_active', true)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) { console.error('[FloorPlanRepository] Error:', error); return null; }
    if (!data) return null;
    return mapRowToFloorPlan(data as FloorPlanRow);
  }

  static async getAllFloorVersions(venue: VenueKey, floor = 1): Promise<FloorPlanVersion[]> {
    const { data, error } = await supabase
      .from('floor_plans')
      .select('*, venues!inner(slug)')
      .eq('venues.slug', venue)
      .eq('floor_level', floor)
      .order('version_number', { ascending: false });
    if (error) { console.error('[FloorPlanRepository] Error:', error); return []; }
    return (data || []).map(mapRowToFloorPlan);
  }

  static async createVersion(venue: VenueKey, data: Partial<FloorPlanVersion>): Promise<FloorPlanVersion> {
    const { data: venueData } = await supabase.from('venues').select('id, organization_id').eq('slug', venue).single();
    if (!venueData) throw new Error('Venue "' + venue + '" not found');
    const { data: existing } = await supabase.from('floor_plans').select('version_number').eq('venue_id', venueData.id).eq('floor_level', 1).order('version_number', { ascending: false }).limit(1);
    const nextVersion = (existing?.[0]?.version_number || 0) + 1;
    const newVersion = { organization_id: venueData.organization_id, venue_id: venueData.id, floor_level: 1, name: data.name || 'Untitled Floor Plan', description: data.description || '', status: 'draft', is_active: false, version_number: nextVersion, objects: data.objects || [], background_url: data.backgroundUrl || null, scale_calibration: data.scaleCalibration || null, change_notes: data.changeNotes || '', created_by: 'user', updated_by: 'user' };
    const { data: created, error } = await supabase.from('floor_plans').insert(newVersion).select('*, venues!inner(slug)').single();
    if (error) throw new Error('Failed to create floor plan: ' + error.message);
    return mapRowToFloorPlan(created as FloorPlanRow);
  }

  static async updateVersion(id: string, venue: VenueKey, data: Partial<FloorPlanVersion>): Promise<FloorPlanVersion> {
    const updates: any = { updated_at: new Date().toISOString(), updated_by: 'user' };
    if (data.name !== undefined) updates.name = data.name;
    if (data.description !== undefined) updates.description = data.description;
    if (data.status !== undefined) updates.status = data.status;
    if (data.isActive !== undefined) updates.is_active = data.isActive;
    if (data.objects !== undefined) updates.objects = data.objects;
    if (data.backgroundUrl !== undefined) updates.background_url = data.backgroundUrl;
    if (data.scaleCalibration !== undefined) updates.scale_calibration = data.scaleCalibration;
    if (data.changeNotes !== undefined) updates.change_notes = data.changeNotes;
    if (data.publishedAt !== undefined) updates.published_at = data.publishedAt;
    if (data.publishedBy !== undefined) updates.published_by = data.publishedBy;
    const { data: updated, error } = await supabase.from('floor_plans').update(updates).eq('id', id).select('*, venues!inner(slug)').single();
    if (error) throw new Error('Failed to update floor plan: ' + error.message);
    return mapRowToFloorPlan(updated as FloorPlanRow);
  }

  static async publishVersion(id: string, venue: VenueKey): Promise<FloorPlanVersion> {
    const { data: version } = await supabase.from('floor_plans').select('floor_level, venue_id').eq('id', id).single();
    if (version) {
      await supabase.from('floor_plans').update({ is_active: false, updated_at: new Date().toISOString() }).eq('venue_id', version.venue_id).eq('floor_level', version.floor_level).neq('id', id);
    }
    return this.updateVersion(id, venue, { status: 'published', isActive: true, publishedAt: new Date().toISOString(), publishedBy: 'user' });
  }

  static async addObject(id: string, venue: VenueKey, object: FloorObject): Promise<FloorPlanVersion> {
    const version = await this.getVersionById(id, venue);
    if (!version) throw new Error('Floor plan not found');
    return this.updateVersion(id, venue, { objects: [...version.objects, object] });
  }

  static async updateObject(id: string, venue: VenueKey, objectId: string, updates: Partial<FloorObject>): Promise<FloorPlanVersion> {
    const version = await this.getVersionById(id, venue);
    if (!version) throw new Error('Floor plan not found');
    const updatedObjects = version.objects.map(obj => obj.id === objectId ? { ...obj, ...updates, updatedAt: new Date().toISOString() } : obj);
    return this.updateVersion(id, venue, { objects: updatedObjects });
  }

  static async deleteObject(id: string, venue: VenueKey, objectId: string): Promise<FloorPlanVersion> {
    const version = await this.getVersionById(id, venue);
    if (!version) throw new Error('Floor plan not found');
    return this.updateVersion(id, venue, { objects: version.objects.filter(obj => obj.id !== objectId) });
  }

  private static async getVersionById(id: string, venue: VenueKey): Promise<FloorPlanVersion | null> {
    const { data, error } = await supabase.from('floor_plans').select('*, venues!inner(slug)').eq('id', id).eq('venues.slug', venue).maybeSingle();
    if (error || !data) return null;
    return mapRowToFloorPlan(data as FloorPlanRow);
  }
}
  return {
    id: row.id,
    organizationId: row.organization_id,
    venueId: row.venue_slug as VenueKey || row.venue_id as VenueKey,
    floorLevel: row.floor_level,
    name: row.name,
    description: row.description,
    status: row.status as FloorPlanVersion['status'],
    isActive: row.is_active,
    versionNumber: row.version_number,
    objects: row.objects || [],
    backgroundUrl: row.background_url || undefined,
    scaleCalibration: row.scale_calibration,
    changeNotes: row.change_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    publishedAt: row.published_at || undefined,
    publishedBy: row.published_by || undefined,
    archivedAt: row.archived_at || undefined,
    archivedBy: row.archived_by || undefined,
  };