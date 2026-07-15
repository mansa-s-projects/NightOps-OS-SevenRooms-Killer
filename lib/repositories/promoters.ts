export class PromotersRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string }
  ) {
    try {
      let query: any = supabase
        .from('promoters')
        .select(`
          id,
          organization_id,
          venue_id,
          full_name,
          phone,
          email,
          commission_rate,
          status,
          created_at
        `)
        .eq('organization_id', filters.organizationId)
        .order('created_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Failed to fetch promoters:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      full_name: string;
      phone: string;
      email?: string;
      commission_rate?: number;
      status?: string;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('promoters')
        .insert([{ ...input, status: input.status || 'active' }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create promoter:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<{
      full_name: string;
      phone: string;
      email: string;
      commission_rate: number;
      status: string;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('promoters')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update promoter:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('promoters')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete promoter:', error);
      throw error;
    }
  }
}
