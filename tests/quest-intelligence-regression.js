'use strict';
const assert=require('node:assert/strict');
const intel=require('../shared/quest-intelligence.js');
// CRUD: explicit actions and objects are extracted; broad "manage" does not become fake CRUD.
const crud=intel.parseCrudStories(`US-01: As a customer, I want to search for products so that I can find suitable items.
Acceptance Criteria:
1. Customers can view product details.
2. Customers can add products to the cart.
3. Customers can update the cart quantity.
4. Customers can remove products from the cart.

US-02: As a customer, I want to manage my profile easily so I can keep my information updated.`);
assert.equal(crud.stories.length,2);
assert(crud.entities.some(x=>/product/i.test(x)));
assert(crud.functions.some(x=>/search/i.test(x)));
assert(crud.functions.some(x=>/view/i.test(x)));
assert(crud.functions.some(x=>/add/i.test(x)));
assert(crud.functions.some(x=>/update/i.test(x)));
assert(crud.functions.some(x=>/remove/i.test(x)));
assert(!Object.keys(crud.suggestions).some(x=>/^Manage/i.test(x)));
assert(crud.warnings.some(x=>/too broad/i.test(x.message)));
// Requirement intelligence: vague and unmeasurable language is surfaced with evidence.
const req=intel.inspectRequirement('The application should respond quickly and provide an easy, intuitive experience.');
assert(req.findings.some(x=>x.type==='ambiguity'&&/quickly/i.test(x.evidence)));
assert(req.findings.some(x=>x.type==='ambiguity'&&/easy|intuitive/i.test(x.evidence)));
// Business rule intelligence: conditions without outcomes and vague targets are flagged.
const br=intel.inspectBusinessRule('If the customer has a high balance, the system should process the request quickly.');
assert(br.conditionCount>0);
assert(br.findings.some(x=>x.type==='vague-rule'));
// Numeric conditions and dimensions are identified without changing the original rule text.
const numeric=intel.inspectBusinessRule('Age >= 18 AND Monthly Income <= 50000 EGP; approve eligible applications.');
assert(numeric.conditions.length>=2);
assert(numeric.dimensions.some(x=>/Age/i.test(x)));
assert(numeric.dimensions.some(x=>/Monthly Income/i.test(x)));
// Contextual entity recovery is marked as inferred, not falsely labelled explicit.
const profile=intel.parseCrudStories('As a customer, I want to manage my profile easily.\nAcceptance Criteria:\n1. Customers can update their personal information.');
assert(profile.entities.includes('Profile'));
assert(profile.stories[0].functions.some(x=>x.classification==='Inferred from story context'));
// R2Q consumes the shared review layer when both modules are loaded in browser order.
global.QUEST_INTELLIGENCE=intel;
const r2q=require('../shared/r2q-engine.js');
const report=r2q.analyze('As a customer, I want to manage my profile easily so I can keep my information updated.\nAcceptance Criteria:\n1. Profile updates should happen quickly.');
assert(report.stories[0].intelligenceReview);
assert(report.stories[0].intelligenceReview.findings.some(x=>/quickly/i.test(x.evidence||'')));
console.log('PASS: QUEST shared intelligence regression');
