import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';
import {
  isDescriptionValid,
  isNameValid,
  normalizeName,
  type Product,
  type ProductInput,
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
  } {
    const categoryId = input.category_id?.trim();
    const name = normalizeName(input.name);
    const description = input.description?.trim() ? input.description.trim() : null;

    if (!categoryId) {
      throw new Error('Selecione uma categoria.');
    }

    if (!isNameValid(name)) {
      throw new Error('Informe um nome de 1 a 120 caracteres.');
    }

    if (!isDescriptionValid(description)) {
      throw new Error('A descrição deve ter até 500 caracteres.');
    }

    return { category_id: categoryId, name, description };
  }
}
