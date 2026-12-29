import type { SupabaseClient } from '@supabase/supabase-js';
import { createDemoSupabaseClient } from '../demo/demoSupabase.js';

export const isDemoMode = true;
export const isSupabaseConfigured = true;

export const supabase: SupabaseClient = createDemoSupabaseClient() as unknown as SupabaseClient;

export async function checkSupabaseHealth(): Promise<{ online: boolean; tablesCreated: boolean; error?: string }> {
  return { online: true, tablesCreated: true };
}
