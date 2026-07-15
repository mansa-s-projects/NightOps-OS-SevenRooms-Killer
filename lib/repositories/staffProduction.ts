import { createClient } from '@supabase/supabase-js';

interface StaffProfile {
  id: string;
  organization_id: string;
  employee_code: string;
  department: string;
  job_title: string;
  employment_status: string;
  performance_score?: number;
  emergency_contact?: any;
  profile?: {
    full_name: string;
    phone?: string;
    email?: string;
    avatar_url?: string;
  };
}

interface CreateStaffInput {
  full_name: string;
  email: string;
  phone: string;
  department: string;
  job_title: string;
  employment_status?: string;
  hireDate?: string;
  emergencyContact?: any;
}

export class StaffProductionRepository {
  static async list(
    supabase: any,
    organizationId: string,
    venueId?: string,
    filters?: {
      department?: string;
      status?: string;
      search?: string;
    }
  ) {
    try {
      let query: any = supabase
        .from('staff_profiles')
        .select(`
          id,
          organization_id,
          employee_code,
          department,
          job_title,
          employment_status,
          performance_score,
          emergency_contact,
          profile:profile_id (
            full_name,
            phone,
            email:auth_users.email
          )
        `)
        .eq('organization_id', organizationId)
        .order('department');

      if (filters?.department) {
        query = query.eq('department', filters.department);
      }

      if (filters?.status) {
        query = query.eq('employment_status', filters.status);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data || []).filter((staff: any) => {
        if (filters?.search) {
          const searchTerm = filters.search.toLowerCase();
          const fullName = (staff.profile?.full_name || '').toLowerCase();
          const email = (staff.profile?.email || '').toLowerCase();
          const phone = (staff.profile?.phone || '').toLowerCase();
          return (
            fullName.includes(searchTerm) ||
            email.includes(searchTerm) ||
            phone.includes(searchTerm)
          );
        }
        return true;
      });
    } catch (error) {
      console.error('Failed to fetch staff:', error);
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
        .from('staff_profiles')
        .select(`
          *,
          profile:profile_id (*)
        `)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch staff:', error);
      throw error;
    }
  }

  static async create(
    supabase: any,
    input: CreateStaffInput & { organization_id: string },
    userId?: string
  ) {
    try {
      const employeeCode = `EMP${Date.now().toString().slice(-8).toUpperCase()}`;

      const { data, error } = await supabase
        .from('staff_profiles')
        .insert([
          {
            organization_id: input.organization_id,
            employee_code: employeeCode,
            department: input.department,
            job_title: input.job_title,
            employment_status: input.employment_status || 'active',
            emergency_contact: input.emergencyContact || null,
            profile_id: userId,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to create staff:', error);
      throw error;
    }
  }

  static async update(
    supabase: any,
    id: string,
    organizationId: string,
    input: Partial<CreateStaffInput>
  ) {
    try {
      const updateData: any = {};
      if (input.department) updateData.department = input.department;
      if (input.job_title) updateData.job_title = input.job_title;
      if (input.employment_status) updateData.employment_status = input.employment_status;
      if (input.emergencyContact) updateData.emergency_contact = input.emergencyContact;

      const { data, error } = await supabase
        .from('staff_profiles')
        .update(updateData)
        .eq('id', id)
        .eq('organization_id', organizationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update staff:', error);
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
        .from('staff_profiles')
        .delete()
        .eq('id', id)
        .eq('organization_id', organizationId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete staff:', error);
      throw error;
    }
  }
}
