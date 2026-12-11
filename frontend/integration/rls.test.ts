import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createAdminClient,
  createAnonClient,
  createTestUser,
  resetData,
  signInAs,
  uniqueEmail,
} from './harness';

const anonRoleDenied = (code?: string) => ['42501', '401', '403'].includes(code ?? '');

let admin: SupabaseClient;
let authenticated: SupabaseClient;
let userId: string;
let categoryId: string;
let productId: string;

beforeAll(async () => {
  admin = createAdminClient();
  const email = uniqueEmail('rls');
  userId = await createTestUser(admin, email);
  authenticated = await signInAs(email);
});

beforeEach(async () => {
  await resetData(admin);

  categoryId = (
    await admin.from('categories').insert({ name: `Categoria ${randomUUID()}` }).select('id').single()
  ).data!.id;
  productId = (
    await admin
      .from('products')
      .insert({ category_id: categoryId, name: `Produto ${randomUUID()}` })
      .select('id')
      .single()
  ).data!.id;
});

describe('RLS e grants', () => {
  it('bloqueia leitura e escrita anônima', async () => {
    const anon = createAnonClient();

    const read = await anon.from('categories').select('id');
    expect(anonRoleDenied(read.error?.code)).toBe(true);

    const write = await anon.from('categories').insert({ name: 'Anon' }).select('id').single();
    expect(anonRoleDenied(write.error?.code)).toBe(true);
  });

  it('permite leitura autenticada de categorias, produtos e estoque', async () => {
    const categories = await authenticated.from('categories').select('id').eq('id', categoryId);
    expect(categories.error).toBeNull();
    expect(categories.data).toHaveLength(1);

    const stock = await authenticated.from('product_stock').select('id, quantity_total').eq('id', productId);
    expect(stock.error).toBeNull();
    expect(stock.data).toEqual([{ id: productId, quantity_total: 0 }]);
  });

  it('permite CRUD autenticado de categorias e produtos sem delete físico', async () => {
    const created = await authenticated
      .from('categories')
      .insert({ name: `Nova ${randomUUID()}` })
      .select('id')
      .single();
    expect(created.error).toBeNull();

    const updated = await authenticated
      .from('categories')
      .update({ description: 'editada' })
      .eq('id', created.data!.id)
      .select('description')
      .single();
    expect(updated.error).toBeNull();
    expect(updated.data?.description).toBe('editada');

    const physicalDelete = await authenticated.from('categories').delete().eq('id', created.data!.id);
    expect(anonRoleDenied(physicalDelete.error?.code)).toBe(true);
  });

  it('impede escrita direta em inventory_items pelo cliente autenticado', async () => {
    const directInsert = await authenticated
      .from('inventory_items')
      .insert({ product_id: productId })
      .select('id')
      .single();
    expect(anonRoleDenied(directInsert.error?.code)).toBe(true);

    const directUpdate = await authenticated
      .from('inventory_items')
      .update({ active: false })
      .eq('product_id', productId)
      .select('id');
    expect(anonRoleDenied(directUpdate.error?.code)).toBe(true);
  });
});
