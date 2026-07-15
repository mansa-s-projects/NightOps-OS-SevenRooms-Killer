import { createClient } from '@supabase/supabase-js';

interface ReservationFilters {
  status?: string;
  venueId?: string;
  organizationId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

interface CreateReservationInput {
  guest_id: string;
  table_id?: string;
  party_size: number;
  arrival_at: string;
  minimum_spend?: number;
  deposit_amount?: number;
  status?: string;
  notes?: string;
}

export class ReservationsRepository {
  static async list(
    supabase: any,
    filters: ReservationFilters
  ) {
    try {
      let query: any = supabase
        .from('reservations')
        .select(`
          id,
          guest_id,
          table_id,
          party_size,
          arrival_at,
          minimum_spend,
          deposit_amount,
          status,
          notes,
          created_at,
          guest_profiles (
            id,
            full_name,
            phone,
            email
          ),
          floor_tables (
            id,
            code,
            section
          ),
          night_sessions (
            id,
            name,
            business_date
          )
        `)
        .order('arrival_at', { ascending: false });

      if (filters.organizationId) {
        query = query.eq('organization_id', filters.organizationId);
      }

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte('arrival_at', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('arrival_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch reservations:', error);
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
        .from('reservations')
        .select(`
          *,
          guest_profiles (*),
          floor_tables (*),
          night_sessions (*)
        `)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch reservation:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: any
  ) {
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
    organizationId: string,
    input: Partial<CreateReservationInput>
  ) {
    try {
      const { data, error } = await supabase
        .from('reservations')
        .update(input)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update reservation:', error);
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
        .from('reservations')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete reservation:', error);
      throw error;
    }
  }
}
