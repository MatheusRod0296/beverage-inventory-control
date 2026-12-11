# Controle de Estoque — Design

**Spec**: `.specs/features/inventory-control/spec.md`
**Status**: Approved

---

## Architecture Overview

Aplicação SPA Angular 22 (standalone, signals, Vitest) que fala diretamente com o Supabase local (Postgres + Auth) via `@supabase/supabase-js`. Não há backend próprio. Regras que não podem depender do cliente (atomicidade de estoque, bloqueio de exclusão, unicidade) vivem no Postgres: constraints, índices parciais, triggers e funções RPC `security definer`. RLS exige `authenticated` para tudo.

```mermaid
graph TD
    U[Usuário] -->|login/senha| A[LoginPage]
    A -->|signInWithPassword| SA[Supabase Auth]
    SA -->|JWT + refresh| AS[AuthService signals]
    AS --> G[Guards: auth/guest]
    G --> SH[Shell + router-outlet]
    SH --> C[CategoriesPage]
    SH --> P[ProductsPage]
    SH --> I[InventoryPage]
    C --> CS[CategoriesService]
    P --> PS[ProductsService]
    I --> IS[InventoryService]
    CS -->|PostgREST CRUD + RLS| DB[(Postgres)]
    PS -->|view product_stock| DB
    IS -->|rpc increase_stock / decrease_stock| RPC[[Funções plpgsql security definer]]
    RPC --> DB
```

Fluxo de dados: componentes chamam serviços (`core/` e `data/`), serviços usam um único `SupabaseClient` injetado por `InjectionToken`. Nenhum componente monta query SQL.

## Code Reuse Analysis

Projeto novo (greenfield). Componentes reutilizados internamente:

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `SupabaseClient` factory | `frontend/src/app/core/supabase.ts` | Injetado em todos os serviços e no `AuthService` |
| `AuthService` | `frontend/src/app/core/auth.service.ts` | Base para guards, shell e logout |
| `describeError` | `frontend/src/app/domain/errors.ts` | Mapeia erros PostgREST/Auth para mensagens pt-BR |
| Páginas de CRUD | `frontend/src/app/features/*` | Mesmo padrão de lista + formulário inline |
| Migrations SQL | `supabase/migrations/*` | Schema, RLS, triggers e RPCs versionados |

## Components

### SupabaseClient provider

- **Purpose**: Criar um único cliente com sessão persistida e refresh automático.
- **Location**: `frontend/src/app/core/supabase.ts`
- **Interfaces**:
  - `SUPABASE_CLIENT: InjectionToken<SupabaseClient>`
  - `provideSupabase(): Provider` — usa `environment.supabaseUrl` e `environment.supabaseAnonKey`
  - `createSupabaseClient(): SupabaseClient` com `{ auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }`
- **Dependencies**: `@supabase/supabase-js`, `environment`

### AuthService

- **Purpose**: Expor sessão/usuário como signals e operações de login/logout.
- **Location**: `frontend/src/app/core/auth.service.ts`
- **Interfaces**:
  - `session: Signal<Session | null>`
  - `user: Signal<User | null>`
  - `initialized: Signal<boolean>`
  - `waitForInit(): Promise<void>`
  - `signIn(email: string, password: string): Promise<void>`
  - `signOut(): Promise<void>`
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `client.auth.onAuthStateChange` + `client.auth.getSession`

### Guards

- **Purpose**: Proteger rotas e impedir login duplicado.
- **Location**: `frontend/src/app/core/guards.ts`
- **Interfaces**:
  - `authGuard: CanActivateFn` — aguarda init; sem sessão → `/login`
  - `guestGuard: CanActivateFn` — com sessão → `/`
- **Dependencies**: `AuthService`, `Router`

### CategoriesService

- **Purpose**: CRUD de categorias com exclusão lógica.
- **Location**: `frontend/src/app/data/categories.service.ts`
- **Interfaces**:
  - `list(): Promise<Category[]>`
  - `create(input: CategoryInput): Promise<Category>`
  - `update(id: string, input: CategoryInput): Promise<Category>`
  - `softDelete(id: string): Promise<void>`
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `describeError`, models

### ProductsService

- **Purpose**: CRUD de produtos e leitura de estoque via view.
- **Location**: `frontend/src/app/data/products.service.ts`
- **Interfaces**:
  - `list(): Promise<ProductStock[]>`
  - `create(input: ProductInput): Promise<Product>`
  - `update(id: string, input: ProductInput): Promise<Product>`
  - `softDelete(id: string): Promise<void>`
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `product_stock` view, `describeError`

### InventoryService

- **Purpose**: Chamar RPCs atômicas de entrada e saída.
- **Location**: `frontend/src/app/data/inventory.service.ts`
- **Interfaces**:
  - `increase(productId: string, quantity: number): Promise<number>`
  - `decrease(productId: string, quantity: number): Promise<number>`
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `rpc('increase_stock')`, `rpc('decrease_stock')`, `describeError`

### Pages

- **LoginPage** (`features/login/login.page.ts`): formulário reativo email/senha, loading, erro, redirect na sessão criada.
- **ShellPage** (`features/shell/shell.page.ts`): cabeçalho, navegação (Produtos, Categorias, Inventário), logout.
- **CategoriesPage** (`features/categories/categories.page.ts`): lista + formulário criar/editar + exclusão.
- **ProductsPage** (`features/products/products.page.ts`): lista com categoria e estoque + formulário.
- **InventoryPage** (`features/inventory/inventory.page.ts`): categoria → produto → quantidade → entrada/saída.

### Postgres (Supabase)

- **Purpose**: Schema, RLS, invariantes e RPCs.
- **Location**: `supabase/migrations/`
- **Interfaces**: `increase_stock(uuid, integer)`, `decrease_stock(uuid, integer)`, view `product_stock`.
- **Dependencies**: `pgcrypto` (`gen_random_uuid`), schema `auth` (RLS roles)

## Data Models

### categories

```typescript
interface Category {
  id: string;
  name: string;
  description: string | null;
  deleted_at: string | null;
  created_at: string;
}
```

- `name`: `char_length(btrim(name)) between 1 and 120`, único em `lower(btrim(name))` onde `deleted_at is null`.
- `description`: `null` ou `char_length <= 500`.
- Exclusão lógica via `deleted_at`; trigger bloqueia se houver produtos ativos.

### products

```typescript
interface Product {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  deleted_at: string | null;
  created_at: string;
}

interface ProductStock extends Product {
  category_name: string;
  quantity_total: number;
}
```

- FK `category_id → categories(id)`.
- `name` único por categoria onde `deleted_at is null` (`lower(btrim(name))`).
- Comprimento 1–120; descrição ≤ 500.

### inventory_items

```typescript
interface InventoryItem {
  id: string;
  product_id: string;
  entry_date: string;
  active: boolean;
  exit_date: string | null;
}
```

- Constraint: `active = true → exit_date is null`; `active = false → exit_date is not null`.
- Índice `(product_id, active, entry_date, id)` para FIFO.
- 1 linha = 1 unidade.

### product_stock (view)

- `security_invoker = true`; filtra `products.deleted_at is null` e `categories.deleted_at is null`.
- `quantity_total = count(inventory_items.id) filter (where active)`.

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Credenciais inválidas (Auth) | `describeError` → mensagem fixa | "E-mail ou senha inválidos." |
| Sessão expirada / refresh falha | `onAuthStateChange` limpa sessão; guard redireciona | volta ao login |
| Nome duplicado (23505) | serviço mapeia por operação | "Já existe um registro com esse nome." |
| Categoria com produtos (CT001) | trigger `raise exception` | "Categoria possui produtos ativos." |
| Quantidade inválida (QT001) | RPC valida inteiro > 0 | "Informe um inteiro positivo." |
| Estoque insuficiente (QT003) | RPC rejeita transação; `details` = disponível | "Estoque insuficiente. Disponível: N." |
| Produto/categoria inativo (QT002) | RPC valida `deleted_at` | "Produto indisponível para movimentação." |
| Supabase offline | `catch` no componente | "Falha de conexão. Tente novamente." |
| Sem permissão / RLS (42501) | `describeError` | "Sessão inválida. Faça login." |

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| ------- | -------- | ------ | ---------- |
| RPC `security definer` mal configurada | `supabase/migrations/*stock*.sql` | bypass de RLS ou escalonamento | `set search_path = public`, `revoke execute from public/anon`, grant só `authenticated` |
| Concorrência em `decrease_stock` | RPC | estoque negativo / dupla baixa | `select ... for update` na linha do produto serializa baixas; teste de integração concorrente |
| Duplo submit no cliente | páginas de inventário | entrada/saída duplicada | botão `disabled` enquanto `loading` + teste de componente |
| Segredos no bundle | `environment.ts` | exposição de service role | só anon/publishable key no cliente; service role apenas em testes de integração |
| Supabase local parado | ambiente | testes de integração falham | gate documenta `supabase start` como pré-requisito |
| Migrations divergentes do banco | `supabase/` | comportamento inesperado | schema inteiro em migrations versionadas; testes recriam do zero |

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Framework | Angular 22 standalone + signals | Default do CLI, sem NgModules, reatividade simples |
| Test runner | Vitest + jsdom (default Angular 22) | Sem browser no CI; rápido |
| Estilo | CSS puro com layout mínimo | Evita dependência de UI kit para um app pequeno |
| Acesso a dados | `@supabase/supabase-js` direto | Requisito: Supabase como backend |
| Atomicidade de estoque | RPC plpgsql `security definer` + `for update` | Cliente não pode garantir transação entre N linhas |
| Exclusão | `deleted_at` + índices parciais | Exclusão lógica sem perder histórico |
| Estoque total | View `product_stock` | Fonte única, sem contador duplicado |
| Auth | `persistSession` + `autoRefreshToken` | JWT + refresh token automáticos |

> Decisions that set project-wide constraints are recorded in `.specs/STATE.md` as AD-001..AD-003.
