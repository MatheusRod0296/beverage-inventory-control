import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesService } from '../../data/categories.service';
import type { Category } from '../../domain/models';
import { CategoriesPage } from './categories.page';

const category: Category = {
  id: 'cat-1',
  name: 'Bebidas',
  description: null,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
};

let list: ReturnType<typeof vi.fn>;
let create: ReturnType<typeof vi.fn>;
let update: ReturnType<typeof vi.fn>;
let softDelete: ReturnType<typeof vi.fn>;

function createPage(initial: Category[] = []): ComponentFixture<CategoriesPage> {
  list = vi.fn(async () => initial);
  create = vi.fn(async () => category);
  update = vi.fn(async () => category);
  softDelete = vi.fn(async () => undefined);

  TestBed.configureTestingModule({
    imports: [CategoriesPage],
    providers: [
      {
        provide: CategoriesService,
        useValue: { list, create, update, softDelete },
      },
    ],
  });

  const fixture = TestBed.createComponent(CategoriesPage);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  TestBed.resetTestingModule();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CategoriesPage', () => {
  it('carrega e exibe as categorias', async () => {
    const fixture = createPage([category]);
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.list')?.textContent).toContain('Bebidas');
  });

  it('cria uma categoria com nome normalizado e recarrega a lista', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ name: '  Bebidas ', description: ' geladas ' });
    list.mockResolvedValue([category]);
    await component.save();

    expect(create).toHaveBeenCalledWith({ name: 'Bebidas', description: ' geladas ' });
    expect(component.categories()).toEqual([category]);
  });

  it('edita a categoria selecionada', async () => {
    const fixture = createPage([category]);
    const component = fixture.componentInstance;
    await component.load();

    component.startEdit(category);
    component.form.patchValue({ name: ' Sucos ' });
    await component.save();

    expect(update).toHaveBeenCalledWith('cat-1', { name: 'Sucos', description: '' });
  });

  it('mostra validação para nome vazio', async () => {
    const fixture = createPage();
    const component = fixture.componentInstance;
    await component.load();

    component.form.setValue({ name: '', description: '' });
    await component.save();
    fixture.detectChanges();

    expect(create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent).toContain(
      'Informe o nome da categoria.',
    );
  });

  it('mostra erro ao excluir categoria com produtos ativos', async () => {
    const fixture = createPage([category]);
    const component = fixture.componentInstance;
    await component.load();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    softDelete.mockRejectedValue(new Error('Categoria possui produtos ativos.'));

    await component.remove(category);
    fixture.detectChanges();

    expect(softDelete).toHaveBeenCalledWith('cat-1');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Categoria possui produtos ativos.',
    );
    expect(component.categories()).toEqual([category]);
  });

  it('remove a categoria e atualiza a lista', async () => {
    const fixture = createPage([category]);
    const component = fixture.componentInstance;
    await component.load();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    list.mockResolvedValue([]);

    await component.remove(category);

    expect(softDelete).toHaveBeenCalledWith('cat-1');
    expect(component.categories()).toEqual([]);
  });

  it('não exclui quando a confirmação é cancelada', async () => {
    const fixture = createPage([category]);
    const component = fixture.componentInstance;
    await component.load();
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    await component.remove(category);

    expect(softDelete).not.toHaveBeenCalled();
  });
});
