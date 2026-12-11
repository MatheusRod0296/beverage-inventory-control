# Dashboard Flow Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/dashboard/design.md`
**Status**: In Progress

## Progress

- [x] T1 — migration view de estoque baixo
- [x] T2 — modelos de consulta
- [x] T3 — busca paginada de produtos
- [x] T4 — serviço de estoque baixo
- [x] T5 — página do dashboard
- [x] T6 — rota /dashboard
- [x] T7 — redirecionamento pós-login
- [x] T8 — navegação do shell

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: none - strong defaults applied; stack inferred from existing suites (Vitest unit in `frontend/src/**/*.spec.ts`, integration in `frontend/integration/**/*.test.ts`).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Database view/migration | integration | 24h window incl. inclusive boundary, ordering, limit, deleted excluded, empty case | `frontend/integration/dashboard.test.ts` | `npm run test:integration` |
| Domain/business logic (services) | unit | 1:1 to DASH ACs; filters/sort/range/count; error paths | `frontend/src/app/data/*.spec.ts` | `npm test` |
| Types/interfaces (compile-only) | none | build gate only | - | `npm run build` |
| Page component | unit | All DASH page ACs: pagination, filters, sort, empty/error, loading, card states | `frontend/src/app/features/dashboard/*.spec.ts` | `npm test` |
| Routing/config | unit | Route path, guard, redirect and login landing | `frontend/src/app/app.routes.spec.ts`, `frontend/src/app/features/login/login.page.spec.ts` | `npm test` |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After tasks with unit tests only | `npm test` |
| Full | After tasks with integration tests | `npm test && npm run test:integration` |
| Build | After phase completion or config/entity-only tasks | `npm run build && npm test && npm run test:integration` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Dados

```
T1
```

### Phase 2: Camada de dados

```
T2 → T3 → T4
```

### Phase 3: Interface e fiação

```
T5 → T6 → T7 → T8
```

Diagrama completo (dependências):

```
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
```

Execution is strictly sequential - there is no intra-phase parallelism. A single agent works one task at a time, in order.

---

## Task Breakdown

### T1: Migration view de estoque baixo

**What**: Criar `supabase/migrations/20261211000400_dashboard_low_stock.sql` com a view `low_stock_movements` (`security_invoker`) agrupando saídas das últimas 24h por produto, grants para `authenticated`, revoke de `anon`/`public`, e índice parcial em `inventory_items.exit_date`. Criar `frontend/integration/dashboard.test.ts` cobrindo a janela de 24h, ordenação e limite.
**Where**: `supabase/migrations/`
**Depends on**: None
**Reuses**: `product_stock`, `inventory_items`, `frontend/integration/harness.ts`
**Requirement**: DASH-20, DASH-21, DASH-22, DASH-23

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] View retorna apenas produtos com `exit_date >= now() - interval '24 hours'`
- [ ] View exclui produtos/categorias excluídos (via `product_stock`)
- [ ] Ordenação por `quantity_total` asc, `name` asc aplicável na consulta com `limit 10`
- [ ] Testes de integração: 5 cenários (incluído, excluído por tempo, excluído por exclusão lógica, ordenação/desempate, vazio)
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: integration
**Gate**: full

**Commit**: `feat(db): add low stock movements view`

**Status**: ✅ Complete

---

### T2: Modelos de consulta do dashboard

**What**: Adicionar em `domain/models.ts` os tipos `ProductSort`, `ProductQuery`, `ProductPage` e `LowStockProduct`.
**Where**: `frontend/src/app/domain/models.ts`
**Depends on**: T1
**Reuses**: `ProductStock`
**Requirement**: DASH-03, DASH-04, DASH-05, DASH-09, DASH-10, DASH-11, DASH-12, DASH-13, DASH-14, DASH-15, DASH-16, DASH-17, DASH-18, DASH-19, DASH-24

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Tipos exportados com os campos do design
- [ ] No TypeScript errors
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `feat(domain): add dashboard query models`

**Status**: ✅ Complete

---

### T3: Busca paginada de produtos

**What**: Adicionar `ProductsService.search(query)` usando `from('product_stock').select('*', { count: 'exact' })` com `eq` (categoria), `ilike` (nome), `order` (ordenações) e `range` (pageSize 20).
**Where**: `frontend/src/app/data/products.service.ts`
**Depends on**: T2
**Reuses**: `ProductsService`, `describeError`, `ProductStock`
**Requirement**: DASH-03, DASH-04, DASH-05, DASH-06, DASH-09, DASH-10, DASH-11, DASH-12, DASH-13, DASH-14, DASH-15, DASH-16, DASH-18, DASH-19

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Sem filtros, aplica apenas ordenação padrão (`name` asc) e `range(0,19)` com `count`
- [ ] Aplica `eq('category_id')` e `ilike('name', %texto%)` quando presentes
- [ ] Ordena categoria/nome/quantidade com desempate por `name`
- [ ] Testes unitários mockando o query builder (filtros, ordenações, range, count, erro)
- [ ] Test count: 6 tests pass (no silent deletions)
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(data): add paged filtered product search`

**Status**: ✅ Complete

---

### T4: Serviço de estoque baixo

**What**: Criar `DashboardService.lowStock(limit = 10)` lendo `low_stock_movements` ordenado por `quantity_total` asc e `name` asc.
**Where**: `frontend/src/app/data/dashboard.service.ts`
**Depends on**: T3
**Reuses**: `SUPABASE_CLIENT`, `describeError`
**Requirement**: DASH-20, DASH-21, DASH-22, DASH-23, DASH-24

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Consulta `from('low_stock_movements')` com `order('quantity_total')`, `order('name')`, `limit(10)`
- [ ] Erros mapeados via `describeError`
- [ ] Testes unitários (ordenação, limite, erro)
- [ ] Test count: 3 tests pass (no silent deletions)
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(data): add low stock dashboard service`

**Status**: ✅ Complete

---

### T5: Página do dashboard

**What**: Criar `DashboardPage` (standalone, OnPush, signals) com lista paginada (20/página), filtros de categoria/nome, ordenações, estados de loading/erro/vazio e card lateral de estoque baixo (top 10).
**Where**: `frontend/src/app/features/dashboard/`
**Depends on**: T4
**Reuses**: `ProductsService.search`, `DashboardService`, `CategoriesService`, padrão das páginas existentes
**Requirement**: DASH-02, DASH-03, DASH-04, DASH-05, DASH-06, DASH-07, DASH-09, DASH-10, DASH-11, DASH-12, DASH-13, DASH-14, DASH-15, DASH-16, DASH-17, DASH-18, DASH-19, DASH-24

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Filtros reiniciam na página 1; paginação preserva filtros e ordem
- [ ] Página fora do intervalo faz clamp para a última válida
- [ ] Card exibe nome, categoria e quantidade dos top 10 (menor estoque primeiro)
- [ ] Estados vazio/erro/loading testados
- [ ] Test count: 10 tests pass (no silent deletions)
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: unit
**Gate**: full

**Commit**: `feat(dashboard): add dashboard page`

**Status**: ✅ Complete

---

### T6: Rota /dashboard

**What**: Adicionar a rota filha `dashboard` sob o shell e mudar o redirect da raiz para `dashboard`, mantendo `products`/`categories`/`inventory`.
**Where**: `frontend/src/app/app.routes.ts`
**Depends on**: T5
**Reuses**: `authGuard`, `ShellPage`
**Requirement**: DASH-07, DASH-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] `/dashboard` resolve para `DashboardPage` atrás do shell/guard
- [ ] Redirect da raiz aponta para `dashboard`; `/products` continua acessível
- [ ] Testes de rotas atualizados
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(app): add dashboard route`

**Status**: ✅ Complete

---

### T7: Redirecionamento pós-login

**What**: Alterar `LoginPage.submit` para navegar para `/dashboard` após autenticar.
**Where**: `frontend/src/app/features/login/login.page.ts`
**Depends on**: T6
**Reuses**: `AuthService`, `LoginPage`
**Requirement**: DASH-01

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Login bem-sucedido navega para `/dashboard`
- [ ] Teste unitário atualizado para o novo destino
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `fix(auth): redirect to dashboard after login`

**Status**: ✅ Complete

---

### T8: Navegação para o dashboard

**What**: Adicionar o link "Dashboard" (primeiro item) na navegação do shell.
**Where**: `frontend/src/app/features/shell/shell.page.html`
**Depends on**: T7
**Reuses**: Shell nav existente
**Requirement**: DASH-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Nav mostra "Dashboard" apontando para `/dashboard`
- [ ] Teste unitário do shell valida o link
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(shell): add dashboard navigation link`

---

## Phase Execution Map

```
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8
```

Execution is strictly sequential. This feature has 8 tasks and fits a single batch (≤ ~8) - execute inline, no sub-agents.

**The orchestrating agent's role during Execute:**
1. Confirm the batch packing (single batch, inline)
2. Execute tasks in order (implement → gate → atomic commit)
3. Update tasks.md with results before each commit
4. After T8: dispatch a fresh Verifier (author ≠ verifier)

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: Low stock view | 1 migration + integration tests | ✅ Granular |
| T2: Query models | types in 1 file | ✅ Granular |
| T3: ProductsService.search | 1 method + unit tests | ✅ Granular |
| T4: DashboardService.lowStock | 1 file + unit tests | ✅ Granular |
| T5: DashboardPage | 1 page component + spec | ✅ Granular |
| T6: Dashboard route | 1 route file + spec | ✅ Granular |
| T7: Login redirect | 1 line/file + spec | ✅ Granular |
| T8: Shell nav link | 1 template + spec | ✅ Granular |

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
| T1 | DB view/migration | integration | integration | ✅ OK |
| T2 | Types (compile-only) | none | none | ✅ OK |
| T3 | Service | unit | unit | ✅ OK |
| T4 | Service | unit | unit | ✅ OK |
| T5 | Page component | unit | unit | ✅ OK |
| T6 | Routing/config | unit | unit | ✅ OK |
| T7 | Routing/config | unit | unit | ✅ OK |
| T8 | Routing/config | unit | unit | ✅ OK |

---

## Fix Tasks (verifier round 1)

- [x] F1 (DASH-21) — predicado `exit_within_window` + teste do limite inferior exato. Commit: `fix(db): make low stock window boundary testable`
- [x] F2 (DASH-11) — teste de filtros categoria + nome em conjunto. Commit: `test(dashboard): cover combined and cleared filters`
- [x] F3 (DASH-12) — teste de limpeza do filtro de nome com reset de página. Commit: `test(dashboard): cover combined and cleared filters`

---

## Tips

- **Phases are ordered** - Each phase completes before the next; tasks run in order within a phase
- **Reuses = Token saver** - Always reference existing code
- **Dependencies are gates** - Clear what blocks what
- **Done when = Testable** - If you can't verify it, rewrite it
- **One commit per task** - Commit message planned per task
