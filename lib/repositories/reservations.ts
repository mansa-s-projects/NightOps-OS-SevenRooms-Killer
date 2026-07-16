import { createClient } from '@supabase/supabase-js';

/**
 * NOTE: Adapted to the LIVE `reservations` table schema (option B).
 * The live table is a flat shape WITHOUT venue_id / organization_id /
 * guest_id / table_id / party_size / arrival_at / minimum_spend / notes:
 *   id, reservation_date, guest_count, contact_phone, conversation_summary,
 *   status, session_token, client_ip_range, created_at
 * RLS on `reservations` restricts reads to the platform owner (see
 * supabase/migrations/004_rls_policies_core.sql), so this repository is
 * org-global and cannot be scoped per-venue.
 */
interface ReservationFilters {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

interface CreateReservationInput {
  contact_phone?: string;
  guest_count?: number;
  reservation_date?: string;
  status?: string;
  conversation_summary?: string;
}

export class ReservationsRepository {
  static async list(supabase: any, filters: ReservationFilters = {}) {
    try {
      let query: any = supabase
        .from('reservations')
        .select(
          'id, reservation_date, guest_count, contact_phone, conversation_summary, status, session_token, created_at'
        )
        .order('reservation_date', { ascending: false });

      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte('reservation_date', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('reservation_date', `${filters.dateTo}T23:59:59`);
      }

      if (filters.search) {
        query = query.ilike('contact_phone', `%${filters.search}%`);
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
}
