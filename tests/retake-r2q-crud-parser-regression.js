'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'shared/quest-intelligence.js'), 'utf8');
const context = {};
vm.createContext(context); vm.runInContext(source, context);
const story = `User Story: As a student, I want to retake failed examinations so I can improve my academic results.
Acceptance Criteria:
1. Students scoring below 50% qualify for a retake.
2. Each student can attempt one retake per examination.
3. Retakes must be completed within 30 days of the original result.
4. Students who passed the original examination cannot request a retake.
5. The system records the original and retake scores separately.`;
const q = context.QUEST_INTELLIGENCE;
const domains = q.extractRequirementDomains(story);
assert.equal(domains.length, 5);
for (const name of ['Examination score','Retake attempts per examination','Days since original result','Original examination outcome','Score record type']) assert.ok(domains.some(d=>d.name===name), `Missing domain ${name}`);
const score = domains.find(d=>d.name==='Examination score');
assert.equal(score.values[0].operator, '<'); assert.equal(score.values[0].value, 50); assert.equal(score.unit.trim(), '%');
const attempts = domains.find(d=>d.name==='Retake attempts per examination');
assert.deepEqual(JSON.parse(JSON.stringify(attempts.values)), [{operator:'<=',value:1},{operator:'>=',value:0}]);
const deadline = domains.find(d=>d.name==='Days since original result');
assert.equal(deadline.values[1].value, 30);
const seededDimensions = q.buildBlackBoxDimensions(domains);
assert.equal(seededDimensions.length, 3, 'EP editor should be seeded with score, attempts and deadline numeric domains');
for (const name of ['Examination score','Retake attempts per examination','Days since original result']) assert.ok(seededDimensions.some(d=>d.varName===name), `Missing EP editor domain ${name}`);
const crud = q.parseCrudStories(story);
assert.equal(crud.summary.acceptanceCriteria, 5);
for (const name of ['Student','Examination','Retake','Examination Result']) assert.ok(crud.stories[0].entities.includes(name), `Missing entity ${name}`);
for (const name of ['Determine retake eligibility from examination score','Enforce retake attempt limit per examination','Enforce retake completion deadline','Prevent retake requests for passed examinations','Record original and retake scores separately']) assert.ok(crud.stories[0].businessOperations.some(x=>x.name===name), `Missing business function ${name}`);
const review = q.inspectRequirement(story);
assert.ok(review.findings.some(f=>f.message.includes('exactly 50%')));
assert.ok(review.findings.some(f=>f.message.includes('30-day deadline')));
assert.ok(review.findings.some(f=>f.message.includes('one-retake rule')));
console.log('PASS: retake story semantic domains, CRUD business functions and R2Q clarification findings.');
