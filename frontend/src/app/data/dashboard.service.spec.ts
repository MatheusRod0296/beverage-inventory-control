import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPABASE_CLIENT } from '../core/supabase';
import { DashboardService } from './dashboard.service';

let builder: any;
let from: ReturnType<typeof vi.fn>;

function makeBuilder(result: { data?: unknown; error?: unknown }): void {
  const b: any = {};
  const chain = () => b;
  b.select = vi.fn(chain);
  b.order = vi.fn(chain);
  b.limit = vi.fn(chain);
  b.then = (onFulfilled: (value: unknown) => unknown, onRejected: (reason: unknown) => unknown) =>
    Promise.resolve(result).then(onFulfilled, onRejected);
  builder = b;
}

function createService(result: { data?: unknown; error?: unknown }): DashboardService {
  makeBuilder(result);
  from = vi.fn(() => builder);

  TestBed.configureTestingModule({
    providers: [
      DashboardService,
      { provide: SUPABASE_CLIENT, useValue: { from } as unknown as SupabaseClient },
    ],
  });

  return TestBed.inject(DashboardService);
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

const item = {
  id: 'prod-1',
  name: 'Água 500ml',
  category_id: 'cat-1',
  category_name: 'Bebidas',
  quantity_total: 2,
  last_exit_date: '2026-01-01T10:00:00Z',
};

const stockRow = {
  id: 'prod-1',
  category_id: 'cat-1',
  name: 'Água 500ml',
  description: null,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  category_name: 'Bebidas',
  quantity_total: 2,
};

describe('DashboardService.lowStock', () => {
  it('lê a view ordenando pelo menor estoque e pelo nome, com limite 10', async () => {
    const service = createService({ data: [item], error: null });

    await expect(service.lowStock()).resolves.toEqual([item]);
    expect(from).toHaveBeenCalledWith('low_stock_movements');
    expect(builder.select).toHaveBeenCalledWith('*');
    expect(builder.order).toHaveBeenNthCalledWith(1, 'quantity_total', { ascending: true });
    expect(builder.order).toHaveBeenNthCalledWith(2, 'name', { ascending: true });
    expect(builder.limit).toHaveBeenCalledWith(10);
  });

  it('aceita um limite customizado', async () => {
    const service = createService({ data: [], error: null });

    await service.lowStock('24h', 5);

    expect(builder.limit).toHaveBeenCalledWith(5);
  });

  it('no modo sem tempo definido busca todos os produtos pelo menor estoque', async () => {
    const service = createService({ data: [stockRow], error: null });

    await expect(service.lowStock('all')).resolves.toEqual([
      {
        id: 'prod-1',
        name: 'Água 500ml',
        category_id: 'cat-1',
        category_name: 'Bebidas',
        quantity_total: 2,
        last_exit_date: null,
      },
    ]);
    expect(from).toHaveBeenCalledWith('product_stock');
    expect(builder.order).toHaveBeenNthCalledWith(1, 'quantity_total', { ascending: true });
    expect(builder.order).toHaveBeenNthCalledWith(2, 'name', { ascending: true });
    expect(builder.limit).toHaveBeenCalledWith(10);
  });

  it('mapeia falha de leitura para o fallback', async () => {
    const service = createService({ data: null, error: { code: 'XX000' } });

    await expect(service.lowStock()).rejects.toThrow('Não foi possível carregar o estoque baixo.');
  });
});
