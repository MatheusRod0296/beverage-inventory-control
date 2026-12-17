import { describe, expect, it } from 'vitest';
import { authGuard, guestGuard } from './core/guards';
import { routes } from './app.routes';

describe('app routes', () => {
  it('protege o shell e libera o login apenas para visitantes', () => {
    const login = routes.find((route) => route.path === 'login');
    const shell = routes.find((route) => route.path === '');

    expect(login?.canActivate).toContain(guestGuard);
    expect(shell?.canActivate).toContain(authGuard);
  });

  it('expõe o cardápio como rota pública', () => {
    const menu = routes.find((route) => route.path === 'cardapio');

    expect(menu).toBeDefined();
    expect(menu?.canActivate).toBeUndefined();
  });

  it('registra as páginas filhas do shell', () => {
    const shell = routes.find((route) => route.path === '');
    const children = shell?.children ?? [];
    const paths = children.map((child) => child.path);

    expect(paths).toContain('dashboard');
    expect(paths).toContain('products');
    expect(paths).toContain('categories');
    expect(paths).toContain('inventory');
    expect(children.find((child) => child.path === '')?.redirectTo).toBe('dashboard');
  });

  it('redireciona rotas desconhecidas para a raiz', () => {
    const wildcard = routes.find((route) => route.path === '**');

    expect(wildcard?.redirectTo).toBe('');
  });
});
