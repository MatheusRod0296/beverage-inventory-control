import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAdminClient, createTestUser, resetData, signInAs, uniqueEmail } from './harness';

let admin: SupabaseClient;
let authenticated: SupabaseClient;
let userId: string;

async function createProduct(name = `Produto ${randomUUID()}`): Promise<{ productId: string; name: string }> {
  const category = await admin
    .from('categories')
    .insert({ name: `Categoria ${randomUUID()}` })
    .select('id')
    .single();
  if (category.error) throw category.error;

  const product = await admin
    .from('products')
    .insert({ category_id: category.data.id, name })
    .select('id, name')
    .single();
  if (product.error) throw product.error;

  return { productId: product.data.id, name: product.data.name };
}

async function seedActive(productId: string, count: number): Promise<void> {
  if (count === 0) return;
  const rows = Array.from({ length: count }, () => ({
    product_id: productId,
    entry_date: new Date().toISOString(),
    active: true,
  }));
  const { error } = await admin.from('inventory_items').insert(rows);
  if (error) throw error;
}

async function seedExit(productId: string, hoursAgo: number): Promise<void> {
  const exit = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
  const { error } = await admin
    .from('inventory_items')
    .insert({ product_id: productId, entry_date: exit, active: false, exit_date: exit });
  if (error) throw error;
}

async function lowStock() {
  const { data, error } = await authenticated
    .from('low_stock_movements')
    .select('*')
    .order('quantity_total', { ascending: true })
    .order('name', { ascending: true })
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

beforeAll(async () => {
  admin = createAdminClient();
  const email = uniqueEmail('dashboard');
  userId = await createTestUser(admin, email);
  authenticated = await signInAs(email);
});

beforeEach(async () => {
  await resetData(admin);
});

afterAll(async () => {
  await resetData(admin);
  await admin.auth.admin.deleteUser(userId);
});

describe('view low_stock_movements', () => {
  it('inclui produto com saída nas últimas 24h e reporta o total ativo', async () => {
    const { productId } = await createProduct();
    await seedActive(productId, 3);
    await seedExit(productId, 1);

    const rows = await lowStock();
    const row = rows.find((item) => item.id === productId);

    expect(row?.quantity_total).toBe(3);
    expect(row?.last_exit_date).toBeTruthy();
  });

  it('considera a janela de 24 horas: inclui 23h e exclui 24h30', async () => {
    const recent = await createProduct();
    const old = await createProduct();
    await seedExit(recent.productId, 23);
    await seedExit(old.productId, 24.5);

    const ids = (await lowStock()).map((item) => item.id);

    expect(ids).toContain(recent.productId);
    expect(ids).not.toContain(old.productId);
  });

  it('inclui o limite inferior exato de 24 horas', async () => {
    const reference = new Date('2026-06-01T12:00:00Z');
    const boundary = new Date(reference.getTime() - 24 * 60 * 60 * 1000);

    const included = await authenticated.rpc('exit_within_window', {
      p_exit_date: boundary.toISOString(),
      p_reference: reference.toISOString(),
    });
    expect(included.error).toBeNull();
    expect(included.data).toBe(true);

    const justInside = await authenticated.rpc('exit_within_window', {
      p_exit_date: new Date(boundary.getTime() + 1000).toISOString(),
      p_reference: reference.toISOString(),
    });
    expect(justInside.data).toBe(true);

    const justOutside = await authenticated.rpc('exit_within_window', {
      p_exit_date: new Date(boundary.getTime() - 1000).toISOString(),
      p_reference: reference.toISOString(),
    });
    expect(justOutside.data).toBe(false);
  });

  it('exclui produto logicamente excluído', async () => {
    const { productId } = await createProduct();
    await seedExit(productId, 1);
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId);

    expect((await lowStock()).map((item) => item.id)).not.toContain(productId);
  });

  it('ordena por menor estoque e desempata por nome', async () => {
    const zeta = await createProduct(`Zeta ${randomUUID()}`);
    const alfa = await createProduct(`Alfa ${randomUUID()}`);
    const beta = await createProduct(`Beta ${randomUUID()}`);
    await seedActive(zeta.productId, 1);
    await seedActive(alfa.productId, 1);
    await seedActive(beta.productId, 5);
    await seedExit(zeta.productId, 1);
    await seedExit(alfa.productId, 1);
    await seedExit(beta.productId, 1);

    const rows = await lowStock();

    expect(rows[0].id).toBe(alfa.productId);
    expect(rows[1].id).toBe(zeta.productId);
    expect(rows[2].id).toBe(beta.productId);
  });

  it('respeita o limite de 10 itens', async () => {
    for (let index = 1; index <= 12; index += 1) {
      const product = await createProduct(`Produto ${String(index).padStart(2, '0')} ${randomUUID()}`);
      await seedActive(product.productId, index);
      await seedExit(product.productId, 1);
    }

    const rows = await lowStock();

    expect(rows).toHaveLength(10);
    expect(rows.map((item) => item.quantity_total)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('fica vazia quando não há saídas recentes', async () => {
    const { productId } = await createProduct();
    await seedActive(productId, 2);

    expect(await lowStock()).toEqual([]);
  });
});
