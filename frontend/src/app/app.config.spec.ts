import { describe, expect, it } from 'vitest';
import { SUPABASE_CLIENT } from './core/supabase';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('registra o cliente Supabase no token compartilhado', () => {
    const provider = appConfig.providers.find(
      (candidate) =>
        typeof candidate === 'object' &&
        candidate !== null &&
        'provide' in candidate &&
        candidate.provide === SUPABASE_CLIENT,
    );

    expect(provider).toBeDefined();
  });
});
