# QUEST Shared Parser Benchmark v1.0

**Purpose:** A shared, domain-diverse evaluation corpus for R2Q and the specialist QUEST parsers.

**Coverage:** 100 stories, 20 each across telecom, banking, healthcare, e-commerce and software testing. Every story includes acceptance criteria and a curated expected-result annotation.

## Evaluation rules

- Use the same original story text and acceptance criteria for each applicable parser.
- Evaluate each parser only against its own expected output categories.
- Applicability is a curated R2Q-level expectation; it is not a requirement that every parser produce output for every story.
- Explicit, inferred and unspecified information must remain distinguishable.
- A business operation must not be forced into CRUD.
- Candidate parameter values are not automatically approved base choices.
- The labels are a curated starting baseline and require domain-expert review before being treated as a final gold standard.

## Telecom

### TEL-01

As a subscriber, I want to view my remaining data balance so that I can monitor my mobile usage.

1. The displayed balance matches the network account balance.
2. The balance is displayed in MB or GB.
3. The balance is refreshed after a successful data session.

**Expected business operation:** View Data Balance

**Expected entities:** Subscriber Account, Data Balance

**Tool applicability:** R2Q, CRUD, BaseChoice

### TEL-02

As a prepaid customer, I want to recharge my prepaid mobile line so that I can continue using mobile services.

1. The system accepts recharge amounts from 10 EGP to 2,000 EGP.
2. A successful recharge updates the available balance.
3. A failed payment does not change the balance.
4. A transaction reference is displayed after success.

**Expected business operation:** Recharge Prepaid Line

**Expected entities:** Prepaid Line, Recharge, Payment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-03

As a subscriber, I want to change my mobile subscription plan so that I can use a plan that matches my needs.

1. Only plans available to the subscriber can be selected.
2. The new plan becomes effective on the next billing cycle.
3. The subscriber receives confirmation of the scheduled change.

**Expected business operation:** Change Subscription Plan

**Expected entities:** Subscriber, Subscription Plan

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-04

As a subscriber, I want to activate international roaming so that I can use my mobile service while travelling.

1. Roaming can be activated only for eligible plans.
2. The activation request is confirmed to the subscriber.
3. If activation fails, the existing service configuration remains unchanged.

**Expected business operation:** Activate Roaming

**Expected entities:** Subscriber, Roaming Service, Plan

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-05

As a subscriber, I want to purchase an additional data package so that I can avoid running out of data before renewal.

1. The package is available only to eligible plans.
2. The package costs 50 EGP.
3. The package is added after successful payment.
4. The subscriber receives a purchase reference.

**Expected business operation:** Purchase Data Package

**Expected entities:** Subscriber, Data Package, Payment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-06

As a subscriber, I want to suspend my SIM card so that I can protect my account if my phone is lost.

1. A verified subscriber can request suspension.
2. A suspended SIM cannot make or receive calls.
3. The system confirms the suspension request.

**Expected business operation:** Suspend SIM Card

**Expected entities:** Subscriber, SIM Card

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-07

As a subscriber, I want to replace my damaged SIM card so that I can restore my mobile connectivity.

1. The replacement request is linked to the existing subscriber account.
2. Identity verification is required before replacement.
3. The old SIM is deactivated when the replacement is activated.

**Expected business operation:** Replace SIM Card

**Expected entities:** Subscriber, SIM Card, Replacement Request

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-08

As a subscriber, I want to view my call usage history so that I can review my recent mobile activity.

1. The history shows call date, destination and duration.
2. The subscriber can filter records by a date range.
3. Only records belonging to the signed-in subscriber are displayed.

**Expected business operation:** View Call History

**Expected entities:** Subscriber, Call Record

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice

### TEL-09

As a subscriber, I want to set a monthly data usage alert so that I can receive a warning before my data package is exhausted.

1. The alert threshold must be between 10% and 90%.
2. The subscriber receives an alert when usage reaches the selected threshold.
3. Only one active threshold is allowed per data package.

**Expected business operation:** Set Data Usage Alert

**Expected entities:** Subscriber, Usage Alert, Data Package

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-10

As a subscriber, I want to transfer my mobile credit to another subscriber so that I can share credit when someone needs it.

1. The transfer amount must be at least 5 EGP and no more than 100 EGP.
2. The sender must have sufficient available credit.
3. A service fee of 1 EGP is deducted from the sender.
4. The recipient receives a confirmation message.

**Expected business operation:** Transfer Mobile Credit

**Expected entities:** Sender Account, Recipient Account, Credit Transfer

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-11

As a subscriber, I want to update my registered contact email so that I can receive account notifications at the correct address.

1. The email address must use a valid email format.
2. A verification link is sent to the new address.
3. The address is updated only after verification.

**Expected business operation:** Update Contact Email

**Expected entities:** Subscriber, Contact Email, Verification

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### TEL-12

As a subscriber, I want to report a network coverage problem so that I can notify the operator about poor service.

1. The report includes location, issue type and description.
2. The subscriber can attach up to 3 images.
3. A reference number is generated after submission.

**Expected business operation:** Report Coverage Problem

**Expected entities:** Subscriber, Coverage Report, Attachment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-13

As a subscriber, I want to activate an eSIM on my device so that I can use mobile service without a physical SIM.

1. The device must support eSIM.
2. The activation QR code can be used only once.
3. The eSIM profile becomes active after network confirmation.

**Expected business operation:** Activate eSIM

**Expected entities:** Subscriber, Device, eSIM Profile

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-14

As a subscriber, I want to renew my monthly data package automatically so that I can avoid interruption when my package expires.

1. Auto-renewal can be enabled or disabled by the subscriber.
2. Renewal occurs only when sufficient balance is available.
3. If balance is insufficient, the package expires without renewal.

**Expected business operation:** Configure Auto-Renewal

**Expected entities:** Subscriber, Data Package, Balance

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-15

As a subscriber, I want to block premium-rate calls so that I can prevent unexpected charges.

1. The subscriber can enable or disable premium-call blocking.
2. Blocked premium-rate calls are rejected.
3. Emergency calls remain available.

**Expected business operation:** Configure Premium Call Blocking

**Expected entities:** Subscriber, Call Restriction

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-16

As a subscriber, I want to subscribe to a roaming data pass so that I can control mobile data costs while abroad.

1. The pass is available for selected destination countries.
2. The pass costs 300 EGP for 7 days.
3. The validity period starts on first network use.
4. The pass expires after 7 days.

**Expected business operation:** Subscribe to Roaming Pass

**Expected entities:** Subscriber, Roaming Pass, Destination

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-17

As a subscriber, I want to check whether my number can be ported so that I can move my number to another operator.

1. The number must be active for at least 90 days.
2. There must be no outstanding balance.
3. The system displays eligible or ineligible with a reason.

**Expected business operation:** Check Number Portability

**Expected entities:** Subscriber Number, Portability Request, Balance

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-18

As a subscriber, I want to schedule a technician visit for a broadband fault so that I can restore my home internet connection.

1. Available appointment slots are displayed.
2. A customer can hold only one active appointment.
3. The appointment is confirmed after the customer selects a slot.

**Expected business operation:** Schedule Technician Visit

**Expected entities:** Customer, Broadband Fault, Appointment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TEL-19

As a subscriber, I want to change my broadband Wi-Fi password so that I can secure my home network.

1. The password must contain at least 12 characters.
2. The new password must differ from the current password.
3. Connected devices must re-authenticate after the change.

**Expected business operation:** Change Wi-Fi Password

**Expected entities:** Subscriber, Router, Wi-Fi Password

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TEL-20

As a subscriber, I want to request a refund for a failed recharge so that I can recover money from an unsuccessful recharge.

1. A refund can be requested only for a failed recharge.
2. The request must be submitted within 30 days.
3. The refund is returned to the original payment method.

**Expected business operation:** Request Recharge Refund

**Expected entities:** Subscriber, Recharge, Refund

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

## Banking

### BNK-01

As a bank customer, I want to view my account balance so that I can monitor my available funds.

1. The displayed balance matches the ledger balance.
2. Available and current balances are shown separately.
3. Only the account owner or an authorised delegate can view the balance.

**Expected business operation:** View Account Balance

**Expected entities:** Customer, Bank Account, Account Balance

**Tool applicability:** R2Q, CRUD, BaseChoice

### BNK-02

As a bank customer, I want to transfer money between bank accounts so that I can send funds securely.

1. The minimum transfer amount is 10 EGP.
2. The maximum amount per transaction is 50,000 EGP.
3. The daily transfer limit is 100,000 EGP.
4. Transfers exceeding the available balance are rejected.
5. Users must confirm transfers using their transaction PIN.
6. Successful transfers generate a transaction reference.

**Expected business operation:** Transfer Money

**Expected entities:** Customer, Source Account, Destination Account, Transaction

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-03

As a bank customer, I want to freeze my debit card so that I can prevent unauthorised card transactions.

1. A verified cardholder can freeze an active card.
2. New purchase authorisations are declined while the card is frozen.
3. Previously authorised transactions are not reversed.

**Expected business operation:** Freeze Debit Card

**Expected entities:** Customer, Debit Card, Card Transaction

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-04

As a bank customer, I want to download my monthly account statement so that I can review my account activity.

1. Statements are available for the last 12 months.
2. The statement is downloadable as PDF.
3. Only the account owner or authorised delegate can download it.

**Expected business operation:** Download Account Statement

**Expected entities:** Customer, Bank Account, Statement

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### BNK-05

As a bank customer, I want to pay my credit card bill so that I can settle my outstanding card balance.

1. The payment amount cannot exceed the outstanding balance.
2. The minimum payment due is displayed before confirmation.
3. A successful payment updates the card balance and creates a receipt.

**Expected business operation:** Pay Credit Card Bill

**Expected entities:** Customer, Credit Card, Payment, Receipt

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-06

As a bank customer, I want to open a fixed deposit account so that I can earn interest on my savings.

1. The minimum deposit is 5,000 EGP.
2. The customer selects a term of 3, 6 or 12 months.
3. The interest rate is displayed before confirmation.

**Expected business operation:** Open Fixed Deposit

**Expected entities:** Customer, Fixed Deposit, Deposit

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-07

As a bank customer, I want to update my mailing address so that I can receive bank correspondence at my current address.

1. The customer must verify identity before changing the address.
2. The address must include city and country.
3. The system records the change date.

**Expected business operation:** Update Mailing Address

**Expected entities:** Customer, Address, Audit Record

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice

### BNK-08

As a bank customer, I want to deposit a cheque using my mobile app so that I can deposit funds without visiting a branch.

1. The cheque amount must not exceed 200,000 EGP.
2. Both cheque images must be readable.
3. The deposit remains pending until clearing is complete.

**Expected business operation:** Deposit Cheque

**Expected entities:** Customer, Cheque, Cheque Deposit

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-09

As a bank customer, I want to set a daily card spending limit so that I can control how much can be spent using my card.

1. The limit must be between 500 EGP and 100,000 EGP.
2. The selected limit cannot exceed the bank product limit.
3. A change requires transaction PIN confirmation.

**Expected business operation:** Set Card Spending Limit

**Expected entities:** Customer, Debit Card, Spending Limit

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### BNK-10

As a bank customer, I want to add a beneficiary for transfers so that I can send money to a saved recipient.

1. The beneficiary account number must pass validation.
2. A one-time password is required to add a beneficiary.
3. A newly added beneficiary is subject to a 2-hour cooling period.

**Expected business operation:** Add Transfer Beneficiary

**Expected entities:** Customer, Beneficiary, Bank Account

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-11

As a bank customer, I want to dispute a card transaction so that I can report a transaction I do not recognise.

1. A dispute must be raised within 60 days of the transaction.
2. The customer selects a dispute reason.
3. A case reference is generated after submission.

**Expected business operation:** Dispute Card Transaction

**Expected entities:** Customer, Card Transaction, Dispute Case

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-12

As a bank customer, I want to request a replacement debit card so that I can replace a lost or damaged card.

1. The existing card is blocked when a lost-card replacement is confirmed.
2. The customer selects a delivery address.
3. The replacement request has a trackable reference.

**Expected business operation:** Request Card Replacement

**Expected entities:** Customer, Debit Card, Replacement Request

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-13

As a bank customer, I want to schedule a standing order so that I can make a recurring payment automatically.

1. The payment frequency can be weekly or monthly.
2. The end date must be after the start date.
3. A payment is executed only when sufficient funds are available.

**Expected business operation:** Create Standing Order

**Expected entities:** Customer, Standing Order, Payment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-14

As a bank customer, I want to redeem my loyalty points for a voucher so that I can use my rewards on eligible purchases.

1. The minimum redemption is 1,000 points.
2. The voucher value is 50 EGP.
3. Points are deducted only after successful voucher issuance.

**Expected business operation:** Redeem Loyalty Points

**Expected entities:** Customer, Loyalty Points, Voucher

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-15

As a bank customer, I want to request a personal loan so that I can apply for financing through my bank.

1. The requested loan amount must be between 10,000 EGP and 500,000 EGP.
2. The applicant must have at least 6 months of salary history.
3. Approval is subject to credit assessment.

**Expected business operation:** Apply for Personal Loan

**Expected entities:** Customer, Loan Application, Credit Assessment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-16

As a bank customer, I want to enable transaction notifications so that I can receive alerts about account activity.

1. The customer can enable or disable transaction alerts.
2. An alert is sent for transactions above 1,000 EGP.
3. The alert contains no full card number.

**Expected business operation:** Configure Transaction Alerts

**Expected entities:** Customer, Notification Preference, Transaction

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-17

As a bank customer, I want to withdraw cash without my physical card so that I can access cash using a secure code.

1. The withdrawal code expires after 30 minutes.
2. The maximum cardless withdrawal is 5,000 EGP.
3. The code can be used once only.

**Expected business operation:** Make Cardless Withdrawal

**Expected entities:** Customer, Withdrawal Code, Cash Withdrawal

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-18

As a bank customer, I want to close my savings account so that I can close an account I no longer need.

1. The account balance must be zero before closure.
2. No pending transactions may remain.
3. The customer receives an account closure confirmation.

**Expected business operation:** Close Savings Account

**Expected entities:** Customer, Savings Account, Transaction

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-19

As a bank customer, I want to exchange currency in my account so that I can convert funds using the bank exchange rate.

1. The exchange amount must be at least 100 EGP equivalent.
2. The exchange rate is displayed before confirmation.
3. The converted amount is rounded to two decimal places.

**Expected business operation:** Exchange Currency

**Expected entities:** Customer, Bank Account, Currency Exchange

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### BNK-20

As a bank customer, I want to temporarily increase my card limit so that I can complete an unusually large purchase.

1. The temporary limit cannot exceed 150,000 EGP.
2. The increase expires after 24 hours.
3. The request requires additional authentication.

**Expected business operation:** Request Temporary Card Limit

**Expected entities:** Customer, Debit Card, Spending Limit

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

## Healthcare

### HLC-01

As a patient, I want to book an appointment with a doctor so that I can receive medical care at a convenient time.

1. Only available appointment slots can be booked.
2. A patient cannot hold overlapping appointments with the same doctor.
3. A booking confirmation is sent after successful reservation.

**Expected business operation:** Book Appointment

**Expected entities:** Patient, Doctor, Appointment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-02

As a patient, I want to view my medical record so that I can review my health history.

1. The record is available only to the patient and authorised care providers.
2. The record displays diagnosis date and provider.
3. Access is recorded in an audit log.

**Expected business operation:** View Medical Record

**Expected entities:** Patient, Medical Record, Provider, Audit Record

**Tool applicability:** R2Q, CRUD, BaseChoice

### HLC-03

As a patient, I want to request a prescription renewal so that I can continue my prescribed treatment.

1. Renewal requests are accepted only for active prescriptions.
2. Controlled medicines require clinician approval.
3. The patient is notified when the request is approved or rejected.

**Expected business operation:** Request Prescription Renewal

**Expected entities:** Patient, Prescription, Renewal Request, Clinician

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-04

As a patient, I want to pay my clinic invoice online so that I can settle my healthcare charges.

1. The invoice must be unpaid to accept payment.
2. Partial payments are allowed.
3. A receipt is generated for each successful payment.

**Expected business operation:** Pay Clinic Invoice

**Expected entities:** Patient, Invoice, Payment, Receipt

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-05

As a patient, I want to cancel an upcoming appointment so that I can release a slot I can no longer attend.

1. Appointments can be cancelled up to 4 hours before the scheduled time.
2. Late cancellations are flagged for staff review.
3. The patient receives a cancellation confirmation.

**Expected business operation:** Cancel Appointment

**Expected entities:** Patient, Appointment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### HLC-06

As a patient, I want to update my allergy information so that I can keep my medical record accurate.

1. An allergy entry requires a substance and reaction.
2. The update is attributed to the patient or clinician who entered it.
3. Previous allergy entries remain in the audit history.

**Expected business operation:** Update Allergy Record

**Expected entities:** Patient, Allergy, Medical Record, Audit Record

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### HLC-07

As a nurse, I want to record a patient observation so that I can document a patient vital sign.

1. The observation must include value, unit and measurement time.
2. Values outside the configured clinical range are flagged for review.
3. The original entry is retained when corrected.

**Expected business operation:** Record Patient Observation

**Expected entities:** Nurse, Patient, Observation

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-08

As a patient, I want to register for a vaccination appointment so that I can receive a scheduled vaccination.

1. Eligibility is checked against the selected vaccine criteria.
2. The patient must be at least 18 years old for this vaccine.
3. A second dose is scheduled 28 days after the first dose when required.

**Expected business operation:** Book Vaccination

**Expected entities:** Patient, Vaccine, Vaccination Appointment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-09

As a doctor, I want to refer a patient to a specialist so that I can arrange further clinical assessment.

1. The referral includes reason and urgency.
2. Urgent referrals are flagged for priority review.
3. The referring doctor can track referral status.

**Expected business operation:** Create Specialist Referral

**Expected entities:** Doctor, Patient, Referral, Specialist

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-10

As a patient, I want to download my laboratory results so that I can review my test results.

1. Only verified results are available for download.
2. The report includes test name, result, unit and reference range.
3. Access is restricted to the patient and authorised clinicians.

**Expected business operation:** Download Lab Results

**Expected entities:** Patient, Lab Result, Report

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### HLC-11

As a lab technician, I want to register a laboratory sample so that I can track a sample through testing.

1. Each sample receives a unique barcode.
2. A sample cannot be accepted without patient and test identifiers.
3. Rejected samples require a rejection reason.

**Expected business operation:** Register Lab Sample

**Expected entities:** Technician, Patient, Sample, Test Order

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-12

As a patient, I want to request a home healthcare visit so that I can receive care at home.

1. Home visits are available only in supported areas.
2. The requested visit date must be at least 24 hours ahead.
3. The patient receives confirmation when a clinician is assigned.

**Expected business operation:** Request Home Visit

**Expected entities:** Patient, Home Visit, Clinician, Address

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-13

As a pharmacist, I want to dispense a prescription so that I can provide prescribed medicine safely.

1. The prescription must be valid and not expired.
2. The dispensed quantity cannot exceed the prescribed quantity.
3. The dispensing event is recorded against the prescription.

**Expected business operation:** Dispense Prescription

**Expected entities:** Pharmacist, Prescription, Medicine, Dispensing Record

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-14

As a patient, I want to join a virtual consultation so that I can speak with my doctor remotely.

1. The consultation link becomes available 15 minutes before the appointment.
2. Only the patient and assigned clinician can join.
3. The session is marked complete when the clinician closes it.

**Expected business operation:** Join Virtual Consultation

**Expected entities:** Patient, Clinician, Appointment, Consultation Session

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-15

As a patient, I want to manage consent for sharing my medical data so that I can control who can access my information.

1. Consent can be granted or withdrawn.
2. Withdrawal blocks future sharing within 5 minutes.
3. Previously completed disclosures remain in the audit history.

**Expected business operation:** Manage Data Consent

**Expected entities:** Patient, Consent, Medical Data, Audit Record

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-16

As a clinic administrator, I want to register a new doctor so that I can make a clinician available for appointments.

1. A doctor registration requires a valid professional licence number.
2. Duplicate licence numbers are rejected.
3. The doctor becomes bookable only after administrator approval.

**Expected business operation:** Register Doctor

**Expected entities:** Administrator, Doctor, Professional Licence

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-17

As a patient, I want to check in for my appointment so that I can notify the clinic that I have arrived.

1. Check-in opens 30 minutes before the appointment.
2. Check-in closes 15 minutes after the scheduled time.
3. A late check-in is flagged to reception.

**Expected business operation:** Check In Appointment

**Expected entities:** Patient, Appointment, Check-in

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### HLC-18

As a doctor, I want to issue a medical certificate so that I can provide official confirmation of a consultation.

1. A certificate can be issued only for a completed consultation.
2. The certificate includes issue date and doctor licence number.
3. A corrected certificate retains a link to the original.

**Expected business operation:** Issue Medical Certificate

**Expected entities:** Doctor, Patient, Consultation, Medical Certificate

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### HLC-19

As a patient, I want to request an insurance pre-authorisation so that I can confirm coverage before treatment.

1. The request includes procedure code and estimated cost.
2. Requests above 20,000 EGP require additional documents.
3. The insurer returns approved, partially approved or rejected status.

**Expected business operation:** Request Pre-authorisation

**Expected entities:** Patient, Insurance Policy, Pre-authorisation Request

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### HLC-20

As a patient, I want to rate my recent clinic visit so that I can provide feedback about my care experience.

1. A rating must be between 1 and 5 stars.
2. A patient can submit one rating per completed visit.
3. The rating is not accepted for a cancelled visit.

**Expected business operation:** Rate Clinic Visit

**Expected entities:** Patient, Appointment, Visit Rating

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

## E Commerce

### ECM-01

As a online shopper, I want to add a product to my shopping cart so that I can prepare my purchase.

1. Only in-stock products can be added.
2. The quantity must be at least 1.
3. The cart total is recalculated after each addition.

**Expected business operation:** Add Product to Cart

**Expected entities:** Customer, Product, Shopping Cart, Cart Item

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### ECM-02

As a online shopper, I want to apply a discount coupon during checkout so that I can reduce my order cost.

1. The system accepts valid, active coupons.
2. Coupon SAVE10 provides a 10% discount.
3. The minimum order amount for SAVE10 is 500 EGP.
4. The maximum discount is 200 EGP.
5. Expired coupons are rejected.
6. Each order can use only one coupon.

**Expected business operation:** Apply Coupon

**Expected entities:** Customer, Coupon, Order, Discount

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-03

As a online shopper, I want to pay for my order using a bank card so that I can complete my purchase securely.

1. The card must pass issuer authorisation.
2. The payment amount must equal the order total.
3. A payment reference is generated after success.
4. A declined payment leaves the order unpaid.

**Expected business operation:** Pay for Order

**Expected entities:** Customer, Order, Card Payment, Payment Reference

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-04

As a online shopper, I want to track my order delivery so that I can know when my purchase will arrive.

1. The tracking page displays the latest carrier status.
2. The estimated delivery date is displayed when provided by the carrier.
3. Only the order owner can view the tracking details.

**Expected business operation:** Track Order

**Expected entities:** Customer, Order, Shipment, Carrier

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### ECM-05

As a seller, I want to create a product listing so that I can offer a product for sale.

1. A listing requires product name, price and at least one image.
2. The price must be greater than zero.
3. A listing is published only after required fields pass validation.

**Expected business operation:** Create Product Listing

**Expected entities:** Seller, Product Listing, Product Image

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-06

As a online shopper, I want to return an item from my order so that I can receive a refund for an eligible purchase.

1. A return can be requested within 14 days of delivery.
2. Items marked final sale are not returnable.
3. The customer selects a return reason.
4. The refund is processed after the returned item is inspected.

**Expected business operation:** Return Order Item

**Expected entities:** Customer, Order, Order Item, Return, Refund

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-07

As a online shopper, I want to save a product to my wishlist so that I can remember products for later.

1. A product can be added only once to the same wishlist.
2. Unavailable products remain visible with an unavailable label.
3. The customer can remove a saved product.

**Expected business operation:** Manage Wishlist

**Expected entities:** Customer, Product, Wishlist

**Tool applicability:** R2Q, CRUD, BaseChoice

### ECM-08

As a online shopper, I want to choose a delivery slot so that I can receive my order when I am available.

1. Only slots with available capacity can be selected.
2. A slot must be at least 2 hours after checkout.
3. The selected slot is reserved after order confirmation.

**Expected business operation:** Select Delivery Slot

**Expected entities:** Customer, Order, Delivery Slot

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-09

As a online shopper, I want to compare products so that I can choose the product that best meets my needs.

1. The comparison includes price, rating and key specifications.
2. A maximum of 4 products can be compared at once.
3. Products from different categories cannot be compared.

**Expected business operation:** Compare Products

**Expected entities:** Customer, Product, Comparison

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### ECM-10

As a online shopper, I want to subscribe to back-in-stock notifications so that I can know when an unavailable product returns.

1. A notification can be registered for an out-of-stock product.
2. Only one active notification per customer and product is allowed.
3. The notification is sent when stock becomes available.

**Expected business operation:** Subscribe to Stock Alert

**Expected entities:** Customer, Product, Stock Alert

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-11

As a online shopper, I want to change the quantity of an item in my cart so that I can adjust my purchase before checkout.

1. The quantity must be between 1 and 10.
2. The requested quantity cannot exceed available stock.
3. The cart total is recalculated after the change.

**Expected business operation:** Update Cart Quantity

**Expected entities:** Customer, Shopping Cart, Cart Item, Product

**Tool applicability:** R2Q, CRUD, BlackBox, BaseChoice, Pairwise

### ECM-12

As a online shopper, I want to cancel my order so that I can stop an order that has not shipped.

1. Cancellation is allowed before shipment dispatch.
2. A captured payment is refunded after cancellation approval.
3. The customer receives a cancellation reference.

**Expected business operation:** Cancel Order

**Expected entities:** Customer, Order, Payment, Refund

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-13

As a seller, I want to update my product price so that I can keep my listing price current.

1. The new price must be greater than zero.
2. A price reduction greater than 50% requires review.
3. The updated price is recorded with its effective date.

**Expected business operation:** Update Product Price

**Expected entities:** Seller, Product Listing, Price Change

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-14

As a online shopper, I want to use a gift card at checkout so that I can pay for an order using stored gift value.

1. The gift card must be active and not expired.
2. The applied amount cannot exceed the remaining gift card balance.
3. Any unpaid remainder can be paid using another supported method.

**Expected business operation:** Redeem Gift Card

**Expected entities:** Customer, Gift Card, Order, Payment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-15

As a seller, I want to process a customer refund so that I can return money for an eligible order.

1. The refund cannot exceed the captured payment amount.
2. A refund reason is mandatory.
3. The refund status is available to the customer.

**Expected business operation:** Process Refund

**Expected entities:** Seller, Order, Payment, Refund

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-16

As a online shopper, I want to filter products by price so that I can find products within my budget.

1. The minimum filter price cannot exceed the maximum price.
2. Only products within the selected range are displayed.
3. The price range can be cleared.

**Expected business operation:** Filter Products by Price

**Expected entities:** Customer, Product, Price Filter

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### ECM-17

As a online shopper, I want to check out as a guest so that I can purchase without creating an account.

1. A valid email and delivery address are required.
2. The customer must accept the terms before placing the order.
3. An order confirmation is sent to the supplied email.

**Expected business operation:** Guest Checkout

**Expected entities:** Guest Customer, Order, Delivery Address, Payment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-18

As a seller, I want to mark an order as dispatched so that I can notify the customer that shipment has started.

1. Only paid orders can be dispatched.
2. A carrier and tracking number are required.
3. The customer is notified after dispatch.

**Expected business operation:** Dispatch Order

**Expected entities:** Seller, Order, Shipment, Carrier

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### ECM-19

As a online shopper, I want to review a purchased product so that I can share feedback with other shoppers.

1. Only customers with a delivered purchase can review the product.
2. The rating must be between 1 and 5 stars.
3. One review is allowed per customer per product.

**Expected business operation:** Review Product

**Expected entities:** Customer, Product, Order, Review

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### ECM-20

As a online shopper, I want to select a pickup location so that I can collect my order from a convenient store.

1. Only pickup locations with available capacity are displayed.
2. The pickup location must support all items in the cart.
3. A collection code is generated when the order is ready.

**Expected business operation:** Select Pickup Location

**Expected entities:** Customer, Order, Pickup Location, Collection Code

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

## Software Testing

### TST-01

As a test analyst, I want to import user stories into the requirements analysis tool so that I can analyse multiple requirements together.

1. The import accepts CSV and JSON files.
2. Each imported story must have a unique identifier.
3. Rows with missing story text are reported and skipped.

**Expected business operation:** Import User Stories

**Expected entities:** Test Analyst, User Story, Import Batch

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TST-02

As a test engineer, I want to generate boundary value test cases from a numeric requirement so that I can cover values around the defined limits.

1. The tool identifies minimum and maximum values when explicitly stated.
2. For a two-value boundary model, it generates just-below, at and just-above candidates for each boundary.
3. The user can review inclusivity and step size before generation.

**Expected business operation:** Generate Boundary Tests

**Expected entities:** Test Engineer, Requirement, Boundary Test Case

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-03

As a test analyst, I want to create a decision table from business rules so that I can identify combinations that affect system outcomes.

1. Each rule has one or more conditions and an expected outcome.
2. Duplicate rules are highlighted.
3. Contradictory outcomes for identical conditions are flagged.

**Expected business operation:** Create Decision Table

**Expected entities:** Test Analyst, Decision Table, Condition, Outcome, Rule

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-04

As a test engineer, I want to model a workflow using a state transition diagram so that I can validate allowed and forbidden state changes.

1. Every transition has a source state and destination state.
2. A transition may include an event and guard condition.
3. Unreachable states are reported.

**Expected business operation:** Model State Transitions

**Expected entities:** Test Engineer, State Model, State, Transition

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TST-05

As a test analyst, I want to generate pairwise test combinations so that I can reduce the number of combinations while covering all value pairs.

1. Each parameter has at least two defined values.
2. Invalid combinations can be excluded using constraints.
3. The report identifies uncovered valid pairs.

**Expected business operation:** Generate Pairwise Tests

**Expected entities:** Test Analyst, Parameter, Parameter Value, Test Combination

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-06

As a test engineer, I want to create base choice test cases so that I can vary one parameter at a time from a baseline.

1. Every parameter has a selected base value.
2. Each non-base value is varied while other parameters remain at their base values.
3. The tool reports parameters without a valid base choice.

**Expected business operation:** Generate Base Choice Tests

**Expected entities:** Test Engineer, Parameter, Base Value, Test Case

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-07

As a test manager, I want to prioritise test cases based on product risks so that I can focus testing on the most significant risks.

1. Each risk has likelihood and impact ratings.
2. The risk score is calculated using the configured scoring method.
3. A risk without mitigation is highlighted.

**Expected business operation:** Prioritise Test Cases

**Expected entities:** Test Manager, Risk, Test Case, Mitigation

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-08

As a test engineer, I want to generate random test data for a numeric field so that I can explore unexpected input combinations.

1. The generator supports bounded and unbounded numeric ranges.
2. A seed can be supplied to reproduce a generated sequence.
3. Generated values are checked against configured constraints.

**Expected business operation:** Generate Random Test Data

**Expected entities:** Test Engineer, Test Data Set, Generator Configuration

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-09

As a test analyst, I want to define a metamorphic relation for a search function so that I can test behaviour without a known exact result.

1. The relation identifies a source input and a transformed input.
2. The expected relationship between outputs is stated.
3. The tool records a violation when the relation does not hold.

**Expected business operation:** Define Metamorphic Relation

**Expected entities:** Test Analyst, Input, Output, Metamorphic Relation

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-10

As a test manager, I want to execute a quality checklist for an API release so that I can verify release readiness.

1. Checklist items can be marked pass, fail or not applicable.
2. A failed item requires evidence or a justification.
3. The release summary shows unresolved failures.

**Expected business operation:** Execute Quality Checklist

**Expected entities:** Test Manager, Checklist, Checklist Item, Evidence

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### TST-11

As a test analyst, I want to assess requirement testability so that I can identify missing or ambiguous acceptance criteria.

1. The analysis identifies vague or unmeasurable wording.
2. Each finding links to source evidence.
3. The report suggests clarification questions without inventing answers.

**Expected business operation:** Assess Requirement Testability

**Expected entities:** Test Analyst, Requirement, Quality Finding

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice

### TST-12

As a test engineer, I want to track defects found during a test cycle so that I can monitor defect resolution.

1. A defect requires a summary, severity and reproducible steps.
2. A closed defect cannot be reopened without a reason.
3. The defect history records every status change.

**Expected business operation:** Track Defects

**Expected entities:** Test Engineer, Defect, Test Cycle, Status History

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TST-13

As a test manager, I want to assign test cases to available testers so that I can balance work across the team.

1. Only active testers can receive assignments.
2. A tester cannot be assigned more than 40 open test cases.
3. The assignment records the owner and due date.

**Expected business operation:** Assign Test Cases

**Expected entities:** Test Manager, Tester, Test Case, Assignment

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TST-14

As a test engineer, I want to record test execution results so that I can report the outcome of each test case.

1. Each executed test case has one result: passed, failed or blocked.
2. A failed result requires a defect reference.
3. Not-run tests are excluded from the executed total.

**Expected business operation:** Record Test Execution

**Expected entities:** Test Engineer, Test Case, Execution Result, Defect

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

### TST-15

As a test analyst, I want to analyse coverage of requirements by test cases so that I can identify requirements without test coverage.

1. Each test case can link to one or more requirements.
2. Unlinked requirements are listed separately.
3. Coverage is calculated from linked requirements over total requirements.

**Expected business operation:** Analyse Requirements Coverage

**Expected entities:** Test Analyst, Requirement, Test Case, Coverage Link

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice

### TST-16

As a test engineer, I want to compare two test runs so that I can identify changes in execution outcomes.

1. The comparison uses the same test case identifiers.
2. Added, removed and changed results are reported separately.
3. The report shows the difference in pass rate.

**Expected business operation:** Compare Test Runs

**Expected entities:** Test Engineer, Test Run, Test Case, Execution Result

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-17

As a test manager, I want to create a test plan for a release so that I can coordinate testing activities.

1. The plan includes scope, objectives, entry criteria and exit criteria.
2. Each activity has an owner and target date.
3. A plan cannot be baselined while mandatory sections are incomplete.

**Expected business operation:** Create Test Plan

**Expected entities:** Test Manager, Test Plan, Test Activity, Milestone

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice, Pairwise

### TST-18

As a test engineer, I want to validate an API response against its schema so that I can detect contract violations.

1. The response must conform to the selected schema version.
2. Missing required properties are reported.
3. Unexpected properties are reported when additional properties are prohibited.

**Expected business operation:** Validate API Schema

**Expected entities:** Test Engineer, API Response, Schema, Validation Finding

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice, Pairwise

### TST-19

As a test analyst, I want to review a user story for missing failure behaviour so that I can identify incomplete negative scenarios.

1. The review checks for invalid input, failure and recovery outcomes.
2. Each detected gap includes a clarification question.
3. The review distinguishes missing information from confirmed defects.

**Expected business operation:** Review Failure Behaviour

**Expected entities:** Test Analyst, User Story, Quality Finding, Clarification Question

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, BaseChoice

### TST-20

As a test manager, I want to approve a test environment for execution so that I can ensure the environment is ready.

1. All mandatory environment checks must pass.
2. A failed infrastructure check blocks approval.
3. Approval records the approver and timestamp.

**Expected business operation:** Approve Test Environment

**Expected entities:** Test Manager, Test Environment, Environment Check, Approval

**Tool applicability:** R2Q, CRUD, BlackBox, DecisionTable, StateTransition, BaseChoice

