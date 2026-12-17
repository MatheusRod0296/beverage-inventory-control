import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuService } from '../../data/menu.service';
import type { PublicMenuItem } from '../../domain/models';
import { MenuPage } from './menu.page';

const menuItems: PublicMenuItem[] = [
  {
    product_id: 'prod-1',
    name: 'Água 500ml',
    description: 'Gelada',
    price: 5.5,
    category_id: 'cat-1',
    category_name: 'Bebidas',
  },
  {
    product_id: 'prod-2',
    name: 'Suco de laranja',
    description: null,
    price: 8,
    category_id: 'cat-1',
    category_name: 'Bebidas',
  },
  {
    product_id: 'prod-3',
    name: 'Pão de queijo',
    description: 'Assado na hora',
    price: 6.25,
    category_id: 'cat-2',
    category_name: 'Salgados',
  },
];

let list: ReturnType<typeof vi.fn>;

function createPage(items: PublicMenuItem[] = menuItems): ComponentFixture<MenuPage> {
  list = vi.fn(async () => items);

  TestBed.configureTestingModule({
    imports: [MenuPage],
    providers: [{ provide: MenuService, useValue: { list } }],
  });

  const fixture = TestBed.createComponent(MenuPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

describe('MenuPage', () => {
  it('agrupa produtos por categoria e exibe preços formatados', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();
    fixture.detectChanges();

    const sections = component.sections();
    expect(sections).toHaveLength(2);
    expect(sections[0].categoryName).toBe('Bebidas');
    expect(sections[0].items).toHaveLength(2);
    expect(sections[1].categoryName).toBe('Salgados');

    const content = fixture.nativeElement.textContent as string;
    expect(content).toContain('Bebidas');
    expect(content).toContain('Salgados');
    expect(content).toContain('Água 500ml');
    expect(content).toContain('Pão de queijo');
    expect(content).toContain('5,50');
    expect(content).toContain('6,25');
  });

  it('exibe erro quando o cardápio não carrega', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    list.mockRejectedValue(new Error('Não foi possível carregar o cardápio.'));
    await component.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar o cardápio.',
    );
  });

  it('exibe estado vazio quando não há produtos', async () => {
    const fixture = createPage([]);
    const component = fixture.componentInstance;
    await component.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum produto disponível no cardápio.');
  });
});
