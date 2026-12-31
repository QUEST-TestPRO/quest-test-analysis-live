'use strict';
// EP/BVA: negated limits, two limits in one sentence, several bands on one line, plain ranges.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../tools/black-box-techniques-lab.html'), 'utf8');
const cut = (from, to) => { const a = html.indexOf(from); assert.notEqual(a, -1, from); return html.slice(a, html.indexOf(to, a + 1)); };
const block = name => cut(`      function ${name}(`, '\n      }\n') + '\n      }\n';
const core = cut('function normalizeUnicodeMath(', 'function parseCaseStudyText(');
const code = [core, ...['addStep', 'parseConditionRange'].filter(n => !core.includes(`function ${n}(`)).map(block)].join('\n');
const context = { document: { getElementById: () => ({ value: '1' }) } };
vm.createContext(context);
vm.runInContext(code, context);
const parse = text => context.parseCaseStudyTextCore(text, 1);

const cases = [
  ['Age must not be less than 18', [[18, null]]],
  ['Age should not be under 21', [[21, null]]],
  ['Age must not be more than 100', [[0, 100]]],
  ['Quantity cannot be greater than 10', [[null, 10]]],
  ['must not exceed 5000', [[null, 5000]]],
  ["age can't be less than 18 years or more than 60", [[18, 60]]],
  ['password must not be less than 8 characters and not more than 16 characters', [[8, 16]]],
  ['Password length must be at least 8 and at most 16', [[8, 16]]],
  ['Salary > 3000 and <= 10000', [[3001, 10000]]],
  ['Order total less than 100 no discount, 100 to 500 5% discount, above 500 10% discount', [[null, 99], [100, 500], [501, null]]],
  ['less than 100 -> none\n100 to 500 -> 5%\nabove 500 -> 10%', [[null, 99], [100, 500], [501, null]]],
  ['Temperature between -5 and 40', [[-5, 40]]],
  ['Age 18-60', [[18, 60]]],
  // These were already read correctly and must stay so.
  ['Customers under 18 are not allowed', [[null, 17]]],
  ['orders over 1,000 get free delivery', [[1001, null]]],
  ['weight is no more than 20 kg', [[0, 20]]]
];
for (const [text, expected] of cases) {
  const result = parse(text);
  assert.ok(!result.parseError, `${text}: ${result.parseError}`);
  assert.deepEqual(JSON.parse(JSON.stringify(result.rules.map(r => [r.min, r.max]))), expected, text);
  assert.deepEqual([...(result.notes || [])], [], text);
}
assert.match(parse('Value must not be between 5 and 10').parseError, /not between/);
assert.match(parse('less than 5 or more than 10').notes[0], /Only part of/);
console.log(`EP/BVA limit wording: ${cases.length + 2} checks passed`);
