export class EventsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      dateFrom?: string;
      dateTo?: string;
      status?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('events')
        .select(`
          id,
          organization_id,
          venue_id,
          night_session_id,
          title,
          category,
          starts_at,
          ends_at,
          capacity,
          budget,
          status,
          metadata
        `)
        .eq('organization_id', filters.organizationId)
        .order('starts_at', { ascending: true });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte('starts_at', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('starts_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch events:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      title: string;
      category?: string;
      starts_at: string;
      ends_at: string;
      capacity?: number;
      budget?: number;
      night_session_id?: string;
      metadata?: any;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('events')
        .insert([{ ...input, status: 'draft' }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create event:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<{
      title: string;
      category: string;
      starts_at: string;
      ends_at: string;
      capacity: number;
      budget: number;
      status: string;
      metadata: any;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('events')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update event:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete event:', error);
      throw error;
    }
  }
}
