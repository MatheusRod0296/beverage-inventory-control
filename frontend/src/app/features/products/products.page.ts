import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoriesService } from '../../data/categories.service';
import { ProductsService } from '../../data/products.service';
import { describeError } from '../../domain/errors';
import {
  formatPrice,
  isDescriptionValid,
  isNameValid,
  isPriceValid,
  normalizeName,
  normalizePrice,
  type Category,
  type ProductStock,
} from '../../domain/models';

@Component({
  selector: 'app-products-page',
  imports: [ReactiveFormsModule],
  templateUrl: './products.page.html',
  styleUrl: './products.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsPage implements OnInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly products = signal<ProductStock[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly editingId = signal<string | null>(null);
  readonly formatPrice = formatPrice;

  readonly form = this.formBuilder.group({
    category_id: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
    price: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    void this.init();
  }

  async init(): Promise<void> {
    await Promise.all([this.load(), this.loadCategories()]);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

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

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset();
    this.formError.set(null);
  }

  startEdit(product: ProductStock): void {
    this.editingId.set(product.id);
    this.form.setValue({
      category_id: product.category_id,
      name: product.name,
      description: product.description ?? '',
      price: product.price,
    });
    this.formError.set(null);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form.reset();
    this.formError.set(null);
  }

  async save(): Promise<void> {
    if (this.saving()) {
      return;
    }

    const categoryId = this.form.controls.category_id.value;
    const name = normalizeName(this.form.controls.name.value);
    const description = this.form.controls.description.value;
    const price = normalizePrice(this.form.controls.price.value);

    if (!categoryId) {
      this.form.controls.category_id.markAsTouched();
      this.formError.set('Selecione uma categoria.');
      return;
    }

    if (!isNameValid(name)) {
      this.form.controls.name.markAsTouched();
      this.formError.set('Informe um nome de 1 a 120 caracteres.');
      return;
    }

    if (!isDescriptionValid(description)) {
      this.form.controls.description.markAsTouched();
      this.formError.set('A descrição deve ter até 500 caracteres.');
      return;
    }

    if (!isPriceValid(price)) {
      this.form.controls.price.markAsTouched();
      this.formError.set('Informe um preço válido maior ou igual a zero.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    try {
      const id = this.editingId();
      if (id) {
        await this.productsService.update(id, { category_id: categoryId, name, description, price });
      } else {
        await this.productsService.create({ category_id: categoryId, name, description, price });
      }

      this.form.reset();
      this.editingId.set(null);
      await this.load();
    } catch (error) {
      this.formError.set(describeError(error, 'Não foi possível salvar o produto.'));
    } finally {
      this.saving.set(false);
    }
  }

  async remove(product: ProductStock): Promise<void> {
    if (this.deletingId()) {
      return;
    }

    if (!window.confirm(`Excluir o produto "${product.name}"?`)) {
      return;
    }

    this.deletingId.set(product.id);
    this.error.set(null);

    try {
      await this.productsService.softDelete(product.id);
      await this.load();
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível excluir o produto.'));
    } finally {
      this.deletingId.set(null);
    }
  }
}
