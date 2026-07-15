export class ShiftsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      staffId?: string;
      dateFrom?: string;
      dateTo?: string;
      status?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('shifts')
        .select(`
          id,
          organization_id,
          venue_id,
          staff_id,
          starts_at,
          ends_at,
          section,
          status,
          night_sessions:night_session_id (
            id,
            name,
            business_date
          ),
          staff_profiles:staff_id (
            id,
            employee_code,
            profile:profile_id (
              full_name,
              phone,
              email
            )
          )
        `)
        .eq('organization_id', filters.organizationId)
        .order('starts_at', { ascending: true });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.staffId) {
        query = query.eq('staff_id', filters.staffId);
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
      console.error('Failed to fetch shifts:', error);
      throw error;
    }
  }

  static async getById(
    supabase: any,
    id: string,
    organizationId: string
  ) {
    try {
      const { data, error } = await supabase
        .from('shifts')
        .select(`
          *,
          staff_profiles:staff_id (*),
          night_sessions:night_session_id (*)
        `)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch shift:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      staff_id: string;
      starts_at: string;
      ends_at: string;
      section?: string;
      status?: string;
      night_session_id?: string;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('shifts')
        .insert([
          {
            ...input,
            status: input.status || 'scheduled',
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create shift:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<{
      starts_at: string;
      ends_at: string;
      section: string;
      status: string;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('shifts')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update shift:', error);
      throw error;
    }
  }

  static async delete(
    supabase: any,
    id: string,
    organizationId: string
  ) {
    try {
      const { error } = await supabase
        .from('shifts')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete shift:', error);
      throw error;
    }
  }

  static async updateStatus(
    supabase: any,
    id: string,
    organizationId: string,
    status: string
  ) {
    return this.update(supabase, id, organizationId, { status });
  }
}
