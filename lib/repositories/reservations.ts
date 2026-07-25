import { createClient } from '@supabase/supabase-js';

/**
 * Reservation repository with comprehensive filtering, status management,
 * and expanded data access for the full Reservations page spec.
 */
export interface ReservationFilters {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  tableId?: string;
  promoterId?: string;
  eventId?: string;
  guestCount?: number;
  minSpend?: number;
  organizationId?: string;
}

export interface CreateReservationInput {
  guest_name?: string;
  contact_phone?: string;
  contact_email?: string;
  reservation_date?: string;
  guest_count?: number;
  status?: string;
  table_id?: string;
  table_name?: string;
  promoter_name?: string;
  promoter_id?: string;
  event_name?: string;
  event_id?: string;
  minimum_spend?: number;
  deposit_amount?: number;
  deposit_status?: string;
  notes?: string;
  staff_notes?: string;
  special_requests?: string;
  conversation_summary?: string;
  confirmation_status?: string;
  is_vip?: boolean;
  is_birthday?: boolean;
  celebration_type?: string;
  preferred_contact_method?: string;
  country_code?: string;
  source?: string;
  venue_slug?: string;
  organization_id?: string;
}

export interface StatusUpdateInput {
  status: string;
  status_changed_at?: string;
  changed_by?: string;
}

export class ReservationsRepository {
  static async list(supabase: any, filters: ReservationFilters = {}) {
    try {
      let query: any = supabase
        .from('reservations')
        .select('*')
        .order('reservation_date', { ascending: false });

      // Apply filters
      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte('reservation_date', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('reservation_date', `${filters.dateTo}T23:59:59`);
      }

      if (filters.search) {
        const searchTerm = `%${filters.search}%`;
        query = query.or(
          `guest_name.ilike.${searchTerm},contact_phone.ilike.${searchTerm},contact_email.ilike.${searchTerm},notes.ilike.${searchTerm},conversation_summary.ilike.${searchTerm},reference_code.ilike.${searchTerm}`
        );
      }

      if (filters.tableId) {
        query = query.eq('table_id', filters.tableId);
      }

      if (filters.promoterId) {
        query = query.eq('promoter_id', filters.promoterId);
      }

      if (filters.eventId) {
        query = query.eq('event_id', filters.eventId);
      }

      if (filters.guestCount) {
        query = query.gte('guest_count', filters.guestCount);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch reservations:', error);
      throw error;
    }
  }

  static async getById(supabase: any, id: string) {
    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch reservation:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: CreateReservationInput) {
    try {
      const { data, error } = await supabase
        .from('reservations')
        .insert([input])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create reservation:', error);
      throw error;
    }
  }

  static async update(
      supabase: any,
      id: string,
      input: Partial<CreateReservationInput>
    ) {
      try {
        const { data, error } = await supabase
          .from('reservations')
          .update(input)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } catch (error) {
        console.error('Failed to update reservation:', error);
        throw error;
      }
    }

    static async updateStatus(
    supabase: any,
    id: string,
    statusUpdate: StatusUpdateInput
  ) {
    try {
      const record: any = {
        status: statusUpdate.status,
        status_changed_at: statusUpdate.status_changed_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (statusUpdate.changed_by) {
        record.status_changed_by = statusUpdate.changed_by;
      }

      const { data, error } = await supabase
        .from('reservations')
        .update(record)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update reservation status:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string) {
    try {
      const { error } = await supabase
        .from('reservations')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete reservation:', error);
      throw error;
    }
  }

  static async getSummaryStats(supabase: any, filters: { organizationId?: string; dateFrom?: string; dateTo?: string } = {}) {
    try {
      const query: any = supabase
        .from('reservations')
        .select('status, guest_count, minimum_spend, deposit_amount', { count: 'exact' });

      const { data, error, count } = await query;
      if (error) throw error;

      const rows = data || [];
      const total = rows.length;
      const pending = rows.filter((r: any) => r.status === 'pending').length;
      const confirmed = rows.filter((r: any) => r.status === 'confirmed').length;
      const seated = rows.filter((r: any) => r.status === 'seated' || r.status === 'arrived').length;
      const cancelled = rows.filter((r: any) => r.status === 'cancelled').length;
      const noShow = rows.filter((r: any) => r.status === 'no_show').length;
      const paid = rows.filter((r: any) => r.status === 'paid' || r.status === 'completed').length;
      const expectedGuests = rows
        .filter((r: any) => !['cancelled', 'no_show'].includes(r.status))
        .reduce((sum: number, r: any) => sum + (r.guest_count || 0), 0);
      const estimatedRevenue = rows
        .filter((r: any) => !['cancelled', 'no_show'].includes(r.status))
        .reduce((sum: number, r: any) => sum + ((r.minimum_spend || 0) + (r.deposit_amount || 0)), 0);

      return {
        total,
        pending,
        confirmed,
        seated,
        cancelled,
        noShow,
        paid,
        expectedGuests,
        estimatedRevenue,
      };
    } catch (error) {
      console.error('Failed to get summary stats:', error);
      throw error;
    }
  }

  static async checkTableAvailability(
    supabase: any,
    tableId: string,
    reservationDate: string,
    excludeReservationId?: string
  ) {
    try {
      const dateStart = new Date(reservationDate);
      const dateEnd = new Date(dateStart.getTime() + 3 * 60 * 60 * 1000); // 3hr window

      let query: any = supabase
        .from('reservations')
        .select('id, guest_name, reservation_date, guest_count')
        .eq('table_id', tableId)
        .not('status', 'in', '("cancelled","no_show")')
        .gte('reservation_date', dateStart.toISOString())
        .lte('reservation_date', dateEnd.toISOString());

      if (excludeReservationId) {
        query = query.neq('id', excludeReservationId);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).length === 0;
    } catch (error) {
      console.error('Failed to check table availability:', error);
      return false;
    }
  }

  static async getDailyCounts(supabase: any, dateFrom: string, dateTo: string) {
    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('reservation_date, status, guest_count, minimum_spend, deposit_amount')
        .gte('reservation_date', `${dateFrom}T00:00:00`)
        .lte('reservation_date', `${dateTo}T23:59:59`);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to get daily counts:', error);
      throw error;
    }
  }
}