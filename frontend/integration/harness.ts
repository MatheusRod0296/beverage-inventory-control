import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface LocalSupabaseEnv {
  apiUrl: string;
  anonKey: string;
  serviceRoleKey: string;
}

let cachedEnv: LocalSupabaseEnv | null = null;

export function readLocalSupabaseEnv(): LocalSupabaseEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
  const output = execSync('npx --yes supabase@3.6.0 status -o env', {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const values = new Map<string, string>();
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)="(.*)"$/);
    if (match) {
      values.set(match[1], match[2]);
    }
  }

  const apiUrl = values.get('API_URL');
  const anonKey = values.get('ANON_KEY');
  const serviceRoleKey = values.get('SERVICE_ROLE_KEY');

  if (!apiUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Supabase local indisponível. Rode `npx supabase start` antes dos testes de integração.');
  }

  cachedEnv = { apiUrl, anonKey, serviceRoleKey };
  return cachedEnv;
}

export function createAdminClient(env: LocalSupabaseEnv = readLocalSupabaseEnv()): SupabaseClient {
  return createClient(env.apiUrl, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createAnonClient(env: LocalSupabaseEnv = readLocalSupabaseEnv()): SupabaseClient {
  return createClient(env.apiUrl, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function uniqueEmail(prefix = 'teste'): string {
  return `${prefix}-${randomUUID()}@example.com`;
}

export async function createTestUser(
  admin: SupabaseClient,
  email: string,
  password = 'senha-forte-123',
): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    throw error;
  }

  return data.user.id;
}

export async function signInAs(email: string, password = 'senha-forte-123'): Promise<SupabaseClient> {
  const client = createAnonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    throw error;
  }

  return client;
}

export async function resetData(admin: SupabaseClient = createAdminClient()): Promise<void> {
  const everything = '00000000-0000-0000-0000-000000000000';
  await admin.from('inventory_items').delete().neq('id', everything);
  await admin.from('products').delete().neq('id', everything);
  await admin.from('categories').delete().neq('id', everything);
}
