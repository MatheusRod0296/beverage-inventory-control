# CI/CD - Context

Decisões do usuário para o pipeline e deploy (2026-12-11).

- **CI/CD**: GitHub Actions.
- **Frontend**: publicar na Vercel (dist estático do Angular).
- **Migrations**: deploy manual no Supabase real (`supabase link` + `supabase db push`); o CI não aplica migrations.
- **Config de produção**: `environment.production.ts` gerado no CI a partir de secrets (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`).
- **Secrets de deploy**: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.

## Fora de escopo

Preview por PR, rollback automático, staging dedicado, CI aplicando migrations, rotação de secrets.
