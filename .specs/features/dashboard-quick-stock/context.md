# Dashboard Quick Stock - Context

Decisões do usuário para movimentação rápida no dashboard (2026-12-11).

## Ações por linha

- Cada linha do dashboard tem uma seta para cima (entrada rápida, +1) e uma seta para baixo (saída rápida, -1).
- Sempre 1 unidade por clique; sem campo de quantidade.

## Feedback

- Sem confirmação.
- Atualização otimista do item acionado; o restante da lista e o card de estoque baixo permanecem inalterados.
- Em falha, o item reverte e o erro é exibido inline no próprio item.
- Saída com estoque zero é bloqueada no cliente, sem chamar o serviço.

## Fora de escopo (confirmado)

- Ações em lote, input de quantidade, atualizar o card de estoque baixo imediatamente e alterar a tela de inventário.
