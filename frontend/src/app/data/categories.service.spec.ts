import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPABASE_CLIENT } from '../core/supabase';
import { CategoriesService } from './categories.service';

let builder: any;
let from: ReturnType<typeof vi.fn>;

function makeBuilder(result: { data?: unknown; error?: unknown }): any {
  const b: any = {};
  const chain = () => b;
  b.select = vi.fn(chain);
  b.insert = vi.fn(chain);
  b.update = vi.fn(chain);
  b.eq = vi.fn(chain);
  b.is = vi.fn(chain);
  b.order = vi.fn(chain);
  b.single = vi.fn(async () => result);
  b.then = (onFulfilled: (value: unknown) => unknown, onRejected: (reason: unknown) => unknown) =>
    Promise.resolve(result).then(onFulfilled, onRejected);
  builder = b;
  return b;
}

function createService(result: { data?: unknown; error?: unknown } = { data: [], error: null }): CategoriesService {
  makeBuilder(result);
  from = vi.fn(() => builder);

  TestBed.configureTestingModule({
    providers: [CategoriesService, { provide: SUPABASE_CLIENT, useValue: { from } as unknown as SupabaseClient }],
  });

  return TestBed.inject(CategoriesService);
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

const category = {
  id: 'cat-1',
  name: 'Bebidas',
  description: null,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
};

describe('CategoriesService.list', () => {
  it('filtra excluídas e ordena por nome', async () => {
    const service = createService({ data: [category], error: null });

    await expect(service.list()).resolves.toEqual([category]);
    expect(from).toHaveBeenCalledWith('categories');
    expect(builder.select).toHaveBeenCalledWith('*');
    expect(builder.is).toHaveBeenCalledWith('deleted_at', null);
    expect(builder.order).toHaveBeenCalledWith('name', { ascending: true });
  });

  it('mapeia erro de leitura para o fallback', async () => {
    const service = createService({ data: null, error: { code: 'XX000' } });

    await expect(service.list()).rejects.toThrow('Não foi possível carregar as categorias.');
  });
});

describe('CategoriesService.create', () => {
  it('normaliza nome e descrição antes de persistir', async () => {
    const service = createService({ data: category, error: null });

    await expect(service.create({ name: '  Bebidas  ', description: '  geladas  ' })).resolves.toEqual(category);
    expect(builder.insert).toHaveBeenCalledWith({ name: 'Bebidas', description: 'geladas' });
  });

  it('converte descrição vazia em null', async () => {
    const service = createService({ data: category, error: null });

    await service.create({ name: 'Bebidas', description: '   ' });

    expect(builder.insert).toHaveBeenCalledWith({ name: 'Bebidas', description: null });
  });

  it('rejeita nome vazio sem chamar o banco', async () => {
    const service = createService();

    await expect(service.create({ name: '   ', description: null })).rejects.toThrow(
      'Informe um nome de 1 a 120 caracteres.',
    );
    expect(builder.insert).not.toHaveBeenCalled();
  });

  it('rejeita descrição acima de 500 caracteres', async () => {
    const service = createService();

    await expect(service.create({ name: 'Bebidas', description: 'x'.repeat(501) })).rejects.toThrow(
      'A descrição deve ter até 500 caracteres.',
    );
    expect(builder.insert).not.toHaveBeenCalled();
  });

  it('mapeia nome duplicado', async () => {
    const service = createService({ data: null, error: { code: '23505' } });

    await expect(service.create({ name: 'Bebidas', description: null })).rejects.toThrow(
      'Já existe um registro com esse nome.',
    );
  });
});

describe('CategoriesService.update', () => {
  it('normaliza e atualiza pelo id', async () => {
    const service = createService({ data: { ...category, name: 'Sucos' }, error: null });

    await service.update('cat-1', { name: '  Sucos ', description: '' });

    expect(builder.update).toHaveBeenCalledWith({ name: 'Sucos', description: null });
    expect(builder.eq).toHaveBeenCalledWith('id', 'cat-1');
  });
});

describe('CategoriesService.softDelete', () => {
  it('envia deleted_at e propaga CT001', async () => {
    const service = createService({ error: { code: 'CT001' } });

    await expect(service.softDelete('cat-1')).rejects.toThrow('Categoria possui produtos ativos.');
    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ deleted_at: expect.any(String) }),
    );
    expect(builder.eq).toHaveBeenCalledWith('id', 'cat-1');
  });

  it('conclui a exclusão lógica com sucesso', async () => {
    const service = createService({ error: null });

    await expect(service.softDelete('cat-1')).resolves.toBeUndefined();
  });
});
