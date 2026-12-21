'use strict';
const assert = require('node:assert/strict');
require('../shared/quest-intelligence.js');
const semantic = require('../shared/quest-semantic-engine.js');
const R2Q = require('../shared/r2q-engine.js');

const cases = [
  {
    id: 'user-exact-multiline',
    text: 'temperature between 10 and -10 Celsius\nif the temperature < -10 then an alarm ring\nif the temperature > 10 then an alarm ring',
    min: -10, max: 10
  },
  {
    id: 'different-negative-positive-limits',
    text: 'Temperature between -5 and 5 Celsius. If temperature < -5 then alarm rings. If temperature > 5 then alarm rings.',
    min: -5, max: 5
  },
  {
    id: 'decimal-limits',
    text: 'The temperature must stay between 2.5 and 8.5 Celsius. If temperature < 2.5 then an alarm rings. If temperature > 8.5 then an alarm rings.',
    min: 2.5, max: 8.5
  },
  {
    id: 'reversed-range-and-natural-language',
    text: 'Temperature between 100 and 0 Celsius; if temp drops below 0 or rises above 100 then alarm rings.',
    min: 0, max: 100
  }
];

for (const c of cases) {
  const result = semantic.analyze(c.text);
  const d = result.domains.find(x => x.name === 'Temperature');
  assert.ok(d, `${c.id}: Temperature domain extracted`);
  assert.deepEqual([d.ranges[0].min, d.ranges[0].max], [c.min, c.max], `${c.id}: range normalised`);
  assert.equal(d.ranges[0].minInclusive, true, `${c.id}: lower endpoint included`);
  assert.equal(d.ranges[0].maxInclusive, true, `${c.id}: upper endpoint included`);
  assert.deepEqual(d.constraints.filter(x => x.kind === 'outside-range-action').map(x => [x.operator, x.value, x.outcome]), [
    ['<', c.min, 'Alarm rings'], ['>', c.max, 'Alarm rings']
  ], `${c.id}: outside alarm conditions linked to endpoints`);
  assert.equal(d.relationships[0].outcome, 'Alarm rings', `${c.id}: outcome relationship extracted`);
  const ep = result.testDesign.numericDimensions.find(x => x.varName === 'Temperature');
  assert.deepEqual(ep.rules.map(r => [r.min, r.max, r.valid]), [
    [null, Number((c.min - 0.01).toFixed(8)), false],
    [c.min, c.max, true],
    [Number((c.max + 0.01).toFixed(8)), null, false]
  ], `${c.id}: EP partitions generated from supplied values`);
  const r2q = R2Q.analyze(c.text);
  assert.equal(r2q.stories.length, 1, `${c.id}: R2Q keeps multiline requirement together`);
  assert.ok(r2q.stories[0].semanticModel.domains.some(x => x.name === 'Temperature'), `${c.id}: R2Q receives shared temperature model`);
}

assert.equal(semantic.version, '1.8.4');
console.log('PASS: v1.8.4 temperature generalisation, exact multiline input, variable thresholds, reversed bounds, decimal bounds, EP partitions and R2Q semantic handoff.');
