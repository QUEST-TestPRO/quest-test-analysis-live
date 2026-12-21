'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../shared/quest-intelligence.js'), 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source, context);
const story = `User Story: As a customer, I want to withdraw cash within permitted limits so I can access my money safely.
Acceptance Criteria:
1. The minimum withdrawal amount is 100 EGP.
2. The maximum withdrawal amount per transaction is 5,000 EGP.
3. The daily withdrawal limit is 20,000 EGP.
4. Withdrawal amounts must be multiples of 100 EGP.
5. Withdrawals exceeding the available balance are rejected.`;
const crud = context.QUEST_INTELLIGENCE.parseCrudStories(story);
assert.equal(crud.summary.stories, 1);
assert.equal(crud.summary.acceptanceCriteria, 5);
const ops = crud.stories[0].businessOperations.map(x => x.name);
for (const expected of ['Enforce minimum withdrawal amount','Enforce per-transaction maximum','Enforce daily withdrawal limit','Validate withdrawal increment','Validate available balance']) assert.ok(ops.includes(expected), `Missing business operation: ${expected}`);
assert.ok(crud.stories[0].entities.includes('Withdrawal'));
assert.ok(crud.stories[0].entities.includes('Account'));
const review = context.QUEST_INTELLIGENCE.inspectRequirement(story);
assert.deepEqual(JSON.parse(JSON.stringify(review.numericDimensions.map(x => [x.scope,x.kind,x.value,x.unit]))), [
 ['per transaction','minimum',100,'EGP'],
 ['per transaction','maximum',5000,'EGP'],
 ['daily cumulative','maximum',20000,'EGP'],
 ['discrete increment','increment',100,'EGP']
]);
console.log('PASS: withdrawal story preserves separate transaction, daily cumulative and increment constraints; CRUD business functions and entities are extracted.');
