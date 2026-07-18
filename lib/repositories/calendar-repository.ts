// ============================================================
// CalendarRepository — Full CRUD for all calendar/booking tables
// ============================================================

// ─── BOOKING CALENDARS ───────────────────────────────────────
export class BookingCalendarsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string }
  ) {
    try {
      let query: any = supabase
        .from('booking_calendars')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .is('deleted_at', null)
        .order('name', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch booking_calendars:', error);
      throw error;
    }
  }

  static async getById(supabase: any, id: string, organizationId: string) {
    try {
      const { data, error } = await supabase
        .from('booking_calendars')
        .select('*')
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch booking_calendar:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('booking_calendars')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create booking_calendar:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('booking_calendars')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update booking_calendar:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('booking_calendars')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete booking_calendar:', error);
      throw error;
    }
  }
}

// ─── BOOKING SERVICES ────────────────────────────────────────
export class BookingServicesRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; calendarId?: string; status?: string }
  ) {
    try {
      let query: any = supabase
        .from('booking_services')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('name', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.calendarId) query = query.eq('calendar_id', filters.calendarId);
      if (filters.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch booking_services:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('booking_services')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create booking_service:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('booking_services')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update booking_service:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('booking_services')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete booking_service:', error);
      throw error;
    }
  }
}

// ─── BOOKABLE ROOMS ──────────────────────────────────────────
export class BookableRoomsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string }
  ) {
    try {
      let query: any = supabase
        .from('bookable_rooms')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('name', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch bookable_rooms:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('bookable_rooms')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create bookable_room:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('bookable_rooms')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update bookable_room:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('bookable_rooms')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete bookable_room:', error);
      throw error;
    }
  }
}

// ─── BOOKABLE EQUIPMENT ──────────────────────────────────────
export class BookableEquipmentRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; status?: string }
  ) {
    try {
      let query: any = supabase
        .from('bookable_equipment')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('name', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch bookable_equipment:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('bookable_equipment')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create bookable_equipment:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('bookable_equipment')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update bookable_equipment:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('bookable_equipment')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete bookable_equipment:', error);
      throw error;
    }
  }
}

// ─── AVAILABILITY SCHEDULES ──────────────────────────────────
export class AvailabilitySchedulesRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string }
  ) {
    try {
      let query: any = supabase
        .from('availability_schedules')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('name', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch availability_schedules:', error);
      throw error;
    }
  }

  static async getWithRules(supabase: any, id: string, organizationId: string) {
    try {
      const { data, error } = await supabase
        .from('availability_schedules')
        .select(`
          *,
          availability_rules (*)
        `)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch schedule with rules:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('availability_schedules')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create availability_schedule:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('availability_schedules')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update availability_schedule:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('availability_schedules')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete availability_schedule:', error);
      throw error;
    }
  }
}

// ─── AVAILABILITY RULES ─────────────────────────────────────
export class AvailabilityRulesRepository {
  static async list(supabase: any, filters: { scheduleId: string }) {
    try {
      const { data, error } = await supabase
        .from('availability_rules')
        .select('*')
        .eq('schedule_id', filters.scheduleId)
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch availability_rules:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('availability_rules')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create availability_rule:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('availability_rules')
        .update(input)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update availability_rule:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string) {
    try {
      const { error } = await supabase
        .from('availability_rules')
        .delete()
        .eq('id', id);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete availability_rule:', error);
      throw error;
    }
  }
}

// ─── CALENDAR BOOKINGS ───────────────────────────────────────
export class CalendarBookingsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      calendarId?: string;
      dateFrom?: string;
      dateTo?: string;
      status?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('calendar_bookings')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('starts_at', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.calendarId) query = query.eq('calendar_id', filters.calendarId);
      if (filters.status) query = query.eq('status', filters.status);
      if (filters.dateFrom) query = query.gte('starts_at', `${filters.dateFrom}T00:00:00`);
      if (filters.dateTo) query = query.lte('starts_at', `${filters.dateTo}T23:59:59`);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch calendar_bookings:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('calendar_bookings')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create calendar_booking:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('calendar_bookings')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update calendar_booking:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('calendar_bookings')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete calendar_booking:', error);
      throw error;
    }
  }
}

// ─── CALENDAR CONNECTIONS ────────────────────────────────────
export class CalendarConnectionsRepository {
  static async list(
    supabase: any,
    filters: { organizationId: string; venueId?: string; active?: boolean }
  ) {
    try {
      let query: any = supabase
        .from('calendar_connections')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('created_at', { ascending: false });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.active !== undefined) query = query.eq('active', filters.active);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch calendar_connections:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('calendar_connections')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create calendar_connection:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('calendar_connections')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update calendar_connection:', error);
      throw error;
    }
  }

  static async delete(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('calendar_connections')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete calendar_connection:', error);
      throw error;
    }
  }
}

// ─── CALENDAR EVENTS (from events table) ─────────────────────
export class CalendarEventsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      dateFrom?: string;
      dateTo?: string;
      status?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('events')
        .select('*')
        .eq('organization_id', filters.organizationId)
        .order('starts_at', { ascending: true });

      if (filters.venueId) query = query.eq('venue_id', filters.venueId);
      if (filters.dateFrom) query = query.gte('starts_at', `${filters.dateFrom}T00:00:00`);
      if (filters.dateTo) query = query.lte('starts_at', `${filters.dateTo}T23:59:59`);
      if (filters.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch events:', error);
      throw error;
    }
  }

  static async create(supabase: any, input: any) {
    try {
      const { data, error } = await supabase
        .from('events')
        .insert([input])
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create event:', error);
      throw error;
    }
  }

  static async update(supabase: any, id: string, organizationId: string, input: any) {
    try {
      const { data, error } = await supabase
        .from('events')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update event:', error);
      throw error;
    }
  }

  static async deleteEvent(supabase: any, id: string, organizationId: string) {
    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);
      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete event:', error);
      throw error;
    }
  }
}

// ─── EXPORT ALL ──────────────────────────────────────────────
export const CalendarRepository = {
  bookingCalendars: BookingCalendarsRepository,
  bookingServices: BookingServicesRepository,
  bookableRooms: BookableRoomsRepository,
  bookableEquipment: BookableEquipmentRepository,
  availabilitySchedules: AvailabilitySchedulesRepository,
  availabilityRules: AvailabilityRulesRepository,
  calendarBookings: CalendarBookingsRepository,
  calendarConnections: CalendarConnectionsRepository,
  calendarEvents: CalendarEventsRepository,
};
