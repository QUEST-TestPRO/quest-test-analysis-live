QUEST - TestPRO | R2Q Wizard Phase 2.2 Review Build
=================================================

This review build extends the local-only R2Q analysis engine and bulk-results experience. It is not deployed.

Phase 2.2 changes
-----------------
1. Story boundary detection recognizes explicit IDs such as US-01, REQ-001, FR-01 and NFR-01, numbered User Story headings, and standard As a... story starts.
2. A story ID followed by its As a... sentence remains one story. Acceptance criteria and their line breaks remain attached to that story.
3. User-story extraction normalizes whitespace for parsing while preserving the original source text. Actor, goal and business value can be extracted when the story is split across lines.
4. Acceptance criteria are extracted individually and candidate functions are derived from them as well as the main goal.
5. Technique suggestions are expanded for search/filter, quantity/stock, payment and interacting conditions. Suggestions remain heuristic candidates, not confirmed rules.
6. Bulk analysis now uses a compact story list with search, status filter, sorting, preview expansion and a dedicated full-analysis view per story. Single-story analysis retains its direct detailed report.
7. Batch summary includes story counts, structured-story count, stories with business value, candidate entity/function totals and a heuristic completeness indicator.
8. Analysis remains local in the browser. No upload, server processing, GitHub commit or deployment is performed.

Regression tests
----------------
Run from this directory:
  node --check shared/r2q-engine.js
  node tests/r2q-smoke-test.js
  node tests/us06-acceptance-criteria.js
  node tests/r2q-parser-regression.js

Coverage includes:
- Existing 100-story corpus: count, structured extraction, business value, unique generated IDs and source traceability.
- US-06 with five acceptance criteria: remains one story.
- Two separately marked stories: remain two stories.
- Doctor-search story: actor, goal and five acceptance criteria.
- Multiline payment story: actor, goal, benefit and five acceptance criteria.
- Five US-ID-prefixed stories: detected as five independent stories with original IDs.
- Multiline story statements: line breaks do not prevent actor/goal/benefit extraction.

Important limitations
---------------------
This is a deterministic heuristic parser, not an AI semantic model. Candidate entities, relationships, functions and technique suggestions require human review. The parser does not invent missing business rules. Technique confidence and completeness indicators are provisional and should be validated against broader domain-specific golden datasets before production use.
