import { InjectionToken, type Provider } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

export const SUPABASE_CLIENT = new InjectionToken<SupabaseClient>('SUPABASE_CLIENT');

export function createSupabaseClient(
  url: string = environment.supabaseUrl,
  anonKey: string = environment.supabaseAnonKey,
): SupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

export function provideSupabase(client: SupabaseClient = createSupabaseClient()): Provider {
  return { provide: SUPABASE_CLIENT, useValue: client };
}
