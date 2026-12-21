# QUEST CRUD Parser Refinement — v1.2.0

## Scope

The CRUD parser was refined against the 100-story QUEST Shared Parser Benchmark v1.0. This is deterministic, rule-based parser refinement; it is not machine-learning training.

## Changes

- Extracts the user-story goal and identifies a business operation independently of CRUD classification.
- Recognises broader business-operation vocabulary across telecom, banking, healthcare, e-commerce and software-testing stories.
- Extracts actor and entity candidates from story context and acceptance criteria.
- Captures all acceptance criteria separately from candidate business rules.
- Labels candidate business rules with their source acceptance-criterion evidence.
- Maps CRUD only from explicit Create/Add/Register, Read/Search/View, Update/Edit/Modify and Delete/Remove wording.
- Does not convert business workflows such as Transfer Money or Apply Coupon into CRUD mappings merely because acceptance criteria mention effects such as generating a reference or confirming a transfer.
- Preserves inferred contextual candidates as review candidates rather than confirmed facts.

## Benchmark output coverage

| Measure | v1.1.1 baseline | v1.2.0 refined |
|---|---:|---:|
| Stories parsed | 100/100 | 100/100 |
| Stories with at least one entity candidate | 45/100 | 100/100 |
| Stories with at least one function/business-operation output | 36/100 | 100/100 |
| Stories with a recognised business operation | 1/100 | 100/100 |

These are parser output-presence counts, not precision, recall or F1 scores. The benchmark corpus was used during rule refinement, so these figures are development-set coverage, not an independent generalisation result.

## Domain coverage

Each domain contains 20 stories. v1.2.0 identified at least one business operation and one entity candidate for all 20 stories in each domain.

## Representative results

### BNK-02 — Transfer Money

- Business operation: Transfer Money
- Entity candidates: Transaction Reference, Daily Transfer Limit, Available Balance, Transaction PIN, Transfer Amount, Bank Account, Transaction
- CRUD mappings: none inferred from the transfer workflow
- Acceptance criteria captured: 6
- Candidate business rules: 6

### ECM-02 — Apply Coupon

- Business operation: Apply Coupon
- Entity candidates: Discount, Coupon, Order
- CRUD mappings: none inferred from the coupon workflow
- Acceptance criteria captured: 6
- Candidate business rules: 6

## Validation

- 15 JavaScript regression scripts passed.
- New bank-transfer regression passed.
- Coupon regression updated and passed.
- Existing shared-intelligence and R2Q regression tests passed.
- CRUD HTML inline JavaScript syntax checks passed.
- Full interactive browser acceptance testing has not been performed.

## Known limitations

- Entity extraction uses curated deterministic vocabulary and context rules. Candidate entities still require user review.
- Business-operation labels are normalised with curated phrase rules. The benchmark was used to refine these rules, so an additional unseen holdout corpus is required before claiming general accuracy.
- Acceptance criteria are preserved separately; only criteria matching defined rule signals are surfaced as candidate business rules.
- CRUD mapping is conservative. Business operations are not automatically mapped to C/R/U/D.
