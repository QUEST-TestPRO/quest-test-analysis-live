const assert = require('assert');
const intelligence = require('../shared/quest-intelligence.js');
const input = `User Story: As a customer, I want to apply a discount coupon during checkout so I can reduce my order cost.
Acceptance Criteria:
1. The system accepts valid, active coupons.
2. Coupon SAVE10 provides a 10% discount.
3. The minimum order amount for SAVE10 is 500 EGP.
4. The maximum discount is 200 EGP.
5. Expired coupons are rejected.
6. Each order can use only one coupon.`;
const result = intelligence.parseCrudStories(input);
assert.deepStrictEqual(result.entities.sort(), ['Coupon', 'Discount', 'Order']);
assert.deepStrictEqual(result.functions, ['Apply Coupon']);
assert.strictEqual(result.businessOperations.length, 1);
assert.strictEqual(result.businessOperations[0].crudMapping, 'Not assigned');
assert.strictEqual(result.businessRules.length, 6);
assert.strictEqual(result.summary.unmappedStories, 0);
assert.strictEqual(result.stories[0].actor, 'customer');
console.log('PASS: coupon business operation, entities and six acceptance criteria are recognised without false CRUD mapping.');
