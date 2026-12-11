import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const frontendRoot = existsSync(resolve(process.cwd(), 'frontend/public'))
  ? resolve(process.cwd(), 'frontend')
  : process.cwd();

const readJson = (path: string) =>
  JSON.parse(readFileSync(resolve(frontendRoot, path), 'utf8'));

describe('PWA assets', () => {
  it('declara manifest instalável com nome, tema e ícones 192/512', () => {
    const manifest = readJson('public/manifest.webmanifest');
    const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);

    expect(manifest.name).toBe('Controle de Estoque');
    expect(manifest.short_name).toBe('Estoque');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  it('pré-carrega o shell no service worker', () => {
    const config = readJson('ngsw-config.json');
    const appGroup = config.assetGroups.find((group: { name: string }) => group.name === 'app');

    expect(config.index).toBe('/index.html');
    expect(appGroup.installMode).toBe('prefetch');
    expect(appGroup.resources.files).toContain('/index.html');
  });

  it('registra o service worker apenas fora de desenvolvimento', () => {
    const appConfig = readFileSync(resolve(frontendRoot, 'src/app/app.config.ts'), 'utf8');

    expect(appConfig).toContain("provideServiceWorker('ngsw-worker.js'");
    expect(appConfig).toContain('enabled: !isDevMode()');
  });
});
