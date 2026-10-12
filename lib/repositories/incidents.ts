export class IncidentsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      severity?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
    }
  ) {
    try {
      // NOTE: the `profiles` table is not readable by the anon role on some
      // deployments. We therefore do NOT embed `profiles:reported_by` in the
      // main query (that used to fail the whole request with
      // "permission denied for table profiles"). Reporter names are enriched
      // in a separate, failure-tolerant step below.
      let query: any = supabase
        .from("incidents")
        .select(`
          id,
          organization_id,
          venue_id,
          reported_by,
          category,
          severity,
          location,
          description,
          status,
          assigned_to,
          resolution,
          created_at,
          resolved_at
        `)
        .eq("organization_id", filters.organizationId)
        .order("created_at", { ascending: false });

      if (filters.venueId) {
        query = query.eq("venue_id", filters.venueId);
      }

      if (filters.severity) {
        query = query.eq("severity", filters.severity);
      }

      if (filters.status) {
        query = query.eq("status", filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte("created_at", `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte("created_at", `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;

      const incidents = data || [];

      // Best-effort reporter enrichment — never fails the list if denied.
      const reporterIds = Array.from(
        new Set(incidents.map((i: any) => i.reported_by).filter(Boolean))
      ) as string[];

      if (reporterIds.length > 0) {
        try {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", reporterIds);
          const byId = new Map((profiles || []).map((p: any) => [p.id, p]));
          return incidents.map((i: any) => ({
            ...i,
            profiles: byId.get(i.reported_by) || null,
          }));
        } catch (err) {
          console.warn("[IncidentsRepository] Reporter enrichment skipped:", err);
          return incidents.map((i: any) => ({ ...i, profiles: null }));
        }
      }

      return incidents;
    } catch (error) {
      console.error("Failed to fetch incidents:", error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      reported_by: string;
      category: string;
      severity: string;
      location?: string;
      description: string;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('incidents')
        .insert([{ ...input, status: 'open' }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create incident:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<{
      status: string;
      assigned_to: string;
      resolution: string;
      resolved_at: string;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('incidents')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update incident:', error);
      throw error;
    }
  }

  static async resolve(
    supabase: any,
    id: string,
    organizationId: string,
    resolution: string
  ) {
    return this.update(supabase, id, organizationId, {
      status: 'resolved',
      resolution,
      resolved_at: new Date().toISOString(),
    });
  }
}
