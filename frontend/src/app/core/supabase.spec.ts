import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';

const { clientMock, createClientMock } = vi.hoisted(() => {
  const client = { auth: {} };
  return { clientMock: client, createClientMock: vi.fn(() => client) };
});

vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }));

import { SUPABASE_CLIENT, createSupabaseClient, provideSupabase } from './supabase';

describe('supabase provider', () => {
  it('cria o cliente com URL, anon key e opções de sessão', () => {
    const client = createSupabaseClient();

    expect(client).toBe(clientMock);
    expect(createClientMock).toHaveBeenCalledWith(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  });

  it('aponta para o Supabase local', () => {
    expect(environment.supabaseUrl).toBe('http://127.0.0.1:54321');
  });

  it('fornece o cliente via injeção de dependência', () => {
    TestBed.configureTestingModule({
      providers: [provideSupabase(clientMock as unknown as SupabaseClient)],
    });

    expect(TestBed.inject(SUPABASE_CLIENT)).toBe(clientMock);
  });
});
