# UI Redesign - Context

Decisões do usuário para o redesign de UX/UI (2026-12-11).

## Base visual

- Bootstrap 5 (somente CSS) e `bootstrap-icons` via npm; sem Bootstrap JS e sem ng-bootstrap.
- Fonte Inter self-hosted via `@fontsource/inter` para funcionar offline no PWA.
- Tema com cor primária `#1f6feb`, reaproveitando a identidade atual.

## Navegação

- Desktop (≥992px): sidebar fixa à esquerda com ícones e rótulos.
- Mobile (<992px): navbar superior com botão que abre/fecha a navegação.
- Menu mobile controlado por estado Angular + CSS (sem dependência de JS do Bootstrap).
- Item ativo destacado; botão "Sair" no rodapé da sidebar.

## Telas

- Login: card centralizado com marca e ícone.
- Dashboard, produtos, categorias e inventário: cards para filtros/formulários, listas centralizadas, badges e estados vazios.
- Feedback consistente: spinners, alertas de sucesso/erro e foco visível.

## Fora de escopo (confirmado)

- Dark mode, novas telas/fluxos, i18n e bibliotecas JS do Bootstrap.
