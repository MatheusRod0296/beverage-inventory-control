# UI Redesign Specification

## Problem Statement

A aplicação funciona, mas a interface é funcional demais: sem framework visual, tipografia inconsistente, sem ícones, menus no topo, cards e alinhamentos irregulares. Isso reduz confiança e velocidade de uso. Esta feature padroniza a estética e a experiência em todas as telas com Bootstrap 5, fonte Inter e ícones, além de um menu responsivo e layout centralizado.

## Goals

- [ ] Adotar Bootstrap 5 (CSS) + bootstrap-icons e fonte Inter self-hosted, sem CDN.
- [ ] Navegação responsiva: sidebar à esquerda no desktop, navbar com menu no mobile.
- [ ] Padronizar cards, alinhamento centralizado e feedback visual em login, shell, dashboard, produtos, categorias e inventário.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
| ------- | ------ |
| Dark mode / troca de tema | Não solicitado |
| Bibliotecas JS do Bootstrap ou ng-bootstrap | Decisão: só CSS + ícones |
| Novas telas ou fluxos de negócio | Redesign é visual/UX |
| Internacionalização | App é pt-BR |
| Trocar fontes dinamicamente | Uma fonte fixa (Inter) |

---

## Assumptions & Open Questions

Every ambiguity is resolved or recorded here - nothing is left silently unclear.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Framework visual | Bootstrap 5 (CSS) + bootstrap-icons via npm, tema custom, sem JS | Decisão do usuário | y |
| Menu | Sidebar esquerda no desktop (≥992px); navbar com toggle no mobile | Decisão do usuário | y |
| Fonte | Inter self-hosted (@fontsource) | Decisão do usuário; offline no PWA | y |
| Abrangência | Login, shell, dashboard, produtos, categorias, inventário | Decisão do usuário | y |
| Marca primária | `#1f6feb` | Mantém a identidade já usada | n |
| Breakpoint | 992px para alternar sidebar/navbar | Padrão `lg` do Bootstrap | n |
| Menu mobile | Estado Angular + classes CSS; sem Bootstrap JS | Evita dependência de JS | n |
| Ícones das setas rápidas | `bi-chevron-up` / `bi-chevron-down` | Consistência com bootstrap-icons | n |
| Alinhamento | Container centralizado com largura máxima | Pedido do usuário | n |
| Dark mode | Não incluir | Fora de escopo | n |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Fundação visual ⭐ MVP

**User Story**: As a user, I want a consistent visual base with framework, font and icons so that every screen feels professional.

**Why P1**: Sem a base, as demais telas não têm consistência.

**Acceptance Criteria**:

1. The aplicação SHALL carregar Bootstrap 5 e bootstrap-icons a partir de dependências locais, sem CDN.
2. The aplicação SHALL usar a fonte Inter self-hosted em todo o texto.
3. The aplicação SHALL aplicar um tema com a cor primária `#1f6feb` em botões, links e destaques.
4. The conteúdo principal SHALL ser apresentado em container centralizado com largura máxima.

**Independent Test**: Abrir qualquer tela offline e confirmar fonte Inter, ícones e botões na cor primária.

---

### P1: Shell e navegação responsiva ⭐ MVP

**User Story**: As an authenticated user, I want a clear responsive menu so that I can navigate without guessing.

**Why P1**: Navegação é a base da experiência.

**Acceptance Criteria**:

1. WHILE a viewport for maior ou igual a 992px THEN the system SHALL exibir uma sidebar fixa à esquerda com ícones e rótulos.
2. WHILE a viewport for menor que 992px THEN the system SHALL exibir uma navbar superior com um botão que abre e fecha a navegação.
3. The sidebar SHALL listar Dashboard, Produtos, Categorias e Inventário, cada item com um ícone.
4. WHEN um item do menu estiver ativo THEN the system SHALL destacá-lo visualmente.
5. The sidebar SHALL exibir o botão "Sair" no seu rodapé.
6. WHEN o usuário acionar "Sair" THEN the system SHALL executar o logout existente.

**Independent Test**: Redimensionar a janela e alternar entre sidebar e navbar; navegar e ver o item ativo destacado.

---

### P1: Login centralizado ⭐ MVP

**User Story**: As a visitor, I want a centered login card so that the first screen looks intentional.

**Why P1**: É a primeira impressão do produto.

**Acceptance Criteria**:

1. WHEN a tela de login carregar THEN the system SHALL exibir um card centralizado vertical e horizontalmente com o nome da aplicação e um ícone.
2. IF as credenciais falharem THEN the system SHALL exibir um alerta de erro dentro do card.
3. WHEN o login estiver em andamento THEN the system SHALL exibir o botão desabilitado com indicador de carregamento.

**Independent Test**: Abrir `/login` e confirmar o card centralizado, alerta de erro e estado de carregamento.

---

### P2: Dashboard, CRUDs e feedback

**User Story**: As an authenticated user, I want the data screens to be readable and consistent so that I can scan and act quickly.

**Why P2**: Depende da fundação e do shell.

**Acceptance Criteria**:

1. WHEN o dashboard carregar THEN the system SHALL exibir filtros em um card, a lista em tabela/lista centralizada e o card de estoque baixo à direita.
2. The ações rápidas do dashboard SHALL usar ícones de seta com rótulo acessível em pt-BR.
3. WHEN as telas de produtos e categorias carregarem THEN the system SHALL exibir o formulário em um card e a lista em uma tabela responsiva centralizada.
4. WHEN a tela de inventário carregar THEN the system SHALL exibir os filtros em um card e a lista com badges de quantidade.
5. WHILE um carregamento ocorrer THEN the system SHALL exibir um indicador de carregamento.
6. WHEN uma movimentação de estoque for concluída THEN the system SHALL exibir um alerta de sucesso.
7. IF ocorrer um erro THEN the system SHALL exibir um alerta de erro com contraste adequado.
8. IF uma lista estiver vazia THEN the system SHALL exibir um estado vazio com ícone e texto.
9. The botões apenas com ícone SHALL ter `aria-label` em pt-BR.
10. WHILE um elemento interativo estiver em foco THEN the system SHALL exibir um indicador de foco visível.

**Independent Test**: Percorrer dashboard, produtos, categorias e inventário confirmando cards, tabelas, alertas, estados vazios e foco visível.

---

## Edge Cases

- IF a viewport cruzar 992px com o menu mobile aberto THEN the system SHALL fechar o menu mobile.
- IF o conteúdo exceder a largura do container THEN the system SHALL permitir scroll horizontal na tabela, não na página.
- IF os arquivos de fonte não carregarem THEN the system SHALL usar a stack de fallback do sistema.
- WHILE o menu mobile estiver aberto THEN the system SHALL indicar o estado do botão (aberto/fechado) para acessibilidade.

---

## Implicit Requirement Dimensions

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | N/A because o redesign não altera validações existentes |
| Failure / partial-failure states | Alertas de erro existentes mantidos e re-estilizados |
| Idempotency / retry | N/A because não há novas operações de dados |
| Auth boundaries | Nenhuma mudança de autenticação |
| Concurrency / ordering | Estado do menu mobile isolado por componente |
| Data lifecycle / expiry | N/A because não há dados novos |
| Observability | N/A because não há requisito de logging |
| External-dependency failure | Fallback de fonte do sistema |
| State-transition integrity | Fechar menu mobile ao cruzar o breakpoint |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| UI-01 | P1: Fundação visual | In Design | Implementing |
| UI-02 | P1: Fundação visual | In Design | Implementing |
| UI-03 | P1: Fundação visual | In Design | Implementing |
| UI-04 | P1: Fundação visual | In Design | Implementing |
| UI-05 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-06 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-07 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-08 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-09 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-10 | P1: Shell e navegação responsiva | In Design | Implementing |
| UI-11 | P1: Login centralizado | In Design | Implementing |
| UI-12 | P1: Login centralizado | In Design | Implementing |
| UI-13 | P1: Login centralizado | In Design | Implementing |
| UI-14 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-15 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-16 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-17 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-18 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-19 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-20 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-21 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |
| UI-22 | P2: Dashboard, CRUDs e feedback | In Design | Implementing |

**ID format:** `[CATEGORY]-[NUMBER]` (e.g., `AUTH-01`, `CART-03`, `NOTIF-02`)

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 22 total, 0 mapped to tasks, 22 unmapped ⚠️

---

## Success Criteria

- [ ] Todas as telas usam Bootstrap, Inter e ícones de forma consistente.
- [ ] Menu responsivo com sidebar no desktop e navbar no mobile.
- [ ] Layout centralizado, cards padronizados e feedback visual em toda a aplicação.
