import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { SUPABASE_CLIENT, createSupabaseClient, provideSupabase } from './supabase';

const clientMock = { auth: {} } as unknown as SupabaseClient;
const options = {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
};

describe('createSupabaseClient', () => {
  it('cria o cliente com URL, anon key e opções de sessão', () => {
    const factory = vi.fn(() => clientMock);

    const client = createSupabaseClient(
      'http://127.0.0.1:54321',
      'anon-key',
      factory,
    );

    expect(client).toBe(clientMock);
    expect(factory).toHaveBeenCalledWith('http://127.0.0.1:54321', 'anon-key', options);
  });

  it('usa os valores do environment por padrão', () => {
    const factory = vi.fn(() => clientMock);

    createSupabaseClient(undefined, undefined, factory);

    expect(factory).toHaveBeenCalledWith(environment.supabaseUrl, environment.supabaseAnonKey, options);
  });

  it('aponta para o Supabase local', () => {
    expect(environment.supabaseUrl).toBe('http://127.0.0.1:54321');
  });
});

describe('provideSupabase', () => {
  it('registra o cliente sob o token SUPABASE_CLIENT', () => {
    expect(provideSupabase(clientMock)).toEqual({ provide: SUPABASE_CLIENT, useValue: clientMock });
  });
});
