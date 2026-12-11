# Dashboard Quick Stock Specification

## Problem Statement

No dashboard o usuário enxerga o estoque, mas para movimentar precisa ir até a tela de inventário. Falta um ajuste rápido de 1 unidade direto na linha do produto, com feedback imediato e sem sair do dashboard.

## Goals

- [ ] Permitir entrada rápida (+1) e saída rápida (-1) por produto direto na lista do dashboard.
- [ ] Manter a tela de inventário exatamente como está.
- [ ] Atualizar o item otimisticamente, com rollback e erro inline quando o servidor rejeitar.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
| ------- | ------ |
| Campo de quantidade na movimentação rápida | Movimentação rápida é sempre 1 unidade |
| Ações em lote | Não solicitado |
| Atualizar o card de estoque baixo imediatamente | Atualização otimista é só do item da lista |
| Alterar a tela de inventário | Continua igual por decisão do usuário |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Direção das setas | Seta para cima = +1; seta para baixo = -1 | Decisão do usuário | y |
| Unidades por clique | Sempre 1 | Movimentação rápida | y |
| Confirmação | Nenhuma; aplica direto | Decisão do usuário | y |
| Atualização | Otimista apenas no item acionado | Decisão do usuário | y |
| Saída com estoque zero | Bloqueada no cliente, sem chamar o serviço | Evita ida ao servidor para erro previsível | n |
| Falha do servidor | Rollback do valor otimista + erro inline no item | Mantém consistência visual | n |
| Card de estoque baixo | Inalterado até o próximo carregamento | Escopo otimista restrito ao item | n |
| Concorrência | Cada item tem seu próprio estado de ocupado; itens distintos são independentes | Evita bloquear a lista inteira | n |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Movimentação rápida por linha ⭐ MVP

**User Story**: As an authenticated user, I want quick +1/-1 stock buttons on each dashboard row so that I can adjust stock without opening the inventory screen.

**Why P1**: É o pedido central da feature.

**Acceptance Criteria**:

1. WHEN o usuário aciona a seta para cima de um produto THEN o sistema SHALL somar 1 a `quantity_total` exibido daquele item, sem recarregar a lista.
2. WHEN o usuário aciona a seta para baixo de um produto THEN o sistema SHALL subtrair 1 de `quantity_total` exibido daquele item, sem recarregar a lista.
3. WHEN o servidor confirmar a movimentação THEN o sistema SHALL substituir o valor otimista pelo total retornado pelo serviço.
4. IF a movimentação rápida falhar THEN the system SHALL reverter o valor otimista e exibir a mensagem de erro no item.
5. IF o produto estiver com estoque zero e a seta para baixo for acionada THEN the system SHALL ignorar a ação sem chamar o serviço.
6. WHILE uma movimentação do item estiver em andamento THEN o sistema SHALL desabilitar ambas as setas daquele item.
7. WHEN movimentações forem acionadas em itens diferentes THEN o sistema SHALL processá-las independentemente.
8. The sistema SHALL exibir as ações rápidas somente nos itens da lista paginada do dashboard.
9. The sistema SHALL manter o card de estoque baixo inalterado durante a movimentação rápida.
10. The tela de inventário SHALL permanecer inalterada.
11. IF o servidor rejeitar a saída por estoque insuficiente THEN the system SHALL reverter o item e exibir "Estoque insuficiente. Disponível: N.".
12. The cada seta SHALL ter rótulo acessível em pt-BR indicando entrada ou saída do produto.

**Independent Test**: Com um produto de estoque 2 no dashboard, clicar +1 e ver 3 sem recarregar; clicar -1 e ver 2; zerar e clicar -1 sem chamada ao servidor; simular falha e ver rollback + erro.

---

## Edge Cases

- IF o estoque exibido for zero THEN the system SHALL manter a seta de saída sem efeito e sem chamada ao serviço.
- WHEN dois itens diferentes forem acionados THEN o sistema SHALL desabilitar só as setas de cada item acionado.
- IF o total retornado pelo servidor divergir do otimista THEN the system SHALL exibir o valor do servidor.
- IF um segundo clique ocorrer no mesmo item durante a requisição THEN the system SHALL ignorá-lo.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| QUICK-01 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-02 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-03 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-04 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-05 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-06 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-07 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-08 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-09 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-10 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-11 | P1: Movimentação rápida por linha | Design | Implementing |
| QUICK-12 | P1: Movimentação rápida por linha | Design | Implementing |

**ID format:** `[CATEGORY]-[NUMBER]` (e.g., `AUTH-01`, `CART-03`, `NOTIF-02`)

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 12 total, 0 mapped to tasks, 12 mapped to implementation

---

## Success Criteria

- [ ] Ajustar estoque em 1 clique por linha, sem recarregar a lista.
- [ ] Falha reverte o item e mostra erro sem quebrar o dashboard.
- [ ] Tela de inventário permanece idêntica.
