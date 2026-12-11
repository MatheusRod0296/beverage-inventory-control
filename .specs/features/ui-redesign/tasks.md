# UI Redesign Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: inline (redesign visual; decisões em `context.md`)
**Status**: In Progress

## Progress

- [x] T1 — dependências de UI
- [x] T2 — estilos globais e tema
- [x] T3 — shell e navegação responsiva
- [x] T4 — login centralizado
- [x] T5 — dashboard
- [x] T6 — produtos
- [x] T7 — categorias
- [x] T8 — inventário

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: none - strong defaults applied; existing suites: Vitest unit (`frontend/src/**/*.spec.ts`) e integração (`frontend/integration/**/*.test.ts`).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Dependências/config | none | build gate only | - | `npm run build` |
| Estilos globais | none | build gate only (assets de fonte/ícone emitidos) | - | `npm run build` |
| Shell (navegação) | unit | toggle mobile, item ativo, links e logout | `frontend/src/app/features/shell/*.spec.ts` | `npm test` |
| Login | unit | card, erro e estado de carregamento | `frontend/src/app/features/login/*.spec.ts` | `npm test` |
| Páginas (dashboard/produtos/categorias/inventário) | unit | estrutura (cards/tabelas), aria-labels, estados vazio/erro/carregando | `frontend/src/app/features/*/*.spec.ts` | `npm test` |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npm test` |
| Full | After tasks with integration tests | `npm test && npm run test:integration` |
| Build | After deps/global style tasks | `npm run build && npm test && npm run test:integration` |

---

## Execution Plan

Phases are ordered and run sequentially.

### Phase 1: Fundação

```
T1 → T2
```

### Phase 2: Shell e login

```
T3 → T4
```

### Phase 3: Dashboard

```
T5
```

### Phase 4: CRUDs

```
T6 → T7 → T8
```

Diagrama completo:

```
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
```

Execution is strictly sequential. This feature has 8 tasks and fits a single batch (≤ ~8) - execute inline.

---

## Task Breakdown

### T1: Dependências de UI

**What**: Adicionar `bootstrap`, `bootstrap-icons` e `@fontsource/inter` às dependências do frontend.
**Where**: `frontend/package.json`
**Depends on**: None
**Reuses**: npm
**Requirement**: UI-01, UI-02

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Dependências instaladas sem CDN
- [ ] `npm run build` passa
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `build(ui): add bootstrap and inter dependencies`

**Status**: ✅ Complete

---

### T2: Estilos globais e tema

**What**: Importar Bootstrap, bootstrap-icons e Inter em `styles.css`; definir tema (`--bs-primary` / cor `#1f6feb`), tipografia e utilitários de container centralizado.
**Where**: `frontend/src/styles.css`
**Depends on**: T1
**Reuses**: Bootstrap, @fontsource/inter
**Requirement**: UI-01, UI-02, UI-03, UI-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Fontes e ícones emitidos no build (sem CDN)
- [ ] Cor primária aplicada em botões/links
- [ ] Container centralizado com largura máxima disponível
- [ ] Gate check passes: `npm run build && npm test`

**Tests**: none
**Gate**: build

**Commit**: `style(ui): load bootstrap theme and inter font`

**Status**: ✅ Complete

---

### T3: Shell e navegação responsiva

**What**: Reestruturar o shell com sidebar à esquerda (≥992px) e navbar com toggle (<992px), ícones por item, destaque do ativo e "Sair" no rodapé; fechar menu mobile ao cruzar o breakpoint.
**Where**: `frontend/src/app/features/shell/`
**Depends on**: T2
**Reuses**: `ShellPage`, `AuthService`, RouterLink
**Requirement**: UI-05, UI-06, UI-07, UI-08, UI-09, UI-10

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Sidebar com Dashboard/Produtos/Categorias/Inventário e ícones
- [ ] Navbar mobile com toggle acessível (aria-expanded)
- [ ] Item ativo destacado; logout preservado
- [ ] Testes unitários cobrindo toggle, links e logout
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(shell): add responsive sidebar navigation`

**Status**: ✅ Complete

---

### T4: Login centralizado

**What**: Reestilizar a página de login como card centralizado com marca/ícone, alerta de erro e botão com spinner.
**Where**: `frontend/src/app/features/login/`
**Depends on**: T3
**Reuses**: `LoginPage`
**Requirement**: UI-11, UI-12, UI-13

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Card centralizado com nome e ícone da aplicação
- [ ] Erro em alerta Bootstrap; botão desabilitado com spinner no envio
- [ ] Testes unitários preservados e ampliados
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `style(login): center login card with icons`

**Status**: ✅ Complete

---

### T5: Dashboard

**What**: Padronizar dashboard com filtros em card, lista centralizada, card de estoque baixo à direita, setas com `bi-chevron-*`, estados vazio/erro/carregando e foco visível.
**Where**: `frontend/src/app/features/dashboard/`
**Depends on**: T4
**Reuses**: `DashboardPage`
**Requirement**: UI-14, UI-15, UI-18, UI-20, UI-21

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Filtros em card; lista centralizada; card lateral de estoque baixo
- [ ] Setas com ícones e `aria-label` pt-BR
- [ ] Estado vazio com ícone; loading com spinner
- [ ] Testes unitários preservados e ampliados (aria-label/estado vazio)
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `style(dashboard): apply layout cards and icon actions`

**Status**: ✅ Complete

---

### T6: Produtos

**What**: Padronizar a página de produtos: formulário em card e lista em tabela responsiva centralizada, alerts, estados vazios e foco visível.
**Where**: `frontend/src/app/features/products/`
**Depends on**: T5
**Reuses**: `ProductsPage`
**Requirement**: UI-16, UI-18, UI-19, UI-20, UI-21, UI-22

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Formulário em card e tabela responsiva centralizada
- [ ] Alertas e estado vazio com ícone
- [ ] Testes unitários preservados e ampliados
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `style(products): apply card and table layout`

**Status**: ✅ Complete

---

### T7: Categorias

**What**: Padronizar a página de categorias com o mesmo padrão de card + tabela responsiva, alerts e estado vazio.
**Where**: `frontend/src/app/features/categories/`
**Depends on**: T6
**Reuses**: `CategoriesPage`
**Requirement**: UI-16, UI-18, UI-20, UI-21, UI-22

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Formulário em card e tabela responsiva centralizada
- [ ] Alertas e estado vazio com ícone
- [ ] Testes unitários preservados e ampliados
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `style(categories): apply card and table layout`

**Status**: ✅ Complete

---

### T8: Inventário

**What**: Padronizar a página de inventário: filtros em card, lista com badges de quantidade, alerta de sucesso e spinner.
**Where**: `frontend/src/app/features/inventory/`
**Depends on**: T7
**Reuses**: `InventoryPage`
**Requirement**: UI-17, UI-18, UI-19, UI-20, UI-21, UI-22

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Filtros em card; badges de quantidade; alerta de sucesso
- [ ] Aria-labels nos botões de ícone e foco visível
- [ ] Testes unitários preservados e ampliados
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `style(inventory): apply cards and quantity badges`

---

## Phase Execution Map

```
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
```

Single batch (8 tasks), inline, no sub-agents. After T8, dispatch a fresh Verifier.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: Dependencies | 1 package manifest | ✅ Granular |
| T2: Global styles | 1 stylesheet | ✅ Granular |
| T3: Shell | 1 component (html/css/ts) + spec | ✅ Granular |
| T4: Login | 1 page (html/css) + spec | ✅ Granular |
| T5: Dashboard | 1 page (html/css) + spec | ✅ Granular |
| T6: Products | 1 page (html/css) + spec | ✅ Granular |
| T7: Categories | 1 page (html/css) + spec | ✅ Granular |
| T8: Inventory | 1 page (html/css) + spec | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T6 | T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Dependências/config | none | none | ✅ OK |
| T2 | Estilos globais | none | none | ✅ OK |
| T3 | Shell | unit | unit | ✅ OK |
| T4 | Login | unit | unit | ✅ OK |
| T5 | Página | unit | unit | ✅ OK |
| T6 | Página | unit | unit | ✅ OK |
| T7 | Página | unit | unit | ✅ OK |
| T8 | Página | unit | unit | ✅ OK |

---

## Tips

- **Escopo visual** - Não alterar regras de negócio; só estrutura/markup e estilos.
- **Sem Bootstrap JS** - Interações via Angular + CSS.
- **Um commit por task** - Mensagem definida por task.
