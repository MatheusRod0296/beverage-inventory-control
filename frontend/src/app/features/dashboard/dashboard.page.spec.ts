import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesService } from '../../data/categories.service';
import { DashboardService } from '../../data/dashboard.service';
import { ProductsService } from '../../data/products.service';
import type { Category, LowStockProduct, ProductStock } from '../../domain/models';
import { DashboardPage } from './dashboard.page';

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
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  category_name: 'Bebidas',
  quantity_total: 5,
};

const lowStockItem: LowStockProduct = {
  id: 'prod-2',
  name: 'Suco de laranja',
  category_id: 'cat-1',
  category_name: 'Bebidas',
  quantity_total: 1,
  last_exit_date: '2026-01-01T10:00:00Z',
};

let search: ReturnType<typeof vi.fn>;
let listCategories: ReturnType<typeof vi.fn>;
let lowStock: ReturnType<typeof vi.fn>;

function createPage(options: {
  items?: ProductStock[];
  total?: number;
  lowStockItems?: LowStockProduct[];
} = {}): ComponentFixture<DashboardPage> {
  search = vi.fn(async () => ({ items: options.items ?? [], total: options.total ?? 0 }));
  listCategories = vi.fn(async () => [category]);
  lowStock = vi.fn(async () => options.lowStockItems ?? []);

  TestBed.configureTestingModule({
    imports: [DashboardPage],
    providers: [
      { provide: ProductsService, useValue: { search } },
      { provide: CategoriesService, useValue: { list: listCategories } },
      { provide: DashboardService, useValue: { lowStock } },
    ],
  });

  const fixture = TestBed.createComponent(DashboardPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('DashboardPage', () => {
  it('exibe itens, total e paginação', async () => {
    const fixture = createPage({ items: [product], total: 21 });
    const component = fixture.componentInstance;
    await component.init();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.list')?.textContent).toContain('Água 500ml');
    expect(element.querySelector('[data-testid="total"]')?.textContent).toContain('21');
    expect(element.querySelector('.pagination')?.textContent).toContain('Página 1 de 2');
  });

  it('ao trocar de categoria volta para a página 1', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    await component.goToPage(2);

    await component.applyCategory('cat-1');

    expect(component.page()).toBe(1);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({ page: 1, categoryId: 'cat-1' });
  });

  it('ao filtrar por nome volta para a página 1', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    await component.goToPage(2);

    await component.applyName('água');

    expect(component.page()).toBe(1);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({ page: 1, name: 'água' });
  });

  it('ao limpar o nome remove o filtro e volta para a página 1', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    await component.applyName('água');
    await component.goToPage(2);

    await component.applyName('');

    expect(component.page()).toBe(1);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({ page: 1, name: '' });
  });

  it('ao trocar a ordenação volta para a página 1', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    await component.goToPage(2);

    await component.changeSort('quantity');

    expect(component.page()).toBe(1);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({ page: 1, sort: 'quantity' });
  });

  it('navega para a página pedida mantendo filtros e ordenação', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    await component.applyCategory('cat-1');
    await component.changeSort('category');

    await component.goToPage(2);

    expect(component.page()).toBe(2);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({
      page: 2,
      categoryId: 'cat-1',
      sort: 'category',
    });
  });

  it('faz clamp para a última página válida', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();

    await component.goToPage(5);

    expect(component.page()).toBe(2);
    expect(search.mock.calls.at(-1)?.[0]).toMatchObject({ page: 2 });
  });

  it('ignora página menor que 1', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();

    await component.goToPage(0);

    expect(component.page()).toBe(1);
  });

  it('indica carregamento e desabilita a paginação', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    let resolveSearch!: (value: { items: ProductStock[]; total: number }) => void;
    search.mockReturnValue(new Promise((resolve) => (resolveSearch = resolve)));

    const pending = component.goToPage(2);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.pagination button');
    expect((buttons[0] as HTMLButtonElement).disabled).toBe(true);
    expect((buttons[1] as HTMLButtonElement).disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Carregando produtos...');

    resolveSearch({ items: [], total: 25 });
    await pending;
  });

  it('mostra erro quando a consulta falha', async () => {
    const fixture = createPage({ total: 25 });
    const component = fixture.componentInstance;
    await component.init();
    search.mockRejectedValue(new Error('Não foi possível carregar os produtos.'));

    await component.goToPage(2);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar os produtos.',
    );
  });

  it('mostra estado vazio quando não há produtos', async () => {
    const fixture = createPage({ items: [], total: 0 });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.list .empty')?.textContent).toContain(
      'Nenhum produto encontrado.',
    );
  });

  it('lista o card de estoque baixo com nome, categoria e quantidade', async () => {
    const fixture = createPage({ lowStockItems: [lowStockItem] });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.card') as HTMLElement;
    expect(card.textContent).toContain('Suco de laranja');
    expect(card.textContent).toContain('Bebidas');
    expect(card.querySelector('.quantity')?.textContent).toContain('1');
  });

  it('mostra estado vazio no card sem movimentações recentes', async () => {
    const fixture = createPage({ lowStockItems: [] });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.card .empty')?.textContent).toContain(
      'Nenhuma movimentação recente.',
    );
  });
});
