# CRUD Parser Regression Report — QUEST - TestPRO TA v7.3.47

## Golden acceptance set: InstaPay
- Five supplied user stories evaluated against explicit expected entities, functions, and source-story traceability.
- Expected entities: 7.
- Extracted entities: 7; exact match.
- Expected business functions: 12.
- Extracted functions: 12; exact match.
- All 12 functions retain their originating user story.
- CRUD suggestions include operation, confidence and rationale.

### Expected entities
- Bank Account
- Bank Account Link
- Transaction
- Mobile Wallet
- Recipient
- Utility Bill
- Mobile Bill

### Expected business functions
- Link Bank Account
- View Bank Account Balance
- View Recent Transactions
- Transfer to Bank Account
- Transfer to Mobile Wallet
- Review Transfer Amount
- Review Recipient Details
- Modify Transfer Amount
- Modify Recipient Details
- Confirm Transaction
- Pay Utility Bill
- Pay Mobile Bill

### Semantic decisions
- Bank Account Balance is treated as an attribute of Bank Account.
- Transfer Amount is treated as a Transaction attribute.
- Recipient Details is treated as Recipient data.
- Linking an existing bank account creates a Bank Account Link relationship; it does not create a new Bank Account.
- Transfer and bill payment suggest Transaction creation at medium confidence.
- Confirm Transaction suggests a Transaction update at medium confidence.
- Paying a bill does not automatically infer that the bill record itself is updated.
- Medium-confidence suggestions display a REVIEW marker and expose rationale in the function chip tooltip.

## Broad regression corpus
- Stories supplied: 100 across Telecommunications, Banking, Healthcare, E-commerce and Cross-domain.
- Stories linked to at least one extracted function: 100 / 100.
- Extracted candidate entities: 108.
- Extracted business functions: 115.
- Missing story links: 0.
- Function labels containing story IDs or user-story boilerplate: 0.

## Automated checks
- Node.js regression harness: PASS.
- InstaPay expected entity/function comparison: PASS.
- Source-story traceability for all 12 golden functions: PASS.
- CRUD suggestion/evidence presence: PASS.
- Broad 100-story linkage regression: PASS.
- Complete offline review ZIP packaging: PASS.

## Known limitations / review required
- The 100-story corpus check verifies story linkage and label hygiene, not full semantic precision for every extracted entity and function.
- CRUD suggestions remain heuristic and must be reviewed against the actual data model and lifecycle.
- Browser-level interaction testing is still required, particularly the function-to-original-story click behavior and the matrix population flow.
- No production files were changed. This build is development-only.

## Build status
- Development branch: `feature/crud-parser-accuracy-v7.3.47`
- Not merged to main.
- Not deployed to GitHub Pages.
- Full offline review ZIP is generated as a GitHub Actions artifact after successful regression.
