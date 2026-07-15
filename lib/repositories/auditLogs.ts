export class AuditLogsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      actor?: string;
      action?: string;
      entityType?: string;
      dateFrom?: string;
      dateTo?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('audit_logs')
        .select(`
          id,
          organization_id,
          venue_id,
          actor_id,
          action,
          entity_type,
          entity_id,
          before_data,
          after_data,
          ip,
          created_at,
          profiles:actor_id (full_name, email)
        `)
        .eq('organization_id', filters.organizationId)
        .order('created_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.actor) {
        query = query.eq('actor_id', filters.actor);
      }

      if (filters.action) {
        query = query.eq('action', filters.action);
      }

      if (filters.entityType) {
        query = query.eq('entity_type', filters.entityType);
      }

      if (filters.dateFrom) {
        query = query.gte('created_at', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('created_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      throw error;
    }
  }

  static async log(
    supabase: any,
    input: {
      organization_id: string;
      venue_id?: string;
      actor_id: string;
      action: string;
      entity_type: string;
      entity_id?: string;
      before_data?: any;
      after_data?: any;
      ip?: string;
    }
  ) {
    try {
      const { error } = await supabase
        .from('audit_logs')
        .insert([input]);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to log audit event:', error);
      // Don't throw - audit failures shouldn't break operations
    }
  }
}
