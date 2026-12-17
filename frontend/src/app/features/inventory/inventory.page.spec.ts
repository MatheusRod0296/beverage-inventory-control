import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesService } from '../../data/categories.service';
import { InventoryService } from '../../data/inventory.service';
import { ProductsService } from '../../data/products.service';
import type { Category, ProductStock } from '../../domain/models';
import { InventoryPage } from './inventory.page';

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
  price: 10,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  category_name: 'Bebidas',
  quantity_total: 5,
};

let list: ReturnType<typeof vi.fn>;
let listCategories: ReturnType<typeof vi.fn>;
let increase: ReturnType<typeof vi.fn>;
let decrease: ReturnType<typeof vi.fn>;

function createPage(
  products: ProductStock[] = [product],
  categories: Category[] = [category],
): ComponentFixture<InventoryPage> {
  list = vi.fn(async () => products);
  listCategories = vi.fn(async () => categories);
  increase = vi.fn(async () => 8);
  decrease = vi.fn(async () => 3);

  TestBed.configureTestingModule({
    imports: [InventoryPage],
    providers: [
      { provide: ProductsService, useValue: { list } },
      { provide: CategoriesService, useValue: { list: listCategories } },
      { provide: InventoryService, useValue: { increase, decrease } },
    ],
  });

  const fixture = TestBed.createComponent(InventoryPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('InventoryPage', () => {
  it('lista produtos com a quantidade atual', async () => {
    const fixture = createPage();
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.list')?.textContent).toContain('Água 500ml');
    expect(fixture.nativeElement.querySelector('.quantity')?.textContent).toContain('5');
  });

  it('registra entrada e exibe o total atualizado', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ product_id: 'prod-1', quantity: 3 });
    await component.submit('increase');
    fixture.detectChanges();

    expect(increase).toHaveBeenCalledWith('prod-1', 3);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Estoque atual: 8.',
    );
  });

  it('registra saída e exibe o total atualizado', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ product_id: 'prod-1', quantity: 2 });
    await component.submit('decrease');
    fixture.detectChanges();

    expect(decrease).toHaveBeenCalledWith('prod-1', 2);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Estoque atual: 3.',
    );
  });

  it('mostra estoque insuficiente ao tentar retirar demais', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();
    decrease.mockRejectedValue(new Error('Estoque insuficiente. Disponível: 2.'));

    component.form.setValue({ product_id: 'prod-1', quantity: 10 });
    await component.submit('decrease');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Estoque insuficiente. Disponível: 2.',
    );
  });

  it('rejeita quantidade zero', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ product_id: 'prod-1', quantity: 0 });
    await component.submit('increase');
    fixture.detectChanges();

    expect(increase).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent).toContain(
      'Informe uma quantidade maior que zero.',
    );
  });

  it('desabilita o envio e ignora clique duplo durante a movimentação', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();
    let resolveIncrease!: (total: number) => void;
    increase.mockReturnValue(
      new Promise<number>((resolve) => {
        resolveIncrease = resolve;
      }),
    );

    component.form.setValue({ product_id: 'prod-1', quantity: 2 });
    const first = component.submit('increase');
    const second = component.submit('increase');
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('form button'),
    ) as HTMLButtonElement[];
    expect(buttons.every((button) => button.disabled)).toBe(true);

    resolveIncrease(8);
    await Promise.all([first, second]);
    fixture.detectChanges();

    expect(increase).toHaveBeenCalledTimes(1);
    expect(buttons.every((button) => button.disabled)).toBe(false);
  });

  it('filtra os produtos pela categoria selecionada', async () => {
    const otherCategory: Category = {
      ...category,
      id: 'cat-2',
      name: 'Sucos',
    };
    const otherProduct: ProductStock = {
      ...product,
      id: 'prod-2',
      category_id: 'cat-2',
      category_name: 'Sucos',
      name: 'Suco de laranja',
    };
    const fixture = createPage([product, otherProduct], [category, otherCategory]);
    const component = fixture.componentInstance;
    await component.init();

    component.selectCategory('cat-2');
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll('#movement-product option');
    expect(options).toHaveLength(2);
    expect(options[1].textContent).toContain('Suco de laranja');
  });

  it('exige a seleção de um produto', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ product_id: '', quantity: 2 });
    await component.submit('increase');
    fixture.detectChanges();

    expect(increase).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent).toContain(
      'Selecione um produto.',
    );
  });
});
