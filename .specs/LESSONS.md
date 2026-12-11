# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Mark runtime-only acceptance criteria (offline/PWA behavior) as manually verified so automated coverage is not assumed.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `pwa` · harmful: 0
- features: inventory-control
- evidence: PWA-03 (validation.md) (pwa)
- last seen: 2026-12-11T19:10:38Z

### L-002 - Assert the inclusive lower boundary of a time window, not only values safely inside and outside it.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `data` · harmful: 0
- features: dashboard
- evidence: frontend/integration/dashboard.test.ts:87 (DASH-21, mutant M1) (data)
- last seen: 2026-12-11T19:49:17Z

### L-003 - Test combined filters together so an AND-composition regression is caught, not each filter in isolation.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `data` · harmful: 0
- features: dashboard
- evidence: DASH-11 (data)
- last seen: 2026-12-11T19:49:18Z

### L-004 - Assert that clearing a filter removes it and resets to page 1, not only that setting a filter does.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `dashboard` · harmful: 0
- features: dashboard
- evidence: DASH-12 (dashboard)
- last seen: 2026-12-11T19:49:18Z

### L-005 - Mark visual/layout acceptance criteria with no automated assertion as spec-precision gaps so coverage is not silently assumed.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: ui-redesign
- evidence: validation.md UI-08/UI-11/UI-14 + focus-visible (spec.md:119) (ui)
- last seen: 2026-12-11T20:34:43Z

### L-006 - For icon-only controls, assert the computed accessible name or standardize on aria-label instead of treating a visually-hidden text node as equivalent.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `a11y` · harmful: 0
- features: ui-redesign
- evidence: products.page.html:100 categories.page.html:81 (UI-22) (a11y)
- last seen: 2026-12-11T20:34:43Z

### L-007 - Infra config values (Vercel outputDirectory, workflow trigger branches, deploy if-guard) have no automated check; verify them by static review or add a lightweight config-assertion test.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `ci-cd/config` · harmful: 0
- features: ci-cd
- evidence: M2 frontend/vercel.json:6 (ci-cd/config)
- last seen: 2026-12-11T22:16:52Z

### L-008 - A spec outcome that lives in an external dashboard setting (e.g. Vercel Root Directory) cannot be enforced by repo files; document it and mark it a verifiability gap, not a code gap.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `ci-cd/spec` · harmful: 0
- features: ci-cd
- evidence: CICD-08 spec.md:79 (ci-cd/spec)
- last seen: 2026-12-11T22:16:52Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
