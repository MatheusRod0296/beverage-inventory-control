# CI/CD Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement with the `tlc-spec-driven` skill.

**Design**: inline (decisões em `context.md`)
**Status**: In Progress

## Progress

- [ ] T1 — workflow de CI
- [x] T2 — build de produção
- [x] T3 — config Vercel
- [x] T4 — scripts e documentação

---

## Test Coverage Matrix

> Guidelines: none - strong defaults applied; feature é infraestrutura (sem testes de código).

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| CI workflow/config | none | YAML válido; jobs definidos | `.github/workflows/` | `npm run build` |
| Build config | none | build de produção passa | `frontend/angular.json` | `npm run build` |
| Deploy config | none | Vercel config coerente | `frontend/vercel.json` | `npm run build` |
| Docs/scripts | none | comandos existentes | `docs/`, `package.json` | - |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Build | Config/infra, sem testes | `npm run build` |

---

## Execution Plan

```
T1 → T2 → T3 → T4
```

---

## Task Breakdown

### T1: Workflow de CI

**What**: `.github/workflows/ci.yml` com jobs de build+unit e de integração (Supabase local), gatilho em `main`/`master`.
**Where**: `.github/workflows/`
**Depends on**: None
**Requirement**: CICD-01, CICD-02, CICD-03

**Tools**: MCP: NONE - Skill: NONE

**Done when**:

- [ ] Workflow com jobs `build` e `integration`
- [ ] Integração sobe Supabase local e roda `npm run test:integration`
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `ci: add github actions workflow`

**Status**: ✅ Complete

---

### T2: Build de produção

**What**: `fileReplacements` em `angular.json` para `environment.production.ts` + template sem segredos.
**Where**: `frontend/src/environments/environment.production.ts`
**Depends on**: T1
**Requirement**: CICD-04, CICD-05, CICD-06

**Tools**: MCP: NONE - Skill: NONE

**Done when**:

- [ ] `ng build` de produção usa o environment de produção
- [ ] Template sem segredos; CI gera o arquivo
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `build(app): add production environment replacement`

**Status**: ✅ Complete

---

### T3: Config Vercel

**What**: `frontend/vercel.json` com raiz, `outputDirectory` e rewrites de SPA.
**Where**: `frontend/vercel.json`
**Depends on**: T2
**Requirement**: CICD-07, CICD-08, CICD-09

**Tools**: MCP: NONE - Skill: NONE

**Done when**:

- [ ] `outputDirectory` = `dist/frontend/browser`
- [ ] Rewrite de fallback para `index.html`
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `build(app): add vercel deploy config`

**Status**: ✅ Complete

---

### T4: Scripts e documentação

**What**: scripts npm para `supabase:link`/`supabase:push` e `docs/DEPLOYMENT.md` com secrets e passos de migration.
**Where**: `docs/`
**Depends on**: T3
**Requirement**: CICD-10, CICD-11, CICD-12

**Tools**: MCP: NONE - Skill: NONE

**Done when**:

- [ ] Scripts existem no `package.json`
- [ ] Doc lista secrets e passos manuais
- [ ] Gate check passes: `npm run build`

**Tests**: none
**Gate**: build

**Commit**: `docs(deploy): document supabase and vercel setup`

**Status**: ✅ Complete

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | 1 workflow | ✅ Granular |
| T2 | 1 env file + angular config | ✅ Granular |
| T3 | 1 config | ✅ Granular |
| T4 | scripts + 1 doc | ✅ Granular |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer | Matrix Requires | Task Says | Status |
| ---- | ---------- | --------------- | --------- | ------ |
| T1 | CI workflow | none | none | ✅ OK |
| T2 | Build config | none | none | ✅ OK |
| T3 | Deploy config | none | none | ✅ OK |
| T4 | Docs/scripts | none | none | ✅ OK |
