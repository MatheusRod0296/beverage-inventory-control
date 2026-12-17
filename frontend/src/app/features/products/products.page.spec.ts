import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesService } from '../../data/categories.service';
import { ProductsService } from '../../data/products.service';
import type { Category, ProductStock } from '../../domain/models';
import { ProductsPage } from './products.page';

const category: Category = {
  id: 'cat-1',
  name: 'Bebidas',
  description: null,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
};

const product: ProductStock = {
  id: 'prod-1',
  category_id: 'cat-1',
  name: 'Água 500ml',
  description: null,
  price: 12.5,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  category_name: 'Bebidas',
  quantity_total: 5,
};

let listProducts: ReturnType<typeof vi.fn>;
let listCategories: ReturnType<typeof vi.fn>;
let create: ReturnType<typeof vi.fn>;
let update: ReturnType<typeof vi.fn>;
let softDelete: ReturnType<typeof vi.fn>;

function createPage(
  products: ProductStock[] = [],
  categories: Category[] = [category],
): ComponentFixture<ProductsPage> {
  listProducts = vi.fn(async () => products);
  listCategories = vi.fn(async () => categories);
  create = vi.fn(async () => product);
  update = vi.fn(async () => product);
  softDelete = vi.fn(async () => undefined);

  TestBed.configureTestingModule({
    imports: [ProductsPage],
    providers: [
      { provide: ProductsService, useValue: { list: listProducts, create, update, softDelete } },
      { provide: CategoriesService, useValue: { list: listCategories } },
    ],
  });

  const fixture = TestBed.createComponent(ProductsPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProductsPage', () => {
  it('exibe categoria, preço e estoque na lista', async () => {
    const fixture = createPage([product]);
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const list = fixture.nativeElement.querySelector('.list') as HTMLElement;
    expect(list.textContent).toContain('Água 500ml');
    expect(list.textContent).toContain('Bebidas');
    expect(list.textContent).toContain('12,50');
    expect(list.querySelector('.badge')?.textContent).toContain('5');
  });

  it('exige categoria no cadastro', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.init();

    component.form.setValue({ category_id: '', name: '', description: '', price: 0 });
    await component.save();
    fixture.detectChanges();

    expect(create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent).toContain(
      'Selecione uma categoria.',
    );
  });

  it('rejeita preço negativo', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.init();

    component.form.setValue({ category_id: 'cat-1', name: 'Água', description: '', price: -1 });
    await component.save();
    fixture.detectChanges();

    expect(create).not.toHaveBeenCalled();
    expect(component.formError()).toContain('Informe um preço válido maior ou igual a zero.');
  });

  it('cria produto com nome normalizado, categoria selecionada e preço', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.init();

    component.form.setValue({
      category_id: 'cat-1',
      name: '  Água 500ml ',
      description: ' gelada ',
      price: 9.99,
    });
    listProducts.mockResolvedValue([product]);
    await component.save();

    expect(create).toHaveBeenCalledWith({
      category_id: 'cat-1',
      name: 'Água 500ml',
      description: ' gelada ',
      price: 9.99,
    });
    expect(component.products()).toEqual([product]);
  });

  it('mostra erro de nome duplicado na categoria', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.init();
    create.mockRejectedValue(new Error('Já existe um registro com esse nome.'));

    component.form.setValue({ category_id: 'cat-1', name: 'Água 500ml', description: '', price: 0 });
    await component.save();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Já existe um registro com esse nome.',
    );
  });

  it('edita o produto selecionado', async () => {
    const fixture = createPage([product]);
    const component = fixture.componentInstance;
    await component.init();

    component.startEdit(product);
    component.form.patchValue({ name: 'Água 1L' });
    await component.save();

    expect(update).toHaveBeenCalledWith('prod-1', {
      category_id: 'cat-1',
      name: 'Água 1L',
      description: '',
      price: 12.5,
    });
  });

  it('remove o produto e atualiza a lista', async () => {
    const fixture = createPage([product]);
    const component = fixture.componentInstance;
    await component.init();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    listProducts.mockResolvedValue([]);

    await component.remove(product);

    expect(softDelete).toHaveBeenCalledWith('prod-1');
    expect(component.products()).toEqual([]);
  });

  it('preenche o select com as categorias ativas', async () => {
    const fixture = createPage([], [category]);
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll('#product-category option');
    expect(options).toHaveLength(2);
    expect(options[1].textContent).toContain('Bebidas');
  });
});
