import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row extends Record<string, unknown>> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

interface ProfileRow extends Record<string, unknown> {
  id: string;
  auth_user_id: string;
  email: string;
  name: string;
  name_ar: string;
  role: 'admin' | 'employee';
  phone: string;
  hire_date: string | null;
  petty_cash_limit: number;
  is_active: boolean;
  can_edit_transactions: boolean;
  payload: Json;
  created_at: string;
  updated_at: string;
}

interface PayloadRow extends Record<string, unknown> {
  id: string;
  payload: Json;
  updated_at: string;
}

interface EmployeePayloadRow extends PayloadRow {
  employee_id: string;
}

interface ReceiptPayloadRow extends EmployeePayloadRow {
  project_id: string | null;
  attachment_path: string | null;
}

interface AccountRequestPayloadRow extends EmployeePayloadRow {
  change_type: 'email' | 'password';
  status: 'pending' | 'approved' | 'rejected';
}

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      projects: Table<PayloadRow>;
      petty_cash_allocations: Table<EmployeePayloadRow>;
      receipts: Table<ReceiptPayloadRow>;
      account_change_requests: Table<AccountRequestPayloadRow>;
    };
    Views: Record<string, never>;
    Functions: {
      sync_current_profile_auth_id: {
        Args: Record<string, never>;
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  '';

let client: SupabaseClient<Database> | null = null;

if (supabaseUrl && supabaseKey) {
  try {
    client = createClient<Database>(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  } catch (error) {
    console.error('Unable to initialize Supabase. Falling back to local sign-in.', error);
  }
}

export const isSupabaseConfigured = client !== null;
export const supabase = client;
