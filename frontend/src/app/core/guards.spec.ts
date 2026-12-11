import { TestBed } from '@angular/core/testing';
import {
  Router,
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  type RouterStateSnapshot,
  type UrlTree,
} from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { authGuard, guestGuard } from './guards';

let fakeAuth: {
  waitForInit: ReturnType<typeof vi.fn>;
  sessionValue: unknown;
  session: () => unknown;
};
let createUrlTree: ReturnType<typeof vi.fn>;

function runGuard(guard: CanActivateFn): Promise<boolean | UrlTree> {
  return TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  ) as Promise<boolean | UrlTree>;
}

beforeEach(() => {
  TestBed.resetTestingModule();

  fakeAuth = {
    waitForInit: vi.fn(async () => undefined),
    sessionValue: null,
    session: () => fakeAuth.sessionValue,
  };
  createUrlTree = vi.fn((commands: string[]) => ({ url: commands.join('/') }));

  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: fakeAuth },
      { provide: Router, useValue: { createUrlTree } },
    ],
  });
});

describe('authGuard', () => {
  it('libera a rota quando há sessão', async () => {
    fakeAuth.sessionValue = { access_token: 'tok' };

    const result = await runGuard(authGuard);

    expect(fakeAuth.waitForInit).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
    expect(createUrlTree).not.toHaveBeenCalled();
  });

  it('redireciona para /login sem sessão', async () => {
    const result = await runGuard(authGuard);

    expect(fakeAuth.waitForInit).toHaveBeenCalledTimes(1);
    expect(createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toEqual({ url: '/login' });
  });

  it('aguarda a restauração antes de avaliar a sessão', async () => {
    let resolveInit!: () => void;
    fakeAuth.waitForInit.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveInit = resolve;
      }),
    );
    fakeAuth.sessionValue = null;

    const pending = runGuard(authGuard);
    fakeAuth.sessionValue = { access_token: 'tok' };
    resolveInit();

    await expect(pending).resolves.toBe(true);
  });
});

describe('guestGuard', () => {
  it('redireciona usuário autenticado para a raiz', async () => {
    fakeAuth.sessionValue = { access_token: 'tok' };

    const result = await runGuard(guestGuard);

    expect(createUrlTree).toHaveBeenCalledWith(['/']);
    expect(result).toEqual({ url: '/' });
  });

  it('libera /login sem sessão', async () => {
    const result = await runGuard(guestGuard);

    expect(fakeAuth.waitForInit).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
    expect(createUrlTree).not.toHaveBeenCalled();
  });
});
