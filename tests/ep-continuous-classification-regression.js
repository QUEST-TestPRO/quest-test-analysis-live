'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../tools/black-box-techniques-lab.html'),'utf8');
function extract(name){const st=html.indexOf(`function ${name}(`);assert.notEqual(st,-1);const b=html.indexOf('{',st);let d=0,q=null,e=false,lc=false,bc=false;for(let i=b;i<html.length;i++){const c=html[i],n=html[i+1];if(lc){if(c==='\n')lc=false;continue;}if(bc){if(c==='*'&&n==='/'){bc=false;i++;}continue;}if(q){if(e){e=false;continue;}if(c==='\\'){e=true;continue;}if(c===q)q=null;continue;}if(c==='/'&&n==='/'){lc=true;i++;continue;}if(c==='/'&&n==='*'){bc=true;i++;continue;}if(c==='"'||c==="'"||c==='`'){q=c;continue;}if(c==='{')d++;else if(c==='}'&&--d===0)return html.slice(st,i+1);}throw Error(name);}
const a=html.indexOf('function normalizeUnicodeMath('),b=html.indexOf('function parseCaseStudyText(',a);
const code=[html.slice(a,b),extract('parseConditionRange'),extract('buildPartitionsFromRules'),extract('validateRules'),extract('findPartitionForValue'),extract('buildBvaCases'),extract('buildDomainCases')].join('\n');
const ctx={document:{getElementById(id){return {value:id==='inputVarName'?'Weight':'kg'};}}};vm.createContext(ctx);vm.runInContext(code,ctx);
const req=`1. Parcels weighing less than 0.5 kg are rejected.\n2. Parcels weighing from 0.5 kg up to 5 kg are classified as Small.\n3. Parcels weighing more than 5 kg and up to 15 kg are classified as Medium.\n4. Parcels weighing more than 15 kg and up to 30 kg are classified as Large.\n5. Parcels exceeding 30 kg are rejected.`;
assert.deepEqual(JSON.parse(JSON.stringify(ctx.parseConditionRange('from 0.5 kg up to 5 kg',0.1,true))),{min:0.5,max:5});
assert.deepEqual(JSON.parse(JSON.stringify(ctx.parseConditionRange('more than 5 kg and up to 15 kg',0.1,true))),{min:5.1,max:15});
assert.deepEqual(JSON.parse(JSON.stringify(ctx.parseConditionRange('exceeding 30 kg',0.1,true))),{min:30.1,max:null});
const parsed=ctx.parseCaseStudyTextCore(req,1);
assert.equal(parsed.rules.length,5,`five rules extracted: ${parsed.parseError||JSON.stringify(parsed.rules)}`);
assert.equal(parsed.metaUpdates.varName,'Weight');assert.equal(parsed.metaUpdates.unit,'kg');assert.equal(parsed.metaUpdates.step,0.1);
assert.deepEqual(JSON.parse(JSON.stringify(parsed.rules.map(r=>[r.min,r.max,r.output,r.valid,r.rawMin,r.rawMax,r.minInclusive,r.maxInclusive]))),[
 [0,0.4,'Rejected',false,null,0.5,true,false],
 [0.5,5,'Small',true,0.5,5,true,true],
 [5.1,15,'Medium',true,5,15,false,true],
 [15.1,30,'Large',true,15,30,false,true],
 [30.1,null,'Rejected',false,30,null,false,true]
]);
assert.equal(parsed.classificationModel.domainKind,'continuous-measurement');
assert.ok(parsed.classificationModel.assumptions.some(x=>x.includes('confirm the actual scale precision')));
const parts=ctx.buildPartitionsFromRules(parsed.rules,0.1,'Weight','kg');assert.equal(parts.length,5);
for(const [v,t] of [[0.4,'Invalid'],[0.5,'Valid'],[5,'Valid'],[5.1,'Valid'],[15,'Valid'],[15.1,'Valid'],[30,'Valid'],[30.1,'Invalid']]) assert.equal(ctx.findPartitionForValue(v,parts).type,t,`weight ${v}`);
const bva=ctx.buildBvaCases(parts,2,true,0.1);assert.ok(bva.length>=8);
for(const edge of [0.4,0.5,5,5.1,15,15.1,30,30.1]) assert.ok(bva.some(x=>Math.abs(x.val-edge)<1e-9),`BVA includes ${edge} kg`);
const domains=ctx.buildDomainCases(parts,'1x1',true,0.1);assert.ok(domains.length>0);
const validation=ctx.validateRules(parsed.rules,0.1,'Weight');assert.deepEqual(JSON.parse(JSON.stringify(validation.errors)),[]);
console.log('PASS: parcel continuous classification, unit extraction, exclusive/inclusive boundaries, decimal precision assumption, EP, BVA, Domain Testing, and no gaps/overlaps.');
