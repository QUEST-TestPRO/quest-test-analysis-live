# QUEST Test Analysis — Project Status

_Last updated: 2026-12-23_

## Authoritative references

- **Production baseline:** QUEST - TestPRO v7.3.53
- **Production main commit:** `5ce7f4ac406e4ce1a403582f955804f25af17b8e`
- **Development branch:** `design/project-persistence-contract`
- **Current development head:** `2861131b82524945f3120f45189341e1ad0a74dc`
- **Pull request:** [#17 — Add local-first Test Analysis project repository](https://github.com/QUEST-TestPRO/quest-test-analysis-live/pull/17)
- **PR state:** Open, draft, unmerged and not deployed.
- **Current tested build label:** `QUEST - TestPRO v7.3.56` (development/evaluation only).
- **Scope:** Local-first Project Persistence, Metamorphic Testing corrections, and suite/tool version-label alignment. Test Management remains separate.

## Objective

Introduce project-level local persistence in Test Analysis using a central IndexedDB repository, then connect tools incrementally. Do not merge Test Analysis with Test Management.

## Implemented on the development branch

- Persistence architecture contract: `docs/architecture/project-persistence-contract.md`.
- Central IndexedDB repository: `shared/project-repository.js`.
- Project Portfolio: `project-portfolio.html`, supporting project create, list/search, activate, backup/export, import as a new project, and delete confirmation.
- Projects entry point added to `analysis-suite.html`.
- Base Choice is the first integrated tool, using the active project's `base-choice` namespace with debounced autosave and visible save status.
- Metamorphic Testing numeric-array relationship evaluation and diagnostics implemented; first launch is neutral/blank, with Average Calculator retained as an explicit optional preset.
- Suite and tool version labels aligned to `QUEST - TestPRO v7.3.56`.
- R2Q toolbar action alignment corrected to the right while preserving responsive wrapping.
- Regression suites cover storage/portfolio/Base Choice, Metamorphic behaviour and version/R2Q CSS rules.

## Latest verified CI — 2026-12-22

- Commit under test: `f7a8f2cb2a22bb796d5f6c69c000eef825c9d69`.
- Project Storage Tests run `51096964472`: passed.
- R2Q browser/package run `51096707262`: passed for the previous code checkpoint; the expanded Base Choice project-persistence browser run for the current head is pending.
- Automated test totals from the browser/package run:
  - Storage/portfolio/Base Choice: 21 passed.
  - Metamorphic Testing: 9 passed.
  - Version/R2Q UI regression: 2 passed.
  - **Total: 32 passed, 0 failed.**
- Playwright R2Q checks passed for approved masthead and toolbar palette, right-aligned actions, version pill, Load Sample Story/Clear behaviour, sticky global header and compact toolbar, 390px mobile fit, and embedded R2Q header/toolbar behaviour.
- The R2Q browser checks validate R2Q UI/header behaviour only. A new Playwright project-persistence scenario now covers Base Choice project A/B isolation, autosave, reload and switching; its run is pending and must pass before browser validation is marked complete.

## Offline evaluation package

- GitHub Actions run: `51089748112`.
- Artifact ID: `17559288492`.
- Artifact label: `QUEST-TestPRO-v7.3.56`.
- GitHub artifact upload digest: `sha256:d6fd64acba59269ee6ebbe2fb904e883bbbec350f43d1d3188763c31318e6524`.
- The downloaded Actions artifact is an outer wrapper ZIP containing the app ZIP. The inner application ZIP was extracted and independently checked: 72 entries, no nested ZIP, required entry points present (`index.html`, `analysis-suite.html`, `requirements-intelligence.html`, `project-portfolio.html`), and ZIP integrity passed.
- The clean one-level package is available as `/mnt/data/QUEST-TestPRO-v7.3.56-offline.zip` (467,406 bytes). It is for offline evaluation, not a production release.

## Stage 1 status

- **PASSED** on validated source commit `b9283375d6b82661005fe0643402d80aeea8a27f`; see the final evidence section below.
- All Stage 1 browser, regression, Project Portfolio, R2Q, responsive-header, packaging and ZIP integrity checkpoints passed.
- PR #17 remains draft/open/unmerged/undeployed. No production deployment or release was performed.

## Future work outside this Stage 1 acceptance

- Named-design UI/snapshot adapters for additional Test Analysis tools beyond Base Choice and R2Q remain incremental future work; Stage 1 acceptance does not claim every tool has named-design support.
- Test Charter LocalStorage migration remains a separate, dedicated step. Preserve the legacy key and contents until migration and rollback are verified.
- Physical-device testing has not been performed; responsive checks used Chromium viewport emulation at 390px and 768px.
- The exact Metamorphic user example remains a separate follow-up check.
- No cloud sync, authentication or merge with Test Management is in scope.

## Evidence discipline

## Evidence discipline

Only record facts verified against GitHub, CI logs, package contents or actual browser results. Clearly distinguish implementation, automated tests, browser checks, pending validation, merge and deployment.


## Latest Base Choice persistence hardening

- Namespaced tool saves now accept an expected project revision and reject stale revisions with `QUEST_PROJECT_CONFLICT` instead of overwriting newer data.
- Base Choice passes its loaded/successfully saved revision to each autosave.
- Base Choice now warns before leaving while project changes remain unsaved.
- Added regression coverage for stale tool-save conflicts and navigation-warning wiring.
- Added `tests/project-persistence-browser.cjs` to exercise project A/B isolation, autosave, reload and switching in Chromium; added it to the R2Q/offline workflow. Current browser result is pending.


## R2Q header and sequential build update — 2026-12-22

- Replaced the R2Q local masthead plus compact toolbar with a single sticky master header following the Base Choice header structure.
- Preserved R2Q Load Sample Story, Clear, and Back to Tools actions in the header.
- Removed the redundant standalone global shell injection from R2Q so standalone and embedded pages use the same tool header.
- Updated landing page, suite, R2Q and available tool-page labels to sequential build v7.3.56; updated package metadata and offline workflow filename.
- Updated R2Q browser test expectations. New CI/browser results have not yet been observed; do not mark this change validated until the workflow passes.
- PR #17 remains draft, unmerged and undeployed.


## Follow-up verification checkpoint — 2026-12-22

- Live PR #17 rechecked: open, draft, unmerged; development branch remains `design/project-persistence-contract`.
- PR title and body corrected to describe the v7.3.56 R2Q header and persistence scope; removed the obsolete claim that no tool pages were changed.
- Completed version scan across 15 entry/suite/portfolio/tool HTML pages: every detected build label is `v7.3.56`; `package.json` version is `7.3.54`.
- Corrected stale labels in Project Portfolio, Black Box Techniques, Exploratory Testing and Pairwise pages.
- R2Q source now contains one Base Choice-style sticky master header with logo, title/copy, version, sample, clear and Back to Tools actions; old R2Q global shell and compact toolbar injection are absent.
- R2Q browser regression assertions were updated. A fresh CI run and browser execution are not confirmed by the available workflow-run lookup; do not claim tests passed or package generated.
- No merge, deployment or new ZIP has been performed.


## CI failure diagnosis and correction — 2026-12-22

- CI run 51100296957 confirmed all R2Q browser checks passed, including header actions, sticky behavior, mobile and embedded layout. The same run exposed a Base Choice persistence browser timeout.
- Source inspection found that `tools/base-choice.html` referenced `window.QUESTTestAnalysisProjectRepository` but did not load `../shared/project-repository.js` when opened as a standalone tool. Added the missing script include before the Base Choice inline application script.
- The include required updating the Base Choice script-extraction test helper; corrected it to locate the inline application script by its stable `let nextId = 1;` marker.
- CI also exposed a stale version assertion in `tests/ui/version-and-r2q-header.test.cjs` expecting v7.3.53.1. Updated it to v7.3.56 and expanded coverage to landing page and Project Portfolio, asserting all page version tokens are consistent.
- The initial persistence browser wait now recognizes the explicit `New project data ·` initialization state; later steps still require actual `Saved` and reload `Loaded ·` states.
- Latest Project Storage Tests run 51111884823: passed. R2Q browser/package run 51111884895 is still in progress at this update; final outcome pending.


## v7.3.56 — shared header and first project-save integrations
- Added a compact shared suite-level header to all suite entry points and tool pages.
- Added Home, Tools and Projects navigation plus active-project context.
- Preserved each tool's own header as the second-level tool context.
- Added explicit Save Now support to Base Choice and project persistence for R2Q.
- Browser and regression validation is pending; do not treat this build as validated until CI completes.


## Additional v7.3.56 project-save adapters
- Pairwise / All-Pairs now persists its factor/rule state and selected coverage mode in the active project.
- State Transition now persists model name, initial state, states, transitions and coverage mode.
- Metamorphic Testing now persists its source test, relations, generated follow-ups and evaluation results.
- Browser scenarios have been added for these integrations; CI is queued and not yet validated.


## v7.3.56 — named designs foundation and responsive baseline
- Added project-scoped named-design repository operations: list, load, create/update, rename, duplicate and delete. Designs are logical records stored within the project, not separate physical files.
- Added storage tests for multiple designs per tool, exact design retrieval, independent duplication/deletion, validation and revision conflicts.
- Added a shared responsive baseline for non-Home pages, including compact mobile navigation, horizontal scrolling for wide data tables, responsive grids/forms and tablet spacing.
- Replaced the Project Portfolio text wordmark with the approved QUEST logo asset.
- Kept Home free of the shared suite header while aligning its displayed version to v7.3.56.
- Stage 1 browser acceptance validates named-design UI for Base Choice and R2Q. Additional tool-specific named-design adapters and physical-device testing remain future work; Chromium viewport checks at 390px and 768px passed.


## Stage 1 follow-up — 2026-12-23

- Latest supplied/tested starting commit: `881150729045153768554eeda99fb41aca07f683`; PR #17 remains open, draft, unmerged and undeployed.
- Stage 1 workflow run `51195344987` completed the browser runner, automated regression suite, offline ZIP packaging, ZIP structure/integrity check and artifact upload. The final outcome step failed because the Base Choice persistence browser scenario returned `PERSISTENCE_EXIT=1`.
- Project Storage Tests run `51195345000`: passed (24 tests in the Stage 1 log). Score Parser Regression run `51195344868`: passed. Metamorphic regression: 9 passed. UI/version regression: 8 passed. R2Q header browser checks passed at 390px and 768px, including sticky shared header and non-sticky page identity row.
- ZIP structure check passed (single-level archive, required entry points, no nested ZIP); artifact `17605318142` was uploaded by the failed evaluation run. It is not a release/evaluation deliverable because the persistence browser checkpoint failed.
- Failure analysis found two issues: (1) the browser test waited for any non-empty status and could read the previous successful save message before the next asynchronous save completed; (2) Saved Designs row buttons were inside a `method=dialog` form but lacked `type=button`, so Rename/Duplicate/Delete implicitly submitted the form and closed the dialog.
- Fixes committed on the development branch: show an explicit in-progress save message, wait for the exact named-save confirmation in Playwright, and set Open/Rename/Duplicate/Delete row buttons to `type=button`. Browser assertions now verify that Rename and Duplicate preserve the open dialog and expected record count.
- Fix commits: `06bb9b0c939e6d6246240a92c31bb6d89e3cd83e`, `4bbcf45aa5fc029fae1f33202ddfea04cf680452`, `def96fa06ab6d5264231a4466714e8599ac0a843`, `caf8562e32c192b6102ab7e46dae1c66f7624f05`.
- Current branch head after these fixes: `caf8562e32c192b6102ab7e46dae1c66f7624f05`. A new CI/browser run for this exact head has not been returned by GitHub Actions lookup. Do not mark the fixes validated until a fresh Stage 1 run passes.
- Remaining browser validation: repeat Base Choice multiple named saves, Save As, Open, Rename, Duplicate, Delete, reload persistence, Project A/B isolation; continue into R2Q named-design save/reload; then verify Base Choice at mobile/tablet sizes. Project Portfolio browser create/activate/search/export/import/delete and full cross-tool header audit also remain required before Stage 1 can be closed.
- No merge, deployment or release. Test Management remains separate; preserve legacy Test Charter data.


## Additional Stage 1 browser coverage — 2026-12-23

- Extended `tests/project-persistence-browser.cjs` beyond Base Choice/R2Q named-design checks to exercise Project Portfolio .quest export, import-as-new-ID, search, empty-state handling, confirmed deletion and active-project cleanup.
- Added a cross-tool shared-header smoke audit across the suite, portfolio, R2Q and all tool pages at 390px and 768px. It checks sticky positioning, header-contained overflow and page-level horizontal overflow.
- Added a UI regression asserting dynamically generated Saved Designs Open/Rename/Duplicate/Delete buttons explicitly use `type=button`.
- These are newly added tests, not yet executed in CI. Latest available workflow lookup for the current branch head did not return a new run. Stage 1 remains open pending a fresh run.


## Stage 1 acceptance — PASSED — 2026-12-23

- **Validated source commit:** `b9283375d6b82661005fe0643402d80aeea8a27f` on `design/project-persistence-contract`.
- **Stage 1 workflow:** run `51197066978` (run #263), completed successfully. Browser/persistence exit 0, R2Q header browser exit 0, regression exit 0; final workflow reported “All Stage 1 validation checkpoints passed.” Browser/package log contained 130 PASS lines and zero FAIL lines.
- **Project Storage Tests:** run `51197067164`, passed; 24 storage/portfolio/Base Choice repository tests, 0 failures.
- **Score Parser Regression:** run `51197067031`, passed; score classification, existing EP classification, continuous parcel classification with inclusive/exclusive boundaries, BVA and Domain Testing checks all passed.
- **Stage 1 automated regression suite:** Storage 24/24, Metamorphic 9/9, UI/version 9/9 = **42 passed, 0 failed**.
- **Base Choice browser:** named Save Design twice, independent design records, Open, Save As, explicit Save Now after Save As, subsequent autosave after design revision changes, Rename, Duplicate, Delete, design reload, project reload and Project A/B isolation all passed.
- **R2Q browser:** named design creation, explicit save, input/report reload, exact named-design reopen and project isolation passed. Header actions, sample/clear, non-sticky page identity row, sticky shared header and 390px/768px checks passed.
- **Project Portfolio browser:** create/activate, search and no-results state, .quest export, import as a new project ID, confirmed deletion, source-project retention and active-project cleanup passed.
- **Cross-tool responsive header audit:** 14 non-Home pages at 390px and 768px. Sticky positioning, header-contained horizontal overflow and page-level horizontal overflow checks all passed.
- **Evaluation artifact:** GitHub Actions artifact ID `17605497126`, run `51197066978`, uploaded digest `sha256:d3733a30c1580ac525748215d842624c55ca9e6dcf52461b0fa64fe7a3969325`. The downloaded outer artifact ZIP was 474,997 bytes and passed ZIP integrity. Extracted the inner app package to `QUEST-TestPRO-TA-v7.3.56-offline.zip`: 482,827 bytes, 73 entries, ZIP integrity passed, required entry points present, no nested ZIP, SHA-256 `b30fea5c68e3fcfd9b43613278054f475eb88e80e89dd0b2904aee6960143630`.
- **Important:** Stage 1 is accepted for this validated source commit. PR #17 remains open/draft/unmerged and no production deployment was performed. Do not merge or deploy without Samer's explicit approval.


## Stage 2 — hardening and residual validation (active)

- Stage 1 remains accepted for source commit `b9283375d6b82661005fe0643402d80aeea8a27f`; the five commits since then are documentation-only.
- Next: browser-verify the exact Metamorphic scaling example (source output `[40,80,120]`, follow-up output `[80,160,240]`, factor `2`). The evaluator's unit tests pass; this exact UI workflow is still pending.
- Harden persistence recovery with focused stale-revision conflict and failed-save recovery checks. Preserve the last successfully saved data and only report Saved after IndexedDB transaction completion.
- Physical-device testing remains pending; 390px/768px Chromium viewport checks do not count as real-device verification.
- Project Portfolio lifecycle and backup/restore browser checks already passed in Stage 1; repeat only for a specific regression concern.
- Deferred all-tools project persistence and named-design support: [GitHub Issue #18](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/18).
- Keep PR #17 open/draft/unmerged/undeployed; Test Management separate; preserve Test Charter LocalStorage; no cloud sync/authentication.

## Stage 2 active — backlog update (2026-12-23 08:54 Cairo, UTC+02:00)

- Stage 1 remains PASSED for validated application source `b9283375d6b82661005fe0643402d80aeea8a27f`; Stage 1 evidence remains 42/42 automated tests passed and the full browser/package workflow passed.
- Development branch: `design/project-persistence-contract`; latest documentation commit: `03ceabd7c436c415312ba6ed57f35051940e0049`.
- PR #17 remains open, draft, unmerged and undeployed. No merge/deployment approval has been given.
- Stage 2 checkpoints remain active: exact Metamorphic browser example; persistence conflict/failed-save recovery; physical-device smoke test.
- New EP/BVA/Domain parser defect: [Issue #19](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/19). It captures the bank transfer story and expected semantic model, including account/verification categories, conditional transaction limits, 150,000 EGP daily cap, balance constraint and two-decimal precision. Tracked as backlog; not yet fixed or validated.
- All-tools project persistence remains deferred under [Issue #18](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/18).
- Additional user-reported defects should be recorded as backlog issues and triaged; continue Stage 2 checkpoints without silently expanding scope.
- Test Management remains separate; preserve Test Charter LocalStorage; no cloud sync/authentication.

## Stage 2 execution update — 2026-12-23 08:56 Cairo (UTC+02:00)

- Added a dedicated Playwright browser scenario for the Metamorphic scale example and a focused GitHub Actions workflow.
- Browser scenario covers source output `[40,80,120]`, transformed follow-up input `[40,80,120]`, follow-up output `[80,160,240]`, scale factor 2, a passing relation diagnostic, and a deliberate bad middle value `161` that should fail at index 1.
- First run `51270623289` exposed only a test-harness text-case assertion error. The actual app passed the expected array relation and correctly diagnosed the deliberate mismatch. Assertion corrected in `bed32b1866a82b5d29e81f7023fcd4e2f3db57e0`.
- Corrected run `51270727300`: in progress at the time of this update. Metamorphic browser checkpoint is not yet accepted.
- Project Storage Tests and Score Parser Regression passed on commit `916036623236f13e55d8af14dadad54ade9601ce`; Stage 1 workflow rerun was still in progress.
- Stage 1 validated application source `b9283375d6b82661005fe0643402d80aeea8a27f` is unchanged; current modifications are test harness/workflow/docs only.
- Banking EP/BVA/Domain parser defect is recorded in [Issue #19](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/19), deferred to backlog while Stage 2 continues. All-tools project persistence remains deferred in [Issue #18](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/18).
- Next: confirm corrected Metamorphic browser workflow; then execute persistence conflict and failed-save recovery checks. Real-device smoke test remains pending.

## Stage 2 persistence recovery — 2026-12-23 08:58 Cairo (UTC+02:00)

- Metamorphic browser checkpoint PASSED. Latest repeat run `51270979668` on commit `7b889468206b0366d174330d32f6e057aeb0341b` passed the expected scaling example, pass diagnostic, and intentional index-1 mismatch.
- Added browser regression `tests/storage/persistence-recovery-browser.cjs` plus `.github/workflows/stage2-persistence-recovery.yml`. It covers stale revision conflict messaging, preservation of last committed data, reload/recovery, simulated write failure, retry, and delayed commit feedback.
- Persistence recovery browser run `51270971569` was in progress at this update; result pending.
- Latest CI on test-only commit `7b889468206b0366d174330d32f6e057aeb0341b`: Stage 1 workflow `51270979819` success; Project Storage Tests `51270979910` success; Score Parser Regression `51270979674` success; Metamorphic browser `51270979668` success.
- No application source changes since Stage 1 validated source `b9283375d6b82661005fe0643402d80aeea8a27f`.
- Banking parser defect is deferred in [Issue #19](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/19); cross-tool project persistence remains deferred in [Issue #18](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/18).
- Physical-device smoke test remains pending. PR #17 remains open/draft/unmerged/undeployed; Test Management stays separate; preserve Test Charter LocalStorage.

## Stage 2 update — 2026-12-23 09:11 Cairo (UTC+02:00)

- Metamorphic browser checkpoint: **PASSED** — run `51273033000`.
- Persistence recovery browser checkpoint: **PASSED** — run `51273022350`.
- The persistence browser test confirms: stale revision conflict is visible; the last committed Base Choice data is not overwritten; reload recovers it; a simulated failed write is reported as failed rather than Saved; Save Now retry remains in Saving until the delayed repository write completes; persisted data is readable only after success.
- A real Base Choice Save Now retry defect was found and fixed in `tools/base-choice.html`, commit `cceefb016cdb9200c903ae1f9aeabd8157df497d`. The save queue now recovers after a rejected write, failure/conflict status is explicit, and dirty state is retained until commit.
- Regression evidence on the Stage 2 fix: Stage 1 workflow `51273022301` success; Project Storage `51273033089` success; Score Parser `51273033027` success; Metamorphic browser `51273033000` success; Persistence Recovery browser `51273022350` success.
- Stage 1 validated source remains `b9283375d6b82661005fe0643402d80aeea8a27f`; Stage 2 includes the targeted Base Choice save-retry fix. No deployment or merge.
- Banking EP/BVA/Domain parser defect is captured in [Issue #19](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/19), backlog only. Cross-tool project persistence remains deferred in [Issue #18](https://github.com/QUEST-TestPRO/quest-test-analysis-live/issues/18).
- Physical-device smoke test is the remaining Stage 2 checkpoint. Real phone/tablet validation is pending; viewport emulation is insufficient.
- PR #17 remains open, draft, unmerged and undeployed. Test Management remains separate; preserve Test Charter LocalStorage; no cloud sync/authentication.
