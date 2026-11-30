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

interface AccountRequestPayloadRow extends EmployeePayloadRow {
  change_type: 'email' | 'password';
  status: 'pending' | 'approved' | 'rejected';
}

interface LiveReceiptRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  user_name: string;
  vendor: string;
  amount: number;
  vat_amount: number;
  currency: string;
  category: string;
  project_name: string | null;
  receipt_date: string;
  image_url: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

interface LivePettyCashRow extends LiveReceiptRow {
  receipt_id: string | null;
}

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      projects: Table<PayloadRow>;
      petty_cash_allocations: Table<EmployeePayloadRow>;
      receipts: Table<LiveReceiptRow>;
      petty_cash: Table<LivePettyCashRow>;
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

const DEFAULT_SUPABASE_URL = 'https://sdhuzssagvclgdjtzvrx.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkaHV6c3NhZ2dkanR6dnJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzgyNzIsImV4cCI6MjExMTU1NDI3Mn0._TcysBeRgcv6jJ4PzjYAVKj-uHjd1PEQncxJ28gCbKQ';
const configuredSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const configuredSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const SUPABASE_URL = configuredSupabaseUrl.startsWith('https://')
  ? configuredSupabaseUrl
  : DEFAULT_SUPABASE_URL;
const SUPABASE_ANON_KEY = configuredSupabaseAnonKey.length > 20
  ? configuredSupabaseAnonKey
  : DEFAULT_SUPABASE_ANON_KEY;

let client: SupabaseClient<Database> | null = null;

try {
  client = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });
} catch (error) {
  console.error('Unable to initialize Supabase; cloud sign-in is unavailable.', error);
}

export const isSupabaseConfigured = client !== null;
export const supabase = client;
