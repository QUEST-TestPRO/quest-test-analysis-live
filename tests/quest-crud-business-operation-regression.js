const assert = require('assert');
const intelligence = require('../shared/quest-intelligence.js');

const transfer = `User Story: As a bank customer, I want to transfer money between bank accounts so I can send funds securely.
Acceptance Criteria:
1. The minimum transfer amount is 10 EGP.
2. The maximum amount per transaction is 50,000 EGP.
3. The daily transfer limit is 100,000 EGP.
4. Transfers exceeding the available balance are rejected.
5. Users must confirm transfers using their transaction PIN.
6. Successful transfers generate a transaction reference.`;
const result = intelligence.parseCrudStories(transfer);
assert.strictEqual(result.stories.length, 1);
assert.strictEqual(result.stories[0].actor, 'bank customer');
assert.strictEqual(result.businessOperations[0].name, 'Transfer Money');
assert.deepStrictEqual(result.stories[0].functions, [], 'Transfer must not be falsely mapped to CRUD.');
assert(result.entities.includes('Bank Account'));
assert(result.entities.includes('Transaction'));
assert.strictEqual(result.acceptanceCriteria.length, 6);
assert.strictEqual(result.businessRules.length, 6);
assert(result.warnings.some(w => /no CRUD mapping is inferred/i.test(w.message)));

const update = `User Story: As a subscriber, I want to update my registered contact email so that I can receive account notifications.`;
const updateResult = intelligence.parseCrudStories(update);
assert(updateResult.stories[0].functions.some(f => f.operation === 'U'));
assert(updateResult.entities.some(e => /Contact Email/i.test(e)));

const acOnly = `User Story: As a customer, I want to transfer money between accounts.
Acceptance Criteria:
1. Successful transfers generate a transaction reference.`;
const acResult = intelligence.parseCrudStories(acOnly);
assert.strictEqual(acResult.stories[0].functions.length, 0, 'Acceptance-criteria side effects must not be promoted to CRUD without explicit goal-level CRUD action.');
console.log('PASS: bank transfer business operation, entities, six criteria/rules, explicit CRUD update, and no false CRUD mapping from AC side effects.');
