'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../tools/black-box-techniques-lab.html'),'utf8');
function extract(name){const st=html.indexOf(`function ${name}(`);assert.notEqual(st,-1);const b=html.indexOf('{',st);let d=0,q=null,e=false,lc=false,bc=false;for(let i=b;i<html.length;i++){const c=html[i],n=html[i+1];if(lc){if(c==='\\n')lc=false;continue;}if(bc){if(c==='*'&&n==='/'){bc=false;i++;}continue;}if(q){if(e){e=false;continue;}if(c==='\\\\'){e=true;continue;}if(c===q)q=null;continue;}if(c==='/'&&n==='/'){lc=true;i++;continue;}if(c==='/'&&n==='*'){bc=true;i++;continue;}if(c==='"'||c==="'"||c==='`'){q=c;continue;}if(c==='{')d++;else if(c==='}'&&--d===0)return html.slice(st,i+1);}throw Error(name);}
const a=html.indexOf('function normalizeUnicodeMath('),b=html.indexOf('function parseCaseStudyText(',a);
const code=[html.slice(a,b),...['buildPartitionsFromRules','validateRules','findPartitionForValue','buildBvaCases','buildDomainCases'].map(extract)].join('\\n');
const ctx={document:{getElementById(id){return {value:id==='inputVarName'?'Score':''};}}};vm.createContext(ctx);vm.runInContext(code,ctx);
const story=`User Story: As a student, I want my examination score classified into a grade so I can understand my academic performance.
Acceptance Criteria:
1. Scores below 0 or above 100 are rejected.
2. Scores from 0 to 49 are classified as Fail.
3. Scores from 50 to 64 are classified as Pass.
4. Scores from 65 to 79 are classified as Good.
5. Scores from 80 to 89 are classified as Very Good.
6. Scores from 90 to 100 are classified as Excellent.
7. Scores must be whole numbers.
8. Missing and non-numeric scores are rejected.`;
const parsed=ctx.parseCaseStudyTextCore(story,1);
assert.equal(parsed.parseError,undefined);
assert.equal(parsed.rules.length,5,'extract exactly five grade bands; skip disjunctive outer rejection');
assert.equal(parsed.metaUpdates.varName,'Score');
assert.equal(parsed.metaUpdates.unit,'');
assert.equal(parsed.metaUpdates.step,1);
assert.deepEqual(JSON.parse(JSON.stringify(parsed.rules.map(r=>[r.min,r.max,r.output,r.valid]))),[
[0,49,'Fail',true],[50,64,'Pass',true],[65,79,'Good',true],[80,89,'Very Good',true],[90,100,'Excellent',true]]);
const parts=ctx.buildPartitionsFromRules(parsed.rules,1,'Score','');
assert.equal(parts.length,7,'five valid grades plus lower and upper invalid partitions');
assert.deepEqual(JSON.parse(JSON.stringify(parts.map(p=>[p.type,p.min,p.max]))),[
['Invalid',null,-1],['Valid',0,49],['Valid',50,64],['Valid',65,79],['Valid',80,89],['Valid',90,100],['Invalid',101,null]]);
assert.deepEqual(JSON.parse(JSON.stringify(ctx.validateRules(parsed.rules,1,'Score').errors)),[]);
const bva=ctx.buildBvaCases(parts,2,true,1);
assert.ok(bva.length>0);for(const v of [-1,0,49,50,64,65,79,80,89,90,100,101])assert.ok(bva.some(x=>x.val===v),`BVA includes ${v}`);
const dom=ctx.buildDomainCases(parts,'1x1',true,1);
assert.ok(dom.length>0);assert.ok(dom.some(x=>x.pointType==='OUT'));assert.ok(dom.some(x=>x.pointType==='ON'));
console.log('PASS: Score classification parser, 7 EP partitions, zero validation errors, BVA and Domain generation.');
