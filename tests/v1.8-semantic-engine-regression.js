'use strict';
const assert=require('node:assert/strict');
const S=require('../shared/quest-semantic-engine.js');
const cases=[
 ['temperature','Temperature must be valid between -10 and +10 Celsius. The system raises an alarm below -10 or above +10.',d=>d.some(x=>x.name==='Temperature'&&x.ranges.some(r=>r.min===-10&&r.max===10))],
 ['speed','If speed is 50 or less, do nothing. If speed is greater than 50 and up to 55, warn. If speed is greater than 55 and up to 60, fine. If speed is greater than 60, suspend the licence.',d=>d.some(x=>x.name.toLowerCase()==='speed'&&x.constraints.length>=3)],
 ['order number','Order numbers must be between 10,000 and 99,999 inclusive.',d=>d.some(x=>/order number/i.test(x.name)&&x.ranges.some(r=>r.min===10000&&r.max===99999))],
 ['resolution','Allowed video resolutions are 640x480, 1280x720, 1600x1200 and 1920x1080.',d=>d.some(x=>x.name==='Resolution'&&x.values.includes('640x480')&&x.type==='composite-discrete')],
 ['interest rate','For an amount below 100 USD, the interest rate is 5%. For an amount below 1000 USD, the interest rate is 8%. For an amount of 1000 USD or more, the interest rate is 10%.',d=>d.some(x=>/interest rate/i.test(x.name))],
 ['aircraft capacity','Available seats must be a positive integer up to the selected aircraft model capacity.',d=>d.some(x=>/capacity by aircraft/i.test(x.name)&&x.relationships.some(r=>r.kind==='dependent-constraint'))],
 ['integer field','The integer field must be between 1 and 15 inclusive.',d=>d.some(x=>/integer field/i.test(x.name)&&x.ranges.some(r=>r.min===1&&r.max===15))],
 ['employee bonus','Employee bonus depends on employment duration: up to 2 years receives 0%, more than 2 but less than 5 years receives 10%, 5 to 10 years receives 25%, and more than 10 years receives 35%. No negative bonus is allowed.',d=>d.some(x=>/employment duration/i.test(x.name))&&d.some(x=>/bonus percentage/i.test(x.name)&&x.values.includes('35%'))]
];
for(const [name,text,check] of cases){const d=S.extractRequirementDomains(text);assert.ok(check(d),`${name}: expected semantic interpretation; got ${JSON.stringify(d)}`);}
const composite=S.extractRequirementDomains('Allowed video resolutions are 640x480, 1280x720 and 1920x1080.').find(x=>x.name==='Resolution');assert.equal(composite.numeric,false,'composite resolution must not be treated as numeric interval');
const temp=S.extractRequirementDomains('Temperature must be valid between -10 and +10 Celsius.').find(x=>x.name==='Temperature');assert.equal(temp.dataType,'measurement');
const finance=S.extractRequirementDomains('For an amount below 100 USD, the interest rate is 5%. For an amount below 1000 USD, the interest rate is 8%. For an amount of 1000 USD or more, the interest rate is 10%.');assert.equal(finance.find(x=>x.name==='Amount').dataType,'currency');assert.equal(finance.find(x=>x.name==='Interest rate').dataType,'percentage');
const speed=S.extractRequirementDomains('If speed is 50 or less, do nothing. If speed is greater than 50 and up to 55, warn. If speed is greater than 55 and up to 60, fine. If speed is greater than 60, suspend the licence.');assert.equal(S.buildBlackBoxDimensions(speed).find(x=>x.varName==='Speed').rules.length,4,'speed thresholds should yield four reviewable bands');
const bonus=S.extractRequirementDomains('Employee bonus depends on employment duration: up to 2 years receives 0%, more than 2 but less than 5 years receives 10%, 5 to 10 years receives 25%, and more than 10 years receives 35%. No negative bonus is allowed.');assert.equal(S.buildBlackBoxDimensions(bonus).find(x=>x.varName==='Employment duration').rules.length,4);
const aircraft=S.extractRequirementDomains('Available seats must be a positive integer up to the selected aircraft model capacity.');assert.ok(aircraft.some(x=>x.name==='Available seats'&&x.dataType==='integer'));assert.ok(aircraft.some(x=>x.type==='dependent-count'));
const result=S.analyze('A customer places an order.');assert.ok(result.entities.includes('Customer')&&result.entities.includes('Order'),'entity candidates should be extracted');
const cat=S.extractRequirementDomains('Supported account types are Prepaid, Postpaid and Business. Unsupported account types are rejected.');const ep=S.buildCategoricalPartitions(cat);assert.ok(ep.some(x=>x.name==='Account type'&&x.validValues.includes('Prepaid')),'categorical values should create EP candidates');
console.log(`PASS: ${cases.length}/${cases.length} semantic challenge cases; composite type and entity extraction checks passed.`);
