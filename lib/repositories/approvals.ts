export class ApprovalsRepository {
  static async list(
    supabase: any,
    filters: {
      organizationId: string;
      venueId?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('approval_requests')
        .select(`
          id,
          organization_id,
          venue_id,
          requester_id,
          request_type,
          amount,
          payload,
          status,
          decided_by,
          decision_reason,
          decided_at,
          created_at,
          profiles:requester_id (full_name, email)
        `)
        .eq('organization_id', filters.organizationId)
        .order('created_at', { ascending: false });

      if (filters.venueId) {
        query = query.eq('venue_id', filters.venueId);
      }

      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      if (filters.dateFrom) {
        query = query.gte('created_at', `${filters.dateFrom}T00:00:00`);
      }

      if (filters.dateTo) {
        query = query.lte('created_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch approvals:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: {
      organization_id: string;
      venue_id: string;
      requester_id: string;
      request_type: string;
      amount?: number;
      payload: any;
    }
  ) {
    try {
      const { data, error } = await supabase
        .from('approval_requests')
        .insert([{ ...input, status: 'pending' }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create approval request:', error);
      throw error;
    }
  }

  static async approve(
    supabase: any,
    id: string,
    organizationId: string,
    decidedBy: string,
    reason?: string
  ) {
    try {
      const { data, error } = await supabase
        .from('approval_requests')
        .update({
          status: 'approved',
          decided_by: decidedBy,
          decision_reason: reason,
          decided_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to approve:', error);
      throw error;
    }
  }

  static async reject(
    supabase: any,
    id: string,
    organizationId: string,
    decidedBy: string,
    reason: string
  ) {
    try {
      const { data, error } = await supabase
        .from('approval_requests')
        .update({
          status: 'rejected',
          decided_by: decidedBy,
          decision_reason: reason,
          decided_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to reject:', error);
      throw error;
    }
  }
}
