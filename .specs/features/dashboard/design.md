# Dashboard Flow Design

**Spec**: `.specs/features/dashboard/spec.md`
**Status**: Approved

---

## Architecture Overview

O dashboard é uma página Angular que reutiliza o cliente Supabase direto (AD-001). A listagem paginada/filtrada/ordenada é feita no servidor via `ProductsService.search()`; o card de estoque baixo lê uma nova view SQL `security_invoker` que agrupa saídas das últimas 24h por produto. A rota `/dashboard` entra como filha do shell e passa a ser o destino pós-login.

```mermaid
graph TD
    A[LoginPage] -->|signIn ok| R[/dashboard]
    R --> G[authGuard + ShellPage]
    G --> D[DashboardPage]
    D --> P[ProductsService.search]
    D --> L[DashboardService.lowStock]
    P --> V[(product_stock)]
    L --> W[(low_stock_movements view)]
    W --> I[(inventory_items)]
    V --> I
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `ProductsService` | `frontend/src/app/data/products.service.ts` | Adicionar `search(ProductQuery)`; manter `list()` para a tela de CRUD |
| `product_stock` view | `supabase/migrations/20261211000000_schema.sql:48-65` | Base da listagem; já filtra produtos/categorias excluídos |
| `inventory_items` | `supabase/migrations/20261211000000_schema.sql:34-46` | Fonte da janela de 24h via `exit_date` |
| `ShellPage` + rotas | `frontend/src/app/features/shell/`, `frontend/src/app/app.routes.ts` | Adicionar link "Dashboard" e rota filha |
| `authGuard` | `frontend/src/app/core/guards.ts` | Proteger `/dashboard` (mesmo guard do shell) |
| `describeError` | `frontend/src/app/domain/errors.ts` | Mensagens pt-BR de erro |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| `product_stock` | `from('product_stock').select('*', { count: 'exact' })` + `eq`/`ilike`/`order`/`range` |
| `low_stock_movements` (nova) | `from('low_stock_movements').select('*').order(...).order(...).limit(10)` |
| Supabase RLS | View nova com `security_invoker = true`; `grant select` a `authenticated`, `revoke` de `anon`/`public` |

---

## Components

### DashboardPage

- **Purpose**: Ponto de entrada pós-login; lista paginada com filtros/ordenação e card de estoque baixo.
- **Location**: `frontend/src/app/features/dashboard/`
- **Interfaces**:
  - `load(): Promise<void>` - carrega a página atual conforme filtros/ordenação
  - `applyCategory(categoryId: string): void` - aplica filtro de categoria e volta à página 1
  - `applyName(name: string): void` - aplica filtro de nome (trim) e volta à página 1
  - `changeSort(sort: ProductSort): void` - troca a ordenação e volta à página 1
  - `goToPage(page: number): void` - navega entre páginas com clamp
- **Dependencies**: `ProductsService`, `DashboardService`, `CategoriesService`, `ReactiveFormsModule`
- **Reuses**: padrão das páginas existentes (standalone + OnPush + signals), `describeError`

### ProductsService.search

- **Purpose**: Listagem paginada/filtrada/ordenada no servidor.
- **Location**: `frontend/src/app/data/products.service.ts`
- **Interfaces**:
  - `search(query: ProductQuery): Promise<ProductPage>` - usa `count: 'exact'` + `range(pageSize)`
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `ProductStock`

### DashboardService.lowStock

- **Purpose**: Lê a view `low_stock_movements` para o card.
- **Location**: `frontend/src/app/data/dashboard.service.ts`
- **Interfaces**:
  - `lowStock(limit = 10): Promise<LowStockProduct[]>` - ordena por `quantity_total` asc e `name` asc
- **Dependencies**: `SUPABASE_CLIENT`
- **Reuses**: `describeError`

### Migration `20261211000400_dashboard_low_stock.sql`

- **Purpose**: View de estoque baixo + índice de suporte.
- **Location**: `supabase/migrations/`
- **Interfaces**: view `low_stock_movements` com `security_invoker = true`
- **Reuses**: `product_stock`, `inventory_items`

---

## Data Models

```typescript
export type ProductSort = 'category' | 'name' | 'quantity';

export interface ProductQuery {
  page: number;
  pageSize?: number;
  categoryId?: string | null;
  name?: string | null;
  sort?: ProductSort;
}

export interface ProductPage {
  items: ProductStock[];
  total: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  category_id: string;
  category_name: string;
  quantity_total: number;
  last_exit_date: string;
}
```

SQL:

```sql
create view public.low_stock_movements
  with (security_invoker = true)
as
select
  ps.id,
  ps.name,
  ps.category_id,
  ps.category_name,
  ps.quantity_total,
  max(i.exit_date) as last_exit_date
from public.product_stock ps
join public.inventory_items i
  on i.product_id = ps.id
 and i.exit_date >= now() - interval '24 hours'
group by ps.id, ps.name, ps.category_id, ps.category_name, ps.quantity_total;
```

**Relationships**: `low_stock_movements` deriva de `product_stock` (produto + categoria ativos) e de `inventory_items` (saídas recentes).

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Falha ao carregar lista | `describeError` + estado de erro | Mensagem pt-BR, controles utilizáveis |
| Falha ao carregar card | estado de erro independente no card | Card mostra erro; lista continua |
| Filtro sem resultados | lista vazia com estado vazio | "Nenhum produto encontrado" |
| Card sem saídas em 24h | estado vazio | "Nenhuma movimentação recente" |
| Página fora do intervalo | clamp para a última página válida | Nunca tela vazia enganosa |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| Filtro por `exit_date` sem índice dedicado | `20261211000000_schema.sql:45-46` | Consulta do card faz scan conforme volume cresce | Índice parcial `on inventory_items (exit_date) where exit_date is not null` na migration T-D |
| `now()` na view reavalia a cada consulta | nova view | Janela de 24h não "congela" entre chamadas | Aceitável: ACs definem janela relativa ao instante da consulta |
| `ilike` interpreta `%`/`_` como curinga no filtro de nome | `products.service.ts` (novo) | Nome com `%`/`_` pode casar a mais | Cobrir com teste de caracteres curinga; escapar se a sintaxe PostgREST permitir (verificar) |
| `ProductsService.list()` carrega tudo | `products.service.ts:17-28` | Fora do dashboard, continua OK para volume atual | Não alterar nesta feature; dashboard usa `search()` |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Fonte do card | View SQL `security_invoker` | 1 round trip, ordenação/limite no banco, RLS herdada |
| Paginação | `count: 'exact'` + `range` | Servidor; evita carregar tudo |
| Query de lista | Estender `ProductsService` | Reuso; uma fonte de listagem de produtos |
| Índice da janela | Parcial em `exit_date` | Suporta o filtro de 24h |
| Rota pós-login | `/dashboard` filha do shell | Shell já tem guard/nav; `/products` continua |

> **Project-level decision:** paginação de listagens passa a ser no servidor (Supabase `count` + `range`) → registrar como `AD-004` em `.specs/STATE.md`.
