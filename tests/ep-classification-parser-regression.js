'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'../tools/black-box-techniques-lab.html'),'utf8');
function extractFunction(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.notEqual(start,-1,`function ${name} exists`);
  const brace = html.indexOf('{',start); let depth=0, quote=null, escape=false, lineComment=false, blockComment=false;
  for(let i=brace;i<html.length;i++){
    const c=html[i], n=html[i+1];
    if(lineComment){if(c==='\n')lineComment=false;continue;}
    if(blockComment){if(c==='*'&&n==='/'){blockComment=false;i++;}continue;}
    if(quote){if(escape){escape=false;continue;} if(c==='\\'){escape=true;continue;} if(c===quote)quote=null;continue;}
    if(c==='/'&&n==='/'){lineComment=true;i++;continue;} if(c==='/'&&n==='*'){blockComment=true;i++;continue;}
    if(c==='"'||c==="'"||c==='`'){quote=c;continue;}
    if(c==='{')depth++; else if(c==='}'&&--depth===0)return html.slice(start,i+1);
  }
  throw new Error(`could not extract ${name}`);
}
const parserStart=html.indexOf('function normalizeUnicodeMath(');
const parserEnd=html.indexOf('function parseCaseStudyText(',parserStart);
const parserBlock=html.slice(parserStart,parserEnd);
const code=[parserBlock,extractFunction('buildPartitionsFromRules'),extractFunction('validateRules'),extractFunction('findPartitionForValue'),extractFunction('buildBvaCases'),extractFunction('buildDomainCases')].join('\n');
const context={document:{getElementById(id){return {value: id==='inputVarName'?'Age':'years'};}}};
vm.createContext(context); vm.runInContext(code,context);
const requirement=`1. Customers younger than 18 years are not eligible.\n2. Customers aged 18 to 25 years are classified as Young Adults.\n3. Customers aged 26 to 60 years are classified as Adults.\n4. Customers aged 61 to 75 years are classified as Seniors.\n5. Customers older than 75 years are not eligible.`;
const parsed=context.parseCaseStudyTextCore(requirement,1);
assert.equal(parsed.rules.length,5,'all five classification rules extracted');
assert.equal(parsed.metaUpdates.varName,'Age');
assert.equal(parsed.metaUpdates.unit,'years');
assert.deepEqual(JSON.parse(JSON.stringify(parsed.rules.map(r=>[r.min,r.max,r.output,r.valid]))),[
 [0,17,'Not eligible',false],[18,25,'Young Adults',true],[26,60,'Adults',true],[61,75,'Seniors',true],[76,null,'Not eligible',false]
]);
const partitions=context.buildPartitionsFromRules(parsed.rules,1,'Age','years');
assert.deepEqual(JSON.parse(JSON.stringify(partitions.map(p=>[p.type,p.min,p.max,p.output]))),[
 ['Invalid',0,17,'Not eligible'],['Valid',18,25,'Young Adults'],['Valid',26,60,'Adults'],['Valid',61,75,'Seniors'],['Invalid',76,null,'Not eligible']
]);
const bva=context.buildBvaCases(partitions,2,true,1);
assert.ok(bva.length >= 6,'BVA cases generated from eligible boundaries');
assert.ok(bva.some(x=>x.val===18 && x.validity==='Valid'),'18 is tested as the lower eligible boundary');
assert.ok(bva.some(x=>x.val===17 && x.validity==='Invalid'),'17 is tested immediately below eligibility');
const domain=context.buildDomainCases(partitions,'1x1',true,1);
assert.ok(domain.length > 0,'domain test cases generated');
const validation=context.validateRules(parsed.rules,1,'Age');
assert.deepEqual(JSON.parse(JSON.stringify(validation.errors)),[]);
const expected = new Map([[17,'Invalid'],[18,'Valid'],[25,'Valid'],[26,'Valid'],[60,'Valid'],[61,'Valid'],[75,'Valid'],[76,'Invalid']]);
for(const [value,type] of expected){const p=partitions.find(x=>(x.min===null||value>=x.min)&&(x.max===null||value<=x.max));assert.equal(p?.type,type,`age ${value} classification`);}
const variants = [
  ['Applicants under 18 years are ineligible.\nApplicants aged 18 to 25 years are classified as Young Adults.\nApplicants aged 26 to 60 years are classified as Adults.\nApplicants aged 61 to 75 years are classified as Seniors.\nApplicants over 75 years are ineligible.', 5],
  ['People below 18 years are not eligible.\nPeople between 18 and 25 years are classified as Young Adults.\nPeople between 26 and 60 years are classified as Adults.\nPeople between 61 and 75 years are classified as Seniors.\nPeople above 75 years are not eligible.', 5]
];
for(const [text,count] of variants){const r=context.parseCaseStudyTextCore(text,1);assert.equal(r.rules.length,count,'alternate classification wording extracted');assert.equal(r.rules.filter(x=>x.valid===false).length,2,'both rejected classes remain invalid');}
console.log('PASS: classification EP, explicit valid/invalid outcomes, BVA generation, Domain Testing generation, alternate wording, continuous coverage, and no validation errors.');
