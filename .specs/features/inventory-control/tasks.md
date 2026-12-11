# Controle de Estoque — Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/inventory-control/design.md`
**Status**: In Progress

## Progress

- [x] T1 — harness de integração e scripts
- [x] T2 — schema base e view de estoque
- [x] T3 — RLS e grants
- [x] T4 — triggers de guarda
- [x] T5 — RPCs de estoque
- [x] T6 — modelos e validadores
- [x] T7 — mapeamento de erros
- [x] T8 — provider Supabase
- [x] T9 — AuthService
- [x] T10 — guards
- [x] T11 — CategoriesService
- [x] T12 — ProductsService
- [x] T13 — InventoryService
- [x] T14 — página de login
- [x] T15 — shell
- [x] T16 — página de categorias
- [x] T17 — página de produtos
- [x] T18 — página de inventário
- [x] T19 — rotas e shell raiz
- [x] T20 — providers da aplicação
- [x] T21 — assets PWA

---

## Test Coverage Matrix

> Generated from project guidelines and spec - confirm before Execute. Guidelines found: none (greenfield) - strong defaults applied. Angular 22 ships Vitest+jsdom; integration tests use a separate Vitest config against local Supabase.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Domain models / pure validators / error mapping | unit | All branches; 1:1 to spec ACs; every edge case | `frontend/src/app/domain/**/*.spec.ts` | `npm test` |
| Core auth / guards / Supabase provider | unit | All branches; guards redirect; auth error and session paths | `frontend/src/app/core/**/*.spec.ts` | `npm test` |
| Data services (categories, products, inventory) | unit | Every method + error path; query/filter assertions; 1:1 AC | `frontend/src/app/data/**/*.spec.ts` | `npm test` |
| Pages / components | unit (TestBed) | Render, submit, error display, loading/disable, empty state | `frontend/src/app/features/**/*.spec.ts` | `npm test` |
| Postgres schema / RLS / triggers / RPC | integration | Every DB behavior AC incl. FIFO, insufficient stock, concurrency, RLS | `frontend/integration/**/*.test.ts` | `npm run test:integration` |
| Config / PWA assets | unit (file assertions) + build | Manifest fields, icons, SW config, build succeeds | `frontend/src/**/*.spec.ts` | `npm test` |

Full spec-coverage target: every AC in `spec.md` is exercised by at least one unit or integration test.

## Gate Check Commands

> Generated from the workspace. No linter configured - the Angular build typechecks the app.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After unit-only tasks | `npm test` |
| Full | After tasks touching the DB or cross-layer behavior | `npm test && npm run test:integration` |
| Build | After phase completion, config, and PWA tasks | `npm run build && npm test && npm run test:integration` |

Prerequisite for integration commands: local Supabase running (`npx supabase start`) and Docker Desktop up.

---

## Execution Plan

Phases run sequentially; tasks within a phase run in order.

### Phase 1: Banco de dados

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Domínio, core e dados (Angular)

```
T6 → T11
T7 → T11
T8 → T11
T6 → T12
T7 → T12
T8 → T12
T7 → T13
T8 → T13
T8 → T9 → T10
```

### Phase 3: Páginas

```
(páginas independentes entre si; dependem apenas da Fase 2)
```

### Phase 4: Fiação, configuração e PWA

```
T19 → T20 → T21
```

---

## Task Breakdown

### Phase 1: Banco de dados

#### T1: Harness de integração e scripts

**What**: Criar `package.json` raiz com scripts (`test`, `test:integration`, `build`, `supabase:*`), adicionar `test:ci`/`test:integration` ao `frontend/package.json`, e o harness de integração (`vitest.config.mts`, `harness.ts` que lê `supabase status -o env`, e um smoke test de conectividade autenticada).
**Where**: `frontend/integration/`
**Depends on**: None
**Reuses**: Supabase CLI local já iniciado
**Requirement**: NFR-06

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `npm run test:integration` executa e o smoke test passa com Supabase local no ar
- [ ] Harness cria client admin (service role) e client anon a partir de `supabase status -o env`
- [ ] Gate check passes: `npm run test:integration`
- [ ] Test count: 1 integration test passes

**Tests**: integration
**Gate**: Full

**Commit**: `chore(test): add integration harness and root scripts`

**Status**: ✅ Complete

---

#### T2: Migration do schema base e view de estoque

**What**: Criar tabelas `categories`, `products`, `inventory_items` com constraints de tamanho, índices únicos parciais de nome, índice FIFO e a view `product_stock` com `quantity_total`.
**Where**: `supabase/migrations/20261211000000_schema.sql`
**Depends on**: T1
**Reuses**: `gen_random_uuid()` do pgcrypto
**Requirement**: CAT-04, CAT-09, PROD-01, PROD-02, PROD-06, PROD-07, NFR-03

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `npx supabase db reset` aplica a migration sem erro
- [ ] View soma apenas itens ativos e oculta produto/categoria excluídos
- [ ] Nome duplicado ativo gera código `23505`; nome vazio/longo viola check
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: integration
**Gate**: Full

**Commit**: `feat(db): add inventory schema and stock view`

**Status**: ✅ Complete

---

#### T3: RLS e grants de menor privilégio

**What**: Habilitar RLS em `categories`, `products`, `inventory_items`; políticas só para `authenticated`; revogar acesso de `anon` e escrita direta em `inventory_items`; conceder `execute` futuro das RPCs depois.
**Where**: `supabase/migrations/20261211000100_rls.sql`
**Depends on**: T2
**Reuses**: Papéis `anon`/`authenticated` do Supabase
**Requirement**: NFR-01, NFR-02

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `anon` recebe erro/lista vazia ao ler e não consegue inserir
- [ ] `authenticated` lê e escreve categorias/produtos; não insere/atualiza `inventory_items` diretamente
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: integration
**Gate**: Full

**Commit**: `feat(db): enable rls and least-privilege grants`

**Status**: ✅ Complete

---

#### T4: Triggers de guarda de exclusão e categoria

**What**: Trigger que bloqueia excluir categoria com produtos ativos (`CT001`) e trigger que impede inserir/atualizar produto em categoria inexistente/inativa (`CT002`/`CT003`).
**Where**: `supabase/migrations/20261211000200_guards.sql`
**Depends on**: T3
**Reuses**: Tabelas de T2
**Requirement**: CAT-06, CAT-07, PROD-04

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] UPDATE `deleted_at` em categoria com produto ativo falha com `CT001` e não altera a linha
- [ ] Categoria sem produtos ativos é excluída com sucesso
- [ ] Inserir produto em categoria excluída falha com `CT003`
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: integration
**Gate**: Full

**Commit**: `feat(db): guard category deletion and product category`

**Status**: ✅ Complete

---

#### T5: RPCs atômicas de estoque

**What**: Funções `increase_stock(p_product_id, p_quantity)` e `decrease_stock(p_product_id, p_quantity)` com validação, lock `for update` da linha do produto, FIFO por `entry_date,id`, baixa com `exit_date`, e grants só para `authenticated`.
**Where**: `supabase/migrations/20261211000300_inventory_rpcs.sql`
**Depends on**: T4
**Reuses**: Tabelas de T2 e guardas de T4
**Requirement**: INV-01, INV-02, INV-03, INV-04, INV-05, INV-06, INV-07, INV-10, NFR-04

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Entrada de N cria N linhas ativas e retorna o novo total
- [ ] Saída desativa as linhas ativas mais antigas e preenche `exit_date`
- [ ] Saída acima do disponível falha com `QT003` e `detail` = disponível, sem alterar linhas
- [ ] Quantidade inválida falha `QT001`; produto/categoria excluídos falham `QT002`
- [ ] Duas baixas concorrentes não deixam estoque negativo
- [ ] Gate check passes: `npm test && npm run test:integration`

**Tests**: integration
**Gate**: Full

**Commit**: `feat(db): add atomic increase and decrease stock rpcs`

**Status**: ✅ Complete

---

### Phase 2: Domínio, core e dados (Angular)

#### T6: Modelos e validadores puros

**What**: Interfaces `Category`, `Product`, `ProductStock`, `InventoryItem` e validadores `normalizeName`, `isPositiveInteger` e limites de campo.
**Where**: `frontend/src/app/domain/models.ts`
**Depends on**: None
**Reuses**: Tipos do `@supabase/supabase-js`
**Requirement**: CAT-03, CAT-09, INV-05

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `normalizeName` remove espaços nas pontas e colapsa espaços internos; `isNameValid` rejeita vazio/limite excedido
- [ ] `isPositiveInteger` aceita `1`/`5` e rejeita `0`, negativo, decimal, `NaN` e texto
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(domain): add models and input validators`

**Status**: ✅ Complete

---

#### T7: Mapeamento de erros para pt-BR

**What**: `describeError(error, fallback)` traduzindo credenciais inválidas, `23505`, `CT001`, `QT001`/`QT002`/`QT003` (com `details`) e fallback de conexão.
**Where**: `frontend/src/app/domain/errors.ts`
**Depends on**: None
**Reuses**: `PostgrestError`/`AuthError` do Supabase
**Requirement**: AUTH-02, CAT-04, CAT-07, INV-04

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Cada código conhecido retorna a mensagem pt-BR esperada
- [ ] `QT003` inclui o valor de `details` na mensagem
- [ ] Erro desconhecido usa o fallback informado
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(domain): map supabase errors to pt-br messages`

**Status**: ✅ Complete

---

#### T8: Provider do cliente Supabase

**What**: Criar `environment.ts` local e `SUPABASE_CLIENT` InjectionToken com `provideSupabase()` e `createSupabaseClient()` configurando `persistSession` e `autoRefreshToken`.
**Where**: `frontend/src/app/core/supabase.ts`
**Depends on**: None
**Reuses**: `@supabase/supabase-js`
**Requirement**: AUTH-05, AUTH-06, NFR-05

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Cliente é criado com URL/anon key do environment local
- [ ] Opções de sessão persistida e refresh automático são passadas
- [ ] Base URL aponta para `http://127.0.0.1:54321`
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(core): add supabase client provider`

**Status**: ✅ Complete

---

#### T9: AuthService com signals de sessão

**What**: Serviço que expõe `session`/`user`/`initialized`, escuta `onAuthStateChange`, restaura sessão com `getSession`, e oferece `signIn`, `signOut`, `waitForInit`.
**Where**: `frontend/src/app/core/auth.service.ts`
**Depends on**: T8
**Reuses**: `SUPABASE_CLIENT`
**Requirement**: AUTH-01, AUTH-02, AUTH-05, AUTH-06, AUTH-07, AUTH-08

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `signIn` chama `signInWithPassword` e propaga erro
- [ ] `onAuthStateChange` atualiza `session`
- [ ] `getSession` popula a sessão inicial e marca `initialized`
- [ ] `signOut` chama `auth.signOut`
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(auth): add auth service with session signals`

**Status**: ✅ Complete

---

#### T10: Guards de rota

**What**: `authGuard` (sem sessão → `/login`) e `guestGuard` (com sessão → `/`) aguardando `waitForInit`.
**Where**: `frontend/src/app/core/guards.ts`
**Depends on**: T9
**Reuses**: `AuthService`, `Router`
**Requirement**: AUTH-03, AUTH-04, AUTH-10

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `authGuard` permite com sessão e redireciona sem sessão
- [ ] `guestGuard` permite sem sessão e redireciona com sessão
- [ ] Ambos aguardam a inicialização da sessão
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(auth): add auth and guest route guards`

**Status**: ✅ Complete

---

#### T11: CategoriesService

**What**: CRUD de categorias: `list` (não excluídas, por nome), `create`, `update`, `softDelete` (seta `deleted_at`), com normalização e mapeamento de erro.
**Where**: `frontend/src/app/data/categories.service.ts`
**Depends on**: T6, T7, T8
**Reuses**: `SUPABASE_CLIENT`, `describeError`
**Requirement**: CAT-01, CAT-02, CAT-03, CAT-05, CAT-06, CAT-08, CAT-09

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `list` filtra `deleted_at is null` e ordena por nome
- [ ] `create`/`update` normalizam nome e descrição
- [ ] `softDelete` envia `deleted_at` e propaga `CT001` como mensagem
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(data): add categories service`

**Status**: ✅ Complete

---

#### T12: ProductsService

**What**: `list` a partir de `product_stock`, `create`, `update`, `softDelete` em `products`, mapeando unicidade e erros.
**Where**: `frontend/src/app/data/products.service.ts`
**Depends on**: T6, T7, T8
**Reuses**: View `product_stock`, `describeError`
**Requirement**: PROD-01, PROD-02, PROD-03, PROD-05, PROD-06, PROD-07, PROD-08

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `list` lê `product_stock` com categoria e `quantity_total`
- [ ] `create`/`update` normalizam campos e exigem `category_id`
- [ ] `softDelete` seta `deleted_at`
- [ ] Erro de duplicidade vira mensagem pt-BR
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(data): add products service with stock view`

**Status**: ✅ Complete

---

#### T13: InventoryService

**What**: `increase`/`decrease` chamando `rpc('increase_stock')`/`rpc('decrease_stock')` com `{ p_product_id, p_quantity }` e retornando o novo total.
**Where**: `frontend/src/app/data/inventory.service.ts`
**Depends on**: T7, T8
**Reuses**: `SUPABASE_CLIENT`, `describeError`
**Requirement**: INV-01, INV-02, INV-03, INV-04, INV-08, INV-09

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `increase` e `decrease` passam os parâmetros corretos à RPC
- [ ] Retorno inteiro (novo total) é propagado
- [ ] `QT003` vira mensagem com quantidade disponível
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(data): add inventory rpc service`

**Status**: ✅ Complete

---

### Phase 3: Páginas

#### T14: Página de login

**What**: Formulário reativo email/senha, estado de loading, exibição de erro, redirecionamento no sucesso.
**Where**: `frontend/src/app/features/login/`
**Depends on**: T7, T9
**Reuses**: `AuthService`, `describeError`
**Requirement**: AUTH-01, AUTH-02, AUTH-09

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Submit válido chama `signIn`
- [ ] Erro de credenciais aparece na tela e não navega
- [ ] Botão fica desabilitado enquanto a requisição está pendente
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(auth): add login page`

**Status**: ✅ Complete

---

#### T15: Shell com navegação e logout

**What**: Layout autenticado com links Produtos, Categorias, Inventário, `router-outlet` e botão Sair que chama `signOut`.
**Where**: `frontend/src/app/features/shell/`
**Depends on**: T9
**Reuses**: `AuthService`, `RouterLink`
**Requirement**: AUTH-07

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Shell renderiza a navegação e o outlet
- [ ] Sair chama `signOut`
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(shell): add app shell with navigation and logout`

**Status**: ✅ Complete

---

#### T16: Página de categorias

**What**: Lista de categorias ativas, formulário de criar/editar e exclusão com confirmação, exibindo erro de categoria com produtos.
**Where**: `frontend/src/app/features/categories/`
**Depends on**: T6, T11
**Reuses**: `CategoriesService`, `normalizeName`
**Requirement**: CAT-01, CAT-02, CAT-03, CAT-05, CAT-06, CAT-07, CAT-08

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Lista carrega ao iniciar e reflete criar/editar/excluir
- [ ] Nome vazio mostra validação
- [ ] Exclusão bloqueada mostra a mensagem de produtos ativos
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(categories): add categories page`

**Status**: ✅ Complete

---

#### T17: Página de produtos

**What**: Lista com categoria e `quantity_total`, formulário com select de categorias ativas, editar e excluir.
**Where**: `frontend/src/app/features/products/`
**Depends on**: T6, T11, T12
**Reuses**: `ProductsService`, `CategoriesService`
**Requirement**: PROD-01, PROD-02, PROD-03, PROD-04, PROD-05, PROD-06, PROD-07

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Lista exibe categoria e estoque
- [ ] Criar exige nome e categoria
- [ ] Nome duplicado na categoria mostra erro
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(products): add products page`

**Status**: ✅ Complete

---

#### T18: Página de inventário

**What**: Seletor de categoria → produto, campo inteiro de quantidade, botões Entrada/Saída, estoque atual e mensagens de sucesso/erro.
**Where**: `frontend/src/app/features/inventory/`
**Depends on**: T6, T11, T12, T13
**Reuses**: `InventoryService`, `ProductsService`, `CategoriesService`
**Requirement**: INV-01, INV-02, INV-03, INV-04, INV-05, INV-06, INV-08, INV-09

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Escolher categoria filtra os produtos
- [ ] Entrada e saída chamam o serviço com a quantidade
- [ ] Estoque insuficiente mostra a quantidade disponível
- [ ] Botão desabilita durante a operação
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(inventory): add inventory movement page`

**Status**: ✅ Complete

---

### Phase 4: Fiação, configuração e PWA

#### T19: Rotas protegidas e shell raiz

**What**: Definir rotas (`/login`, shell protegido com filhos produtos/categorias/inventário, wildcard) e substituir o template raiz por `router-outlet`.
**Where**: `frontend/src/app/`
**Depends on**: T10, T14, T15, T16, T17, T18
**Reuses**: Guards de T10, páginas de T14–T18
**Requirement**: AUTH-03, AUTH-04, AUTH-10

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] `/login` usa `guestGuard`; rotas filhas usam `authGuard`
- [ ] Rota desconhecida cai em página protegida/redirect
- [ ] `App` renderiza `router-outlet`
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(app): wire guarded routes and root shell`

**Status**: ✅ Complete

---

#### T20: Providers da aplicação

**What**: `app.config.ts` com `provideRouter(routes)`, `provideSupabase()` e `provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() })`.
**Where**: `frontend/src/app/app.config.ts`
**Depends on**: T8, T19
**Reuses**: `provideSupabase`, rotas de T19, PWA do CLI
**Requirement**: NFR-05, PWA-02

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Config registra router, cliente Supabase e service worker
- [ ] Service worker habilitado só fora de dev
- [ ] Gate check passes: `npm test`

**Tests**: unit
**Gate**: Quick

**Commit**: `feat(app): configure supabase router and service worker`

**Status**: ✅ Complete

---

#### T21: Assets PWA instaláveis

**What**: Garantir manifest com nome/ícones/tema, ícones em `public/icons`, `ngsw-config.json` coerente e build com service worker.
**Where**: `frontend/public/`
**Depends on**: T20
**Reuses**: `ng add @angular/pwa`
**Requirement**: PWA-01, PWA-02, PWA-03

**Tools**:
- MCP: NONE
- Skill: NONE

**Done when**:
- [ ] Manifest tem `name`, `short_name`, `theme_color` e ícones 192/512
- [ ] `ngsw-config.json` existe e inclui o shell
- [ ] Build de produção gera `ngsw-worker.js`
- [ ] Gate check passes: `npm run build && npm test && npm run test:integration`

**Tests**: unit
**Gate**: Build

**Commit**: `feat(pwa): verify installable manifest and service worker assets`

**Status**: ✅ Complete

---

## Phase Execution Map

| Phase | Tasks | Ordem |
| ----- | ----- | ----- |
| 1 | T1, T2, T3, T4, T5 | sequencial |
| 2 | T6, T7, T8, T9, T10, T11, T12, T13 | T6/T7/T8 primeiro; depois T9→T10, T11, T12, T13 |
| 3 | T14, T15, T16, T17, T18 | páginas independentes; dependem da Fase 2 |
| 4 | T19, T20, T21 | T19→T20→T21 |

Execution is strictly sequential. A batch is one or more consecutive whole phases packed to ~7 tasks; phases are never split across workers.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: Integration harness | 1 cohesive harness directory | ✅ Granular |
| T2: Schema migration | 1 migration file | ✅ Granular |
| T3: RLS migration | 1 migration file | ✅ Granular |
| T4: Guard triggers | 1 migration file | ✅ Granular |
| T5: Inventory RPCs | 1 migration file (2 cohesive functions) | ✅ Granular |
| T6: Models/validators | 1 file | ✅ Granular |
| T7: Error mapping | 1 function module | ✅ Granular |
| T8: Supabase provider | 1 provider file | ✅ Granular |
| T9: AuthService | 1 service | ✅ Granular |
| T10: Guards | 1 guards file | ✅ Granular |
| T11: CategoriesService | 1 service | ✅ Granular |
| T12: ProductsService | 1 service | ✅ Granular |
| T13: InventoryService | 1 service | ✅ Granular |
| T14: LoginPage | 1 page | ✅ Granular |
| T15: ShellPage | 1 page | ✅ Granular |
| T16: CategoriesPage | 1 page | ✅ Granular |
| T17: ProductsPage | 1 page | ✅ Granular |
| T18: InventoryPage | 1 page | ✅ Granular |
| T19: Routes/root shell | 1 wiring concern | ⚠️ 2-3 cohesive files, OK |
| T20: App config | 1 config file | ✅ Granular |
| T21: PWA assets | 1 asset set | ⚠️ cohesive config/assets, OK |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | - | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | None | - | ✅ Match |
| T7 | None | - | ✅ Match |
| T8 | None | - | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T9 | T9 → T10 | ✅ Match |
| T11 | T6, T7, T8 | T6/T7/T8 → T11 | ✅ Match |
| T12 | T6, T7, T8 | T6/T7/T8 → T12 | ✅ Match |
| T13 | T7, T8 | T7/T8 → T13 | ✅ Match |
| T14 | T7, T9 (fase 2) | cross-phase | ✅ Backward |
| T15 | T9 (fase 2) | cross-phase | ✅ Backward |
| T16 | T6, T11 (fase 2) | cross-phase | ✅ Backward |
| T17 | T6, T11, T12 (fase 2) | cross-phase | ✅ Backward |
| T18 | T6, T11, T12, T13 (fase 2) | cross-phase | ✅ Backward |
| T19 | T10, T14–T18 | cross-phase | ✅ Backward |
| T20 | T8 (fase 2), T19 | T19 → T20 | ✅ Match |
| T21 | T20 | T20 → T21 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Integration harness | integration | integration | ✅ OK |
| T2 | Postgres schema/view | integration | integration | ✅ OK |
| T3 | Postgres RLS/grants | integration | integration | ✅ OK |
| T4 | Postgres triggers | integration | integration | ✅ OK |
| T5 | Postgres RPC | integration | integration | ✅ OK |
| T6 | Domain validators | unit | unit | ✅ OK |
| T7 | Error mapping | unit | unit | ✅ OK |
| T8 | Core provider | unit | unit | ✅ OK |
| T9 | Core auth service | unit | unit | ✅ OK |
| T10 | Core guards | unit | unit | ✅ OK |
| T11 | Data service | unit | unit | ✅ OK |
| T12 | Data service | unit | unit | ✅ OK |
| T13 | Data service | unit | unit | ✅ OK |
| T14 | Page | unit | unit | ✅ OK |
| T15 | Page | unit | unit | ✅ OK |
| T16 | Page | unit | unit | ✅ OK |
| T17 | Page | unit | unit | ✅ OK |
| T18 | Page | unit | unit | ✅ OK |
| T19 | Routes/root shell | unit | unit | ✅ OK |
| T20 | Config | unit | unit | ✅ OK |
| T21 | Config/PWA assets | unit + build | unit | ✅ OK |
