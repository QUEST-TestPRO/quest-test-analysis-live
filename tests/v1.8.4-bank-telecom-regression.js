'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const c={};vm.createContext(c);
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../shared/quest-intelligence.js'),'utf8'),c);
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../shared/quest-semantic-engine.js'),'utf8'),c);
const q=c.QUEST_INTELLIGENCE;

const banking=`User Story: As a bank customer, I want to transfer money to another account.
Acceptance Criteria:
1. The minimum transfer amount is 100 EGP.
2. The maximum individual transfer amount is 50,000 EGP.
3. The daily cumulative transfer limit is 100,000 EGP.`;
const bd=q.extractRequirementDomains(banking);
const per=bd.find(d=>d.name==='Transfer amount');
const daily=bd.find(d=>d.name==='Daily transfer total');
assert.ok(per,'Per-transaction transfer amount must be extracted');
assert.deepEqual(JSON.parse(JSON.stringify(per.ranges[0])),{min:100,max:50000,minInclusive:true,maxInclusive:true,source:'The minimum transfer amount is 100 EGP. | The maximum individual transfer amount is 50,000 EGP.'});
assert.ok(daily,'Daily cumulative limit must remain a separate domain');
assert.equal(daily.ranges[0].max,100000);
assert.ok(per.relationships.some(r=>r.kind==='distinct-limit-scope'));

const sameLine=`As a customer, I can transfer funds. The minimum transfer amount is 250 EGP and the maximum individual transfer amount is 25,000 EGP.`;
const same=q.extractRequirementDomains(sameLine).find(d=>d.name==='Transfer amount');
assert.ok(same);
assert.equal(same.ranges[0].min,250);
assert.equal(same.ranges[0].max,25000);

const mobile=`User Story: As a subscriber, I want to purchase a mobile data bundle.
Acceptance Criteria:
1. Available bundles are 1 GB, 5 GB and 10 GB.
2. Each bundle expires after 30 days.`;
const md=q.extractRequirementDomains(mobile);
const size=md.find(d=>d.name==='Data bundle size');
const validity=md.find(d=>d.name==='Bundle validity');
assert.ok(size,'Discrete data bundle sizes must be extracted');
assert.deepEqual(JSON.parse(JSON.stringify(size.values)),[{value:1,unit:'GB'},{value:5,unit:'GB'},{value:10,unit:'GB'}]);
assert.equal(size.numeric,false,'Discrete package options must not become a continuous numeric range');
assert.ok(validity,'Bundle validity must be extracted');
assert.equal(validity.ranges[0].max,30);
assert.equal(validity.unit,'days');
assert.match(validity.notes,/expiry occurs/i);

const r2q=q.semanticAnalyze(mobile);
assert.ok(r2q.testDesign.categoricalPartitions.some(p=>p.name==='Data bundle size'));
assert.ok(r2q.testDesign.numericDimensions.some(p=>p.varName==='Bundle validity'));
const crud=q.parseCrudStories(banking);
assert.ok(crud.semanticModel.domains.some(d=>d.name==='Transfer amount'),'CRUD must receive the shared transfer domain');
assert.ok(crud.semanticModel.domains.some(d=>d.name==='Daily transfer total'),'CRUD must retain the daily cumulative limit');
console.log('PASS: banking per-transfer and daily limits remain distinct; same-line limits parse correctly; mobile bundle sizes remain discrete; expiry is reviewable; R2Q test-design handoff is present.');
