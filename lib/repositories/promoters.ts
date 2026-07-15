export class PromotersRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string; search?: string }
  ) {
    try {
      let query: any = supabase
        .from('promoters')
        .select(`
          id,
          organization_id,
          staff_id,
          code,
          commission_rule,
          active,
          staff_profiles:staff_id (
            profile:profile_id (full_name, phone, email)
          )
        `)
        .eq('organization_id', filters.organizationId)
        .order('code');

      if (filters.status === 'active') {
        query = query.eq('active', true);
      } else if (filters.status === 'inactive') {
        query = query.eq('active', false);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).filter((p: any) => {
        if (!filters.search) return true;
        const search = filters.search.toLowerCase();
        return (
          p.code.toLowerCase().includes(search) ||
          (p.staff_profiles?.profile?.full_name || '').toLowerCase().includes(search)
        );
      });
    } catch (error) {
      console.error('Failed to fetch promoters:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      code: string;
      staff_id?: string;
      commission_rule: any;
      active?: boolean;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('promoters')
        .insert([{ ...input, active: input.active !== false }])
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
    input: Partial<{ code: string; commission_rule: any; active: boolean }>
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
