import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';
import {
  isDescriptionValid,
  isNameValid,
  isPriceValid,
  normalizeName,
  normalizePrice,
  type Product,
  type ProductInput,
  type ProductPage,
  type ProductQuery,
  type ProductStock,
} from '../domain/models';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<ProductStock[]> {
    const { data, error } = await this.client
      .from('product_stock')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível carregar os produtos.'));
    }

    return (data ?? []) as ProductStock[];
  }

  async search(query: ProductQuery): Promise<ProductPage> {
    const pageSize = query.pageSize ?? 20;
    const page = Math.max(1, query.page);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let builder = this.client.from('product_stock').select('*', { count: 'exact' });

    if (query.categoryId) {
      builder = builder.eq('category_id', query.categoryId);
    }

    const name = query.name?.trim();
    if (name) {
      builder = builder.ilike('name', `%${name}%`);
    }

    const sort = query.sort ?? 'name';
    if (sort === 'category') {
      builder = builder.order('category_name', { ascending: true }).order('name', { ascending: true });
    } else if (sort === 'quantity') {
      builder = builder.order('quantity_total', { ascending: true }).order('name', { ascending: true });
    } else {
      builder = builder.order('name', { ascending: true });
    }

    const { data, count, error } = await builder.range(from, to);

    if (error) {
      throw new Error(describeError(error, 'Não foi possível carregar os produtos.'));
    }

    return { items: (data ?? []) as ProductStock[], total: count ?? 0 };
  }

  async create(input: ProductInput): Promise<Product> {
    const payload = this.normalizeInput(input);

    const { data, error } = await this.client
      .from('products')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(describeError(error, 'Não foi possível criar o produto.'));
    }

    return data as Product;
  }

  async update(id: string, input: ProductInput): Promise<Product> {
    const payload = this.normalizeInput(input);

    const { data, error } = await this.client
      .from('products')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(describeError(error, 'Não foi possível atualizar o produto.'));
    }

    return data as Product;
  }

  async softDelete(id: string): Promise<void> {
    const { error } = await this.client
      .from('products')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      throw new Error(describeError(error, 'Não foi possível excluir o produto.'));
    }
  }

  private normalizeInput(input: ProductInput): {
    category_id: string;
    name: string;
    description: string | null;
    price: number;
  } {
    const categoryId = input.category_id?.trim();
    const name = normalizeName(input.name);
    const description = input.description?.trim() ? input.description.trim() : null;
    const price = normalizePrice(input.price);

    if (!categoryId) {
      throw new Error('Selecione uma categoria.');
    }

    if (!isNameValid(name)) {
      throw new Error('Informe um nome de 1 a 120 caracteres.');
    }

    if (!isDescriptionValid(description)) {
      throw new Error('A descrição deve ter até 500 caracteres.');
    }

    if (!isPriceValid(price)) {
      throw new Error('Informe um preço válido maior ou igual a zero.');
    }

    return { category_id: categoryId, name, description, price };
  }
}
