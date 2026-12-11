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
| `VERCEL_TOKEN` | Token de conta em Vercel → Settings → Tokens |
| `VERCEL_ORG_ID` | `orgId` de `.vercel/project.json` após `vercel link` na raiz |
| `VERCEL_PROJECT_ID` | `projectId` de `.vercel/project.json` após `vercel link` na raiz |

URL e anon key do Supabase **não** ficam em secrets do GitHub: são variáveis de ambiente do projeto na Vercel (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, ambiente Production), usadas pelo `build:vercel`.

Depois de configurar os secrets, crie a **variable** `DEPLOY_ENABLED=true` (Settings → Secrets and variables → Actions → Variables) para habilitar o job de deploy. Sem ela, o CI roda build/integração e ignora o deploy (mantém o pipeline verde).

## Vercel

1. `npm i -g vercel` e, na **raiz do repositório**, `vercel link` (escolha o projeto `beverage-inventory-control`).
2. Copie `orgId` e `projectId` de `.vercel/project.json` para os secrets.
3. Root Directory do projeto Vercel = `frontend` (o `vercel.json` fica lá).
4. Defina as variáveis de ambiente de Production:
   `vercel env add PUBLIC_SUPABASE_URL production` e `vercel env add PUBLIC_SUPABASE_ANON_KEY production`.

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
