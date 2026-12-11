import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CategoriesService } from '../../data/categories.service';
import { DashboardService } from '../../data/dashboard.service';
import { ProductsService } from '../../data/products.service';
import { describeError } from '../../domain/errors';
import type { Category, LowStockProduct, ProductSort, ProductStock } from '../../domain/models';

const PAGE_SIZE = 20;
const LOW_STOCK_LIMIT = 10;

@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly dashboardService = inject(DashboardService);

  readonly items = signal<ProductStock[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pageSize = PAGE_SIZE;
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));

  readonly categoryId = signal('');
  readonly name = signal('');
  readonly sort = signal<ProductSort>('name');

  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly lowStock = signal<LowStockProduct[]>([]);
  readonly lowStockLoading = signal(false);
  readonly lowStockError = signal<string | null>(null);

  ngOnInit(): void {
    void this.init();
  }

  async init(): Promise<void> {
    await Promise.all([this.loadCategories(), this.load(), this.loadLowStock()]);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const result = await this.productsService.search({
        page: this.page(),
        pageSize: this.pageSize,
        categoryId: this.categoryId() || null,
        name: this.name(),
        sort: this.sort(),
      });

      const lastPage = Math.max(1, Math.ceil(result.total / this.pageSize));
      if (this.page() > lastPage) {
        this.page.set(lastPage);
        await this.load();
        return;
      }

      this.items.set(result.items);
      this.total.set(result.total);
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível carregar os produtos.'));
    } finally {
      this.loading.set(false);
    }
  }

  async loadCategories(): Promise<void> {
    try {
      this.categories.set(await this.categoriesService.list());
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível carregar as categorias.'));
    }
  }

  async loadLowStock(): Promise<void> {
    this.lowStockLoading.set(true);
    this.lowStockError.set(null);

    try {
      this.lowStock.set(await this.dashboardService.lowStock(LOW_STOCK_LIMIT));
    } catch (error) {
      this.lowStockError.set(describeError(error, 'Não foi possível carregar o estoque baixo.'));
    } finally {
      this.lowStockLoading.set(false);
    }
  }

  async applyCategory(categoryId: string): Promise<void> {
    this.categoryId.set(categoryId);
    this.page.set(1);
    await this.load();
  }

  async applyName(name: string): Promise<void> {
    this.name.set(name);
    this.page.set(1);
    await this.load();
  }

  async changeSort(sort: ProductSort): Promise<void> {
    this.sort.set(sort);
    this.page.set(1);
    await this.load();
  }

  async goToPage(page: number): Promise<void> {
    if (this.loading() || page < 1) {
      return;
    }

    this.page.set(Math.min(page, this.totalPages()));
    await this.load();
  }
}
