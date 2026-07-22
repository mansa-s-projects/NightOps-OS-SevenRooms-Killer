export class PromotersRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string; search?: string }
  ) {
    try {
      let query: any = supabase
        .from('promoters')
        .select(`
          *,
          promoter_attributions (
            id,
            revenue,
            commission,
            claimed_at,
            verified_at,
            guest_id,
            reservation_id
          )
        `)
        .eq('organization_id', filters.organizationId)
        .order('created_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Compute aggregate stats per promoter
      const enriched = (data || []).map((p: any) => {
        const attributions = p.promoter_attributions || [];
        const totalRevenue = attributions.reduce((sum: number, a: any) => sum + (parseFloat(a.revenue) || 0), 0);
        const totalCommission = attributions.reduce((sum: number, a: any) => sum + (parseFloat(a.commission) || 0), 0);
        const totalGuests = attributions.length;
        return {
          ...p,
          total_revenue: totalRevenue,
          total_commission: totalCommission,
          total_guests: totalGuests,
        };
      });

      // Client-side search
      if (filters.search) {
        const q = filters.search.toLowerCase();
        return enriched.filter((p: any) =>
          (p.full_name || '').toLowerCase().includes(q) ||
          (p.phone || '').toLowerCase().includes(q) ||
          (p.code || '').toLowerCase().includes(q) ||
          (p.email || '').toLowerCase().includes(q)
        );
      }

      return enriched;
    } catch (error) {
      console.error('Failed to fetch promoters:', error);
      throw error;
    }
  }

  static async getStats(
    supabase: any,
    filters: { organizationId: string; venueId?: string }
  ) {
    try {
      // Get all promoters for this venue
      const promoters = await this.list(supabase, filters);
      const activePromoters = promoters.filter((p: any) => p.status === 'active');

      // Get tonight's bookings (reservations for today linked to promoters)
      const today = new Date().toISOString().slice(0, 10);
      let tonightQuery: any = supabase
        .from('reservations')
        .select('id, guest_count, minimum_spend, deposit_amount, status, promoter_code, guest_id')
        .eq('organization_id', filters.organizationId)
        .gte('arrival_at', `${today}T00:00:00`)
        .lte('arrival_at', `${today}T23:59:59`)
        .not('promoter_code', 'is', null);

      if (filters.venueId) {
        tonightQuery = tonightQuery.eq('venue_id', filters.venueId);
      }

      const { data: tonightData, error: tonightError } = await tonightQuery;
      if (tonightError) throw tonightError;

      // Get all promoter attributions for revenue/commission
      let attribQuery: any = supabase
        .from('promoter_attributions')
        .select('id, revenue, commission, claimed_at, verified_at, promoter_id')
        .eq('organization_id', filters.organizationId);

      if (filters.venueId) {
        attribQuery = attribQuery.eq('venue_id', filters.venueId);
      }

      const { data: attribData, error: attribError } = await attribQuery;
      if (attribError) throw attribError;

      const totalRevenue = (attribData || []).reduce((sum: number, a: any) => sum + (parseFloat(a.revenue) || 0), 0);
      const totalCommission = (attribData || []).reduce((sum: number, a: any) => sum + (parseFloat(a.commission) || 0), 0);
      const totalGuests = (attribData || []).length;
      const tonightBookings = (tonightData || []).length;
      const tonightGuests = (tonightData || []).reduce((sum: number, r: any) => sum + (r.guest_count || 0), 0);

      return {
        activePromoters: activePromoters.length,
        totalPromoters: promoters.length,
        tonightBookings,
        tonightGuests,
        totalGuestsGenerated: totalGuests,
        totalRevenue,
        totalCommissionDue: totalCommission,
        commissionPaid: 0,
        commissionPending: totalCommission,
      };
    } catch (error) {
      console.error('Failed to get promoter stats:', error);
      throw error;
    }
  }

  static async getAttributions(
    supabase: any,
    filters: { organizationId: string; venueId?: string; promoterId: string }
  ) {
    try {
      let query: any = supabase
        .from('promoter_attributions')
        .select(`
          *,
          guest:guest_id (id, full_name, phone, vip_tier),
          reservation:reservation_id (id, arrival_at, guest_count, minimum_spend, deposit_amount, status)
        `)
        .eq('organization_id', filters.organizationId)
        .eq('promoter_id', filters.promoterId)
        .order('claimed_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch promoter attributions:', error);
      throw error;
    }
  }

  static async getBookingHistory(
    supabase: any,
    filters: { organizationId: string; venueId?: string; promoterCode: string }
  ) {
    try {
      let query: any = supabase
        .from('reservations')
        .select(`
          id,
          arrival_at,
          guest_count,
          minimum_spend,
          deposit_amount,
          status,
          notes,
          created_at,
          guest:guest_id (id, full_name, phone, vip_tier)
        `)
        .eq('organization_id', filters.organizationId)
        .eq('promoter_code', filters.promoterCode)
        .order('arrival_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch promoter booking history:', error);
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
      code?: string;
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
      code: string;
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