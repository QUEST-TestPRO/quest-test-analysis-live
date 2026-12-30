# QUEST - TestPRO | Test Analysis Suite

**Current production baseline:** QUEST - TestPRO v7.3.53  
**Current development stream:** v7.3.55 — project persistence  
**Repository:** [QUEST-TestPRO/quest-test-analysis-live](https://github.com/QUEST-TestPRO/quest-test-analysis-live)

## Purpose

QUEST - TestPRO Test Analysis Suite provides interactive software test analysis and test design tools. This repository contains the Test Analysis application only.

## Project boundaries

- Test Analysis and Test Management remain separate applications and repositories.
- Initial project persistence is browser-local using IndexedDB.
- No cloud database, authentication, or synchronization is included in the current persistence work.
- Existing tool workflows and standalone exports/imports must be preserved during incremental integration.
- Do not merge or deploy development changes without explicit approval.

## Getting started

Open `analysis-suite.html` through the supported local web server or the deployed GitHub Pages site. Project Portfolio is available through `project-portfolio.html`. Project data is stored locally in the browser; use the `.quest` export to create a portable backup.

## Architecture and development records

- [Project persistence contract](docs/architecture/project-persistence-contract.md) — storage model, repository API, backup format, migration and acceptance criteria.
- [Current project status](PROJECT_STATUS.md) — verified baseline, branch, implementation and validation state.
- [Current handoff](HANDOFF.md) — previous action, result, immediate next action and session constraints.
- [Changelog](CHANGELOG.md) — chronological record of significant development milestones.

## Development continuity rule

At the beginning of each new development session, read `README.md`, `PROJECT_STATUS.md` and `HANDOFF.md`, then verify the branch, commit, pull request and test evidence directly in GitHub before making changes.

At the end of each meaningful session, update `PROJECT_STATUS.md` and `HANDOFF.md`; update `CHANGELOG.md` for significant milestones. Documentation records are navigation and continuity aids, not substitutes for source code or test evidence.
