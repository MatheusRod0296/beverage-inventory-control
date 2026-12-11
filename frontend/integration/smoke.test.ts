import { describe, expect, it } from 'vitest';
import {
  createAdminClient,
  createAnonClient,
  readLocalSupabaseEnv,
  uniqueEmail,
} from './harness';

describe('Supabase local', () => {
  it('responde e autentica um usuário de teste', async () => {
    const env = readLocalSupabaseEnv();
    const admin = createAdminClient(env);
    const email = uniqueEmail('smoke');
    const password = 'senha-forte-123';

    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    expect(created.error).toBeNull();
    expect(created.data.user?.id).toBeTruthy();

    const anon = createAnonClient(env);
    const signedIn = await anon.auth.signInWithPassword({ email, password });

    expect(signedIn.error).toBeNull();
    expect(signedIn.data.session?.access_token).toBeTruthy();

    await admin.auth.admin.deleteUser(created.data.user!.id);
  });
});
