# CRUD Parser Regression Report — QUEST - TestPRO TA v7.3.46

## Scope
- 100 generated user stories across five groups: Telecommunications (20), Banking (20), Healthcare (20), E-commerce (20), and Cross-domain (20).
- Fixture: `tests/fixtures/crud-parser-100-stories.json`.
- The corpus was run against the parser functions extracted from `tools/crud-testing.html`.

## Latest regression results
- Stories supplied: 100
- Stories linked to at least one extracted function: 100 / 100
- Extracted candidate entities: 95
- Extracted business functions: 117
- Function labels containing story boilerplate or IDs: 0
- Extracted functions with an associated source story: 117 / 117
- Inline JavaScript syntax checks: PASS (both script blocks)

## InstaPay validation set
Input: the five InstaPay stories supplied for parser evaluation.

Extracted entity candidates:
- Bank Account
- Bank Account Balance
- Transaction
- Mobile Wallet
- Transfer
- Recipient
- Utility
- Mobile Bill

Extracted function candidates:
- Link Bank Accounts
- View Bank Account Balance
- View Transactions
- Transfer Bank Account
- Transfer Mobile Wallet
- Review Transfer Amount
- Review Recipient Details
- Modify Transfer Amount
- Modify Recipient Details
- Confirm Transaction
- Pay Utility
- Pay Mobile Bills

## Refinements included
- Broader action vocabulary, including link, confirm/confirming, save, record, export, recharge, schedule, replace, freeze/unfreeze and other common business actions.
- More flexible story-ID parsing for IDs such as TEL-01, BANK-01, HEALTHCARE-01, ECOMMERCE-01 and US-01.
- Separate business-function labels from normalized data-entity names. This preserves meaningful function terms such as "Transfer Amount" and "Recipient Details" while mapping them to cleaner entity candidates.
- Better handling of conjunctions and multiple targets, including transfers to a bank account or mobile wallet.
- Filtering of application/platform names from entity candidates in common link stories.
- Function names no longer include story IDs. Clicking a function returns its linked original story text to the editor. If a function is shared by multiple stories, all associated source stories are available in the link mapping.
- Added the 100-story regression fixture to the repository.

## Known limitations / review required
- Extraction remains heuristic. A 100/100 story-to-function link result does not mean all entities, functions, or CRUD classifications are semantically correct.
- Entity candidates can overlap (for example, Bank Account and Bank Account Balance). The analyst should decide whether these are separate data entities or an entity plus an attribute.
- CRUD classification for business actions such as Transfer, Confirm, Share, and Reconcile must be reviewed against the actual data model. The parser must not assume every business action maps directly to C/R/U/D.
- Browser-level interaction and full end-to-end regression have not yet been completed. Syntax and isolated parser execution passed; the function-click behavior still needs browser verification.

## Build status
- Development branch only: `feature/crud-story-linked-extraction-v7.3.46`
- Not merged to main.
- Not deployed to GitHub Pages.
- Offline ZIP packaging is still required before user handoff.
