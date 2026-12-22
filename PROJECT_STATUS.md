# QUEST Test Analysis — Project Status

_Last updated: 2026-12-22_

## Authoritative references

- **Production baseline:** QUEST - TestPRO v7.3.53
- **Production main commit:** `5ce7f4ac406e4ce1a403582f955804f25af17b8e`
- **Development branch:** `design/project-persistence-contract`
- **Pull request:** [#17 — Add local-first Test Analysis project repository](https://github.com/QUEST-TestPRO/quest-test-analysis-live/pull/17)
- **PR state at last verification:** Open, draft, not merged, mergeable.
- **Base Choice integration commit:** `e832d4b91617b03687b73802f32d5f0b62b259fc`
- **Documentation commits:** README `e29b6b9b9366b78cb04126f0548fad95a241e37f`; status `655e3c442c73b066312140cdfb9430921c6c2d94`; handoff `f80e2927130ac2b728c85bc2d64a7ddd6d0744a6`; changelog `4908737f1d1c7337d16d109a96ded0d954bab435`.
- **Current branch head after documentation commits:** `4908737f1d1c7337d16d109a96ded0d954bab435` (re-verify before next change).
- **Development scope:** Project persistence stream labelled v7.3.55; this is not a production release.

## Objective

Introduce project-level local persistence in Test Analysis using a central IndexedDB repository, then connect tools incrementally. Test Management remains separate.

## Completed on the development branch

- Persistence architecture contract documented at `docs/architecture/project-persistence-contract.md`.
- Central repository added at `shared/project-repository.js`.
- Project Portfolio added at `project-portfolio.html`.
- Projects link added to `analysis-suite.html`.
- Dedicated repository and portfolio tests added under `tests/storage/`.
- First tool integration started: Base Choice uses the `base-choice` namespace for factors, choices, base selections and rules, with debounced autosave and visible save status.
- Repository-level tests previously reported as passing in an earlier run; verify current workflow evidence before relying on that result.

## Metamorphic Testing evaluator correction

- Updated `tools/metamorphic-testing.html` to compare numeric arrays element by element for supported numeric relationships.
- Added shape/length checks, per-element tolerance and mismatch diagnostics.
- Added regression coverage in `tests/metamorphic/evaluator.test.cjs`.
- Updated `package.json` and the existing workflow to run storage and metamorphic tests together.
- GitHub Actions run `51081959622` passed: 18 existing tests and 7 new Metamorphic evaluator tests (25 total), against code commit `7b6a05d9b04f31254bbc6042916249c67e86ee25`.
- Startup currently loads an Average Calculator teaching preset. Its mean behaviour is example data, not an inherent default of metamorphic testing. Review whether startup should be blank or the preset should be more clearly labelled.

## Neutral Metamorphic Testing startup

- Removed the automatic Average Calculator teaching setup from first launch.
- First launch now starts with blank source and relation fields, without assuming the function computes a mean.
- Average Calculator remains available through the explicit "Average Calculator Preset" button.
- Added regression checks for neutral startup and continued preset availability.
- Latest startup-change CI result is not yet verified.

## Latest verified validation — 2026-12-22

- PR head: `48e6c5bbf73d601749d5f6c69c000eef825c9d69`; PR #17 is open/draft, not merged/deployed.
- Project Storage Tests run `51082654968` passed 27 tests: 18 storage/portfolio/Base Choice tests and 9 Metamorphic tests.
- Offline evaluation ZIP artifact from run `51082654966`: `QUEST-TestPRO-v7.3.53`, 458,927 bytes. Download URL: https://github.com/QUEST-TestPRO/quest-test-analysis-live/actions/runs/51082654966/artifacts/17556402740
- Browser run `51082654966` passed R2Q toolbar/header checks only. It does not establish browser validation of Metamorphic evaluator or Base Choice persistence.
- ZIP is a PR-merge-checkout evaluation package, not a production v7.3.53 release.

## Pending validation

- Browser-test array scaling with source output [40,80,120] and follow-up output [80,160,240]; expect PASS and useful mismatch details.\n- Browser-test neutral startup and optional Average Calculator preset.
- Browser-test Base Choice project load, edits, autosave, reload and project switching.
- Verify project A/B data isolation.
- Verify save failure and conflict behaviour.
- Check unsaved changes/navigation behaviour and toolbar save-status presentation.
- Review whether autosave can be lost during navigation and whether a flush/recovery mechanism is needed.
- Validate project portfolio create, activate, export, import and delete flows in a browser.

## Not completed / restrictions

- No merge or deployment.
- No production release of the persistence feature.
- No complete browser validation.
- Offline evaluation ZIP artifact is available from GitHub Actions run 51082654966; no local sandbox copy has been created.
- Other tools are not yet integrated.
- Test Charter LocalStorage migration is a separate future step; preserve legacy data.
- Do not introduce cloud sync, authentication, or merge with Test Management.

## Next approved action

Continue validation of the Base Choice integration. First verify the current PR head and CI results, then establish browser-level scenarios and address any defects before integrating another tool.

## Evidence discipline

Update this file only with facts verified against GitHub, test output, or actual browser results. Clearly label earlier results and pending checks. Never infer a successful test, merge, deployment, or package from a planned action.
