import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAdminClient, resetData } from './harness';

let admin: SupabaseClient;
let categoryId: string;
let productId: string;

const uniqueName = (prefix = 'Categoria') => `${prefix} ${randomUUID()}`;

beforeAll(() => {
  admin = createAdminClient();
});

beforeEach(async () => {
  await resetData(admin);

  const category = await admin
    .from('categories')
    .insert({ name: uniqueName() })
    .select('id')
    .single();
  categoryId = category.data!.id;

  const product = await admin
    .from('products')
    .insert({ category_id: categoryId, name: uniqueName('Produto') })
    .select('id')
    .single();
  productId = product.data!.id;
});

describe('schema base', () => {
  it('conta apenas itens ativos na view product_stock', async () => {
    const active = await admin.from('inventory_items').insert([
      { product_id: productId, entry_date: '2026-01-01T10:00:00Z', active: true },
      { product_id: productId, entry_date: '2026-01-02T10:00:00Z', active: true },
      { product_id: productId, entry_date: '2026-01-03T10:00:00Z', active: false, exit_date: '2026-01-04T10:00:00Z' },
    ]);
    expect(active.error).toBeNull();

    const stock = await admin
      .from('product_stock')
      .select('id, category_name, quantity_total')
      .eq('id', productId)
      .single();

    expect(stock.error).toBeNull();
    expect(stock.data?.quantity_total).toBe(2);
    expect(stock.data?.category_name).toBeTruthy();
  });

  it('persiste preço com duas casas, expõe na view e rejeita valor negativo', async () => {
    const updated = await admin.from('products').update({ price: 12.5 }).eq('id', productId);
    expect(updated.error).toBeNull();

    const stock = await admin
      .from('product_stock')
      .select('price')
      .eq('id', productId)
      .single();
    expect(stock.error).toBeNull();
    expect(stock.data?.price).toBe(12.5);

    const negative = await admin.from('products').update({ price: -1 }).eq('id', productId);
    expect(negative.error?.code).toBe('23514');
  });

  it('oculta produto e categoria logicamente excluídos da view', async () => {
    await admin.from('inventory_items').insert({ product_id: productId, active: true });
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId);

    const afterProductDelete = await admin.from('product_stock').select('id').eq('id', productId);
    expect(afterProductDelete.error).toBeNull();
    expect(afterProductDelete.data).toEqual([]);

    const extraCategory = await admin
      .from('categories')
      .insert({ name: uniqueName() })
      .select('id')
      .single();
    const extraProduct = await admin
      .from('products')
      .insert({ category_id: extraCategory.data!.id, name: uniqueName('Produto') })
      .select('id')
      .single();
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', extraProduct.data!.id);
    await admin.from('categories').update({ deleted_at: new Date().toISOString() }).eq('id', extraCategory.data!.id);

    const afterCategoryDelete = await admin.from('product_stock').select('id').eq('id', extraProduct.data!.id);
    expect(afterCategoryDelete.error).toBeNull();
    expect(afterCategoryDelete.data).toEqual([]);
  });

  it('rejeita nome de categoria duplicado entre ativos com 23505', async () => {
    const duplicate = await admin
      .from('categories')
      .insert({ name: `  ${(await nameOf(categoryId)).toUpperCase()}  ` })
      .select('id')
      .single();

    expect(duplicate.error?.code).toBe('23505');
  });

  it('rejeita nome de produto duplicado na mesma categoria com 23505', async () => {
    const original = await admin
      .from('products')
      .select('name')
      .eq('id', productId)
      .single();

    const duplicate = await admin
      .from('products')
      .insert({
        category_id: categoryId,
        name: `  ${original.data!.name.toUpperCase()}  `,
      })
      .select('id')
      .single();

    expect(duplicate.error?.code).toBe('23505');
  });

  it('permite reutilizar o nome depois da exclusão lógica', async () => {
    const freeCategory = await admin
      .from('categories')
      .insert({ name: uniqueName() })
      .select('id, name')
      .single();
    const original = freeCategory.data!.name;

    await admin.from('categories').update({ deleted_at: new Date().toISOString() }).eq('id', freeCategory.data!.id);

    const reused = await admin.from('categories').insert({ name: original }).select('id').single();
    expect(reused.error).toBeNull();
    expect(reused.data?.id).toBeTruthy();
  });

  it('aplica constraints de tamanho e estado do inventário', async () => {
    const emptyName = await admin.from('categories').insert({ name: '   ' }).select('id').single();
    expect(emptyName.error?.code).toBe('23514');

    const longDescription = await admin
      .from('categories')
      .insert({ name: uniqueName(), description: 'x'.repeat(501) })
      .select('id')
      .single();
    expect(longDescription.error?.code).toBe('23514');

    const activeWithExit = await admin
      .from('inventory_items')
      .insert({ product_id: productId, active: true, exit_date: new Date().toISOString() })
      .select('id')
      .single();
    expect(activeWithExit.error?.code).toBe('23514');

    const inactiveWithoutExit = await admin
      .from('inventory_items')
      .insert({ product_id: productId, active: false })
      .select('id')
      .single();
    expect(inactiveWithoutExit.error?.code).toBe('23514');
  });
});

async function nameOf(id: string): Promise<string> {
  const { data, error } = await admin.from('categories').select('name').eq('id', id).single();
  if (error) throw error;
  return data.name;
}
