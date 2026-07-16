import type { ModuleRow } from "../types";

export interface OperationsRepository {
  list(moduleKey: string, venueSlug: string): Promise<ModuleRow[]>;
  create(moduleKey: string, venueSlug: string, input: Partial<ModuleRow>): Promise<ModuleRow>;
  update(moduleKey: string, id: string, input: Partial<ModuleRow>): Promise<ModuleRow>;
}

export class MockOperationsRepository implements OperationsRepository {
  async list(moduleKey: string, venueSlug: string): Promise<ModuleRow[]> {
    return [
      { id: `${moduleKey}-1`, primary: `${moduleKey} live record`, secondary: venueSlug, status: "Live", meta: "Just now" },
    ];
  }

  async create(moduleKey: string, venueSlug: string, input: Partial<ModuleRow>): Promise<ModuleRow> {
    return { id: crypto.randomUUID(), primary: input.primary ?? `New ${moduleKey}`, secondary: venueSlug, status: input.status ?? "Pending", meta: "Just now" };
  }

  async update(moduleKey: string, id: string, input: Partial<ModuleRow>): Promise<ModuleRow> {
    return { id, primary: input.primary ?? moduleKey, secondary: input.secondary, status: input.status ?? "Updated", meta: "Just now" };
  }
}
