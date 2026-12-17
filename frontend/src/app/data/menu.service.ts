import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';
import type { PublicMenuItem } from '../domain/models';

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<PublicMenuItem[]> {
    const { data, error } = await this.client.rpc('get_public_menu');

    if (error) {
      throw new Error(describeError(error, 'Não foi possível carregar o cardápio.'));
    }

    return (data ?? []) as PublicMenuItem[];
  }
}
