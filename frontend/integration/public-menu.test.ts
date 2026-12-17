import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAdminClient, createAnonClient, resetData } from './harness';

const anonRoleDenied = (code?: string) => ['42501', '401', '403'].includes(code ?? '');

let admin: SupabaseClient;

beforeAll(() => {
  admin = createAdminClient();
});

beforeEach(async () => {
  await resetData(admin);
});

async function createCategory(name = `Categoria ${randomUUID()}`): Promise<string> {
  const { data, error } = await admin.from('categories').insert({ name }).select('id').single();
  if (error) throw error;
  return data.id;
}

async function createProduct(
  categoryId: string,
  input: { name?: string; description?: string | null; price?: number } = {},
): Promise<string> {
  const { data, error } = await admin
    .from('products')
    .insert({
      category_id: categoryId,
      name: input.name ?? `Produto ${randomUUID()}`,
      description: input.description ?? null,
      price: input.price ?? 0,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

describe('cardápio público', () => {
  it('retorna apenas produtos e categorias ativos pela RPC', async () => {
    const anon = createAnonClient();
    const bebidasId = await createCategory('Bebidas');
    const salgadosId = await createCategory('Salgados');
    const activeProductId = await createProduct(bebidasId, {
      name: 'Água 500ml',
      description: 'Gelada',
      price: 5.5,
    });
    const deletedProductId = await createProduct(bebidasId, { name: 'Refrigerante' });
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', deletedProductId);

    const deletedCategoryId = await createCategory('Desativada');
    await createProduct(deletedCategoryId, { name: 'Suco' });
    await admin.from('categories').update({ deleted_at: new Date().toISOString() }).eq('id', deletedCategoryId);

    await createProduct(salgadosId, { name: 'Pão de queijo', price: 6.25 });

    const menu = await anon.rpc('get_public_menu');

    expect(menu.error).toBeNull();
    expect(menu.data).toEqual([
      {
        product_id: activeProductId,
        name: 'Água 500ml',
        description: 'Gelada',
        price: 5.5,
        category_id: bebidasId,
        category_name: 'Bebidas',
      },
      {
        product_id: expect.any(String),
        name: 'Pão de queijo',
        description: null,
        price: 6.25,
        category_id: salgadosId,
        category_name: 'Salgados',
      },
    ]);
  });

  it('mantém as tabelas privadas bloqueadas para anônimo', async () => {
    const anon = createAnonClient();
    const categoryId = await createCategory();
    await createProduct(categoryId);

    for (const table of ['products', 'categories', 'product_stock', 'inventory_items']) {
      const read = await anon.from(table).select('*');
      expect(anonRoleDenied(read.error?.code)).toBe(true);
    }
  });
});
