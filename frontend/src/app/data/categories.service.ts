import { Injectable, inject } from '@angular/core';
import { describeError } from '../domain/errors';
import {
  isDescriptionValid,
  isNameValid,
  normalizeName,
  type Category,
  type CategoryInput,
} from '../domain/models';
import { SUPABASE_CLIENT } from '../core/supabase';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<Category[]> {
    const { data, error } = await this.client
      .from('categories')
      .select('*')
      .is('deleted_at', null)
      .order('name', { ascending: true });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível carregar as categorias.'));
    }

    return (data ?? []) as Category[];
  }

  async create(input: CategoryInput): Promise<Category> {
    const payload = this.normalizeInput(input);

    const { data, error } = await this.client
      .from('categories')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(describeError(error, 'Não foi possível criar a categoria.'));
    }

    return data as Category;
  }

  async update(id: string, input: CategoryInput): Promise<Category> {
    const payload = this.normalizeInput(input);

    const { data, error } = await this.client
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(describeError(error, 'Não foi possível atualizar a categoria.'));
    }

    return data as Category;
  }

  async softDelete(id: string): Promise<void> {
    const { error } = await this.client
      .from('categories')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      throw new Error(describeError(error, 'Não foi possível excluir a categoria.'));
    }
  }

  private normalizeInput(input: CategoryInput): { name: string; description: string | null } {
    const name = normalizeName(input.name);
    const description = input.description?.trim() ? input.description.trim() : null;

    if (!isNameValid(name)) {
      throw new Error('Informe um nome de 1 a 120 caracteres.');
    }

    if (!isDescriptionValid(description)) {
      throw new Error('A descrição deve ter até 500 caracteres.');
    }

    return { name, description };
  }
}
