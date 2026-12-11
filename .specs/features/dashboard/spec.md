# Dashboard Flow Specification

## Problem Statement

Depois do login o usuário cai direto na tela de CRUD de produtos, que carrega todos os registros de uma vez e não oferece visão gerencial. Falta uma tela inicial que responda rapidamente "o que está em estoque" e "o que precisa de reposição", com navegação em bases grandes e destaque dos itens de maior risco.

## Goals

- [ ] Ao autenticar, apresentar um dashboard como primeira tela (`/dashboard`) em vez do CRUD de produtos.
- [ ] Listar produtos em páginas de 20 itens, com filtros por categoria/nome e ordenação por categoria/nome/quantidade, executados no servidor.
- [ ] Exibir um card lateral com até 10 produtos que tiveram saída nas últimas 24 horas, priorizando o menor estoque atual.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature                                              | Reason                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| CRUD de produtos/categorias no dashboard             | Permanece nas telas `/products` e `/categories`.              |
| Configuração de limiar de estoque baixo por produto  | O card usa a regra de saídas nas últimas 24 horas.            |
| Atualização em tempo real (websockets)               | Dashboard recarrega sob demanda; realtime é fora do MVP.      |
| Notificações/push de estoque baixo                   | Não solicitado.                                               |
| Busca por descrição ou SKU                           | Não há SKU; a busca é apenas por nome.                        |
| Exportação de relatórios                             | Não solicitado.                                               |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Landing pós-login | Redirecionar para `/dashboard`; `/products` continua existindo | Usuário escolheu nova rota, preservando o CRUD atual | y |
| Regra do card de estoque baixo | Produtos com saída (`exit_date`) nas últimas 24h, ordenados por `quantity_total` asc | Decisão do usuário | y |
| Limite do card | Top 10 itens | Decisão do usuário | y |
| Paginação | No servidor via `range` + `count` do Supabase, 20 por página | Escala melhor e filtra/ordena no banco | y |
| Ordenação padrão | `name` ascendente | Ordem alfabética é a leitura mais previsível | n |
| Direção da ordenação por quantidade | `quantity_total` ascendente (menor primeiro) | Foca reposição; empate por `name` | n |
| Filtro de nome | Substring, case-insensitive (`ilike`), com trim | Busca parcial é o comportamento esperado | n |
| Filtro de categoria | Seleção única com opção "Todas" | Simples e suficiente para o MVP | n |
| Página fora do intervalo | Exibir a última página válida | Evita tela vazia enganosa | n |
| Janela de 24 horas | Calculada no banco como `exit_date >= now() - interval '24 hours'` | Consistência com o relógio do servidor | n |
| Card é somente leitura | Sem ação de clique/ação; apenas nome, categoria e quantidade | Escopo mínimo do card | n |
| Atualização de dados | Recarregar sob demanda a cada filtro/ordenação/página | Sem realtime no MVP | n |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Acesso e lista paginada ⭐ MVP

**User Story**: As an authenticated user, I want to land on a paginated dashboard after login so that I can browse the catalog without loading everything at once.

**Why P1**: É a base do fluxo: ponto de entrada pós-login e listagem navegável.

**Acceptance Criteria**:

1. WHEN o usuário conclui o login com sucesso THEN o sistema SHALL navegar para `/dashboard`.
2. The system SHALL listar no dashboard somente produtos ativos de `product_stock`.
3. WHEN o dashboard carrega THEN o sistema SHALL exibir no máximo 20 produtos por página.
4. WHEN o dashboard carrega THEN o sistema SHALL exibir o total de produtos que atendem aos filtros atuais.
5. WHEN o usuário aciona a paginação anterior ou próxima THEN o sistema SHALL carregar a página correspondente mantendo filtros e ordenação.
6. IF a página solicitada for maior que a última página válida THEN the system SHALL exibir a última página válida.
7. The system SHALL proteger a rota `/dashboard` com autenticação, redirecionando visitantes para `/login`.
8. WHEN o usuário autenticado acessa `/products` THEN o sistema SHALL manter a tela de CRUD de produtos disponível.

**Independent Test**: Logar, ver a URL `/dashboard`, confirmar 20 itens e navegar entre páginas.

---

### P1: Filtros e ordenação ⭐ MVP

**User Story**: As an authenticated user, I want to filter and sort the product list so that I can find the items I care about.

**Why P1**: Sem filtro/ordenação a lista paginada não é utilizável em bases reais.

**Acceptance Criteria**:

1. WHEN o usuário seleciona uma categoria THEN o sistema SHALL listar somente produtos dessa categoria e reiniciar na página 1.
2. WHEN o usuário informa texto no filtro de nome THEN o sistema SHALL listar produtos cujo nome contenha o texto, sem diferenciar maiúsculas de minúsculas, e reiniciar na página 1.
3. WHILE os filtros de categoria e nome estiverem ativos THEN o sistema SHALL aplicar os dois em conjunto.
4. WHEN o usuário limpa o filtro de nome THEN o sistema SHALL remover o filtro de nome e reiniciar na página 1.
5. WHEN o usuário ordena por categoria THEN o sistema SHALL ordenar por `category_name` ascendente e, em empate, por `name` ascendente.
6. WHEN o usuário ordena por nome THEN o sistema SHALL ordenar por `name` ascendente.
7. WHEN o usuário ordena por quantidade THEN o sistema SHALL ordenar por `quantity_total` ascendente e, em empate, por `name` ascendente.
8. The filtro de categoria SHALL oferecer somente categorias ativas.
9. WHILE uma consulta estiver em andamento THEN o sistema SHALL indicar carregamento e desabilitar a paginação.
10. IF a consulta falhar THEN the system SHALL exibir mensagem de erro em pt-BR e manter os controles utilizáveis.
11. IF nenhum produto atender aos filtros THEN the system SHALL exibir um estado vazio informando que não há resultados.

**Independent Test**: Filtrar por uma categoria, digitar parte do nome, alternar as três ordenações e verificar a lista e a página 1.

---

### P1: Card de estoque baixo ⭐ MVP

**User Story**: As an authenticated user, I want a side card showing recently withdrawn products with the lowest stock so that I can prioritize restocking.

**Why P1**: É o destaque gerencial pedido para o dashboard.

**Acceptance Criteria**:

1. WHEN o card de estoque baixo carrega THEN o sistema SHALL listar até 10 produtos que registraram saída (`exit_date`) nas últimas 24 horas, ordenados por `quantity_total` ascendente e, em empate, por `name` ascendente.
2. The system SHALL considerar a janela de 24 horas relativa ao instante atual do banco, incluindo o limite inferior.
3. IF nenhum produto tiver saída nas últimas 24 horas THEN the system SHALL exibir estado vazio no card.
4. IF um produto com saída nas últimas 24 horas não estiver ativo THEN o sistema SHALL excluí-lo do card.
5. The card SHALL exibir para cada item o nome do produto, a categoria e a quantidade atual em estoque.

**Independent Test**: Testar com produtos sem saída, com saída antiga e com saída recente; confirmar ordenação pelo menor estoque e limite de 10.

---

## Edge Cases

Edge cases are usually unwanted-behavior (IF/THEN) or boundary (WHEN) criteria:

- IF a saída tiver exatamente 24 horas THEN the system SHALL incluir o produto no card (limite inclusivo).
- WHEN dois produtos tiverem a mesma `quantity_total` THEN o sistema SHALL ordená-los por `name` ascendente.
- IF não existir nenhuma categoria ativa THEN the system SHALL exibir o filtro de categoria apenas com a opção "Todas".
- WHEN o texto do filtro de nome contiver apenas espaços THEN o sistema SHALL tratá-lo como filtro vazio.
- IF o total de produtos for zero THEN the system SHALL exibir o estado vazio sem erro de paginação.
- IF o produto tiver estoque zero e nenhuma saída nas últimas 24 horas THEN the system SHALL mantê-lo fora do card.

---

## Implicit Requirement Dimensions

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | Page ≥ 1; page size fixo em 20; filtro de nome com trim |
| Failure / partial-failure states | Estado de erro em pt-BR mantendo controles utilizáveis |
| Idempotency / retry / duplicate handling | N/A because o dashboard é somente leitura |
| Auth boundaries & rate limits | Rota protegida por autenticação; RLS existente garante escopo de dados |
| Concurrency / ordering | Leitura concorrente segura; ordenação com desempate determinístico |
| Data lifecycle / expiry | Janela de 24h sobre `exit_date` |
| Observability | N/A because não há requisito de logging/métricas no MVP |
| External-dependency failure | Falha de consulta Supabase tratada como estado de erro |
| State-transition integrity | N/A because não há transições de estado de dados |

---

## Requirement Traceability

Each requirement gets a unique ID for tracking across design, tasks, and validation.

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| DASH-01 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-02 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-03 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-04 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-05 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-06 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-07 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-08 | P1: Acesso e lista paginada | Design | Implementing |
| DASH-09 | P1: Filtros e ordenação | Design | Implementing |
| DASH-10 | P1: Filtros e ordenação | Design | Implementing |
| DASH-11 | P1: Filtros e ordenação | Design | Implementing |
| DASH-12 | P1: Filtros e ordenação | Design | Implementing |
| DASH-13 | P1: Filtros e ordenação | Design | Implementing |
| DASH-14 | P1: Filtros e ordenação | Design | Implementing |
| DASH-15 | P1: Filtros e ordenação | Design | Implementing |
| DASH-16 | P1: Filtros e ordenação | Design | Implementing |
| DASH-17 | P1: Filtros e ordenação | Design | Implementing |
| DASH-18 | P1: Filtros e ordenação | Design | Implementing |
| DASH-19 | P1: Filtros e ordenação | Design | Implementing |
| DASH-20 | P1: Card de estoque baixo | Design | Implementing |
| DASH-21 | P1: Card de estoque baixo | Design | Implementing |
| DASH-22 | P1: Card de estoque baixo | Design | Implementing |
| DASH-23 | P1: Card de estoque baixo | Design | Implementing |
| DASH-24 | P1: Card de estoque baixo | Design | Implementing |

**ID format:** `[CATEGORY]-[NUMBER]` (e.g., `AUTH-01`, `CART-03`, `NOTIF-02`)

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 24 total, 0 mapped to tasks, 24 unmapped ⚠️

---

## Success Criteria

How we know the feature is successful:

- [ ] Pós-login o usuário chega em `/dashboard` e vê até 20 produtos por página com filtros e ordenação funcionando.
- [ ] O card lista no máximo 10 produtos com saída nas últimas 24h, do menor para o maior estoque.
- [ ] Nenhum erro de console ou consulta ao alternar filtros, ordenações e páginas.
