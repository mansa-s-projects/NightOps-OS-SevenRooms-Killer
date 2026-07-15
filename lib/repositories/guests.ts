export class GuestsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      vipTier?: string;
      search?: string;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('guest_profiles')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('full_name');

      if (error) throw error;

      return (data || []).filter((g: any) => {
        if (!filters.search && !filters.vipTier) return true;
        if (filters.vipTier && g.vip_tier !== filters.vipTier) return false;
        if (filters.search) {
          const search = filters.search.toLowerCase();
          return (
            g.full_name.toLowerCase().includes(search) ||
            g.phone.includes(search) ||
            (g.email || '').toLowerCase().includes(search)
          );
        }
        return true;
      });
    } catch (error) {
      console.error('Failed to fetch guests:', error);
      throw error;
    }
  }

  static async getById(supabase: any, id: string, organizationId: string) {
    try {
      const { data, error } = await supabase
        .from('guest_profiles')
        .select('*')
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch guest:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      full_name: string;
      phone: string;
      email?: string;
      birthday?: string;
      vip_tier?: string;
      preferences?: any;
      consent?: any;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('guest_profiles')
        .insert([input])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create guest:', error);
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
      birthday: string;
      vip_tier: string;
      preferences: any;
      consent: any;
      lifetime_value: number;
    }>
  ) {
    try {
      const { data, error } = await supabase
        .from('guest_profiles')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update guest:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('guest_profiles')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete guest:', error);
      throw error;
    }
  }
}
