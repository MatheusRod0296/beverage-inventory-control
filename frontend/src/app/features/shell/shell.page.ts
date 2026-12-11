import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-shell-page',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.page.html',
  styleUrl: './shell.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly menuOpen = signal(false);

  readonly navItems: NavItem[] = [
    { path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
    { path: '/products', label: 'Produtos', icon: 'bi-box-seam' },
    { path: '/categories', label: 'Categorias', icon: 'bi-tags' },
    { path: '/inventory', label: 'Inventário', icon: 'bi-arrow-left-right' },
  ];

  ngOnInit(): void {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const desktop = window.matchMedia('(min-width: 992px)');
      desktop.addEventListener('change', (event) => {
        if (event.matches) {
          this.menuOpen.set(false);
        }
      });
    }
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  async logout(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    try {
      await this.auth.signOut();
      await this.router.navigateByUrl('/login');
    } finally {
      this.loading.set(false);
    }
  }
}
