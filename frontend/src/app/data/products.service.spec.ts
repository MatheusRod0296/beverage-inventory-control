import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPABASE_CLIENT } from '../core/supabase';
import { ProductsService } from './products.service';

let builder: any;
let from: ReturnType<typeof vi.fn>;

function makeBuilder(result: { data?: unknown; error?: unknown; count?: number | null }): any {
  const b: any = {};
  const chain = () => b;
  b.select = vi.fn(chain);
  b.insert = vi.fn(chain);
  b.update = vi.fn(chain);
  b.eq = vi.fn(chain);
  b.ilike = vi.fn(chain);
  b.order = vi.fn(chain);
  b.range = vi.fn(chain);
  b.single = vi.fn(async () => result);
  b.then = (onFulfilled: (value: unknown) => unknown, onRejected: (reason: unknown) => unknown) =>
    Promise.resolve(result).then(onFulfilled, onRejected);
  builder = b;
  return b;
}

function createService(
  result: { data?: unknown; error?: unknown; count?: number | null } = { data: [], error: null },
): ProductsService {
  makeBuilder(result);
  from = vi.fn(() => builder);

  TestBed.configureTestingModule({
    providers: [ProductsService, { provide: SUPABASE_CLIENT, useValue: { from } as unknown as SupabaseClient }],
  });

  return TestBed.inject(ProductsService);
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

const product = {
  id: 'prod-1',
  category_id: 'cat-1',
  name: 'Água 500ml',
  description: null,
  price: 10,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
};

const productStock = { ...product, category_name: 'Bebidas', quantity_total: 5 };

describe('ProductsService.list', () => {
  it('lê a view product_stock ordenada por nome', async () => {
    const service = createService({ data: [productStock], error: null });

    await expect(service.list()).resolves.toEqual([productStock]);
    expect(from).toHaveBeenCalledWith('product_stock');
    expect(builder.select).toHaveBeenCalledWith('*');
    expect(builder.order).toHaveBeenCalledWith('name', { ascending: true });
  });

  it('mapeia erro de leitura para o fallback', async () => {
    const service = createService({ data: null, error: { code: 'XX000' } });

    await expect(service.list()).rejects.toThrow('Não foi possível carregar os produtos.');
  });
});

describe('ProductsService.create', () => {
  it('normaliza campos e exige categoria', async () => {
    const service = createService({ data: product, error: null });

    await expect(
      service.create({ category_id: ' cat-1 ', name: '  Água 500ml ', description: '  gelada  ', price: 12.345 }),
    ).resolves.toEqual(product);

    expect(builder.insert).toHaveBeenCalledWith({
      category_id: 'cat-1',
      name: 'Água 500ml',
      description: 'gelada',
      price: 12.35,
    });
  });

  it('rejeita categoria ausente sem chamar o banco', async () => {
    const service = createService();

    await expect(
      service.create({ category_id: '  ', name: 'Água', description: null, price: 0 }),
    ).rejects.toThrow('Selecione uma categoria.');
    expect(builder.insert).not.toHaveBeenCalled();
  });

  it('rejeita nome vazio', async () => {
    const service = createService();

    await expect(
      service.create({ category_id: 'cat-1', name: '  ', description: null, price: 0 }),
    ).rejects.toThrow('Informe um nome de 1 a 120 caracteres.');
  });

  it('rejeita preço negativo', async () => {
    const service = createService();

    await expect(
      service.create({ category_id: 'cat-1', name: 'Água', description: null, price: -1 }),
    ).rejects.toThrow('Informe um preço válido maior ou igual a zero.');
    expect(builder.insert).not.toHaveBeenCalled();
  });

  it('mapeia nome duplicado na categoria', async () => {
    const service = createService({ data: null, error: { code: '23505' } });

    await expect(
      service.create({ category_id: 'cat-1', name: 'Água 500ml', description: null, price: 0 }),
    ).rejects.toThrow('Já existe um registro com esse nome.');
  });

  it('mapeia categoria excluída', async () => {
    const service = createService({ data: null, error: { code: 'CT003' } });

    await expect(
      service.create({ category_id: 'cat-1', name: 'Água 500ml', description: null, price: 0 }),
    ).rejects.toThrow('Categoria indisponível para cadastro de produto.');
  });
});

describe('ProductsService.update', () => {
  it('atualiza pelo id com campos normalizados', async () => {
    const service = createService({ data: product, error: null });

    await service.update('prod-1', { category_id: 'cat-1', name: ' Água ', description: '', price: 5.5 });

    expect(builder.update).toHaveBeenCalledWith({
      category_id: 'cat-1',
      name: 'Água',
      description: null,
      price: 5.5,
    });
    expect(builder.eq).toHaveBeenCalledWith('id', 'prod-1');
  });
});

describe('ProductsService.softDelete', () => {
  it('preenche deleted_at', async () => {
    const service = createService({ error: null });

    await expect(service.softDelete('prod-1')).resolves.toBeUndefined();
    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ deleted_at: expect.any(String) }),
    );
    expect(builder.eq).toHaveBeenCalledWith('id', 'prod-1');
  });
});

describe('ProductsService.search', () => {
  it('usa count exato, ordenação padrão e range da primeira página', async () => {
    const service = createService({ data: [productStock], count: 21, error: null });

    await expect(service.search({ page: 1 })).resolves.toEqual({
      items: [productStock],
      total: 21,
    });
    expect(builder.select).toHaveBeenCalledWith('*', { count: 'exact' });
    expect(builder.order).toHaveBeenCalledWith('name', { ascending: true });
    expect(builder.range).toHaveBeenCalledWith(0, 19);
  });

  it('aplica filtro de categoria e desloca o range pela página', async () => {
    const service = createService({ data: [], count: 45, error: null });

    await service.search({ page: 3, categoryId: 'cat-1' });

    expect(builder.eq).toHaveBeenCalledWith('category_id', 'cat-1');
    expect(builder.range).toHaveBeenCalledWith(40, 59);
  });

  it('aplica filtro de nome por substring com o texto normalizado', async () => {
    const service = createService({ data: [], count: 0, error: null });

    await service.search({ page: 1, name: '  água ' });

    expect(builder.ilike).toHaveBeenCalledWith('name', '%água%');
  });

  it('aplica filtros de categoria e nome em conjunto', async () => {
    const service = createService({ data: [], count: 0, error: null });

    await service.search({ page: 1, categoryId: 'cat-1', name: 'água' });

    expect(builder.eq).toHaveBeenCalledWith('category_id', 'cat-1');
    expect(builder.ilike).toHaveBeenCalledWith('name', '%água%');
  });

  it('ordena por categoria com desempate por nome', async () => {
    const service = createService({ data: [], count: 0, error: null });

    await service.search({ page: 1, sort: 'category' });

    expect(builder.order).toHaveBeenNthCalledWith(1, 'category_name', { ascending: true });
    expect(builder.order).toHaveBeenNthCalledWith(2, 'name', { ascending: true });
  });

  it('ordena por quantidade ascendente com desempate por nome', async () => {
    const service = createService({ data: [], count: 0, error: null });

    await service.search({ page: 1, sort: 'quantity' });

    expect(builder.order).toHaveBeenNthCalledWith(1, 'quantity_total', { ascending: true });
    expect(builder.order).toHaveBeenNthCalledWith(2, 'name', { ascending: true });
  });

  it('mapeia falha de consulta para o fallback', async () => {
    const service = createService({ data: null, error: { code: 'XX000' } });

    await expect(service.search({ page: 1 })).rejects.toThrow(
      'Não foi possível carregar os produtos.',
    );
  });
});
