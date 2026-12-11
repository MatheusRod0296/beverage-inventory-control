import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth.service';
import { LoginPage } from './login.page';

let signIn: ReturnType<typeof vi.fn>;
let navigateByUrl: ReturnType<typeof vi.fn>;

function createPage() {
  signIn = vi.fn(async () => undefined);
  navigateByUrl = vi.fn(async () => true);

  TestBed.configureTestingModule({
    imports: [LoginPage],
    providers: [
      { provide: AuthService, useValue: { signIn } },
      { provide: Router, useValue: { navigateByUrl } },
    ],
  });

  const fixture = TestBed.createComponent(LoginPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('LoginPage', () => {
  it('autentica com e-mail e senha e navega para o dashboard', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;

    component.form.setValue({ email: 'a@b.com', password: 'segredo' });
    await component.submit();

    expect(signIn).toHaveBeenCalledWith('a@b.com', 'segredo');
    expect(navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('mostra erro de credenciais e não navega', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    signIn.mockRejectedValue({ code: 'invalid_credentials' });

    component.form.setValue({ email: 'a@b.com', password: 'errada' });
    await component.submit();
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('E-mail ou senha inválidos.');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('não envia formulário inválido', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;

    component.form.setValue({ email: 'invalido', password: '' });
    await component.submit();

    expect(signIn).not.toHaveBeenCalled();
  });

  it('desabilita o botão enquanto a requisição está pendente', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    let resolveLogin!: () => void;
    signIn.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveLogin = resolve;
      }),
    );

    component.form.setValue({ email: 'a@b.com', password: 'segredo' });
    const pending = component.submit();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    resolveLogin();
    await pending;
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
  });
});
