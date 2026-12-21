'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
require('../shared/quest-intelligence.js');
const semantic = require('../shared/quest-semantic-engine.js');
const R2Q = require('../shared/r2q-engine.js');

const samples = {
  temperature: 'A temperature unit holds the temperature between 10 and -10 Celsius, if the temp drops below -10 or arise above 10 then an alarm rings',
  speed: 'A speed control and reporting system has the following characteristics: If you drive 50 km/h or less, nothing will happen. If you drive faster than 50 km/h, but 55 km/h or less, you will be warned. If you drive faster than 55 km/h but not more than 60 km/h, you will be fined. If you drive faster than 60 km/h, your driving license will be suspended.',
  order: 'Order numbers on a stock control system can range between 10,000 and 99,999 inclusive',
  resolution: 'A video application has the following requirement: The application shall allow playing a video on the following display sizes: 640x480 / 1280x720 / 1600x1200 / 1920x1080',
  interest: 'A banking system calculates interest rate for saving accounts as follows: 5% for amounts less than 100 USD, 8% for less than 1,000 USD, and 10% for 1,000 USD or more.',
  aircraft: 'In a flight reservation system, the number of available seats in each plane model is an input. A plane may have any positive number of available seats, up to the given capacity of the plane.',
  integer: 'An integer field shall contain values from and including 1 to and including 15',
  bonus: 'An employee’s bonus is to be calculated. It cannot become negative, but it can be calculated to zero. The bonus is based on the duration of the employment. An employee can be employed for less than or equal to 2 years, more than 2 years but less than 5 years, 5 to 10 years, or longer than 10 years. Depending on this period of employment, an employee will get either no bonus or a bonus of 10%, 25% or 35%.'
};
const domains = Object.fromEntries(Object.entries(samples).map(([key, text]) => [key, semantic.extractRequirementDomains(text)]));
const find = (key, name) => domains[key].find(d => d.name === name);

// Strict speed boundaries become adjacent, non-overlapping EP ranges at Δ=0.01.
const speed = semantic.buildBlackBoxDimensions(domains.speed)[0];
assert.deepEqual(speed.rules.map(r => [r.min, r.max]), [[null, 50], [50.01, 55], [55.01, 60], [60.01, null]]);
assert.deepEqual(speed.rules.map(r => r.output), ['No action', 'Warning', 'Fine', 'Driving licence suspended']);
assert.ok(speed.rules.every(r => r.valid === true));
assert.equal(speed.rules[1].semanticMinInclusive, false);
assert.equal(speed.rules[1].semanticMin, 50);

// Temperature has two invalid alarm classes and one inclusive valid class.
const temperature = semantic.buildBlackBoxDimensions(domains.temperature)[0];
assert.deepEqual(temperature.rules.map(r => [r.min, r.max, r.valid]), [[null, -10.01, false], [-10, 10, true], [10.01, null, false]]);
assert.equal(temperature.rules[0].semanticMax, -10);
assert.equal(temperature.rules[2].semanticMin, 10);

// Explicitly inclusive integer bounds include correct invalid exterior classes.
for (const key of ['order', 'integer']) {
  const dim = semantic.buildBlackBoxDimensions(domains[key])[0];
  assert.equal(dim.rules.filter(r => r.valid).length, 1, `${key}: exactly one valid partition`);
  assert.equal(dim.rules.filter(r => r.valid === false).length, 2, `${key}: two invalid exterior partitions`);
}
assert.deepEqual(semantic.buildBlackBoxDimensions(domains.integer)[0].rules.map(r => [r.min, r.max]), [[null, 0], [1, 15], [16, null]]);

// Exercise the actual EP editor partition builder from the HTML, including invalid-rule propagation.
const epHtml = fs.readFileSync(require.resolve('../tools/black-box-techniques-lab.html'), 'utf8');
const fnStart = epHtml.indexOf('function buildPartitionsFromRules(');
const fnEnd = epHtml.indexOf('function findPartitionForValue(', fnStart);
assert.ok(fnStart >= 0 && fnEnd > fnStart, 'EP partition builder exists in the tool');
const epBuilderSource = epHtml.slice(fnStart, fnEnd);
const validateStart = epHtml.indexOf('function validateRules(');
const validateEnd = epHtml.indexOf('function validateParsedDimensions(', validateStart);
assert.ok(validateStart >= 0 && validateEnd > validateStart, 'EP range validator exists in the tool');
const epValidatorSource = epHtml.slice(validateStart, validateEnd);
const epSandbox = {
  addStep: (value, count, step) => Number((Number(value) + count * step).toFixed(8)),
  snapToStep: (value, step) => Number((Math.round(value / step) * step).toFixed(8)),
  formatVal: value => String(value)
};
const ownerStart = epHtml.indexOf('function findPartitionForValue(');
const domainCasesStart = epHtml.indexOf('function buildDomainCases(', ownerStart);
assert.ok(ownerStart >= 0 && domainCasesStart > ownerStart, 'EP BVA ownership helpers exist in the tool');
const bvaSource = epHtml.slice(ownerStart, domainCasesStart);
vm.runInNewContext(epValidatorSource + '\n' + epBuilderSource + '\n' + bvaSource + '\nthis.actualValidateRules = validateRules; this.actualBuildPartitionsFromRules = buildPartitionsFromRules; this.actualBuildBvaCases = buildBvaCases;', epSandbox);
assert.equal(epSandbox.actualValidateRules(speed.rules, 0.01, 'Speed').errors.length, 0, 'speed strict-boundary partitions must not overlap');
const actualTempParts = epSandbox.actualBuildPartitionsFromRules(temperature.rules, 0.01, 'Temperature', '°C');
assert.deepEqual(JSON.parse(JSON.stringify(actualTempParts.map(p => [p.type, p.min, p.max]))), [['Invalid', null, -10.01], ['Valid', -10, 10], ['Invalid', 10.01, null]]);
const actualSpeedParts = epSandbox.actualBuildPartitionsFromRules(speed.rules, 0.01, 'Speed', 'km/h');
assert.deepEqual(JSON.parse(JSON.stringify(actualSpeedParts.map(p => [p.type, p.min, p.max]))), [['Valid', null, 50], ['Valid', 50.01, 55], ['Valid', 55.01, 60], ['Valid', 60.01, null]]);
const tempBva = epSandbox.actualBuildBvaCases(actualTempParts, 3, true, 0.01);
const tempBoundaryOwners = tempBva.filter(p => [-10.01, -10, 10, 10.01].includes(p.val)).map(p => [p.val, p.validity]);
assert.deepEqual(JSON.parse(JSON.stringify(tempBoundaryOwners)), [[-10.01, 'Invalid'], [-10, 'Valid'], [10, 'Valid'], [10.01, 'Invalid']]);
const speedBva = epSandbox.actualBuildBvaCases(actualSpeedParts, 3, true, 0.01);
const speedBoundaryOwners = speedBva.filter(p => [50, 50.01, 55, 55.01, 60, 60.01].includes(p.val)).map(p => [p.val, p.output]);
assert.deepEqual(JSON.parse(JSON.stringify(speedBoundaryOwners)), [[50, 'No action'], [50.01, 'Warning'], [55, 'Warning'], [55.01, 'Fine'], [60, 'Fine'], [60.01, 'Driving licence suspended']]);
assert.match(speed.notes, /default Δ 0\.01 is provisional/i);

// Composite values stay categorical and intact.
const categorical = semantic.buildCategoricalPartitions(domains.resolution);
assert.equal(categorical.length, 1);
assert.deepEqual(categorical[0].validValues, ['640x480', '1280x720', '1600x1200', '1920x1080']);
assert.equal(semantic.analyze(samples.resolution).testDesign.categoricalPartitions.length, 1);

// Interest tiers form a decision-table candidate with explicit evidence and outcomes.
const interestModel = semantic.analyze(samples.interest).testDesign.decisionTable;
assert.equal(interestModel.status, 'ready');
assert.equal(interestModel.sourceDomain, 'Amount');
assert.deepEqual(interestModel.actions, ['5% interest', '8% interest', '10% interest']);
assert.deepEqual(interestModel.rules.map(r => r.conditionValue), ['< 100 USD', '>= 100 USD and < 1000 USD', '>= 1000 USD']);
assert.match(interestModel.notes, /inferred/i);

// Speed also creates decision rules; missing bonus mapping must never create fabricated rules.
assert.equal(semantic.analyze(samples.speed).testDesign.decisionTable.status, 'ready');
const bonusTable = semantic.analyze(samples.bonus).testDesign.decisionTable;
assert.equal(bonusTable.status, 'incomplete');
assert.match(bonusTable.reason, /mapping is incomplete/i);
assert.equal(find('bonus', 'Bonus Percentage').relationships[0].status, 'Incomplete mapping');

// Plane capacity remains a dependency and is deliberately excluded from numeric editor math.
const aircraftDimension = semantic.buildBlackBoxDimensions(domains.aircraft)[0];
assert.equal(aircraftDimension.reviewOnly, true);
assert.deepEqual(aircraftDimension.rules, []);
assert.equal(aircraftDimension.dependency, 'Plane Model Capacity');
assert.match(aircraftDimension.notes, /until the selected parent value/i);

// R2Q receives the same semantic model and recommends decision-table testing for outcome bands.
const r2q = R2Q.analyze(samples.speed);
assert.ok(r2q.stories[0].semanticModel.domains.some(d => d.name === 'Speed'));
assert.ok(r2q.stories[0].techniques.some(t => t.name === 'Decision Table Testing'));
assert.equal(semantic.version, '1.8.3');
const decisionHtml = fs.readFileSync(require.resolve('../tools/decision-table.html'), 'utf8');
assert.match(decisionHtml, /btnImportSemanticRequirement/);
assert.match(decisionHtml, /buildDecisionTableModel|candidate\.condition\.values/);
const epToolHtml = fs.readFileSync(require.resolve('../tools/black-box-techniques-lab.html'), 'utf8');
assert.match(epToolHtml, /composite-discrete/);
assert.match(epToolHtml, /curr\.valid === false \? 'Invalid' : 'Valid'/);
console.log('PASS: v1.8.2 strict-boundary EP, invalid classes, categorical handoff, decision-table candidates, incomplete mapping safeguards, dependent-bound safeguards, and R2Q integration.');
