# QUEST v1.7.0 — Set 8 Parser Test Report

## Test input

Set 8 contains 15 user stories (US-241–US-255) and 122 acceptance criteria. The original Markdown structure was used without preprocessing.

## Results

| Area | Result | Interpretation |
|---|---:|---|
| R2Q story structure | 15/15 | Actor/goal records parsed |
| R2Q acceptance criteria | 122/122 | Criteria extracted |
| CRUD story segmentation | 15/15 | All story blocks segmented |
| CRUD unmapped stories | 0 | Each story has at least one business-operation candidate |
| CRUD candidate entities | 58 | Reviewable candidates, not a gold-standard entity model |
| CRUD candidate business operations | 63 | AC-derived and story-goal candidates; not all unique business functions |
| Shared domain extraction | 15/15 | At least one typed domain candidate per story |
| Numeric EP editor seeding | 12/15 | Three cases are categorical-only or held for conditional/overlap review |

### R2Q technique recommendation coverage

| Technique | Stories recommended |
|---|---:|
| Equivalence Partitioning | 15 |
| Boundary Value Analysis | 13 |
| Domain Testing | 12 |
| Use Case Testing | 8 |
| Decision Table Testing | 1 |
| State Transition Testing | 0 |
| Pairwise / Combinatorial Testing | 3 |

These counts are recommendation coverage only. They do not establish precision, recall or F1.

## What changed in the Black Box Lab

- Numeric domains are converted to named EP editor dimensions with units and source evidence.
- Separate dimensions are kept separate (for example, transfer amount vs daily cumulative transfer total; weight vs distance; age vs driving experience).
- Valid classification bands are preserved as separate ranges.
- Categorical and Boolean domains appear as separate reviewable EP classes.
- Conditional or overlapping ranges are held for review rather than presented as independent valid partitions.
- If precision is absent from the requirement, the UI warns that the step is provisional.

## Stories needing careful tester review

- **US-251 Loan eligibility:** income-tier loan caps are conditional on income category. The engine keeps overlapping income/loan constraints for review rather than inventing independent partitions.
- **US-253 Scholarship:** income thresholds depend on GPA bands. The GPA domain is partitioned; income thresholds remain conditional candidates.
- **US-254 Vehicle rental:** age and driving-experience limits depend on vehicle category. They remain conditional review candidates rather than one misleading age/experience range.
- **US-246 National ID renewal:** before-expiry and after-expiry windows are kept as separate temporal domains; calendar-day interpretation remains for tester review.
- **US-242 Parcel weight / US-252 shipping:** unit precision and strict/inclusive boundary handling need confirmation before final adjacent test values are relied upon.

## Tool scope

The natural-language parser areas are R2Q, CRUD and the Black Box Techniques Lab. Decision Table, State Transition, Pairwise, Base Choice, Random Testing, Metamorphic Testing, Risk-Based Testing and Checklist Workbench remain structured-input tools. R2Q may recommend one of these techniques, but that does not mean the structured tool has parsed the story.

## Validation

- 23 regression scripts passed.
- 35 inline JavaScript blocks syntax-checked; no syntax errors.
- 13 HTML pages checked; no broken local references.
- Back-to-Top control presence checked on all 13 pages.
- ZIP integrity checked.
- Full interactive browser acceptance testing was not completed in this environment.

## Conclusion

The largest v1.6.1 gap—zero typed domains extracted across Set 8—has been addressed. All 15 stories now produce domain candidates, and 12 stories seed numeric domains into the EP editor. The remaining conditional/overlapping cases are intentionally surfaced for tester review instead of being forced into incorrect partitions. Human review is still required before treating candidates or technique suggestions as correct.
