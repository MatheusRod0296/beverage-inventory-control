import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly client = inject(SUPABASE_CLIENT);

  async increase(productId: string, quantity: number): Promise<number> {
    const { data, error } = await this.client.rpc('increase_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível registrar a entrada.'));
    }

    return data as number;
  }

  async decrease(productId: string, quantity: number): Promise<number> {
    const { data, error } = await this.client.rpc('decrease_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível registrar a saída.'));
    }

    return data as number;
  }
}
