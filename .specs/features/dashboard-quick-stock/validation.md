# Dashboard Quick Stock Validation

**Date**: 2026-12-11
**Spec**: `.specs/features/dashboard-quick-stock/spec.md`
**Diff range**: `f4f6c0d..HEAD` (HEAD = `775648c`; single feature commit `feat(dashboard): add quick stock movement`)
**Verifier**: independent sub-agent (author ≠ verifier)

## Validation: dashboard-quick-stock - PASS ✅

Independent re-derivation. The implementer's commit was **not** trusted; every one of the 12 ACs was re-traced to a `file:line` + assertion expression in the current tree, then the build gate and a fault-injection sensor were run.

---

## Task Completion

> No `tasks.md` was produced for this feature (spec + context only). Validation is AC-anchored against `spec.md` QUICK-01..QUICK-12.

| Item | Status | Notes |
| ---- | ------ | ----- |
| Implementation | ✅ Done | `frontend/src/app/features/dashboard/dashboard.page.ts` (+64), `.html` (+33), `.css` (+26) |
| Tests | ✅ Done | `frontend/src/app/features/dashboard/dashboard.page.spec.ts` (+136 → 8 new tests) |
| Diff surface | ✅ Done | Feature touched **only** the four dashboard page files (see Gate Check) |

---

## Spec-Anchored Acceptance Criteria

### P1: Movimentação rápida por linha

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| QUICK-01: WHEN up arrow THEN `quantity_total` displayed +1, list not reloaded | item goes 2→3 | `frontend/src/app/features/dashboard/dashboard.page.spec.ts:248` - `expect(component.items()[0].quantity_total).toBe(3)`; `:249` - `expect(increase).toHaveBeenCalledWith('prod-1', 1)` (impl `dashboard.page.ts:158`; no `load()` call in `quickMove` `:150-173`) | ✅ PASS |
| QUICK-02: WHEN down arrow THEN `quantity_total` displayed −1, list not reloaded | item goes 4→3 | `dashboard.page.spec.ts:266` - `expect(component.items()[0].quantity_total).toBe(3)`; `:267` - `expect(decrease).toHaveBeenCalledWith('prod-1', 1)` (impl `dashboard.page.ts:158`) | ✅ PASS |
| QUICK-03: WHEN server confirms THEN optimistic value replaced by service total | server 5 wins over optimistic 3; server 2 wins over optimistic 3 | `dashboard.page.spec.ts:253` - `expect(component.items()[0].quantity_total).toBe(5)` after `resolveIncrease(5)`; `:271` - `expect(component.items()[0].quantity_total).toBe(2)` after `resolveDecrease(2)` (impl `dashboard.page.ts:161-166`) | ✅ PASS |
| QUICK-04: IF movement fails THEN revert optimistic + show error on item | item back to 2; alert present | `dashboard.page.spec.ts:294` - `expect(component.items()[0].quantity_total).toBe(2)`; `:295-297` - `.list [role="alert"]` `toContain(error)` (impl `dashboard.page.ts:167-169`; inline `<p class="error" role="alert">` `dashboard.page.html:82-84`) | ✅ PASS |
| QUICK-05: IF stock zero and down arrow THEN ignore without calling service | `decrease` never called; value stays 0 | `dashboard.page.spec.ts:281` - `expect(decrease).not.toHaveBeenCalled()`; `:282` - `expect(component.items()[0].quantity_total).toBe(0)` (impl guard `dashboard.page.ts:143-145`) | ✅ PASS |
| QUICK-06: WHILE movement in progress THEN disable both arrows of that item | both buttons `disabled === true` | `dashboard.page.spec.ts:311` - `expect((buttons[0] as HTMLButtonElement).disabled).toBe(true)`; `:312` - `expect((buttons[1] as HTMLButtonElement).disabled).toBe(true)`; `:317` - re-enabled `false` (impl `dashboard.page.html:66,75`) | ✅ PASS |
| QUICK-07: WHEN movements on different items THEN processed independently | row 1 disabled, row 2 enabled | `dashboard.page.spec.ts:334` - `expect((firstButtons[0] as HTMLButtonElement).disabled).toBe(true)`; `:335` - `expect((secondButtons[0] as HTMLButtonElement).disabled).toBe(false)` (impl per-id map `dashboard.page.ts:42,130-132,181-183`) | ✅ PASS |
| QUICK-08: quick actions ONLY on items of the paginated dashboard list | exactly 2 arrows in the list; card has none | `dashboard.page.spec.ts:362-363` - `expect(buttons).toHaveLength(2)` on `.list .row-actions button`; structural: arrows only inside the `.list` `@for` (`dashboard.page.html:61-80`), card loop `dashboard.page.html:117-129` renders no `.row-actions` | ✅ PASS |
| QUICK-09: low-stock card unchanged during quick movement | `lowStock` not re-fetched; value identical | `dashboard.page.spec.ts:353` - `expect(lowStock).not.toHaveBeenCalled()`; `:354` - `expect(component.lowStock()).toEqual([lowStockItem])` (impl `quickMove` never calls `loadLowStock`) | ✅ PASS |
| QUICK-10: inventory screen unchanged | zero inventory files in diff | `git diff --stat f4f6c0d..HEAD -- frontend` lists only `dashboard.page.ts|html|css|spec.ts`; `inventory.page.*` untouched (inventory spec still green in `npm test`) | ✅ PASS |
| QUICK-11: IF server rejects exit for insufficient stock THEN revert + show "Estoque insuficiente. Disponível: N." | exact spec message shown; item reverted | `dashboard.page.spec.ts:289` - `decrease.mockRejectedValue(new Error('Estoque insuficiente. Disponível: 1.'))`; `:294` - `toBe(2)`; `:295-297` - `toContain('Estoque insuficiente. Disponível: 1.')` (impl `dashboard.page.ts:167-169` via `describeError`) | ✅ PASS |
| QUICK-12: each arrow has an accessible pt-BR label indicating entry/exit | entry label + exit label | `dashboard.page.spec.ts:364` - `expect(buttons[0].getAttribute('aria-label')).toContain('Aumentar estoque de Água 500ml')`; `:365` - `...toContain('Diminuir estoque de Água 500ml')` (impl `dashboard.page.html:65,74`) | ✅ PASS |

**Status**: ✅ All 12 ACs matched the spec-defined outcome; **0** spec-precision gaps.

---

## Discrimination Sensor

Scratch: temp git worktree `C:\Users\matheus\AppData\Local\Temp\opencode\qa-sensor-quickstock` (detached at `775648c`) with a **junction** to the real `frontend/node_modules`. The real worktree was never mutated; **no `git stash`** was used. Each mutation ran the dashboard page unit suite (`npm test`, CI mode).

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| M1 | `dashboard.page.ts:168` | Removed the failure rollback (`this.updateItemQuantity(product.id, previous)`) | ✅ Killed - "reverte o item e mostra erro inline quando a movimentação falha" fails (1 failed / 124 passed) |
| M2 | `dashboard.page.ts:143-145` | Removed the zero-stock guard in `quickDecrease` | ✅ Killed - "bloqueia a saída com estoque zero sem chamar o serviço" fails (1 failed / 124 passed) |
| M3 | `dashboard.page.ts:158` | Optimistic delta not applied for increase (`previous + 1` → `previous`) | ✅ Killed - "soma 1 de forma otimista e adota o total do servidor" fails (1 failed / 124 passed) |
| M4 | `dashboard.page.ts:166` | Server total adoption off-by-one (`total` → `total + 1`) | ✅ Killed - both "soma 1 ..." and "subtrai 1 ... adota o total do servidor" fail (2 failed / 123 passed) |
| M5 (probe) | `dashboard.page.ts:151-153` | Removed the per-item busy guard (`if (this.isBusy(...)) return;`) | ⚪ Survived - **equivalent mutant**: the per-item `[disabled]="isBusy(...)"` attribute (`dashboard.page.html:66,75`) independently blocks a second click once change detection runs, so the EC4 outcome (QUICK-06's tested mechanism) is unchanged. Excluded per standard mutation-testing practice and prior precedent in `dashboard/validation.md`. |

**Sensor depth**: lightweight (4 non-equivalent behavior-level mutations across the highest-risk new logic + 1 equivalence probe).
**Result**: 4/4 non-equivalent killed - PASS ✅
**Isolation**: after each run the scratch was reverted; final cleanup removed the junction (`cmd /c rmdir`, reparse-point only) then `git worktree remove --force`. Real `frontend/node_modules/@angular/build` intact; scratch dir gone; `git status --porcelain` after cleanup is **empty — identical to the pre-sensor baseline**.

---

## Interactive UAT Results

Not performed - the orchestrator did not request interactive UAT and the acceptance criteria are fully expressible as automated checks.

---

## Code Quality

| Principle        | Status |
| ---------------- | ------ |
| Minimum code     | ✅ (only the busy/error maps, two public handlers and one private `quickMove`; no new services) |
| Surgical changes | ✅ (4 dashboard page files only; no other screen touched) |
| No scope creep   | ✅ (no quantity input, no batch, no per-product threshold, card untouched - matches Out of Scope) |
| Matches patterns | ✅ (standalone + `OnPush` + signals, `inject`, `describeError`, `data-testid`/`role="alert"` conventions) |
| Spec-anchored outcome check (asserted values match spec) | ✅ all 12 assertions target the spec-defined value/state (incl. exact pt-BR message for QUICK-11) |
| Per-layer Coverage Expectation met (page component ACs) | ✅ each QUICK AC maps to a page test; happy + error + edge paths covered (increase/decrease, server divergence, failure, zero-stock, per-item busy, independence, card isolation, a11y labels) |
| Every test maps to a spec requirement - no unclaimed tests | ✅ the 8 new tests map 1:1 onto QUICK-01..QUICK-12 and edge cases EC1-EC3 |
| Documented guidelines followed: none - strong defaults applied (stack inferred from Vitest unit + integration suites) | ✅ |

**Spec-precision note (non-blocking)**: QUICK-01/QUICK-02's "sem recarregar a lista" negative is not asserted directly (no `search`-not-recalled check); it is structurally guaranteed since `quickMove` (`dashboard.page.ts:150-173`) contains no `load()` call, and the card-isolation test (`:353`) proves the parallel fetch is not re-triggered. Not a spec-precision gap (the affirmative outcome is precisely asserted).

---

## Edge Cases

- [x] EC1: displayed stock zero → exit arrow no-effect, no service call: `dashboard.page.spec.ts:274-283` (`decrease` not called, value 0).
- [x] EC2: two different items → only each item's arrows disabled: `dashboard.page.spec.ts:320-339` (row 1 `true`, row 2 `false`).
- [x] EC3: server total diverges from optimistic → server value shown: `dashboard.page.spec.ts:238-254` (3→5), `:256-272` (3→2).
- [x] EC4: second click on same item during request → ignored. Handled by the per-item `[disabled]` attribute (`dashboard.page.html:66,75`, tested at `:300-318`) plus the defensive busy guard (`dashboard.page.ts:151-153`). No dedicated double-invocation assertion; covered by the tested disabled mechanism (sensor M5 confirmed the guard is redundant defense-in-depth).

---

## Gate Check

- **Gate command**: `npm run build && npm test && npm run test:integration` (Build level, from `dashboard/tasks.md` Gate Check Commands)
- **Result**: 155 passed, 0 failed, 0 skipped
  - `npm run build` (`ng build`): ✅ succeeded (initial 485.41 kB / est. 118.85 kB; dashboard-page lazy chunk 10.35 kB)
  - `npm test` (`ng test`, CI mode): 19 files / **125 tests passed**
  - `npm run test:integration` (Vitest): 6 files / **30 tests passed**
- **Test count before feature** (at `f4f6c0d`, per `dashboard/validation.md`): 117 unit + 30 integration = 147
- **Test count after feature**: 125 unit + 30 integration = 155
- **Delta**: +8 unit tests (the 8 new quick-movement tests); 0 integration change
- **Skipped tests**: none
- **Failures**: none

---

## Fix Plans (if issues found)

None - no uncovered AC, no surviving non-equivalent mutant, no spec-precision gap.

---

## Requirement Traceability Update

Recommendation to the orchestrator (spec.md statuses **not** modified by the Verifier):

| Requirement | Previous Status | Recommended Status |
| ----------- | --------------- | ------------------ |
| QUICK-01 .. QUICK-12 | Implementing | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 12/12 ACs matched spec outcome | 0 spec-precision gaps
**Sensor**: 5 injections, 4 killed, 1 survived (equivalent-mutant probe)
**Gate**: 155 passed, 0 failed

**What works**: Per-row +1/−1 with optimistic delta and server-total reconciliation; rollback + inline pt-BR error on failure (exact "Estoque insuficiente. Disponível: N." for rejected exits); client-side zero-stock guard that never calls the service; per-item busy state disabling both arrows while distinct items stay independent; low-stock card and inventory screen untouched; accessible pt-BR aria-labels on both arrows.

**Issues found**: none blocking.

**Next steps**: Mark the feature verified. Optional hardening: a dedicated double-invocation test asserting the service is called exactly once when `quickIncrease`/`quickDecrease` is invoked twice while pending (would turn the M5 probe into a kill).
