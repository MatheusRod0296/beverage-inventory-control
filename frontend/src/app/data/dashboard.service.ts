import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '../core/supabase';
import { describeError } from '../domain/errors';
import type { LowStockProduct } from '../domain/models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly client = inject(SUPABASE_CLIENT);

  async lowStock(limit = 10): Promise<LowStockProduct[]> {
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
