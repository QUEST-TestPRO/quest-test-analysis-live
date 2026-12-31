'use strict';
// Pairwise: suites with constraints are compared with a full listing of the valid combinations.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../tools/pairwise-all-pairs.html'), 'utf8');
const context = { state: { rules: [] } };
vm.createContext(context);
vm.runInContext(html.slice(html.indexOf('function getAllSingleValues('), html.indexOf('function renderConstraintSelectors(')), context);
const model = sizes => sizes.map((n, i) => ({ id: `f${i}`, name: `F${i}`, values: Array.from({ length: n }, (_, v) => `v${v}`) }));
const rule = (a, va, b, vb) => ({ factorAId: `f${a}`, valueA: `v${va}`, factorBId: `f${b}`, valueB: `v${vb}` });
const valuesOf = rows => new Set(rows.flatMap(r => r.map((v, i) => `${i}:${v}`)));
const pairsOf = rows => new Set(rows.flatMap(r => r.flatMap((v, i) => r.slice(i + 1).map((w, k) => `${i}:${v}|${i + 1 + k}:${w}`))));
const sorted = set => [...set].sort();

function check(sizes, rules) {
  const factors = model(sizes);
  context.state = { rules };
  const valid = sizes.reduce((rows, n) => rows.flatMap(r => Array.from({ length: n }, (_, v) => [...r, v])), [[]])
    .filter(r => !rules.some(u => `v${r[u.factorAId.slice(1)]}` === u.valueA && `v${r[u.factorBId.slice(1)]}` === u.valueB));
  const label = JSON.stringify({ sizes, rules });
  for (const mode of ['1-wise', '2-wise', 'All']) {
    const suite = context.generateConstrainedSuite(factors, mode);
    const validKeys = new Set(valid.map(r => r.join()));
    assert.ok(suite.rows.every(r => validKeys.has(r.join())), `${mode} has only valid rows ${label}`);
    assert.equal(suite.feasibleCount, valid.length, `${mode} count ${label}`);
    assert.deepEqual(sorted(suite.feasibleValues), sorted(valuesOf(valid)), label);
    assert.deepEqual(sorted(valuesOf(suite.rows)), sorted(valuesOf(valid)), `${mode} values ${label}`);
    if (mode === '2-wise') {
      assert.deepEqual(sorted(suite.feasiblePairs), sorted(pairsOf(valid)), label);
      assert.deepEqual(sorted(pairsOf(suite.rows)), sorted(pairsOf(valid)), `pairs ${label}`);
    }
    if (mode === 'All') assert.equal(suite.rows.length, valid.length, label);
  }
}
check([3, 3, 2], [rule(0, 2, 1, 2)]); // the reported case: one rule removed a whole value
let seed = 7;
const random = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
for (let i = 0; i < 100; i++) {
  const sizes = Array.from({ length: 2 + random(4) }, () => 1 + random(4));
  check(sizes, Array.from({ length: 1 + random(6) }, () => {
    const a = random(sizes.length), b = (a + 1 + random(sizes.length - 1)) % sizes.length;
    return rule(a, random(sizes[a]), b, random(sizes[b]));
  }));
}
context.state = { rules: [rule(0, 0, 1, 1)] };
const start = Date.now();
context.generateConstrainedSuite(model(Array(10).fill(4)), '2-wise');
assert.ok(Date.now() - start < 1500, 'a 10-factor model with a constraint does not freeze the page');
console.log('Pairwise constraints: 101 models checked against the full listing');
