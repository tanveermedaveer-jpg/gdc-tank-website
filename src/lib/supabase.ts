import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = {
  public: {
    Tables: {
      profiles: { Row: { id: string; role: 'admin' | 'staff' | 'student'; full_name: string | null; created_at: string }; Insert: { id: string; role?: 'admin' | 'staff' | 'student'; full_name?: string | null }; Update: { role?: 'admin' | 'staff' | 'student'; full_name?: string | null } };
      applications: { Row: { id: string; applicant_name: string; email: string; program: string; level: string; tracking_code: string; status: string; payload: Json; created_at: string }; Insert: { applicant_name: string; email: string; program: string; level: string; tracking_code: string; status?: string; payload?: Json }; Update: Partial<{ applicant_name: string; email: string; program: string; level: string; tracking_code: string; status: string; payload: Json }> };
      payments: { Row: { id: string; application_id: string; amount: number; trx_id: string; remarks: string | null; receipt_path: string; status: string; created_at: string }; Insert: { application_id: string; amount: number; trx_id: string; remarks?: string | null; receipt_path: string; status?: string }; Update: Partial<{ amount: number; trx_id: string; remarks: string | null; receipt_path: string; status: string }> };
      notices: { Row: { id: string; title: string; body: string; category: string; is_published: boolean; created_at: string }; Insert: { title: string; body: string; category?: string; is_published?: boolean }; Update: Partial<{ title: string; body: string; category: string; is_published: boolean }> };
      circulars: { Row: { id: string; title: string; file_path: string; created_at: string }; Insert: { title: string; file_path: string }; Update: Partial<{ title: string; file_path: string }> };
      merit_lists: { Row: { id: string; program: string; title: string; file_path: string | null; data: Json; created_at: string }; Insert: { program: string; title: string; file_path?: string | null; data?: Json }; Update: Partial<{ program: string; title: string; file_path: string | null; data: Json }> };
      faculty_members: { Row: { id: string; full_name: string; designation: string; department: string; qualification: string; photo_path: string | null; is_active: boolean; created_at: string }; Insert: { full_name: string; designation: string; department: string; qualification: string; photo_path?: string | null; is_active?: boolean }; Update: Partial<{ full_name: string; designation: string; department: string; qualification: string; photo_path: string | null; is_active: boolean }> };
      gallery_items: { Row: { id: string; title: string; category: string; media_path: string; status: string; created_at: string }; Insert: { title: string; category: string; media_path: string; status?: string }; Update: Partial<{ title: string; category: string; media_path: string; status: string }> };
      audit_logs: { Row: { id: string; actor_id: string | null; action: string; details: Json; created_at: string }; Insert: { actor_id?: string | null; action: string; details?: Json }; Update: never };
    };
    Views: Record<string, never>; Functions: Record<string, never>; Enums: Record<string, never>; CompositeTypes: Record<string, never>;
  };
};

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const isSupabaseConfigured = Boolean(url && anonKey);
export const getSupabaseConfigError = () => isSupabaseConfigured ? '' : 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the deployment environment.';
export const supabase: SupabaseClient<Database> = createClient<Database>(url || 'https://invalid.supabase.co', anonKey || 'missing-anon-key', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
