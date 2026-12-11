import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CategoriesService } from '../../data/categories.service';
import { DashboardService, type LowStockWindow } from '../../data/dashboard.service';
import { InventoryService } from '../../data/inventory.service';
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
  private readonly inventoryService = inject(InventoryService);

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
  readonly lowStockWindow = signal<LowStockWindow>('24h');

  readonly busyItems = signal<Record<string, boolean>>({});
  readonly itemErrors = signal<Record<string, string | null>>({});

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

  async loadLowStock(): Promise<void> {    this.lowStockLoading.set(true);
    this.lowStockError.set(null);

    try {
      this.lowStock.set(await this.dashboardService.lowStock(this.lowStockWindow(), LOW_STOCK_LIMIT));
    } catch (error) {
      this.lowStockError.set(describeError(error, 'Não foi possível carregar o estoque baixo.'));
    } finally {
      this.lowStockLoading.set(false);
    }
  }

  async refreshLowStock(): Promise<void> {
    await this.loadLowStock();
  }

  async changeLowStockWindow(window: LowStockWindow): Promise<void> {
    this.lowStockWindow.set(window);
    await this.loadLowStock();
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

  isBusy(productId: string): boolean {
    return this.busyItems()[productId] === true;
  }

  itemError(productId: string): string | null {
    return this.itemErrors()[productId] ?? null;
  }

  async quickIncrease(product: ProductStock): Promise<void> {
    await this.quickMove(product, 'increase');
  }

  async quickDecrease(product: ProductStock): Promise<void> {
    if (product.quantity_total <= 0) {
      return;
    }

    await this.quickMove(product, 'decrease');
  }

  private async quickMove(product: ProductStock, direction: 'increase' | 'decrease'): Promise<void> {
    if (this.isBusy(product.id)) {
      return;
    }

    const previous = product.quantity_total;
    this.setItemError(product.id, null);
    this.setBusy(product.id, true);
    this.updateItemQuantity(product.id, direction === 'increase' ? previous + 1 : previous - 1);

    try {
      const total =
        direction === 'increase'
          ? await this.inventoryService.increase(product.id, 1)
          : await this.inventoryService.decrease(product.id, 1);

      this.updateItemQuantity(product.id, total);
    } catch (error) {
      this.updateItemQuantity(product.id, previous);
      this.setItemError(product.id, describeError(error, 'Não foi possível atualizar o estoque.'));
    } finally {
      this.setBusy(product.id, false);
    }
  }

  private updateItemQuantity(productId: string, quantity: number): void {
    this.items.update((items) =>
      items.map((item) => (item.id === productId ? { ...item, quantity_total: quantity } : item)),
    );
  }

  private setBusy(productId: string, busy: boolean): void {
    this.busyItems.update((map) => ({ ...map, [productId]: busy }));
  }

  private setItemError(productId: string, message: string | null): void {
    this.itemErrors.update((map) => ({ ...map, [productId]: message }));
  }
}
