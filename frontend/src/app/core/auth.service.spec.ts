import { TestBed } from '@angular/core/testing';
import type { AuthChangeEvent, Session, SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { SUPABASE_CLIENT } from './supabase';

type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

const fakeSession = { access_token: 'token', user: { id: 'user-1', email: 'a@b.com' } } as unknown as Session;

let listeners: AuthListener[];
let auth: {
  onAuthStateChange: ReturnType<typeof vi.fn>;
  getSession: ReturnType<typeof vi.fn>;
  signInWithPassword: ReturnType<typeof vi.fn>;
  signOut: ReturnType<typeof vi.fn>;
};

function createService(): AuthService {
  auth = {
    onAuthStateChange: vi.fn((listener: AuthListener) => {
      listeners.push(listener);
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    }),
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: { session: fakeSession, user: fakeSession.user }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
  };

  TestBed.configureTestingModule({
    providers: [AuthService, { provide: SUPABASE_CLIENT, useValue: { auth } as unknown as SupabaseClient }],
  });

  return TestBed.inject(AuthService);
}

beforeEach(() => {
  listeners = [];
  TestBed.resetTestingModule();
});

describe('AuthService', () => {
  it('restaura a sessão inicial e marca initialized', async () => {
    const service = createService();
    auth.getSession.mockResolvedValue({ data: { session: fakeSession }, error: null });

    expect(service.initialized()).toBe(false);
    await service.waitForInit();

    expect(service.session()).toBe(fakeSession);
    expect(service.user()).toBe(fakeSession.user);
    expect(service.initialized()).toBe(true);
  });

  it('executa getSession apenas uma vez em waitForInit', async () => {
    const service = createService();
    auth.getSession.mockResolvedValue({ data: { session: fakeSession }, error: null });

    await Promise.all([service.waitForInit(), service.waitForInit(), service.waitForInit()]);

    expect(auth.getSession).toHaveBeenCalledTimes(1);
  });

  it('autentica com e-mail e senha e atualiza a sessão', async () => {
    const service = createService();

    await service.signIn('a@b.com', 'segredo');

    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.com', password: 'segredo' });
    expect(service.session()).toBe(fakeSession);
  });

  it('propaga erro de login sem definir sessão', async () => {
    const service = createService();
    const error = { code: 'invalid_credentials', message: 'Invalid login credentials' };
    auth.signInWithPassword.mockResolvedValue({ data: { session: null, user: null }, error });

    await expect(service.signIn('a@b.com', 'errada')).rejects.toBe(error);
    expect(service.session()).toBeNull();
  });

  it('atualiza a sessão quando o estado de autenticação muda', () => {
    const service = createService();
    expect(listeners).toHaveLength(1);

    listeners[0]('SIGNED_IN', fakeSession);
    expect(service.session()).toBe(fakeSession);

    listeners[0]('SIGNED_OUT', null);
    expect(service.session()).toBeNull();
    expect(service.user()).toBeNull();
  });

  it('encerra a sessão ao sair', async () => {
    const service = createService();
    listeners[0]('SIGNED_IN', fakeSession);

    await service.signOut();

    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(service.session()).toBeNull();
  });

  it('propaga erro ao sair', async () => {
    const service = createService();
    const error = { message: 'falha' };
    auth.signOut.mockResolvedValue({ error });

    await expect(service.signOut()).rejects.toBe(error);
  });

  it('zera a sessão quando a restauração falha', async () => {
    const service = createService();
    auth.getSession.mockRejectedValue(new Error('network'));

    await service.waitForInit();

    expect(service.session()).toBeNull();
    expect(service.initialized()).toBe(true);
  });
});
