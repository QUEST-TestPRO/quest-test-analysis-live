const assert=require('assert');
const E=require('../shared/r2q-engine.js');
const input=`User Story: As a customer, I want to manage my profile easily so I can keep my information updated.
Acceptance Criteria:
1. Customers should be able to update their personal information.
2. The system should support different types of profile information.
3. Profile updates should happen quickly.
4. Invalid information should not be accepted.
5. The system should notify customers when important changes occur.`;
const r=E.analyze(input);
assert.equal(r.summary.totalStories,1,'heading-only User Story: must not cause input to be discarded');
const s=r.stories[0];
assert.equal(s.actor,'customer');
assert.match(s.goal,/manage my profile/i);
assert.match(s.benefit,/keep my information updated/i);
assert.equal(s.acceptanceCriteriaCount,5);
assert(s.whatIsMissing.some(x=>/Profile fields are not identified/.test(x.kind)));
assert(s.whatIsMissing.some(x=>/Profile information types are ambiguous/.test(x.kind)));
assert(s.whatIsMissing.some(x=>/Profile validation rules are unspecified/.test(x.kind)));
assert(s.whatIsMissing.some(x=>/Profile update performance is not measurable/.test(x.kind)));
assert(s.whatIsMissing.some(x=>/Profile change notification rules are incomplete/.test(x.kind)));
assert(s.techniques.some(x=>x.name==='Use Case Testing'));
assert(s.techniques.every(x=>x.evidence),'all recommended techniques must include evidence');
console.log(JSON.stringify({stories:r.summary.totalStories,actor:s.actor,goal:s.goal,benefit:s.benefit,criteria:s.acceptanceCriteriaCount,missing:s.whatIsMissing.map(x=>x.kind),techniques:s.techniques.map(x=>x.name)},null,2));
