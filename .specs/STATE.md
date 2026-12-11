# STATE

## Decisions

### AD-001
- **Decision**: O backend é o Supabase local (Postgres + Auth) acessado diretamente pelo cliente Angular; não existe servidor próprio.
- **Reason**: Requisito do produto; reduz superfície e esforço de infraestrutura.
- **Trade-off**: Regras de negócio críticas precisam ser implementadas no Postgres (RLS, triggers, RPC) em vez de uma camada de serviço dedicada.
- **Scope**: Todo o projeto `inventory-control` (frontend + banco).
- **Date**: 2026-12-11
- **Status**: active

### AD-002
- **Decision**: Entrada e saída de inventário são executadas exclusivamente por funções RPC `plpgsql` `security definer` que bloqueiam a linha do produto e aplicam a transação no servidor.
- **Reason**: Garante atomicidade e impede estoque negativo sob concorrência, o que o cliente não consegue assegurar.
- **Trade-off**: Lógica de estoque fica no banco e não é reutilizável em outros runtimes; exige testes de integração reais.
- **Scope**: Movimentações de inventário.
- **Date**: 2026-12-11
- **Status**: active

### AD-003
- **Decision**: Exclusão de categorias e produtos é lógica (`deleted_at`), com índices únicos parciais sobre registros não excluídos e trigger que bloqueia excluir categoria com produtos ativos.
- **Reason**: Preserva histórico e evita órfãos, mantendo unicidade apenas entre registros ativos.
- **Trade-off**: Toda leitura precisa filtrar `deleted_at is null`; o volume cresce sem remoção física.
- **Scope**: Categorias e produtos.
- **Date**: 2026-12-11
- **Status**: active

### AD-004
- **Decision**: Listagens de produtos passam a usar paginação no servidor via Supabase (`select(..., { count: 'exact' })` + `range`), com filtros e ordenação aplicados na query.
- **Reason**: Evita carregar todos os registros e permite filtros/ordenação consistentes em volume real.
- **Trade-off**: Cada mudança de filtro/página é um round trip; testes precisam mockar o query builder.
- **Scope**: Listagem do dashboard.
- **Date**: 2026-12-11
- **Status**: active

## Handoff
