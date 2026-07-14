export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      venues: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          accent_color: string;
          status: "active" | "inactive";
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["venues"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["venues"]["Insert"]>;
      };
      user_profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: string;
          status: "active" | "inactive";
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["user_profiles"]["Row"], "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>;
      };
      venue_metrics: {
        Row: {
          id: string;
          venue_id: string;
          occupancy_percent: number;
          revenue_aed: number;
          tables_active: number;
          tables_total: number;
          staff_active: number;
          staff_total: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["venue_metrics"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["venue_metrics"]["Insert"]>;
      };
      reservations: {
        Row: {
          id: string;
          venue_id: string;
          guest_id: string;
          table_id: string;
          arrival_time: string;
          departure_time: string | null;
          status: "confirmed" | "pending" | "active" | "completed" | "cancelled";
          value_aed: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["reservations"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["reservations"]["Insert"]>;
      };
      staff: {
        Row: {
          id: string;
          venue_id: string;
          name: string;
          role: string;
          status: "online" | "offline" | "break" | "alert";
          position: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["staff"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["staff"]["Insert"]>;
      };
      alerts: {
        Row: {
          id: string;
          venue_id: string | null;
          title: string;
          message: string;
          priority: "critical" | "warning" | "info" | "approval";
          resolved: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["alerts"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["alerts"]["Insert"]>;
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string;
          venue_id: string;
          action: string;
          details: Json;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["audit_logs"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Insert"]>;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}
