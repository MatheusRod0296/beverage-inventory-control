import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoriesService } from '../../data/categories.service';
import { describeError } from '../../domain/errors';
import {
  isDescriptionValid,
  isNameValid,
  normalizeName,
  type Category,
} from '../../domain/models';

@Component({
  selector: 'app-categories-page',
  imports: [ReactiveFormsModule],
  templateUrl: './categories.page.html',
  styleUrl: './categories.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesPage implements OnInit {
  private readonly categoriesService = inject(CategoriesService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly editingId = signal<string | null>(null);

  readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.categories.set(await this.categoriesService.list());
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível carregar as categorias.'));
    } finally {
      this.loading.set(false);
    }
  }

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset();
    this.formError.set(null);
  }

  startEdit(category: Category): void {
    this.editingId.set(category.id);
    this.form.setValue({
      name: category.name,
      description: category.description ?? '',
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

    const name = normalizeName(this.form.controls.name.value);
    const description = this.form.controls.description.value;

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

    this.saving.set(true);
    this.formError.set(null);

    try {
      const id = this.editingId();
      if (id) {
        await this.categoriesService.update(id, { name, description });
      } else {
        await this.categoriesService.create({ name, description });
      }

      this.form.reset();
      this.editingId.set(null);
      await this.load();
    } catch (error) {
      this.formError.set(describeError(error, 'Não foi possível salvar a categoria.'));
    } finally {
      this.saving.set(false);
    }
  }

  async remove(category: Category): Promise<void> {
    if (this.deletingId()) {
      return;
    }

    if (!window.confirm(`Excluir a categoria "${category.name}"?`)) {
      return;
    }

    this.deletingId.set(category.id);
    this.error.set(null);

    try {
      await this.categoriesService.softDelete(category.id);
      await this.load();
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível excluir a categoria.'));
    } finally {
      this.deletingId.set(null);
    }
  }
}
