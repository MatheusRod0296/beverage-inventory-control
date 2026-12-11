# Dashboard Flow - Context

Decisões do usuário para as áreas cinzentas do fluxo de dashboard (2026-12-11).

## Landing pós-login

- Após login bem-sucedido, a aplicação navega para `/dashboard`.
- A tela de CRUD de produtos continua existindo em `/products`; o dashboard não a substitui.

## Card de estoque baixo

- "Estoque baixo" é definido por movimento recente: produtos que registraram saída (`exit_date`) nas últimas 24 horas.
- Ordenação: menor `quantity_total` primeiro; empate por `name`.
- Limite: até 10 itens (top 10).
- Somente leitura: o card mostra nome, categoria e quantidade atual; sem ações.

## Paginação, filtros e ordenação

- Paginação no servidor (Supabase `range` + `count`), 20 itens por página.
- Filtros: categoria (seleção única, opção "Todas") e nome (substring, case-insensitive).
- Filtros combinados em AND; mudanças de filtro/ordenação reiniciam na página 1.
- Ordenações: categoria, nome e quantidade de itens em estoque.

## Fora de escopo (confirmado)

- CRUD no dashboard, configuração de limiar por produto, realtime, notificações/push, busca por descrição/SKU e exportação de relatórios.
