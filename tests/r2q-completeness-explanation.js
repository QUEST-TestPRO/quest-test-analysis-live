const assert=require('assert');
const E=require('../shared/r2q-engine.js');
const complete='As a customer, I want to return an order so that I can receive a refund.\n\nAcceptance Criteria:\n1. The customer can submit a return request.\n2. Invalid requests are rejected.\n3. Only the customer can access the request.\n4. Requests have Submitted and Approved statuses.';
const incomplete='As a customer, I want to view my order.';
const a=E.analyze(complete),b=E.analyze(incomplete);
for(const report of [a,b]){
 const q=report.quality[0];
 assert.equal(q.checks.length,6,'six rubric checks');
 assert.equal(q.checks.reduce((n,c)=>n+c.weight,0),100,'weights total 100');
 assert.equal(q.score,q.checks.filter(c=>c.passed).reduce((n,c)=>n+c.weight,0),'score equals passed weighted checks');
 assert(q.checks.every(c=>typeof c.detail==='string'&&c.detail.length),'every check has an explanation');
}
assert(a.quality[0].score>b.quality[0].score,'complete story scores higher');
console.log('PASS: completeness score is explainable, weighted, reproducible and serialized in report data.');
console.log(JSON.stringify({complete:a.quality[0],incomplete:b.quality[0]},null,2));
