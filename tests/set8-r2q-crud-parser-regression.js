'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const context = {};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'shared/quest-intelligence.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(root, 'shared/r2q-engine.js'), 'utf8'), context);
const q = context.QUEST_INTELLIGENCE;
const r2q = context.QUEST_R2Q_ENGINE;
const raw = fs.readFileSync(path.join(__dirname, 'fixtures/SET8-15-EP-BVA-Domain-Stories.txt'), 'utf8');
const blocks = raw.split(/(?=^### US-)/m).filter(x => /^### US-/.test(x));
assert.equal(blocks.length, 15, 'Set 8 must contain 15 independent stories');
const byId = Object.fromEntries(blocks.map(b => [b.match(/^### (US-\d+)/)[1], b]));
const expected = {
  'US-241':['Age'], 'US-242':['Weight','Parcel category'], 'US-243':['Examination score'],
  'US-244':['Account type','Account status'], 'US-245':['Payment method'],
  'US-246':['Days before expiry','Days after expiry','National ID length'],
  'US-247':['Transfer amount','Daily transfer total'], 'US-248':['Ticket quantity'],
  'US-249':['Stay duration'], 'US-250':['File size','File count','File format'],
  'US-251':['Age','Household income','Loan amount','Credit score'],
  'US-252':['Weight','Delivery distance'], 'US-253':['GPA','Household income'],
  'US-254':['Age','Driving experience','Vehicle category'],
  'US-255':['Age','Coverage type','Base annual premium']
};
for (const [id, names] of Object.entries(expected)) {
  const domains = q.extractRequirementDomains(byId[id]);
  for (const name of names) assert.ok(domains.some(d => d.name === name), `${id}: missing domain ${name}`);
  const numeric = q.buildBlackBoxDimensions(domains);
  assert.ok(numeric.every(d => d.rules.length > 0 && d.varName), `${id}: generated numeric domains must have named, populated partitions`);
}
const allDomains = blocks.flatMap(b => q.extractRequirementDomains(b));
assert.ok(allDomains.some(d => d.type === 'categorical'));
assert.ok(allDomains.some(d => d.type === 'temporal-duration'));
assert.ok(allDomains.some(d => d.type === 'integer-exact'));
assert.ok(allDomains.some(d => d.type === 'numeric-range'));
const crud = q.parseCrudStories(raw);
assert.equal(crud.summary.stories, 15);
assert.equal(crud.summary.acceptanceCriteria, 122);
assert.equal(crud.summary.unmappedStories, 0);
assert.ok(crud.summary.businessOperations >= 35, 'AC-derived business operations should be extracted across the set');
assert.ok(!crud.entities.includes('Requirement'), 'Generic requirement label must not be promoted as an entity');
const analysis = r2q.analyze(raw);
assert.equal(analysis.summary.totalStories, 15);
assert.equal(analysis.summary.structuredStories, 15);
assert.equal(analysis.summary.totalAcceptanceCriteria, 122);
for (const id of ['US-241','US-242','US-243','US-246','US-247','US-248','US-249','US-250','US-251','US-252','US-253','US-254','US-255']) {
  const story = analysis.stories.find(s => s.id === id);
  assert.ok(story.techniques.some(t => t.techniqueId === 'bva' || t.techniqueId === 'domain'), `${id}: expected data-based technique recommendation`);
}
for (const id of ['US-241','US-242','US-243','US-244','US-245','US-250','US-251','US-252','US-253','US-254','US-255']) {
  const story = analysis.stories.find(s => s.id === id);
  assert.ok(story.techniques.some(t => t.techniqueId === 'ep'), `${id}: expected EP recommendation`);
}
console.log('PASS: Set 8 — 15 stories / 122 ACs; typed domain extraction, EP/BVA/Domain recommendations, CRUD candidate extraction and R2Q semantic integration.');
