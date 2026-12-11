# Validation: ci-cd - PASS ✅

**Date**: 2026-12-11
**Spec**: `.specs/features/ci-cd/spec.md`
**Diff range**: `38234dd..HEAD` (HEAD = `e8ac8ae`)
**Verifier**: independent sub-agent (author ≠ verifier)
**Mode**: static evidence only — GitHub Actions and Vercel cannot execute in this environment; the feature is config/infra with no runtime tests by design (`tasks.md` Test Coverage Matrix = "none" for every layer).

---

## Task Completion

| Task | Status  | Notes |
| ---- | ------- | ----- |
| T1   | ✅ Done | `.github/workflows/ci.yml` present; jobs `build`, `integration`, `deploy`; parse OK |
| T2   | ✅ Done | `angular.json` fileReplacements + secretless template; `npm run build` passes |
| T3   | ✅ Done | `frontend/vercel.json` outputDirectory + SPA rewrite; output dir confirmed on disk |
| T4   | ✅ Done | root `package.json` supabase scripts + `docs/DEPLOYMENT.md`; scripts/docs present |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + expression | Result |
| ------------------------- | -------------------- | ------------------------ | ------ |
| CICD-01 push/PR to `main`/`master` → install deps, build, unit tests | triggers on push+PR to main/master; runs `npm ci` + build + unit | `.github/workflows/ci.yml:4-7` `push:`/`pull_request:` `branches: [main, master]`; `:24` `run: npm ci`; `:28` `run: npm run build`; `:32` `run: npm run test:ci` | ✅ PASS |
| CICD-02 integration job → start local Supabase + `npm run test:integration` | Supabase local started; integration command run | `.github/workflows/ci.yml:46-48` `supabase/setup-cli@v1`; `:51` `run: supabase start`; `:59` `run: npm run test:integration` | ✅ PASS |
| CICD-03 CI fails workflow if build or tests fail | step failure fails job (GHA default); no swallowing | `.github/workflows/ci.yml:26-32` build+test steps with no `continue-on-error`; `:63` `needs: [build, integration]` | ✅ PASS (static) |
| CICD-04 production build uses `fileReplacements` for `environment.production.ts` | `environment.ts` replaced by `environment.production.ts` in production config | `frontend/angular.json:31-35` `"fileReplacements": [{ "replace": "src/environments/environment.ts", "with": "src/environments/environment.production.ts" }]`; default config `:58` | ✅ PASS |
| CICD-05 CI generates `environment.production.ts` from `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` | both secrets injected; file written from them | `.github/workflows/ci.yml:79-84` `run: npm run write-env` + both `secrets.*`; `frontend/scripts/write-env.mjs:5-22` reads both vars, `process.exit(1)` if missing, writes target | ✅ PASS (generation runs in the `deploy` job before `vercel build`; the `build` validation job compiles the template) |
| CICD-06 repo contains only a secretless template | committed file has empty values | `frontend/src/environments/environment.production.ts:2-3` `supabaseUrl: ''`, `supabaseAnonKey: ''` | ✅ PASS |
| CICD-07 push to principal branch → deploy to Vercel using `VERCEL_TOKEN` | deploy job gated on push+main/master; uses token | `.github/workflows/ci.yml:61-64` `deploy` job + `if: github.event_name == 'push' && (github.ref == 'refs/heads/main' || ... 'master')`; `:102` `npx vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}` | ✅ PASS |
| CICD-08 Vercel root `frontend`, output `dist/frontend/browser`, SPA fallback `index.html` | output dir + rewrite to index.html; root = frontend | `frontend/vercel.json:6` `"outputDirectory": "dist/frontend/browser"`; `:7` `"rewrites": [{ "source": "/((?!.*\\.).*)", "destination": "/index.html" }]`; `docs/DEPLOYMENT.md:12,30` root `frontend`; on-disk build output `frontend/dist/frontend/browser/index.html` confirmed | ⚠️ PASS (spec-precision note below) |
| CICD-09 IF build fails THEN deploy SHALL NOT occur | deploy depends on build success | `.github/workflows/ci.yml:63` `needs: [build, integration]` | ✅ PASS |
| CICD-10 repo documents `supabase link` + `supabase db push` for real project | both commands documented | `docs/DEPLOYMENT.md:54` `npm run supabase:link -- --project-ref ...`; `:58` `npm run supabase:db:push`; `package.json:14-15` scripts `supabase:link`, `supabase:db:push` | ✅ PASS |
| CICD-11 CI SHALL NOT apply migrations on real Supabase | no `db push`/`link` in workflow | `.github/workflows/ci.yml` — grep for `db push|db:push|migration|supabase link` returns nothing; `docs/DEPLOYMENT.md:11,61` states CI does not push | ✅ PASS (evidence by absence) |
| CICD-12 docs list required secrets + where to configure | secrets table + settings location | `docs/DEPLOYMENT.md:16-24` table of 5 secrets + "GitHub → Settings → Secrets and variables → Actions" | ✅ PASS |

**Status**: ✅ All 12 ACs matched spec outcome. 1 spec-precision/verifiability note (CICD-08), 0 hard gaps.

**Spec-precision notes**
- **CICD-08 (verifiability)**: "usar `frontend` como raiz" cannot be encoded by repo files — Vercel's Root Directory is a dashboard/project setting. The repo documents it (`docs/DEPLOYMENT.md:30`) and `frontend/vercel.json` sits inside `frontend`, so relative paths implicitly assume that root. Static evidence confirms `outputDirectory` and SPA fallback exactly; the root itself is externally configured. Flagged, not blocking.
- **CICD-05 (placement)**: the env file is generated in the `deploy` job, not the `build` job. The AC's intended outcome (deployed artifact embeds real credentials) holds, since `vercel build` runs after `write-env`. The `build` job compiles the empty template — acceptable as a validation build, worth noting.

---

## Discrimination Sensor

Executed in an isolated scratch directory (`%TEMP%\opencode\ci-cd-sensor`); the real tree was never mutated. Available automated checks: `npm run build` (does not read `ci.yml`/`vercel.json`) and `npx js-yaml` parse. There are **no runtime tests** for this feature (spec-sanctioned: Test Coverage Matrix = "none").

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| M1 | `frontend/scripts/write-env.mjs:8` | Weakened guard `if (!url \|\| !anonKey)` → `if (!url && !anonKey)` | ⚠️ Survived repo checks (no test); dry-run proves detectable — original exits 1 on missing key, mutant exits 0 and writes `anonKey: 'undefined'` |
| M2 | `frontend/vercel.json:6` | Changed `outputDirectory` `dist/frontend/browser` → `dist/frontend` | ❌ Survived — valid JSON, `js-yaml` passes, build does not read it |
| M3 | `.github/workflows/ci.yml:64` | Removed the deploy `if:` guard | ❌ Survived — valid YAML parses; no check asserts workflow semantics |
| M4 | `.github/workflows/ci.yml:5,7` | Broke trigger branches `[main, master]` → `[foo]` | ❌ Survived — valid YAML parses; no check asserts trigger values |

**Sensor depth**: lightweight (config/infra, no P0 runtime paths)
**Result**: 0/4 killed by in-repo automated checks; 4/4 survived automated checks — all are **config-value mutations with no executable check**, which is the spec-sanctioned posture for this feature (no tests required). M1 is behaviorally detectable (dry-run), and M2–M4 are verifiable by static evidence (this report) but not by any automated gate. Not real gaps given the declared scope; flagged as a verifiability limitation.
**Isolation**: scratch dir removed; `git status --porcelain` on the real tree after cleanup = ` M frontend/src/styles.css`, identical to the pre-sensor baseline. Isolation confirmed.

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code | ✅ |
| Surgical changes | ✅ (only the 6 feature files + spec artifacts touched) |
| No scope creep | ✅ (preview deploys, rollback, staging explicitly out of scope and absent) |
| Matches patterns/style | ✅ (idiomatic Angular fileReplacements, standard Vercel config, GHA v4 actions) |
| Spec-anchored outcome check (asserted values match spec) | ✅ (values match spec: output dir, branches, secrets) |
| Per-layer Coverage Expectation met | ✅ (matrix declares "none" per layer; infra) |
| Every test maps to a spec requirement — no unclaimed tests | ✅ (no new tests; existing 132 unit tests unchanged) |
| No secrets committed | ✅ (only `secrets.*` references; template is empty; dev `environment.ts` holds the public local demo anon key only) |
| CI does not run `db push` | ✅ (grep confirms absence) |
| Documented guidelines followed | ✅ (none - strong defaults applied) |

---

## Edge Cases

Spec has no explicit edge-case list; spec-derived boundary cases checked:

- [x] Missing Supabase env at deploy: `write-env.mjs:8-11` exits 1 → deploy fails loudly rather than shipping empty creds.
- [x] Non-push events (PR) do not deploy: `ci.yml:64` requires `github.event_name == 'push'`.
- [x] Deploy blocked when build/integration fail: `ci.yml:63` `needs`.
- [x] Secretless template cannot leak credentials: values are empty strings.

---

## Gate Check

- **Gate command**: `npm run build` (Build gate from `tasks.md` Gate Check Commands)
- **Result**: ✅ exit 0, 0 failed, 0 skipped
- **Parse checks**: `npx --yes js-yaml .github/workflows/ci.yml` → exit 0; `npx --yes js-yaml frontend/vercel.json` → exit 0
- **Unit suite (context, not gate)**: `frontend` `test:ci` → 132 passed / 132 (19 files), exit 0
- **Test count before feature**: 132 unit
- **Test count after feature**: 132 unit (no code tests added; feature is infra)
- **Delta**: +0 tests (expected — matrix requires "none" for these layers)
- **Integration tests**: not runnable here (requires Docker + local Supabase); not asserted
- **Skipped tests**: none in the gate
- **Failures**: none

---

## Requirement Traceability Update

Per instruction, `spec.md` statuses were **not** modified by the Verifier. Recorded result only:

| Requirement | Previous Status | Verifier Result |
| ----------- | --------------- | --------------- |
| CICD-01 | Implementing | ✅ Verified |
| CICD-02 | Implementing | ✅ Verified |
| CICD-03 | Implementing | ✅ Verified |
| CICD-04 | Implementing | ✅ Verified |
| CICD-05 | Implementing | ✅ Verified |
| CICD-06 | Implementing | ✅ Verified |
| CICD-07 | Implementing | ✅ Verified |
| CICD-08 | Implementing | ✅ Verified (precision note) |
| CICD-09 | Implementing | ✅ Verified |
| CICD-10 | Implementing | ✅ Verified |
| CICD-11 | Implementing | ✅ Verified |
| CICD-12 | Implementing | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 12/12 ACs matched spec outcome | 1 spec-precision/verifiability note (CICD-08 root dir external), 0 hard gaps
**Sensor**: 0/4 killed by in-repo automated checks, 4/4 survived — all config-value mutations with no executable check (spec-sanctioned no-test infra); isolation verified
**Gate**: build PASS (exit 0); ci.yml + vercel.json parse PASS

**What works**: full CI pipeline (build+unit, integration with local Supabase, gated deploy), secretless production template with generated env, Vercel output dir + SPA fallback confirmed on disk, documented manual Supabase migration path and secrets.

**Issues found**: none blocking. The only limitation is inherent to infra-without-tests: config values (output dir, trigger branches, deploy guard) are verifiable only by static review, not by an automated check.

**Next steps**: none. Optional future hardening: add a lightweight config assertion test (e.g. a script that validates `vercel.json` outputDirectory and workflow trigger branches) to make the sensor kill M2–M4.
