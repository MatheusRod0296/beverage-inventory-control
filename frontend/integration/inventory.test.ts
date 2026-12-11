import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createAdminClient, createTestUser, resetData, signInAs, uniqueEmail } from './harness';

let admin: SupabaseClient;
let authenticated: SupabaseClient;
let userId: string;
let productId: string;

async function createProduct(): Promise<{ categoryId: string; productId: string }> {
  const category = await admin
    .from('categories')
    .insert({ name: `Categoria ${randomUUID()}` })
    .select('id')
    .single();
  if (category.error) throw category.error;

  const product = await admin
    .from('products')
    .insert({ category_id: category.data.id, name: `Produto ${randomUUID()}` })
    .select('id')
    .single();
  if (product.error) throw product.error;

  return { categoryId: category.data.id, productId: product.data.id };
}

async function activeItems(id: string) {
  const { data, error } = await admin
    .from('inventory_items')
    .select('id, active, entry_date, exit_date')
    .eq('product_id', id)
    .order('entry_date', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;
  return data;
}

async function stockOf(id: string): Promise<number> {
  const { data, error } = await admin.from('product_stock').select('quantity_total').eq('id', id).single();
  if (error) throw error;
  return data.quantity_total;
}

beforeAll(async () => {
  admin = createAdminClient();
  const email = uniqueEmail('inventory');
  userId = await createTestUser(admin, email);
  authenticated = await signInAs(email);
});

beforeEach(async () => {
  await resetData(admin);
  const created = await createProduct();
  productId = created.productId;
});

afterAll(async () => {
  await resetData(admin);
  await admin.auth.admin.deleteUser(userId);
});

describe('RPCs de estoque', () => {
  it('cria N linhas ativas na entrada e atualiza o total', async () => {
    const increase = await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 5 });
    expect(increase.error).toBeNull();
    expect(increase.data).toBe(5);

    expect(await stockOf(productId)).toBe(5);
    const items = await activeItems(productId);
    expect(items).toHaveLength(5);
    expect(items.every((item) => item.active && item.exit_date === null)).toBe(true);

    const second = await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 2 });
    expect(second.error).toBeNull();
    expect(await stockOf(productId)).toBe(7);
  });

  it('desativa as N linhas mais antigas seguindo entry_date e, no empate, id', async () => {
    const earliest = randomUUID();
    const tied = [randomUUID(), randomUUID(), randomUUID()].sort();
    await admin.from('inventory_items').insert([
      { id: earliest, product_id: productId, entry_date: '2026-01-01T10:00:00Z', active: true },
      { id: tied[0], product_id: productId, entry_date: '2026-01-02T10:00:00Z', active: true },
      { id: tied[1], product_id: productId, entry_date: '2026-01-02T10:00:00Z', active: true },
      { id: tied[2], product_id: productId, entry_date: '2026-01-02T10:00:00Z', active: true },
    ]);

    const decrease = await authenticated.rpc('decrease_stock', { p_product_id: productId, p_quantity: 3 });
    expect(decrease.error).toBeNull();
    expect(decrease.data).toBe(3);

    const items = await activeItems(productId);
    const byId = new Map(items.map((item) => [item.id, item]));

    expect(byId.get(earliest)?.active).toBe(false);
    expect(byId.get(earliest)?.exit_date).toBeTruthy();
    expect(byId.get(tied[0])?.active).toBe(false);
    expect(byId.get(tied[1])?.active).toBe(false);
    expect(byId.get(tied[2])?.active).toBe(true);
    expect(byId.get(tied[2])?.exit_date).toBeNull();
    expect(await stockOf(productId)).toBe(1);
  });

  it('rejeita saída maior que o estoque sem alterar linhas e informa o disponível', async () => {
    await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 3 });

    const blocked = await authenticated.rpc('decrease_stock', { p_product_id: productId, p_quantity: 10 });
    expect(blocked.error?.code).toBe('QT003');
    expect(blocked.error?.details).toContain('3');

    expect(await stockOf(productId)).toBe(3);
    const items = await activeItems(productId);
    expect(items.every((item) => item.active && item.exit_date === null)).toBe(true);
  });

  it('rejeita quantidade zero ou negativa com QT001', async () => {
    const zeroIncrease = await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 0 });
    expect(zeroIncrease.error?.code).toBe('QT001');

    const negativeDecrease = await authenticated.rpc('decrease_stock', {
      p_product_id: productId,
      p_quantity: -1,
    });
    expect(negativeDecrease.error?.code).toBe('QT001');
  });

  it('rejeita movimentação de produto excluído com QT002', async () => {
    await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 2 });
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId);

    const increase = await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 1 });
    expect(increase.error?.code).toBe('QT002');

    const decrease = await authenticated.rpc('decrease_stock', { p_product_id: productId, p_quantity: 1 });
    expect(decrease.error?.code).toBe('QT002');
  });

  it('rejeita produto inexistente com QT004', async () => {
    const result = await authenticated.rpc('increase_stock', { p_product_id: randomUUID(), p_quantity: 1 });
    expect(result.error?.code).toBe('QT004');
  });

  it('serializa baixas concorrentes sem deixar estoque negativo', async () => {
    await authenticated.rpc('increase_stock', { p_product_id: productId, p_quantity: 5 });

    const results = await Promise.all([
      authenticated.rpc('decrease_stock', { p_product_id: productId, p_quantity: 4 }),
      authenticated.rpc('decrease_stock', { p_product_id: productId, p_quantity: 4 }),
    ]);

    const succeeded = results.filter((result) => result.error === null);
    const failed = results.filter((result) => result.error !== null);

    expect(succeeded).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(failed[0].error?.code).toBe('QT003');
    expect(await stockOf(productId)).toBe(1);
  });
});
