import { TestBed } from '@angular/core/testing';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPABASE_CLIENT } from '../core/supabase';
import type { PublicMenuItem } from '../domain/models';
import { MenuService } from './menu.service';

const menuItem: PublicMenuItem = {
  product_id: 'prod-1',
  name: 'Água 500ml',
  description: 'Gelada',
  price: 5.5,
  category_id: 'cat-1',
  category_name: 'Bebidas',
};

let rpc: ReturnType<typeof vi.fn>;

function createService(result: { data?: unknown; error?: unknown } = { data: [menuItem], error: null }): MenuService {
  rpc = vi.fn(async () => result);

  TestBed.configureTestingModule({
    providers: [MenuService, { provide: SUPABASE_CLIENT, useValue: { rpc } as unknown as SupabaseClient }],
  });

  return TestBed.inject(MenuService);
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('MenuService.list', () => {
  it('carrega o cardápio pela RPC pública', async () => {
    const service = createService();

    await expect(service.list()).resolves.toEqual([menuItem]);
    expect(rpc).toHaveBeenCalledWith('get_public_menu');
  });

  it('mapeia erro da RPC para o fallback', async () => {
    const service = createService({ data: null, error: { code: 'XX000' } });

    await expect(service.list()).rejects.toThrow('Não foi possível carregar o cardápio.');
  });
});
