import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesService } from '../../data/categories.service';
import { DashboardService } from '../../data/dashboard.service';
import { InventoryService } from '../../data/inventory.service';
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
  price: 10,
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
let increase: ReturnType<typeof vi.fn>;
let decrease: ReturnType<typeof vi.fn>;

function createPage(options: {
  items?: ProductStock[];
  total?: number;
  lowStockItems?: LowStockProduct[];
} = {}): ComponentFixture<DashboardPage> {
  search = vi.fn(async () => ({ items: options.items ?? [], total: options.total ?? 0 }));
  listCategories = vi.fn(async () => [category]);
  lowStock = vi.fn(async () => options.lowStockItems ?? []);
  increase = vi.fn(async () => 1);
  decrease = vi.fn(async () => 0);

  TestBed.configureTestingModule({
    imports: [DashboardPage],
    providers: [
      { provide: ProductsService, useValue: { search } },
      { provide: CategoriesService, useValue: { list: listCategories } },
      { provide: DashboardService, useValue: { lowStock } },
      { provide: InventoryService, useValue: { increase, decrease } },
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

    const card = fixture.nativeElement.querySelector('aside .card') as HTMLElement;
    expect(card.textContent).toContain('Suco de laranja');
    expect(card.textContent).toContain('Bebidas');
    expect(card.querySelector('.quantity')?.textContent).toContain('1');
  });

  it('mostra estado vazio no card sem movimentações recentes', async () => {
    const fixture = createPage({ lowStockItems: [] });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('aside .card .empty')?.textContent).toContain(
      'Nenhuma movimentação recente.',
    );
  });

  it('soma 1 de forma otimista e adota o total do servidor', async () => {
    const fixture = createPage({ items: [{ ...product, quantity_total: 2 }], total: 1 });
    const component = fixture.componentInstance;
    await component.init();
    let resolveIncrease!: (total: number) => void;
    increase.mockReturnValue(new Promise<number>((resolve) => (resolveIncrease = resolve)));

    const pending = component.quickIncrease(component.items()[0]);
    fixture.detectChanges();

    expect(component.items()[0].quantity_total).toBe(3);
    expect(increase).toHaveBeenCalledWith('prod-1', 1);

    resolveIncrease(5);
    await pending;
    expect(component.items()[0].quantity_total).toBe(5);
  });

  it('subtrai 1 de forma otimista e adota o total do servidor', async () => {
    const fixture = createPage({ items: [{ ...product, quantity_total: 4 }], total: 1 });
    const component = fixture.componentInstance;
    await component.init();
    let resolveDecrease!: (total: number) => void;
    decrease.mockReturnValue(new Promise<number>((resolve) => (resolveDecrease = resolve)));

    const pending = component.quickDecrease(component.items()[0]);
    fixture.detectChanges();

    expect(component.items()[0].quantity_total).toBe(3);
    expect(decrease).toHaveBeenCalledWith('prod-1', 1);

    resolveDecrease(2);
    await pending;
    expect(component.items()[0].quantity_total).toBe(2);
  });

  it('bloqueia a saída com estoque zero sem chamar o serviço', async () => {
    const fixture = createPage({ items: [{ ...product, quantity_total: 0 }], total: 1 });
    const component = fixture.componentInstance;
    await component.init();

    await component.quickDecrease(component.items()[0]);

    expect(decrease).not.toHaveBeenCalled();
    expect(component.items()[0].quantity_total).toBe(0);
  });

  it('reverte o item e mostra erro inline quando a movimentação falha', async () => {
    const fixture = createPage({ items: [{ ...product, quantity_total: 2 }], total: 1 });
    const component = fixture.componentInstance;
    await component.init();
    decrease.mockRejectedValue(new Error('Estoque insuficiente. Disponível: 1.'));

    await component.quickDecrease(component.items()[0]);
    fixture.detectChanges();

    expect(component.items()[0].quantity_total).toBe(2);
    expect(fixture.nativeElement.querySelector('.list [role="alert"]')?.textContent).toContain(
      'Estoque insuficiente. Disponível: 1.',
    );
  });

  it('desabilita as setas do item durante a requisição', async () => {
    const fixture = createPage({ items: [{ ...product, quantity_total: 2 }], total: 1 });
    const component = fixture.componentInstance;
    await component.init();
    let resolveIncrease!: (total: number) => void;
    increase.mockReturnValue(new Promise<number>((resolve) => (resolveIncrease = resolve)));

    const pending = component.quickIncrease(component.items()[0]);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.list .row-actions button');
    expect((buttons[0] as HTMLButtonElement).disabled).toBe(true);
    expect((buttons[1] as HTMLButtonElement).disabled).toBe(true);

    resolveIncrease(3);
    await pending;
    fixture.detectChanges();
    expect((buttons[0] as HTMLButtonElement).disabled).toBe(false);
  });

  it('processa itens diferentes de forma independente', async () => {
    const other: ProductStock = { ...product, id: 'prod-2', name: 'Suco de laranja' };
    const fixture = createPage({ items: [product, other], total: 2 });
    const component = fixture.componentInstance;
    await component.init();
    let resolveIncrease!: (total: number) => void;
    increase.mockReturnValue(new Promise<number>((resolve) => (resolveIncrease = resolve)));

    const pending = component.quickIncrease(component.items()[0]);
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.list > li');
    const firstButtons = rows[0].querySelectorAll('.row-actions button');
    const secondButtons = rows[1].querySelectorAll('.row-actions button');
    expect((firstButtons[0] as HTMLButtonElement).disabled).toBe(true);
    expect((secondButtons[0] as HTMLButtonElement).disabled).toBe(false);

    resolveIncrease(6);
    await pending;
  });

  it('não recarrega o card de estoque baixo na movimentação rápida', async () => {
    const fixture = createPage({
      items: [{ ...product, quantity_total: 2 }],
      total: 1,
      lowStockItems: [lowStockItem],
    });
    const component = fixture.componentInstance;
    await component.init();
    lowStock.mockClear();

    await component.quickIncrease(component.items()[0]);

    expect(lowStock).not.toHaveBeenCalled();
    expect(component.lowStock()).toEqual([lowStockItem]);
  });

  it('recarrega as notificações do card ao acionar o refresh', async () => {
    const fixture = createPage({ lowStockItems: [lowStockItem] });
    const component = fixture.componentInstance;
    await component.init();
    const refreshed: LowStockProduct = { ...lowStockItem, quantity_total: 0 };
    lowStock.mockResolvedValue([refreshed]);
    lowStock.mockClear();

    await component.refreshLowStock();
    fixture.detectChanges();

    expect(lowStock).toHaveBeenCalledTimes(1);
    expect(component.lowStock()).toEqual([refreshed]);
  });

  it('expõe um botão de refresh acessível no card de estoque baixo', async () => {
    const fixture = createPage({ lowStockItems: [lowStockItem] });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'aside .card button[aria-label="Atualizar notificações de estoque"]',
    ) as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.querySelector('i.bi-arrow-clockwise')).toBeTruthy();
  });

  it('carrega o card no período padrão de 24 horas', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    lowStock.mockClear();

    await component.loadLowStock();

    expect(component.lowStockWindow()).toBe('24h');
    expect(lowStock).toHaveBeenCalledWith('24h', 10);
  });

  it('alterna o período do card para sem tempo definido e recarrega', async () => {
    const fixture = createPage({ lowStockItems: [lowStockItem] });
    const component = fixture.componentInstance;
    await component.init();
    const everyProduct: LowStockProduct = { ...lowStockItem, last_exit_date: null };
    lowStock.mockResolvedValue([everyProduct]);
    lowStock.mockClear();

    await component.changeLowStockWindow('all');
    fixture.detectChanges();

    expect(component.lowStockWindow()).toBe('all');
    expect(lowStock).toHaveBeenCalledWith('all', 10);
    expect(component.lowStock()).toEqual([everyProduct]);
  });

  it('oferece as opções de período no card', async () => {
    const fixture = createPage();
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const options = Array.from(
      fixture.nativeElement.querySelectorAll('#lowstock-window option'),
    ) as HTMLOptionElement[];
    expect(options.map((option) => option.value)).toEqual(['24h', 'all']);
  });

  it('renderiza as setas com rótulos acessíveis em pt-BR', async () => {
    const fixture = createPage({ items: [product], total: 1 });
    await fixture.componentInstance.init();
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.list .row-actions button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute('aria-label')).toContain('Aumentar estoque de Água 500ml');
    expect(buttons[1].getAttribute('aria-label')).toContain('Diminuir estoque de Água 500ml');
  });
});
