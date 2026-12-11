import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly client = inject(SUPABASE_CLIENT);

  async increase(productId: string, quantity: number): Promise<number> {
    const { error } = await this.client.rpc('increase_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível registrar a entrada.'));
    }

    return this.currentTotal(productId);
  }

  async decrease(productId: string, quantity: number): Promise<number> {
    const { error } = await this.client.rpc('decrease_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });

    if (error) {
      throw new Error(describeError(error, 'Não foi possível registrar a saída.'));
    }

    return this.currentTotal(productId);
  }

  private async currentTotal(productId: string): Promise<number> {
    const { data, error } = await this.client
      .from('product_stock')
      .select('quantity_total')
      .eq('id', productId)
      .single();

    if (error) {
      throw new Error(describeError(error, 'Não foi possível consultar o estoque atual.'));
    }

    return (data as { quantity_total: number }).quantity_total;
  }
}
