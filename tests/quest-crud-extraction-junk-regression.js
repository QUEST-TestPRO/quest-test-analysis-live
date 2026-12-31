// CRUD extraction must name real things, not pieces of the sentence.
const assert=require('assert');
const q=require('../shared/quest-intelligence.js');
const read=story=>q.parseCrudStories(story);
const map=story=>{const s=read(story).suggestions;return Object.keys(s).sort().map(fn=>fn+'='+Object.entries(s[fn]).map(([e,o])=>e+':'+o.join('')).join(','));};

// Both built-in examples of the CRUD tool.
const event=read(`US-01: As a user, I want to browse available events and view their details so I can select an event to attend.
US-02: As a user, I want to book tickets for a selected event so I can reserve my seats.
US-03: As a user, I want to modify the ticket quantity or seat selection before payment if my plans change.
US-04: As a user, I want to cancel my booking when I can no longer attend.
US-05: As an admin, I want to create new events and update existing event schedules so the catalog stays accurate.`);
assert.deepStrictEqual(event.entities.slice().sort(),['Booking','Event','Event Schedule','Seat','Ticket']);
assert.deepStrictEqual(event.functions,['Browse Event','View Event','Book Tickets','Modify Ticket','Modify Seat','Cancel Booking','Create Event','Update Event Schedule']);
const ride=read(`US-01: As a rider, I want to request a trip with pickup and drop-off locations so a driver can accept my trip.
US-02: As a rider, I want to view my active and past trips so I can track my ride details.
US-03: As a rider, I want to update my trip destination while on the way so the fare recalculates.
US-04: As a rider, I want to cancel my ride before pickup if my plans change.
US-05: As a rider, I want to view my trip receipt and payment history after a ride.`);
assert.deepStrictEqual(ride.entities.slice().sort(),['Payment','Ride','Trip','Trip Destination','Trip Receipt']);
assert.deepStrictEqual(ride.functions,['Request Trip','View Trip','Update Trip Destination','Cancel Ride','View Trip Receipt','View Payment']);

// Several actions on one object, one action on several objects, pronouns, and "X of Y".
assert.deepStrictEqual(map('As a teacher, I want to create, edit and delete assignments so that students stay on track.'),['Create Assignment=Assignment:C','Delete Assignment=Assignment:D','Edit Assignment=Assignment:U']);
assert.deepStrictEqual(map('As a patient, I want to update my phone number and email address so that the clinic can reach me.'),['Update Email Address=Email Address:U','Update Phone Number=Phone Number:U']);
assert.deepStrictEqual(map('As a customer, I want to add items to my wishlist and remove them later.'),['Add Item=Item:C','Remove Item=Item:D']);
assert.deepStrictEqual(map('As a user, I want to view the status of my orders so that I know when they arrive.'),['View Order=Order:R']);
assert.deepStrictEqual(map('As a user, I want to delete my saved addresses.'),['Delete Address=Address:D']);
// Deleting "data" must not be written down as deleting the account named later in the sentence.
assert.deepStrictEqual(map('As a user, I want to delete all of my data and close my account.'),[]);
console.log('PASS: CRUD extraction returns clean entities and functions.');
