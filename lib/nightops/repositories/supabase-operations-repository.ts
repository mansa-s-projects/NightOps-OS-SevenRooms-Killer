import type { SupabaseClient } from "@supabase/supabase-js";
import type { ModuleRow } from "../types";
import type { OperationsRepository } from "./operations-repository";

const TABLE_BY_MODULE: Record<string, string> = {
  reservations: "reservations",
  attendance: "attendance",
  incidents: "incidents",
  approvals: "approval_requests",
  promoters: "promoters",
  "tasks-checklists": "tasks",
  "time-off": "time_off_requests",
  training: "training_assignments",
  "uniforms-assets": "asset_assignments",
};

export class SupabaseOperationsRepository implements OperationsRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async list(moduleKey: string, venueSlug: string): Promise<ModuleRow[]> {
    const table = TABLE_BY_MODULE[moduleKey];
    if (!table) return [];
    const { data, error } = await this.supabase.from(table).select("*").limit(100);
    if (error) throw error;
    return (data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      primary: String(row.name ?? row.title ?? row.guest_name ?? row.full_name ?? `${moduleKey} record`),
      secondary: String(row.venue_name ?? venueSlug),
      status: String(row.status ?? "Active"),
      meta: String(row.updated_at ?? row.created_at ?? ""),
    }));
  }

  async create(moduleKey: string, venueSlug: string, input: Partial<ModuleRow>): Promise<ModuleRow> {
    const table = TABLE_BY_MODULE[moduleKey];
    if (!table) throw new Error(`No Supabase table mapping for ${moduleKey}`);
    const { data, error } = await this.supabase.from(table).insert({ ...input, venue_slug: venueSlug }).select("*").single();
    if (error) throw error;
    return { id: String(data.id), primary: String(data.name ?? data.title ?? input.primary ?? "New record"), secondary: venueSlug, status: String(data.status ?? "Active"), meta: String(data.created_at ?? "Just now") };
  }

  async update(moduleKey: string, id: string, input: Partial<ModuleRow>): Promise<ModuleRow> {
    const table = TABLE_BY_MODULE[moduleKey];
    if (!table) throw new Error(`No Supabase table mapping for ${moduleKey}`);
    const { data, error } = await this.supabase.from(table).update(input).eq("id", id).select("*").single();
    if (error) throw error;
    return { id: String(data.id), primary: String(data.name ?? data.title ?? input.primary ?? moduleKey), secondary: String(data.venue_name ?? ""), status: String(data.status ?? "Updated"), meta: String(data.updated_at ?? "Just now") };
  }
}
