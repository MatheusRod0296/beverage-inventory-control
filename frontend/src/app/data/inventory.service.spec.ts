import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPABASE_CLIENT } from '../core/supabase';
import { InventoryService } from './inventory.service';

let rpc: ReturnType<typeof vi.fn>;

function createService(result: { data?: unknown; error?: unknown }): InventoryService {
  rpc = vi.fn(async () => result);

  TestBed.configureTestingModule({
    providers: [InventoryService, { provide: SUPABASE_CLIENT, useValue: { rpc } as unknown as SupabaseClient }],
  });

  return TestBed.inject(InventoryService);
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('InventoryService', () => {
  it('chama increase_stock com os parâmetros e retorna o total', async () => {
    const service = createService({ data: 5, error: null });

    await expect(service.increase('prod-1', 5)).resolves.toBe(5);
    expect(rpc).toHaveBeenCalledWith('increase_stock', { p_product_id: 'prod-1', p_quantity: 5 });
  });

  it('chama decrease_stock com os parâmetros e retorna o total', async () => {
    const service = createService({ data: 3, error: null });

    await expect(service.decrease('prod-1', 2)).resolves.toBe(3);
    expect(rpc).toHaveBeenCalledWith('decrease_stock', { p_product_id: 'prod-1', p_quantity: 2 });
  });

  it('traduz estoque insuficiente com a quantidade disponível', async () => {
    const service = createService({ data: null, error: { code: 'QT003', details: '2' } });

    await expect(service.decrease('prod-1', 10)).rejects.toThrow('Estoque insuficiente. Disponível: 2.');
  });

  it('usa fallbacks distintos para entrada e saída', async () => {
    const failing = createService({ data: null, error: { code: 'XX000' } });

    await expect(failing.increase('prod-1', 1)).rejects.toThrow(
      'Não foi possível registrar a entrada.',
    );
    await expect(failing.decrease('prod-1', 1)).rejects.toThrow(
      'Não foi possível registrar a saída.',
    );
  });
});
