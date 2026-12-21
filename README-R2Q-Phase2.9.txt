QUEST R2Q — Phase 2.9: What is Missing UX & Contextual Gap Analysis

This is a local review build. No deployment or GitHub commit is included.

Changes:
- Redesigned the collapsible “What is missing” section with a clear summary row, finding/question counts, separate finding cards, evidence excerpts and a dedicated clarification-question area.
- Gap analysis is now contextual for schedule/timetable stories: colour assignment, timing, location, empty schedule and overlapping-session behaviour are checked only when relevant.
- Removed irrelevant default access-permission prompts for ordinary public capabilities and stopped treating a schedule-view goal as an unclear “manage” scope.
- Reduced generic failure-behaviour prompts to transactional/state-changing capabilities.
- Recognises common shorthand “As student, I want…” as well as standard “As a student…” syntax.
- Supports the “I want to X to Y” user-story form, extracting the goal and business value separately.
- Recognises a “Details:” section and preserves its bullets separately; it does not silently relabel those details as formal acceptance criteria.

Validation:
- Existing 20-story domain challenge, 25-story benchmark, 40-story challenge, parser regression, Phase 2.3 regression, Set 5 regression, smoke test and US-06 acceptance criteria tests executed.
- Added tests/r2q-weak-student-schedule.js for the exact weak schedule example.
- All test scripts passed in this build.

Limitations:
- Rules are deterministic heuristics, not a machine-trained model.
- Findings are prompts for human review, not confirmed requirements.
- Missing-information checks are contextual but not exhaustive; applicability must be confirmed.
