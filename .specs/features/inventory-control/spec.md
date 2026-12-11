# Controle de Estoque — Specification

## Problem Statement

Pequenos negócios controlam entrada e saída de produtos em planilhas ou papel, o que gera divergências de estoque e perda de rastreabilidade. Precisamos de uma aplicação web instalável (PWA) em que um usuário autenticado cadastre categorias e produtos e registre movimentações de estoque de forma atômica e confiável.

## Goals

- [ ] Usuário autenticado consegue fazer login com e-mail/senha e manter a sessão via JWT + refresh token.
- [ ] Usuário gerencia categorias e produtos com exclusão lógica e validações no cliente e no banco.
- [ ] Usuário registra entrada e saída de inventário, com estoque sempre consistente (sem número negativo).
- [ ] Estoque total exibido por produto é sempre a contagem de itens ativos.
- [ ] Aplicação é instalável como PWA e funciona contra um Supabase local via Docker.

## Out of Scope

Explicitamente excluído para evitar aumento de escopo.

| Feature                                   | Reason                                                              |
| ----------------------------------------- | ------------------------------------------------------------------- |
| Cadastro público de usuários (sign up)    | Contas são criadas no painel do Supabase; aplicação expõe só login. |
| Papéis/permissões (admin, operador)       | Todos os usuários autenticados têm o mesmo acesso.                  |
| Multilocatário / isolamento por empresa    | Um único inventário compartilhado entre usuários autenticados.      |
| Tela de histórico bruto do inventário     | Apenas o fluxo de entrada/saída e o total são necessários.          |
| Relatórios, preços, fornecedores, código de barras | Fora do domínio pedido.                                    |
| Sincronização offline de dados            | PWA instalável, sem fila de escrita offline.                        |
| Rate limiting customizado                 | Delegado ao Supabase Auth.                                          |

---

## Assumptions & Open Questions

Toda ambiguidade foi resolvida ou registrada aqui.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Escopo de autenticação | Somente login; contas criadas no painel do Supabase | Requisito fala apenas em login/senha | Sim |
| Relação produto-categoria | Cada produto pertence a exatamente uma categoria ativa | A árvore do domínio aninha produtos em categoria | Sim |
| Exclusão de categoria com produtos ativos | Bloqueada com erro | Evita produtos órfãos | Sim |
| Baixa maior que estoque disponível | Rejeita a operação inteira | Preserva integridade transacional | Sim |
| Ambiente Supabase | Supabase local via Docker (`supabase start`) | Permite testes de integração reais | Sim |
| Semântica de quantidade | 1 linha de inventário = 1 unidade; `quantity_total` = contagem de linhas ativas | O requisito cria uma linha por item | Sim |
| Data de entrada na entrada de estoque | Definida como `now()` (timestamptz) no servidor | Evita data manipulável pelo cliente | Sim |
| Ordem de baixa | FIFO por `entry_date`, desempate por `id` | "itens ativos mais antigos" | Sim |
| Unicidade de nome de categoria | Único entre categorias não excluídas | Evita duplicidade operacional | Sim |
| Unicidade de nome de produto | Único dentro da categoria ativa, entre não excluídos | Evita duplicidade por categoria | Sim |
| Limites de campos | nome 1–120 chars; descrição ≤ 500 chars | Validação previsível | Sim |
| Acesso aos dados | Qualquer usuário autenticado lê/escreve tudo (sem papéis) | Requisito não pede papéis | Sim |
| Idioma da interface | Português (pt-BR) | Usuário e requisitos em português | Sim |
| Atomicidade do inventário | RPC `plpgsql` no Postgres com lock de linha | Evita corrida entre baixas concorrentes | Sim |
| Idempotência de duplo clique | Botão desabilitado enquanto a requisição está em andamento | Idempotência por chave fica fora do escopo | Sim |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Autenticação por login ⭐ MVP

**User Story**: Como usuário, quero entrar com login e senha para acessar o controle de estoque com segurança.

**Why P1**: Sem sessão autenticada nenhuma rota protegida pode funcionar.

**Acceptance Criteria**:

1. (AUTH-01) WHEN o usuário envia credenciais válidas THEN o sistema SHALL autenticar via Supabase Auth e criar uma sessão com JWT.
2. (AUTH-02) IF as credenciais forem inválidas THEN o sistema SHALL exibir mensagem de erro e permanecer na tela de login.
3. (AUTH-03) WHILE não houver sessão válida, IF o usuário acessar uma rota protegida THEN o sistema SHALL redirecionar para `/login`.
4. (AUTH-04) WHILE houver sessão válida, IF o usuário acessar `/login` THEN o sistema SHALL redirecionar para a página inicial.
5. (AUTH-05) WHEN a aplicação inicializa com sessão persistida THEN o sistema SHALL restaurar a sessão antes de decidir a rota.
6. (AUTH-06) WHEN o access token expirar THEN o sistema SHALL renová-lo automaticamente com o refresh token.
7. (AUTH-07) WHEN o usuário clicar em "Sair" THEN o sistema SHALL encerrar a sessão e redirecionar para `/login`.
8. (AUTH-08) IF a renovação da sessão falhar THEN o sistema SHALL limpar a sessão e redirecionar para `/login`.
9. (AUTH-09) WHILE houver requisição de login em andamento THEN o sistema SHALL desabilitar o botão para evitar envio duplo.
10. (AUTH-10) The system SHALL marcar todas as rotas do aplicativo como protegidas, exceto `/login`.

**Independent Test**: Abrir o app, tentar acessar `/produtos`, ser redirecionado a `/login`, entrar com usuário criado no Supabase e ver a página inicial.

---

### P1: CRUD de categorias ⭐ MVP

**User Story**: Como usuário, quero criar, listar, editar e excluir logicamente categorias para organizar o estoque.

**Why P1**: Categorias são o primeiro nível do domínio e pré-requisito de produtos.

**Acceptance Criteria**:

1. (CAT-01) WHEN o usuário autenticado abre a lista de categorias THEN o sistema SHALL listar apenas categorias com `deleted_at` nulo, ordenadas por nome.
2. (CAT-02) WHEN o usuário cria uma categoria com nome válido THEN o sistema SHALL persistir nome e descrição opcional com `deleted_at` nulo.
3. (CAT-03) IF o nome da categoria for vazio ou só espaços THEN o sistema SHALL rejeitar a criação e exibir mensagem, sem persistir.
4. (CAT-04) IF o nome da categoria duplicar uma categoria não excluída THEN o sistema SHALL rejeitar a criação com mensagem.
5. (CAT-05) WHEN o usuário edita uma categoria ativa com dados válidos THEN o sistema SHALL atualizar nome e descrição.
6. (CAT-06) WHEN o usuário exclui uma categoria sem produtos ativos THEN o sistema SHALL preencher `deleted_at` com o instante atual.
7. (CAT-07) IF a categoria tiver produtos ativos THEN o sistema SHALL rejeitar a exclusão com mensagem e manter a categoria.
8. (CAT-08) WHILE uma categoria estiver excluída THEN o sistema SHALL ocultá-la da lista e impedir sua seleção no formulário de produto.
9. (CAT-09) IF nome ou descrição excederem 120 ou 500 caracteres THEN o sistema SHALL rejeitar a operação com mensagem de validação.

**Independent Test**: Criar "Bebidas", editar para "Bebidas Frias", excluir e confirmar que some da lista; criar categoria com nome vazio e ver o erro.

---

### P1: CRUD de produtos ⭐ MVP

**User Story**: Como usuário, quero criar, listar, editar e excluir logicamente produtos vinculados a uma categoria, vendo o estoque total de cada um.

**Why P1**: Produtos são o alvo das movimentações de inventário.

**Acceptance Criteria**:

1. (PROD-01) WHEN o usuário autenticado abre a lista de produtos THEN o sistema SHALL listar apenas produtos com `deleted_at` nulo, com nome da categoria e `quantity_total`.
2. (PROD-02) WHILE o produto tiver itens de inventário ativos THEN o sistema SHALL reportar `quantity_total` igual à contagem dessas linhas ativas.
3. (PROD-03) WHEN o usuário cria um produto com nome, categoria ativa e descrição opcional THEN o sistema SHALL persistir o produto com `deleted_at` nulo.
4. (PROD-04) IF o nome for vazio, a categoria faltar ou estiver excluída THEN o sistema SHALL rejeitar a criação com mensagem.
5. (PROD-05) WHEN o usuário edita um produto ativo com dados válidos THEN o sistema SHALL atualizar nome, descrição e categoria.
6. (PROD-06) IF o nome duplicar um produto não excluído da mesma categoria THEN o sistema SHALL rejeitar com mensagem.
7. (PROD-07) WHEN o usuário exclui um produto THEN o sistema SHALL preencher `deleted_at` e ocultá-lo da lista.
8. (PROD-08) IF o produto estiver excluído THEN o sistema SHALL impedir seu uso em movimentações de inventário.

**Independent Test**: Criar "Água 500ml" na categoria "Bebidas", ver na lista com estoque 0, editar o nome, excluir e confirmar que some.

---

### P1: Fluxo de inventário (entrada e saída) ⭐ MVP

**User Story**: Como usuário, quero informar quantidades inteiras de entrada e saída para manter o estoque atualizado automaticamente.

**Why P1**: É o objetivo central do sistema.

**Acceptance Criteria**:

1. (INV-01) WHEN o usuário informa, para um produto ativo, uma quantidade inteira positiva de entrada THEN o sistema SHALL criar N linhas de inventário ativas, com `entry_date` igual a `now()`, em uma única transação.
2. (INV-02) WHEN a entrada for concluída THEN o sistema SHALL aumentar `quantity_total` do produto em N imediatamente.
3. (INV-03) WHEN o usuário informa uma quantidade inteira positiva de saída menor ou igual ao estoque ativo THEN o sistema SHALL desativar as N linhas ativas mais antigas e preencher `exit_date` com `now()`, em uma única transação.
4. (INV-04) IF a quantidade de saída exceder o estoque ativo THEN o sistema SHALL rejeitar a operação inteira, sem alterar linhas, e exibir a quantidade disponível.
5. (INV-05) IF a quantidade não for inteiro positivo THEN o sistema SHALL rejeitar a operação com mensagem de validação.
6. (INV-06) IF o produto ou a categoria estiverem excluídos THEN o sistema SHALL rejeitar a movimentação.
7. (INV-07) WHILE duas baixas concorrentes disputarem o mesmo estoque THEN o sistema SHALL serializar a operação de forma que o estoque nunca fique negativo.
8. (INV-08) WHILE uma movimentação estiver em andamento THEN o sistema SHALL desabilitar o botão de envio para evitar duplo clique.
9. (INV-09) WHEN uma movimentação for concluída THEN o sistema SHALL atualizar o `quantity_total` exibido do produto.
10. (INV-10) The system SHALL selecionar itens para baixa em ordem crescente de `entry_date` e, em empate, de `id`.

**Independent Test**: Entrar 5 unidades, ver estoque 5, dar saída de 2, ver estoque 3; tentar saída de 10 e ver erro com "3 disponíveis".

---

### P2: PWA instalável

**User Story**: Como usuário, quero instalar a aplicação no meu dispositivo para acessá-la como um app.

**Why P2**: Melhora a experiência, mas o sistema já é utilizável no navegador.

**Acceptance Criteria**:

1. (PWA-01) The system SHALL servir um manifest com nome, ícones e cor de tema que torne o app instalável.
2. (PWA-02) WHEN o app carregar uma vez THEN o sistema SHALL registrar um service worker que serve o shell da aplicação nas navegações seguintes.
3. (PWA-03) IF o dispositivo estiver offline THEN o sistema SHALL exibir a aplicação em cache, sem prometer escrita offline de dados.

---

### P1: Segurança e consistência (transversal)

**User Story**: Como engenheiro, quero que os dados sejam protegidos e as operações consistentes no banco.

**Why P1**: Exposição de dados ou estoque negativo inviabiliza o produto.

**Acceptance Criteria**:

1. (NFR-01) The system SHALL habilitar Row Level Security em categorias, produtos e inventário, permitindo operações apenas para o papel `authenticated`.
2. (NFR-02) The system SHALL expor no cliente apenas a anon key, nunca a service role key.
3. (NFR-03) The system SHALL persistir todos os instantes como `timestamptz` em UTC.
4. (NFR-04) The system SHALL executar entrada e saída de inventário por funções RPC no Postgres que validem e apliquem a transação no servidor.
5. (NFR-05) The system SHALL ler URL e anon key do Supabase a partir de configuração de ambiente do build.
6. (NFR-06) The system SHALL possuir testes unitários com Supabase mockado e testes de integração das RPCs/RLS contra o Supabase local.

---

## Edge Cases

- IF o usuário tentar excluir uma categoria que acabou de receber um produto THEN o sistema SHALL rejeitar a exclusão (CAT-07).
- IF duas baixas concorrentes somarem mais que o estoque THEN uma delas SHALL falhar por falta de estoque (INV-07).
- IF a quantidade digitada for `0`, negativa, decimal ou texto THEN o sistema SHALL rejeitar (INV-05).
- IF a sessão expirar durante uma operação THEN o sistema SHALL redirecionar ao login após falha de refresh (AUTH-08).
- IF o Supabase local estiver indisponível THEN o sistema SHALL exibir erro de conexão sem travar a interface.
- WHEN o estoque chegar a zero THEN o sistema SHALL exibir `0` e permitir nova entrada.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| AUTH-01 | P1: Autenticação | Design | Implementing |
| AUTH-02 | P1: Autenticação | Design | Implementing |
| AUTH-03 | P1: Autenticação | Design | Implementing |
| AUTH-04 | P1: Autenticação | Design | Implementing |
| AUTH-05 | P1: Autenticação | Design | Implementing |
| AUTH-06 | P1: Autenticação | Design | Implementing |
| AUTH-07 | P1: Autenticação | Design | Implementing |
| AUTH-08 | P1: Autenticação | Design | Implementing |
| AUTH-09 | P1: Autenticação | Design | Implementing |
| AUTH-10 | P1: Autenticação | Design | Implementing |
| CAT-01 | P1: Categorias | Design | Implementing |
| CAT-02 | P1: Categorias | Design | Implementing |
| CAT-03 | P1: Categorias | Design | Implementing |
| CAT-04 | P1: Categorias | Design | Implementing |
| CAT-05 | P1: Categorias | Design | Implementing |
| CAT-06 | P1: Categorias | Design | Implementing |
| CAT-07 | P1: Categorias | Design | Implementing |
| CAT-08 | P1: Categorias | Design | Implementing |
| CAT-09 | P1: Categorias | Design | Implementing |
| PROD-01 | P1: Produtos | Design | Implementing |
| PROD-02 | P1: Produtos | Design | Implementing |
| PROD-03 | P1: Produtos | Design | Implementing |
| PROD-04 | P1: Produtos | Design | Implementing |
| PROD-05 | P1: Produtos | Design | Implementing |
| PROD-06 | P1: Produtos | Design | Implementing |
| PROD-07 | P1: Produtos | Design | Implementing |
| PROD-08 | P1: Produtos | Design | Implementing |
| INV-01 | P1: Inventário | Design | Implementing |
| INV-02 | P1: Inventário | Design | Implementing |
| INV-03 | P1: Inventário | Design | Implementing |
| INV-04 | P1: Inventário | Design | Implementing |
| INV-05 | P1: Inventário | Design | Implementing |
| INV-06 | P1: Inventário | Design | Implementing |
| INV-07 | P1: Inventário | Design | Implementing |
| INV-08 | P1: Inventário | Design | Implementing |
| INV-09 | P1: Inventário | Design | Implementing |
| INV-10 | P1: Inventário | Design | Implementing |
| PWA-01 | P2: PWA | Design | Implementing |
| PWA-02 | P2: PWA | Design | Implementing |
| PWA-03 | P2: PWA | Design | Implementing |
| NFR-01 | P1: Segurança | Design | Implementing |
| NFR-02 | P1: Segurança | Design | Implementing |
| NFR-03 | P1: Segurança | Design | Implementing |
| NFR-04 | P1: Segurança | Design | Implementing |
| NFR-05 | P1: Segurança | Design | Implementing |
| NFR-06 | P1: Segurança | Design | Implementing |

**Coverage:** 46 total, 46 mapped to tasks, 46 pendentes de verificação.

---

## Success Criteria

- [ ] Usuário completa login e chega à página inicial em menos de 30 segundos.
- [ ] Nenhuma operação de saída deixa estoque negativo, inclusive sob concorrência.
- [ ] Listas nunca exibem registros logicamente excluídos.
- [ ] `npm test` e a suíte de integração contra o Supabase local passam sem falhas.
