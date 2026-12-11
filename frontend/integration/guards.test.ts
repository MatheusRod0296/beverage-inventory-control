import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAdminClient, createTestUser, resetData, signInAs, uniqueEmail } from './harness';

let admin: SupabaseClient;
let authenticated: SupabaseClient;
let userId: string;

async function insertCategory(name = `Categoria ${randomUUID()}`): Promise<string> {
  const { data, error } = await admin
    .from('categories')
    .insert({ name })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

async function insertProduct(categoryId: string, name = `Produto ${randomUUID()}`): Promise<string> {
  const { data, error } = await admin
    .from('products')
    .insert({ category_id: categoryId, name })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

beforeAll(async () => {
  admin = createAdminClient();
  const email = uniqueEmail('guards');
  userId = await createTestUser(admin, email);
  authenticated = await signInAs(email);
});

beforeEach(async () => {
  await resetData(admin);
});

describe('triggers de guarda', () => {
  it('bloqueia excluir categoria com produto ativo e mantém a linha intacta', async () => {
    const categoryId = await insertCategory();
    await insertProduct(categoryId);

    const blocked = await authenticated
      .from('categories')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', categoryId)
      .select('deleted_at')
      .single();

    expect(blocked.error?.code).toBe('CT001');

    const persisted = await admin.from('categories').select('deleted_at').eq('id', categoryId).single();
    expect(persisted.data?.deleted_at).toBeNull();
  });

  it('permite excluir categoria quando todos os produtos já foram excluídos', async () => {
    const categoryId = await insertCategory();
    const productId = await insertProduct(categoryId);
    await admin.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId);

    const ok = await authenticated
      .from('categories')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', categoryId)
      .select('deleted_at')
      .single();

    expect(ok.error).toBeNull();
    expect(ok.data?.deleted_at).toBeTruthy();
  });

  it('impede criar produto em categoria logicamente excluída', async () => {
    const categoryId = await insertCategory();
    await admin.from('categories').update({ deleted_at: new Date().toISOString() }).eq('id', categoryId);

    const blocked = await authenticated
      .from('products')
      .insert({ category_id: categoryId, name: `Produto ${randomUUID()}` })
      .select('id')
      .single();

    expect(blocked.error?.code).toBe('CT003');
  });

  it('impede mover produto para categoria excluída', async () => {
    const activeCategoryId = await insertCategory();
    const deletedCategoryId = await insertCategory();
    const productId = await insertProduct(activeCategoryId);
    await admin.from('categories').update({ deleted_at: new Date().toISOString() }).eq('id', deletedCategoryId);

    const blocked = await authenticated
      .from('products')
      .update({ category_id: deletedCategoryId })
      .eq('id', productId)
      .select('id')
      .single();

    expect(blocked.error?.code).toBe('CT003');
  });

  it('rejeita produto com categoria inexistente com CT002', async () => {
    const blocked = await authenticated
      .from('products')
      .insert({ category_id: randomUUID(), name: `Produto ${randomUUID()}` })
      .select('id')
      .single();

    expect(blocked.error?.code).toBe('CT002');
  });
});
