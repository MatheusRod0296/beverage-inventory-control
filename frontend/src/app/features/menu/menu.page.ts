import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MenuService } from '../../data/menu.service';
import { describeError } from '../../domain/errors';
import { formatPrice, type PublicMenuItem } from '../../domain/models';

interface MenuSection {
  categoryId: string;
  categoryName: string;
  items: PublicMenuItem[];
}

@Component({
  selector: 'app-menu-page',
  templateUrl: './menu.page.html',
  styleUrl: './menu.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPage implements OnInit {
  private readonly menuService = inject(MenuService);

  readonly items = signal<PublicMenuItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formatPrice = formatPrice;

  readonly sections = computed<MenuSection[]>(() => {
    const sections = new Map<string, MenuSection>();

    for (const item of this.items()) {
      const existing = sections.get(item.category_id);
      if (existing) {
        existing.items.push(item);
      } else {
        sections.set(item.category_id, {
          categoryId: item.category_id,
          categoryName: item.category_name,
          items: [item],
        });
      }
    }

    return [...sections.values()];
  });

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.items.set(await this.menuService.list());
    } catch (error) {
      this.error.set(describeError(error, 'Não foi possível carregar o cardápio.'));
    } finally {
      this.loading.set(false);
    }
  }
}
