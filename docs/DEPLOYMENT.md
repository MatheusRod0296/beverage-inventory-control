# Deploy

Guia de CI/CD e publicação (`ci-cd`). O CI valida e publica o frontend; as migrations do banco são aplicadas manualmente.

## Visão geral

- **CI (GitHub Actions)**: `.github/workflows/ci.yml` roda em push/PR para `main` ou `master`.
  - `build`: instala, faz build de produção e roda testes unitários.
  - `integration`: sobe o Supabase local (Docker) e roda os testes de integração.
  - `deploy`: em push na branch principal, gera o environment e publica na Vercel (só se `build` e `integration` passarem).
- **Banco**: migrations aplicadas por você via CLI (`supabase link` + `supabase db push`). O CI **não** altera o Supabase real.
- **Frontend**: Vercel, com `frontend` como raiz, saída `dist/frontend/browser` e fallback de SPA (`frontend/vercel.json`).

## Secrets do repositório

Configure em **GitHub → Settings → Secrets and variables → Actions**:

| Secret | Descrição |
| ------ | --------- |
| `PUBLIC_SUPABASE_URL` | URL do projeto Supabase real (ex.: `https://xxxx.supabase.co`) |
| `PUBLIC_SUPABASE_ANON_KEY` | Anon/publishable key do projeto real (é pública no bundle) |
| `VERCEL_TOKEN` | Token de conta em Vercel → Settings → Tokens |
| `VERCEL_ORG_ID` | `orgId` de `frontend/.vercel/project.json` após `vercel link` |
| `VERCEL_PROJECT_ID` | `projectId` de `frontend/.vercel/project.json` após `vercel link` |

Depois de configurar os secrets, crie a **variable** `DEPLOY_ENABLED=true` (Settings → Secrets and variables → Actions → Variables) para habilitar o job de deploy. Sem ela, o CI roda build/integração e ignora o deploy (mantém o pipeline verde).

## Vercel

1. `npm i -g vercel` e `cd frontend && vercel link` (escolha/crie o projeto).
2. Copie `orgId` e `projectId` de `frontend/.vercel/project.json` para os secrets.
3. Root Directory do projeto Vercel deve ser `frontend` (ou configurar os mesmos caminhos do `vercel.json`).

## Build de produção

O build usa `frontend/src/environments/environment.production.ts` via `fileReplacements`. No CI esse arquivo é gerado por `npm run write-env` a partir dos secrets. O template commitado fica sem segredos.

Para gerar localmente antes de um build de produção:

```powershell
$env:PUBLIC_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
$env:PUBLIC_SUPABASE_ANON_KEY="sua-anon-key"
npm --prefix frontend run write-env
npm run build
```

## Migrations no Supabase real (manual)

O `config` local usa `config.jsonc`. Para o projeto real:

```powershell
# autentica (uma vez)
npx supabase login

# vincula o repo ao projeto real
npm run supabase:link -- --project-ref SEU_PROJECT_REF

# revisa e aplica as migrations
npx supabase db diff --linked
npm run supabase:db:push
```

> Segredos do Supabase (`access token`, senha do banco) não vão para o repositório. O CI não executa `db push`.

## Primeiro push para o GitHub

```powershell
git remote add origin https://github.com/SEU_USUARIO/SEU_REPO.git
git push -u origin master
```

Se preferir `main`, renomeie a branch e ajuste os gatilhos do workflow (ele já cobre `main` e `master`).
