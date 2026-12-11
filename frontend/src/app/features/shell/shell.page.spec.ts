import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth.service';
import { ShellPage } from './shell.page';

let signOut: ReturnType<typeof vi.fn>;

function createPage() {
  signOut = vi.fn(async () => undefined);

  TestBed.configureTestingModule({
    imports: [ShellPage],
    providers: [{ provide: AuthService, useValue: { signOut } }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(ShellPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('ShellPage', () => {
  it('renderiza navegação e o outlet', () => {
    const fixture = createPage();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('nav')?.textContent).toContain('Dashboard');
    expect(element.querySelector('nav')?.textContent).toContain('Produtos');
    expect(element.querySelector('nav')?.textContent).toContain('Categorias');
    expect(element.querySelector('nav')?.textContent).toContain('Inventário');
    const links = Array.from(element.querySelectorAll('nav a')).map((link) =>
      link.getAttribute('href'),
    );
    expect(links).toEqual(['/dashboard', '/products', '/categories', '/inventory']);
    expect(element.querySelector('router-outlet')).toBeTruthy();
    expect(element.querySelector('.app-sidebar button')?.textContent).toContain('Sair');
    expect(element.querySelectorAll('nav a i.bi').length).toBeGreaterThanOrEqual(4);
  });

  it('alterna o menu mobile e reflete o estado acessível', () => {
    const fixture = createPage();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.app-mobile-nav')).toBeNull();

    const toggle = element.querySelector('.app-topbar button') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    toggle.click();
    fixture.detectChanges();

    expect(element.querySelector('.app-mobile-nav')).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    toggle.click();
    fixture.detectChanges();

    expect(element.querySelector('.app-mobile-nav')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('chama signOut e redireciona para o login', async () => {
    const fixture = createPage();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    await fixture.componentInstance.logout();

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('ignora clique duplo enquanto sai', async () => {
    const fixture = createPage();
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    let resolveSignOut!: () => void;
    signOut.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSignOut = resolve;
      }),
    );

    const first = fixture.componentInstance.logout();
    const second = fixture.componentInstance.logout();
    resolveSignOut();
    await Promise.all([first, second]);

    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
