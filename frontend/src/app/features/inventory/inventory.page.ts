import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoriesService } from '../../data/categories.service';
import { InventoryService } from '../../data/inventory.service';
import { ProductsService } from '../../data/products.service';
import { describeError } from '../../domain/errors';
import { isPositiveInteger, type Category, type ProductStock } from '../../domain/models';

type Movement = 'increase' | 'decrease';

@Component({
  selector: 'app-inventory-page',
  imports: [ReactiveFormsModule],
  templateUrl: './inventory.page.html',
  styleUrl: './inventory.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryPage implements OnInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly inventoryService = inject(InventoryService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly products = signal<ProductStock[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly categoryId = signal('');
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly filteredProducts = computed(() => {
    const categoryId = this.categoryId();
    const products = this.products();
    return categoryId ? products.filter((product) => product.category_id === categoryId) : products;
  });

  readonly form = this.formBuilder.group({
    product_id: ['', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    void this.init();
  }

  async init(): Promise<void> {
    await Promise.all([this.load(), this.loadCategories()]);
  }

  async load(): Promise<void> {
    this.loading.set(true);

    try {
      this.products.set(await this.productsService.list());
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

  selectCategory(categoryId: string): void {
    this.categoryId.set(categoryId);

    const selectedProduct = this.form.controls.product_id.value;
    if (selectedProduct && !this.filteredProducts().some((product) => product.id === selectedProduct)) {
      this.form.controls.product_id.setValue('');
    }
  }

  async submit(movement: Movement): Promise<void> {
    if (this.busy()) {
      return;
    }

    const productId = this.form.controls.product_id.value;
    const quantity = Number(this.form.controls.quantity.value);

    this.success.set(null);
    this.error.set(null);

    if (!productId) {
      this.form.controls.product_id.markAsTouched();
      this.formError.set('Selecione um produto.');
      return;
    }

    if (!isPositiveInteger(quantity)) {
      this.form.controls.quantity.markAsTouched();
      this.formError.set('Informe uma quantidade inteira maior que zero.');
      return;
    }

    this.busy.set(true);
    this.formError.set(null);

    try {
      const total =
        movement === 'increase'
          ? await this.inventoryService.increase(productId, quantity)
          : await this.inventoryService.decrease(productId, quantity);

      this.success.set(`Estoque atual: ${total}.`);
      this.form.controls.quantity.setValue(1);
      await this.load();
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível registrar a movimentação.'));
    } finally {
      this.busy.set(false);
    }
  }
}
