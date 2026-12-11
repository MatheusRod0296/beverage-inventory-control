import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';
import type { LowStockProduct, ProductStock } from '../domain/models';

export type LowStockWindow = '24h' | 'all';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly client = inject(SUPABASE_CLIENT);

  async lowStock(window: LowStockWindow = '24h', limit = 10): Promise<LowStockProduct[]> {
    if (window === 'all') {
      const { data, error } = await this.client
        .from('product_stock')
        .select('*')
        .order('quantity_total', { ascending: true })
        .order('name', { ascending: true })
        .limit(limit);

      if (error) {
        throw new Error(describeError(error, 'Não foi possível carregar o estoque baixo.'));
      }

      return ((data ?? []) as ProductStock[]).map((row) => ({
        id: row.id,
        name: row.name,
        category_id: row.category_id,
        category_name: row.category_name,
        quantity_total: row.quantity_total,
        last_exit_date: null,
      }));
    }

    const { data, error } = await this.client
      .from('low_stock_movements')
      .select('*')
      .order('quantity_total', { ascending: true })
      .order('name', { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(describeError(error, 'Não foi possível carregar o estoque baixo.'));
    }

    return (data ?? []) as LowStockProduct[];
  }
}
