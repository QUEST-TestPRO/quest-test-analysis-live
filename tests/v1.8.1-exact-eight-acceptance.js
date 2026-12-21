'use strict';
const assert=require('node:assert/strict');
require('../shared/quest-intelligence.js');
const semantic=require('../shared/quest-semantic-engine.js');
const R2Q=require('../shared/r2q-engine.js');
const I=global.QUEST_INTELLIGENCE;
const cases=[
 ['temperature','A temperature unit holds the temperature between 10 and -10 Celsius, if the temp drops below -10 or arise above 10 then an alarm rings'],
 ['speed','A speed control and reporting system has the following characteristics: If you drive 50 km/h or less, nothing will happen. If you drive faster than 50 km/h, but 55 km/h or less, you will be warned. If you drive faster than 55 km/h but not more than 60 km/h, you will be fined. If you drive faster than 60 km/h, your driving license will be suspended.'],
 ['order','Order numbers on a stock control system can range between 10,000 and 99,999 inclusive'],
 ['resolution','A video application has the following requirement: The application shall allow playing a video on the following display sizes: 640x480 / 1280x720 / 1600x1200 / 1920x1080'],
 ['interest','A banking system calculates interest rate for saving accounts as follows: 5% for amounts less than 100 USD, 8% for less than 1,000 USD, and 10% for 1,000 USD or more.'],
 ['aircraft','In a flight reservation system, the number of available seats in each plane model is an input. A plane may have any positive number of available seats, up to the given capacity of the plane.'],
 ['integer','An integer field shall contain values from and including 1 to and including 15'],
 ['bonus','An employee’s bonus is to be calculated. It cannot become negative, but it can be calculated to zero. The bonus is based on the duration of the employment. An employee can be employed for less than or equal to 2 years, more than 2 years but less than 5 years, 5 to 10 years, or longer than 10 years. Depending on this period of employment, an employee will get either no bonus or a bonus of 10%, 25% or 35%.']
];
const get=(domains,name)=>domains.find(d=>d.name===name);
for(const [id,text] of cases){
 const domains=semantic.extractRequirementDomains(text);
 const r=R2Q.analyze(text);
 assert.equal(r.stories.length,1,`${id}: R2Q accepts standalone requirement`);
 assert.ok(r.stories[0].semanticModel?.domains?.length,`${id}: R2Q receives semantic model`);
 const r2qDomains=r.stories[0].semanticModel.domains;
 assert.deepEqual(r2qDomains.filter(d=>d.type!=='entity-catalogue').map(d=>d.name),domains.filter(d=>d.type!=='entity-catalogue').map(d=>d.name),`${id}: R2Q and shared engine agree`);
 const dims=I.buildBlackBoxDimensions(domains);
 if(['temperature','speed','order','interest','aircraft','integer','bonus'].includes(id))assert.ok(dims.length,`${id}: EP numeric editor receives a dimension`);
 if(id==='temperature'){const d=get(domains,'Temperature');assert.deepEqual([d.ranges[0].min,d.ranges[0].max,d.ranges[0].minInclusive,d.ranges[0].maxInclusive],[-10,10,true,true]);assert.equal(d.relationships[0].outcome,'Alarm rings');assert.equal(dims[0].rules.length,3,'temperature EP must include valid interval and both alarm partitions');assert.ok(dims[0].rules.filter(r=>r.valid===false).length===2);}
 if(id==='speed'){const d=get(domains,'Speed');assert.equal(d.ranges.length,4);assert.deepEqual(d.ranges.map(x=>x.outcome),['No action','Warning','Fine','Driving licence suspended']);assert.deepEqual(d.ranges.map(x=>[x.min,x.max,x.minInclusive,x.maxInclusive]),[[null,50,false,true],[50,55,false,true],[55,60,false,true],[60,null,false,false]]);assert.equal(dims[0].rules.length,4);}
 if(id==='order'){const d=get(domains,'Order Number');assert.deepEqual([d.ranges[0].min,d.ranges[0].max],[10000,99999]);}
 if(id==='resolution'){const d=get(domains,'Display Resolution');assert.equal(d.type,'composite-discrete');assert.deepEqual(d.values,['640x480','1280x720','1600x1200','1920x1080']);assert.equal(semantic.buildCategoricalPartitions(domains)[0].validValues.length,4);}
 if(id==='interest'){const d=get(domains,'Amount');assert.equal(d.ranges.length,3);assert.equal(d.ranges[1].min,100);assert.equal(d.ranges[1].max,1000);assert.match(d.notes,/inferred/i);assert.ok(get(domains,'Interest rate').relationships.length===3);}
 if(id==='aircraft'){const d=get(domains,'Available seats');assert.equal(d.dataType,'integer');assert.ok(d.constraints.some(c=>c.kind==='dependent-upper-bound'&&c.value==='Plane Model Capacity'));}
 if(id==='integer'){const d=get(domains,'Integer Field');assert.deepEqual([d.ranges[0].min,d.ranges[0].max,d.ranges[0].minInclusive,d.ranges[0].maxInclusive],[1,15,true,true]);assert.equal(dims[0].rules.length,3,'integer EP must include valid and two outside partitions');}
 if(id==='bonus'){const d=get(domains,'Employment duration');assert.equal(d.ranges.length,4);assert.deepEqual(d.ranges.map(x=>[x.min,x.max,x.minInclusive,x.maxInclusive]),[[null,2,false,true],[2,5,false,false],[5,10,true,true],[10,null,false,false]]);const b=get(domains,'Bonus Percentage');assert.deepEqual(b.values,['0%','10%','25%','35%']);assert.equal(b.relationships[0].status,'Incomplete mapping');}
 const tech=r.stories[0].techniques.map(t=>t.name);
 if(['temperature','speed','order','integer','aircraft','bonus'].includes(id))assert.ok(tech.includes('Boundary Value Analysis'),`${id}: R2Q recommends BVA`);
 if(['resolution'].includes(id))assert.ok(tech.includes('Equivalence Partitioning'),`${id}: R2Q recommends EP`);
}
// CRUD also consumes the same typed model for dependent business inputs.
const crud=I.parseCrudStories(cases[5][1]);
assert.ok(crud.semanticModel.domains.some(d=>d.name==='Available seats'&&d.type==='dependent-integer-range'));
console.log('PASS: all 8 exact-wording semantic acceptance examples; R2Q and EP hand-off verified; CRUD dependent-domain integration verified.');
