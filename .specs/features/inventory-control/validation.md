# inventory-control Validation

**Date**: 2026-12-11
**Spec**: `.specs/features/inventory-control/spec.md`
**Diff range**: `c489e61..HEAD` (HEAD = `6cd3dc3`)
**Verifier**: independent sub-agent (author ≠ verifier)

---

## Task Completion

Source of status: `.specs/features/inventory-control/tasks.md` (all boxes checked). Independently spot-checked against evidence below (re-derived this round, not inherited).

| Task | Status     | Notes   |
| ---- | ---------- | ------- |
| T1   | ✅ Done    | `frontend/integration/harness.ts`, `vitest.config.mts`, `smoke.test.ts`; integration runs. |
| T2   | ✅ Done    | `supabase/migrations/20261211000000_schema.sql`; view + partial unique indexes + checks. |
| T3   | ✅ Done    | `20261211000100_rls.sql`; RLS/grants tested in `rls.test.ts`. |
| T4   | ✅ Done    | `20261211000200_guards.sql`; CT001/CT002/CT003 tested in `guards.test.ts`. |
| T5   | ✅ Done    | `20261211000300_inventory_rpcs.sql`; FIFO/insufficient/concurrency tested. |
| T6   | ✅ Done    | `domain/models.ts` + `models.spec.ts`. |
| T7   | ✅ Done    | `domain/errors.ts` + `errors.spec.ts`. |
| T8   | ✅ Done    | `core/supabase.ts` + `supabase.spec.ts`. |
| T9   | ✅ Done    | `core/auth.service.ts` + `auth.service.spec.ts`. |
| T10  | ✅ Done    | `core/guards.ts` + `guards.spec.ts`. |
| T11  | ✅ Done    | `data/categories.service.ts` + spec. |
| T12  | ✅ Done    | `data/products.service.ts` + spec. |
| T13  | ✅ Done    | `data/inventory.service.ts` + spec. |
| T14  | ✅ Done    | `features/login/*` + spec. |
| T15  | ✅ Done    | `features/shell/*` + spec; nav hrefs aligned to `/products`,`/categories`,`/inventory` (Fix 2 of prior round). |
| T16  | ✅ Done    | `features/categories/*` + spec. |
| T17  | ✅ Done    | `features/products/*` + spec. |
| T18  | ✅ Done    | `features/inventory/*` + spec; INV-08 disable + double-submit test present. |
| T19  | ✅ Done    | `app.routes.ts` + spec; wildcard redirect; root `app.html` = `<router-outlet />`. |
| T20  | ✅ Done    | `app.config.ts`; Supabase + SW registered, SW assertion present. |
| T21  | ✅ Done    | Manifest/icons/ngsw present; unit assertions added in `pwa.spec.ts`; build emits `ngsw-worker.js`. |

---

## Prior-Round Gap Closure (independently re-checked)

| Prior gap | Commit | Re-derived evidence | Closed? |
| --------- | ------ | ------------------- | ------- |
| INV-08 no assertion | `8942d92` | `inventory.page.spec.ts:134-161` — pending promise held, `expect(buttons.every(b => b.disabled)).toBe(true)`, then `expect(increase).toHaveBeenCalledTimes(1)` after double `submit`. | ✅ Yes |
| Shell nav links vs routes | `101e57e` | `shell.page.html:6-8` now `/products`,`/categories`,`/inventory`; `shell.page.spec.ts:37` — `expect(links).toEqual(['/products','/categories','/inventory'])`. | ✅ Yes |
| PROD-06 no DB test | `3e6421f` | `schema.test.ts:90-106` — duplicate product name (case/space variant) in same category → `expect(duplicate.error?.code).toBe('23505')`. | ✅ Yes |
| PWA-01/02/03 no assertions | `6cd3dc3` | `pwa.spec.ts` — manifest name/short_name/theme/icons (17-22), ngsw prefetch of shell (25-32), SW config (34-39). | ✅ Yes (PWA-03 runtime remains spec-precision) |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| AUTH-01 valid credentials | Supabase Auth session with JWT | `core/auth.service.spec.ts:69-70` - `expect(auth.signInWithPassword).toHaveBeenCalledWith({email:'a@b.com',password:'segredo'})` + `expect(service.session()).toBe(fakeSession)` | ✅ PASS |
| AUTH-02 invalid credentials | error shown, stay on login | `features/login/login.page.spec.ts:53-54` - `expect(alert.textContent).toContain('E-mail ou senha inválidos.')` + `expect(navigateByUrl).not.toHaveBeenCalled()` | ✅ PASS |
| AUTH-03 no session on protected | redirect `/login` | `core/guards.spec.ts:59-60` - `expect(createUrlTree).toHaveBeenCalledWith(['/login'])` + `expect(result).toEqual({url:'/login'})` | ✅ PASS |
| AUTH-04 session on `/login` | redirect home (`/`) | `core/guards.spec.ts:86-87` - `expect(createUrlTree).toHaveBeenCalledWith(['/'])` + `expect(result).toEqual({url:'/'})` | ✅ PASS |
| AUTH-05 init restores before routing | session restored before routing decision | `core/auth.service.spec.ts:48-52` - `expect(service.session()).toBe(fakeSession)` + `expect(service.initialized()).toBe(true)`; `guards.spec.ts:63-77` awaits `waitForInit` before evaluating | ✅ PASS |
| AUTH-06 token expiry → auto refresh | auto-renew via refresh token | `core/supabase.spec.ts:26` - `expect(factory).toHaveBeenCalledWith(url, key, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}})` | ✅ PASS (config-level; renewal delegated to supabase-js — weak note) |
| AUTH-07 click Sair | signOut + `/login` | `features/shell/shell.page.spec.ts:49-50` - `expect(signOut).toHaveBeenCalledTimes(1)` + `expect(navigate).toHaveBeenCalledWith('/login')` | ✅ PASS |
| AUTH-08 refresh fails | clear session + `/login` | `core/auth.service.spec.ts:112-120` - `expect(service.session()).toBeNull()` + `expect(service.initialized()).toBe(true)`; `guards.spec.ts:59-60` redirects | ✅ PASS (composed; no single end-to-end refresh-fail test — weak note) |
| AUTH-09 login in flight | button disabled (no double submit) | `features/login/login.page.spec.ts:82` - `expect(button.disabled).toBe(true)`; impl guard `login.page.ts:27` `if (this.loading()) return` | ✅ PASS |
| AUTH-10 all routes protected except `/login` | children behind authGuard; `/login` guest | `app.routes.spec.ts:10-11` - `expect(login?.canActivate).toContain(guestGuard)` + `expect(shell?.canActivate).toContain(authGuard)`; wildcard→`''` `app.routes.spec.ts:25-28` | ✅ PASS |
| CAT-01 list active by name | `deleted_at is null`, ordered name | `data/categories.service.spec.ts:56-57` - `expect(builder.is).toHaveBeenCalledWith('deleted_at', null)` + `expect(builder.order).toHaveBeenCalledWith('name',{ascending:true})` | ✅ PASS |
| CAT-02 create valid | persist name + optional desc, `deleted_at` null | `data/categories.service.spec.ts:72` - `expect(builder.insert).toHaveBeenCalledWith({name:'Bebidas', description:'geladas'})`; insert policy `rls.sql:21-23` requires `deleted_at is null` | ✅ PASS |
| CAT-03 empty/space name | reject, no persist | `data/categories.service.spec.ts:86-89` - `rejects.toThrow('Informe um nome de 1 a 120 caracteres.')` + `expect(builder.insert).not.toHaveBeenCalled()`; `categories.page.spec.ts:92-95` | ✅ PASS |
| CAT-04 duplicate active name | reject with message | `data/categories.service.spec.ts:104-106` maps `23505` → `'Já existe um registro com esse nome.'`; DB `schema.test.ts:87` - `expect(duplicate.error?.code).toBe('23505')` | ✅ PASS |
| CAT-05 edit active | update name/description | `data/categories.service.spec.ts:116-117` - `expect(builder.update).toHaveBeenCalledWith({name:'Sucos',description:null})` + `expect(builder.eq).toHaveBeenCalledWith('id','cat-1')` | ✅ PASS |
| CAT-06 delete w/o active products | set `deleted_at` now | `data/categories.service.spec.ts:126-128` - `update` receives `deleted_at: expect.any(String)`; `guards.test.ts:71-72` - `expect(ok.error).toBeNull()` + `expect(ok.data?.deleted_at).toBeTruthy()` | ✅ PASS |
| CAT-07 category with active products | reject with message, keep | `guards.test.ts:53,56` - `expect(blocked.error?.code).toBe('CT001')` + `expect(persisted.data?.deleted_at).toBeNull()`; `categories.service.spec.ts:125` message; `categories.page.spec.ts:109-112` | ✅ PASS |
| CAT-08 excluded category hidden/unselectable | not in list, not in product form | `categories.service.spec.ts:56` filters `deleted_at null`; product select consumes filtered list `products.page.spec.ts:161-163`, option list from `listCategories`; DB guard `guards.test.ts:85` CT003 on insert | ✅ PASS (indirect: filtered list + DB guard) |
| CAT-09 name/desc over 120/500 | reject with validation | `models.spec.ts:44-45,57-58` - `isNameValid(121 chars)===false`, `isDescriptionValid(501)===false`; `categories.service.spec.ts:95-97`; DB `schema.test.ts:126,133` `23514` | ✅ PASS |
| PROD-01 list active w/ category + total | `deleted_at null`, category_name, quantity_total | `data/products.service.spec.ts:56-58` - `expect(from).toHaveBeenCalledWith('product_stock')` + `expect(builder.order).toHaveBeenCalledWith('name',{ascending:true})`; view filters `schema.test.ts:58-60` | ✅ PASS |
| PROD-02 quantity_total = active count | count active rows only | `schema.test.ts:50` - `expect(stock.data?.quantity_total).toBe(2)` (2 active + 1 inactive); `rls.test.ts:61` initial `0` | ✅ PASS |
| PROD-03 create valid | persist w/ `deleted_at` null | `data/products.service.spec.ts:76-80` - `expect(builder.insert).toHaveBeenCalledWith({category_id:'cat-1',name:'Água 500ml',description:'gelada'})`; insert policy `rls.sql:34-36` | ✅ PASS |
| PROD-04 empty name / missing or excluded cat | reject with message | `data/products.service.spec.ts:86-97` (`'Selecione uma categoria.'`, `'Informe um nome de 1 a 120 caracteres.'`), `:108-113` CT003; `guards.test.ts:85`; `products.page.spec.ts:86-88` | ✅ PASS |
| PROD-05 edit active | update name/desc/category | `data/products.service.spec.ts:123-128` - `expect(builder.update).toHaveBeenCalledWith({category_id:'cat-1',name:'Água',description:null})` + `expect(builder.eq).toHaveBeenCalledWith('id','prod-1')` | ✅ PASS |
| PROD-06 duplicate name same category | reject with message | `schema.test.ts:90-106` - `expect(duplicate.error?.code).toBe('23505')` for same-category duplicate; index `schema.sql:28-30`; mapping `products.service.spec.ts:104-105` | ✅ PASS |
| PROD-07 delete product | set `deleted_at`, hide | `data/products.service.spec.ts:137-140` - `expect(builder.update).toHaveBeenCalledWith(expect.objectContaining({deleted_at: expect.any(String)}))`; view hides `schema.test.ts:58-60` empty array | ✅ PASS |
| PROD-08 deleted product unusable | reject movement | `integration/inventory.test.ts:133-137` - `expect(increase.error?.code).toBe('QT002')` + `expect(decrease.error?.code).toBe('QT002')` | ✅ PASS |
| INV-01 entry N positive int | N active rows, `entry_date now()`, one tx | `integration/inventory.test.ts:66-73` - `expect(increase.data).toBe(5)`, `expect(items).toHaveLength(5)`, `expect(items.every(i => i.active && i.exit_date === null)).toBe(true)`; RPC `inventory_rpcs.sql:32-34` inserts `now()`,`true` | ✅ PASS |
| INV-02 entry increases total | total +N immediately | `integration/inventory.test.ts:70,77` - `expect(await stockOf(productId)).toBe(5)` then `toBe(7)` after `+2` | ✅ PASS |
| INV-03 exit ≤ stock | deactivate N oldest, `exit_date now()` | `integration/inventory.test.ts:90-103` - earliest `active false` + `exit_date` truthy, tied rows sorted by id, one active remains, `stock 1` | ✅ PASS |
| INV-04 exit > stock | reject whole, no row change, show available | `integration/inventory.test.ts:109-115` - `expect(blocked.error?.code).toBe('QT003')` + `expect(blocked.error?.details).toContain('3')` + stock unchanged + all items active; `errors.spec.ts:25-27` message `'Estoque insuficiente. Disponível: 3.'` | ✅ PASS |
| INV-05 quantity not positive int | reject with validation | `integration/inventory.test.ts:118-127` - `0`/`-1` → `expect(...error?.code).toBe('QT001')`; `models.spec.ts:27-34` rejects 0/neg/decimal/'2'/NaN/Infinity; UI `inventory.page.spec.ts:128-131` | ✅ PASS |
| INV-06 product/category deleted | reject movement | `integration/inventory.test.ts:129-137` - deleted product → `QT002` on both RPCs; category branch `inventory_rpcs.sql:69-71` (unreachable when product active due to CT001) | ✅ PASS (category branch not directly exercised — weak note) |
| INV-07 concurrent decreases | serialized, never negative | `integration/inventory.test.ts:145-159` - `expect(succeeded).toHaveLength(1)`, `expect(failed[0].error?.code).toBe('QT003')`, `expect(await stockOf(productId)).toBe(1)` | ✅ PASS |
| INV-08 movement in flight | submit button disabled (no double click) | `features/inventory/inventory.page.spec.ts:134-161` - `expect(buttons.every(b => b.disabled)).toBe(true)` while pending, then `expect(increase).toHaveBeenCalledTimes(1)` after double `submit`; impl `inventory.page.ts:89-91`, html `[disabled]="busy()"` | ✅ PASS |
| INV-09 movement done | displayed total updated | `features/inventory/inventory.page.spec.ts:84-86,99-101` - `expect(status.textContent).toContain('Estoque atual: 8.')` / `'3.'`; service returns current total `inventory.service.spec.ts:40,50` | ✅ PASS |
| INV-10 FIFO order | `entry_date` asc, `id` tie | `integration/inventory.test.ts:94-102` - `expect(byId.get(earliest)?.active).toBe(false)`, tied `tied[0..1]` inactive, `tied[2]` active | ✅ PASS |
| PWA-01 manifest installable | name/icons/theme | `pwa.spec.ts:17-22` - `expect(manifest.name).toBe('Controle de Estoque')`, `expect(manifest.short_name).toBe('Estoque')`, `expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i)`, `expect(sizes).toContain('192x192')` & `'512x512'`; `manifest.webmanifest:2,7,41,53` | ✅ PASS |
| PWA-02 SW registered serves shell | SW serves app shell | `pwa.spec.ts:29-31` - `expect(config.index).toBe('/index.html')`, `expect(appGroup.installMode).toBe('prefetch')`, `expect(appGroup.resources.files).toContain('/index.html')`; `pwa.spec.ts:37-38` asserts `provideServiceWorker('ngsw-worker.js'` + `enabled: !isDevMode()` | ✅ PASS |
| PWA-03 offline shows cached app | app shell served offline | `pwa.spec.ts:25-32` asserts prefetch caching config only; offline serving not executed at runtime | ⚠️ Spec-precision gap (runtime-only; non-blocking) |
| NFR-01 RLS, authenticated only | policies to authenticated | `integration/rls.test.ts:47-52` anon denied read+write, `:54-83` authenticated CRUD + physical delete denied, `:85-98` direct inventory write denied; `rls.sql:1-3,17-45` | ✅ PASS |
| NFR-02 only anon key client side | no service role in client | `environments/environment.ts:3-4` anon JWT decoded `role:'anon'`; grep of `frontend/src` for `service_role\|SERVICE_ROLE\|serviceRole` = 0 hits (service role only in node-only `integration/harness.ts`) | ✅ PASS |
| NFR-03 timestamptz UTC | all instants `timestamptz` | `schema.sql:7,8,22,23,37,39` (`timestamptz`) | ✅ PASS |
| NFR-04 entry/exit via server RPC | RPC validates + applies tx | `inventory_rpcs.sql:1-107`; client uses `rpc` `data/inventory.service.spec.ts:41,51` | ✅ PASS |
| NFR-05 read URL/anon key from env config | from build environment | `core/supabase.ts:19-32` uses `environment.*`; `core/supabase.spec.ts:34` - `expect(factory).toHaveBeenCalledWith(environment.supabaseUrl, environment.supabaseAnonKey, options)` + `:38` URL `http://127.0.0.1:54321` | ✅ PASS |
| NFR-06 unit mocked + integration RPC/RLS | both suites | Unit service specs mock `SUPABASE_CLIENT`; `integration/*.test.ts` (smoke/schema/rls/guards/inventory) run against local Supabase | ✅ PASS |

**Status**: ✅ All 46 ACs matched spec outcome; 1 spec-precision gap flagged (PWA-03, runtime-only, non-blocking). Weak-evidence notes: AUTH-06 (config-level), AUTH-08 (composed), INV-06 (category branch unreachable).

---

## Discrimination Sensor

Method: temporary detached git worktree at `C:\Users\matheus\AppData\Local\Temp\opencode\inv-sensor2` with a directory junction to the real `frontend\node_modules`; SQL mutants applied via `supabase db reset` from the worktree; TS mutant via `ng test`. Scratch discarded; real DB re-migrated from the real tree afterward. No `git stash` used.

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| 1 | `src/app/features/inventory/inventory.page.ts:89` (scratch) | Removed required side-effect guard: `if (this.busy())` → `if (false)` (allows double submit) | ✅ Killed — `inventory.page.spec.ts:159` failed: expected `increase` called 1 time, got 2 (1 failed / 94) |
| 2 | `supabase/migrations/20261211000300_inventory_rpcs.sql:90` (scratch) | FIFO order flipped `entry_date asc` → `entry_date desc` | ✅ Killed — `integration/inventory.test.ts:97` failed: `byId.get(earliest)?.active` expected `false`, got `true` (1 failed / 7) |
| 3 | `supabase/migrations/20261211000300_inventory_rpcs.sql:11` (scratch) | Off-by-one on quantity guard: `p_quantity <= 0` → `p_quantity < 0` (accepts `0`) | ✅ Killed — `integration/inventory.test.ts:120` failed: `error?.code` expected `'QT001'`, received `undefined` (1 failed / 7) |

**Sensor depth**: lightweight (3 targeted behavior-level mutations across two highest-risk layers: client double-submit state and server-side FIFO/validation).
**Isolation**: `git status --porcelain` baseline (`?? .specs/features/inventory-control/validation.md`) matched exactly after cleanup; worktree removed; junction removed without touching real `node_modules`; real DB re-migrated from the real tree (`db reset ... on branch master`) and full integration suite re-run green afterward.
**Result**: 3/3 killed — no survivors.

---

## Interactive UAT Results

Not performed in this pass (automated coverage deemed sufficient for backend/CRUD + PWA asset/static config). Recommended manual check: PWA-03 offline shell in a real browser (install, go offline, reload).

---

## Code Quality

| Principle        | Status |
| ---------------- | ------ |
| Minimum code     | ✅ |
| Surgical changes | ✅ (fix commits scoped to shell links, INV-08 test, DB test, PWA assertions) |
| No scope creep   | ✅ |
| Matches patterns | ✅ |
| Would senior engineer approve? | ✅ |
| Spec-anchored outcome check (asserted values match spec) | ✅ |
| Per-layer Coverage Expectation met (domain 1:1 ACs; routes happy+edge+error) | ✅ (routes: guards + child paths + wildcard + shell nav hrefs covered; no full e2e navigation test, but targets now asserted) |
| Every test maps to a spec requirement - no unclaimed tests | ✅ |
| Documented guidelines followed: none (greenfield) - strong defaults applied | ✅ |

---

## Edge Cases

- [x] Delete category that just received a product → rejected `CT001`, row intact — `integration/guards.test.ts:42-57`.
- [x] Two concurrent decreases exceeding stock → one fails `QT003`, stock stays non-negative — `integration/inventory.test.ts:145-159`.
- [x] Quantity `0`, negative, decimal or text → rejected — `integration/inventory.test.ts:118-127` (0/-1) + `models.spec.ts:27-34` (decimal/text/NaN).
- [x] Session expires during operation → session cleared; guard redirects to `/login` — `auth.service.spec.ts:112-120` + `guards.spec.ts:55-61` (composed).
- [~] Supabase unavailable → connection error without freezing UI — `domain/errors.ts:55-61` maps `Failed to fetch`/`network*` (`errors.spec.ts:34-36`); pages catch (`inventory.page.ts:64-66`). Unit mapping only; no runtime offline test.
- [x] Stock reaches zero → shows `0` and allows new entry — `rls.test.ts:61` (`quantity_total: 0`); `inventory.test.ts:65-78` entry from zero succeeds.

---

## Gate Check

- **Gate command**: `npm run build && npm test && npm run test:integration` (Build gate from tasks.md)
- **Result**: 117 passed, 0 failed, 0 skipped
  - `npm run build`: ✅ succeeded (`Application bundle generation complete`; initial total 483.89 kB; emitted `ngsw-worker.js` + `ngsw.json`)
  - `npm test`: 17 files, **94 passed**, 0 failed, 0 skipped
  - `npm run test:integration`: 5 files, **23 passed**, 0 failed, 0 skipped
- **Test count before feature**: 2 unit (`frontend/src/app/app.spec.ts` @ `c489e61`), 0 integration
- **Test count after feature**: 94 unit + 23 integration
- **Delta**: +92 unit, +23 integration
- **Skipped tests**: none
- **Failures**: none

---

## Fix Plans (if issues found)

None required for PASS. Optional hardening (non-blocking):
- Add a single end-to-end refresh-failure test covering AUTH-08 (currently composed).
- Invoke `decrease_stock` against a category deleted while the product row still exists to exercise the INV-06 category branch (may be unreachable given CT001).
- Manual/browser UAT for PWA-03 offline shell.

---

## Requirement Traceability Update

Recommendation only — `.specs/features/inventory-control/spec.md` was intentionally NOT modified (per orchestrator instruction).

| Requirement | Previous Status | Recommended New Status |
| ----------- | --------------- | ---------------------- |
| AUTH-01..AUTH-10 | Implementing | ✅ Verified (AUTH-06/AUTH-08: config/composed evidence) |
| CAT-01..CAT-09 | Implementing | ✅ Verified |
| PROD-01..PROD-08 | Implementing | ✅ Verified |
| INV-01..INV-10 | Implementing | ✅ Verified |
| PWA-01, PWA-02 | Implementing | ✅ Verified |
| PWA-03 | Implementing | ⚠️ Spec-precision gap (runtime-only, non-blocking) |
| NFR-01..NFR-06 | Implementing | ✅ Verified |

**Coverage:** 46 total; 45 matched spec outcome; 1 spec-precision gap (PWA-03, runtime-only, non-blocking).

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 45/46 ACs matched spec outcome | 1 spec-precision gap (PWA-03, runtime-only, non-blocking) | weak notes (AUTH-06, AUTH-08, INV-06)
**Sensor**: 3/3 mutations killed
**Gate**: 117 passed (94 unit + 23 integration), 0 failed, 0 skipped; build ✅

**What works**: Auth (login/guards/session restore/auto-refresh config/logout), categories & products CRUD with soft-delete + RLS + least-privilege grants, atomic stock RPCs with FIFO + insufficient-stock rejection + concurrency serialization + validated quantity, error mapping to pt-BR, PWA manifest/icons/service-worker config with unit assertions, and full RLS/least-privilege grants. All four prior-round gaps (INV-08, shell nav, PROD-06 DB, PWA assets) are closed. Gate and discrimination sensor both pass; isolation verified.

**Issues found**: None blocking. PWA-03 offline serving remains runtime-only (spec-precision, non-blocking).

**Next steps**: Mark requirements verified (except PWA-03 which remains runtime-verified-only); optionally run browser UAT for offline behavior.

**Result**: PASS
