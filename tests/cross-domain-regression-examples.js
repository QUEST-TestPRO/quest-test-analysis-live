'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const c={};vm.createContext(c);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../shared/quest-intelligence.js'),'utf8'),c);
const q=c.QUEST_INTELLIGENCE;
const transport=`User Story: As a traveller, I want to reserve airport transportation so I can reach my destination conveniently.
Acceptance Criteria:
1. Customers can select Sedan, SUV or Minibus vehicles.
2. Sedans accommodate up to 3 passengers.
3. SUVs accommodate up to 6 passengers.
4. Minibuses accommodate up to 12 passengers.
5. The system rejects bookings when the passenger count exceeds vehicle capacity.`;
const td=q.extractRequirementDomains(transport);
assert.ok(td.some(d=>d.name==='Vehicle type'&&d.values.includes('SUV')));
const capacity=td.find(d=>d.name==='Vehicle passenger capacity');
assert.deepEqual(JSON.parse(JSON.stringify(capacity.values.map(x=>[x.category,x.capacity]))),[['Sedan',3],['SUV',6],['Minibus',12]]);
const lounge=`User Story: As a passenger, I want to reserve airport lounge access so I can relax before departure.
Acceptance Criteria:
1. Lounge access is available for passengers with confirmed flights.
2. Standard access costs 500 EGP.
3. Premium access costs 900 EGP.
4. Reservations can be made up to 24 hours before departure.
5. Successful payments generate lounge access vouchers.`;
const ld=q.extractRequirementDomains(lounge);
for(const name of ['Flight confirmation','Lounge access type','Lounge access price','Booking lead time','Payment outcome'])assert.ok(ld.some(d=>d.name===name),`Missing lounge domain ${name}`);
const price=ld.find(d=>d.name==='Lounge access price');
assert.deepEqual(JSON.parse(JSON.stringify(price.values.map(x=>[x.accessType,x.price]))),[['Standard',500],['Premium',900]]);
assert.ok(ld.find(d=>d.name==='Booking lead time').notes.includes('Clarify'));
console.log('PASS: transportation capacity is retained as a vehicle-type dependency; lounge eligibility, access type, type-price mapping, booking time and payment outcome are extracted.');
