export class FloorTablesRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId: string; section?: string; search?: string }
  ) {
    try {
      let query: any = supabase
        .from('floor_tables')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .eq('venue_id', filters.venueId)
        .eq('active', true)
        .order('code');

      if (filters.section) {
        query = query.eq('section', filters.section);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).filter((t: any) => {
        if (!filters.search) return true;
        return t.code.toLowerCase().includes(filters.search.toLowerCase());
      });
    } catch (error) {
      console.error('Failed to fetch tables:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      code: string;
      capacity: number;
      section?: string;
      minimum_spend?: number;
      position?: any;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('floor_tables')
        .insert([{ ...input, active: true }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create table:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<{
      code: string;
      capacity: number;
      section: string;
      minimum_spend: number;
      position: any;
      active: boolean;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('floor_tables')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update table:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('floor_tables')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete table:', error);
      throw error;
    }
  }
}
