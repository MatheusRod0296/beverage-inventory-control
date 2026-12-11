# CI/CD & Supabase Deploy Specification

## Problem Statement

O projeto não tem automação: build, testes e publicação são manuais, e o app só conhece o Supabase local. Falta um pipeline que valide cada push, gere o build de produção com as credenciais corretas e publique o PWA, mantendo o deploy do banco controlado.

## Goals

- [ ] GitHub Actions rodando build + testes (unit e integração) em PR/push.
- [ ] Build de produção usando URL/anon key do Supabase real via secrets.
- [ ] Publicação do PWA na Vercel na branch principal.
- [ ] Processo documentado para aplicar migrations no Supabase real (manual).

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Preview deployments por PR | Pode ser adicionado depois |
| Rollback automático | Não solicitado |
| Ambiente de staging dedicado | Só produção por enquanto |
| CI aplicando migrations | Decisão: deploy do banco é manual |
| Rotação de secrets | Operacional, fora do código |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| CI/CD | GitHub Actions | Decisão do usuário | y |
| Hospedagem do frontend | Vercel (dist estático) | Decisão do usuário | y |
| Migrations | Manual (`supabase link` + `db push`); CI só valida | Decisão do usuário | y |
| Config de produção | `environment.production.ts` gerado no CI por secrets | Decisão do usuário | y |
| Branches de gatilho | `main` e `master` | Repo local está em `master` | n |
| Integração no CI | Sobe Supabase local no runner (Docker) | Cobertura real dos testes de integração | n |
| Secrets | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Nomes estáveis | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Pipeline de validação ⭐ MVP

**User Story**: As a maintainer, I want every push validated so that regressions are caught before deploy.

**Acceptance Criteria**:

1. WHEN ocorrer push ou PR para `main`/`master` THEN o CI SHALL instalar dependências, rodar build e testes unitários.
2. WHEN o job de integração rodar THEN o CI SHALL subir o Supabase local e executar `npm run test:integration`.
3. The CI SHALL falhar o workflow se build ou testes falharem.

**Independent Test**: Abrir um PR e ver os jobs de build, unit e integração verdes; quebrar um teste e ver vermelho.

---

### P1: Build de produção configurado ⭐ MVP

**User Story**: As a maintainer, I want the production build pointed at the real Supabase so that the deployed PWA works.

**Acceptance Criteria**:

1. The build de produção SHALL usar `fileReplacements` para `environment.production.ts`.
2. WHEN o CI rodar o build de produção THEN o CI SHALL gerar `environment.production.ts` a partir de `PUBLIC_SUPABASE_URL` e `PUBLIC_SUPABASE_ANON_KEY`.
3. The repository SHALL conter apenas um template sem segredos em `environment.production.ts`.

**Independent Test**: Rodar `npm run build` com o arquivo gerado e confirmar a URL real embutida.

---

### P1: Publicação na Vercel ⭐ MVP

**User Story**: As a maintainer, I want the PWA published automatically so that users get the latest version.

**Acceptance Criteria**:

1. WHEN ocorrer push na branch principal no CI THEN o CI SHALL publicar o build na Vercel usando `VERCEL_TOKEN`.
2. The projeto Vercel SHALL usar `frontend` como raiz, saída `dist/frontend/browser` e fallback de SPA para `index.html`.
3. IF o build falhar THEN o deploy SHALL NOT ocorrer.

**Independent Test**: Push na principal → deploy aparece na URL da Vercel com o PWA instalável.

---

### P1: Deploy do banco ⭐ MVP

**User Story**: As a maintainer, I want a documented manual path for production migrations so that schema changes are controlled.

**Acceptance Criteria**:

1. The repositório SHALL documentar `supabase link` e `supabase db push` para o projeto real.
2. The CI SHALL NOT aplicar migrations no Supabase real.
3. The documentação SHALL listar os secrets necessários e onde configurá-los.

**Independent Test**: Seguir o guia e aplicar uma migration no projeto real de forma controlada.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| CICD-01 | P1: Pipeline de validação | In Design | Implementing |
| CICD-02 | P1: Pipeline de validação | In Design | Implementing |
| CICD-03 | P1: Pipeline de validação | In Design | Implementing |
| CICD-04 | P1: Build de produção configurado | In Design | Implementing |
| CICD-05 | P1: Build de produção configurado | In Design | Implementing |
| CICD-06 | P1: Build de produção configurado | In Design | Implementing |
| CICD-07 | P1: Publicação na Vercel | In Design | Implementing |
| CICD-08 | P1: Publicação na Vercel | In Design | Implementing |
| CICD-09 | P1: Publicação na Vercel | In Design | Implementing |
| CICD-10 | P1: Deploy do banco | In Design | Implementing |
| CICD-11 | P1: Deploy do banco | In Design | Implementing |
| CICD-12 | P1: Deploy do banco | In Design | Implementing |

**ID format:** `[CATEGORY]-[NUMBER]`

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 12 total, 0 mapped to tasks, 12 unmapped ⚠️

---

## Success Criteria

- [ ] PR mostra build + 132 unit + 30 integração verdes.
- [ ] Deploy na Vercel funcionando com Supabase real.
- [ ] Guia de migrations claro e secrets documentados.
