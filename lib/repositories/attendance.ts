export class AttendanceRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      staffId?: string;
      dateFrom?: string;
      dateTo?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('attendance')
        .select(`
          id,
          shift_id,
          checked_in_at,
          checked_out_at,
          method,
          late_minutes,
          evidence,
          shift:shift_id (
            id,
            staff_id,
            starts_at,
            ends_at,
            section,
            status,
            staff_profiles:staff_id (
              id,
              employee_code,
              profile:profile_id (full_name, phone)
            )
          )
        `)
        .order('checked_in_at', { ascending: false });

      if (filters.staffId) {
        query = query.eq('shift.staff_id', filters.staffId);
      }

      if (filters.dateFrom) {
        query = query.gte('checked_in_at', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('checked_in_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
      throw error;
    }
  }

  static async checkIn(
    supabase: any,
    shiftId: string,
    method: string = 'manual',
    evidence?: any
  ) {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .insert([
          {
            shift_id: shiftId,
            checked_in_at: new Date().toISOString(),
            method,
            evidence: evidence || null,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to check in:', error);
      throw error;
    }
  }

  static async checkOut(
    supabase: any,
    attendanceId: string
  ) {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .update({ checked_out_at: new Date().toISOString() })
        .eq('id', attendanceId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to check out:', error);
      throw error;
    }
  }

  static async getByShift(
    supabase: any,
    shiftId: string
  ) {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('shift_id', shiftId)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows found
      return data || null;
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
      throw error;
    }
  }
}
