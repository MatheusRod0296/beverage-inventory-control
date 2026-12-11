import { describe, expect, it } from 'vitest';
import { describeError } from './errors';

describe('describeError', () => {
  it('traduz credenciais inválidas', () => {
    expect(describeError({ code: 'invalid_credentials' }, 'fallback')).toBe('E-mail ou senha inválidos.');
    expect(describeError({ message: 'Invalid login credentials' }, 'fallback')).toBe('E-mail ou senha inválidos.');
  });

  it('traduz nome duplicado', () => {
    expect(describeError({ code: '23505' }, 'fallback')).toBe('Já existe um registro com esse nome.');
  });

  it('traduz erros de categoria', () => {
    expect(describeError({ code: 'CT001' }, 'fallback')).toBe('Categoria possui produtos ativos.');
    expect(describeError({ code: 'CT002' }, 'fallback')).toBe('Categoria não encontrada.');
    expect(describeError({ code: 'CT003' }, 'fallback')).toBe(
      'Categoria indisponível para cadastro de produto.',
    );
  });

  it('traduz erros de inventário e inclui o disponível em QT003', () => {
    expect(describeError({ code: 'QT001' }, 'fallback')).toBe('Informe um inteiro positivo.');
    expect(describeError({ code: 'QT002' }, 'fallback')).toBe('Produto indisponível para movimentação.');
    expect(describeError({ code: 'QT003', details: '3' }, 'fallback')).toBe(
      'Estoque insuficiente. Disponível: 3.',
    );
    expect(describeError({ code: 'QT003' }, 'fallback')).toBe('Estoque insuficiente.');
    expect(describeError({ code: 'QT004' }, 'fallback')).toBe('Produto não encontrado.');
  });

  it('traduz falta de permissão e falha de conexão', () => {
    expect(describeError({ code: '42501' }, 'fallback')).toBe('Sessão inválida. Faça login.');
    expect(describeError({ message: 'TypeError: Failed to fetch' }, 'fallback')).toBe(
      'Falha de conexão. Tente novamente.',
    );
  });

  it('usa o fallback informado para erros desconhecidos', () => {
    expect(describeError({ code: 'XX999', message: 'boom' }, 'Erro personalizado.')).toBe(
      'Erro personalizado.',
    );
    expect(describeError(null, 'Erro personalizado.')).toBe('Erro personalizado.');
  });

  it('preserva a mensagem de erros já traduzidos', () => {
    expect(describeError(new Error('Já existe um registro com esse nome.'), 'fallback')).toBe(
      'Já existe um registro com esse nome.',
    );
  });

  it('usa fallback padrão quando nenhum é informado', () => {
    expect(describeError({ code: 'XX999' })).toBe('Não foi possível concluir a operação.');
  });
});
