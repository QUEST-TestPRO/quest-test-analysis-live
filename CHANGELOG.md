# QUEST - TestPRO v7.3.56

- Added a shared suite-level header with Home, Tools, Projects and active-project context.
- Preserved individual tool headers beneath the shared suite header.
- Added explicit Save Now support for Base Choice.
- Added local-first R2Q project load/save for requirements input, domain and analysis report.

# Changelog

Significant project changes are recorded here. This is a milestone summary, not a substitute for commit history or test reports.

## Unreleased — v7.3.54 evaluation build

- Aligned suite and tool version labels to `QUEST - TestPRO v7.3.54`.
- Corrected R2Q action-group alignment while retaining responsive wrapping.
- Added version consistency and R2Q alignment regression checks.
- CI passed 18 storage/portfolio/Base Choice tests, 9 Metamorphic tests and 2 UI/version tests.
- Playwright R2Q masthead/toolbar, sticky header, action behaviour, mobile and embedded checks passed.
- Produced and verified a clean one-level offline evaluation ZIP with 72 entries and required entry points.
- Base Choice project persistence and Project Portfolio browser validation remain pending.
- This build is not merged or deployed.

## Unreleased — Base Choice persistence hardening

- Added optimistic revision checks to namespaced tool saves and stale-write conflict reporting.
- Connected Base Choice autosave to the project revision and added a warning for navigation with unsaved changes.
- Added regression coverage for stale tool-save conflicts and navigation warning wiring.
- Added Chromium Playwright coverage for Base Choice project A/B isolation, autosave, reload and switching; current run pending.

## Unreleased — local-first project persistence

- Added the local-first Test Analysis project persistence architecture contract.
- Added a central IndexedDB project repository and namespaced tool-data API.
- Added Project Portfolio create, activate, search, backup/import and delete workflows.
- Added the Projects entry point to the Test Analysis suite.
- Began Base Choice integration with project-scoped loading and debounced autosave.
- Added automated storage, portfolio and Base Choice integration tests.
- Added Metamorphic Testing array relationship evaluation and diagnostics, plus neutral startup with an explicit optional teaching preset.
- Validation remains in progress; this work is not merged or deployed.

## v7.3.53 — production baseline

- R2Q masthead colour-only correction was merged and deployed.
- Production baseline commit: `5ce7f4ac406e4ce1a403582f955804f25af17b8e`.


## Unreleased — v7.3.54 evaluation build

- Replaced R2Q's separate masthead and compact action toolbar with a single Base Choice-aligned sticky master header.
- Preserved sample loading, clearing and navigation actions in the header.
- Removed the redundant R2Q standalone shell injection.
- Corrected the landing page's obsolete version label and aligned updated suite/tool/package/workflow labels to v7.3.54.
- Updated R2Q browser regression assertions; CI validation is pending.

- Expanded project save/restore to Pairwise, State Transition and Metamorphic Testing.
- Renamed standalone HTML export actions to clarify that they download a tool file rather than save project data.


## v7.3.56 — named designs foundation and responsive baseline
- Added project-scoped named-design repository operations: list, load, create/update, rename, duplicate and delete. Designs are logical records stored within the project, not separate physical files.
- Added storage tests for multiple designs per tool, exact design retrieval, independent duplication/deletion, validation and revision conflicts.
- Added a shared responsive baseline for non-Home pages, including compact mobile navigation, horizontal scrolling for wide data tables, responsive grids/forms and tablet spacing.
- Replaced the Project Portfolio text wordmark with the approved QUEST logo asset.
- Kept Home free of the shared suite header while aligning its displayed version to v7.3.56.
- Full UI integration of named designs across individual tools and real-device responsive validation remain pending; CI must pass before an evaluation ZIP is issued.
