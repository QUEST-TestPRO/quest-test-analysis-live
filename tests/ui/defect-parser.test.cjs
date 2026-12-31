'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('../../shared/defect-parser.js');

const BUTTONS = [
  ['لما بضغط على زرار تسجيل الدخول الموقع بيقع', 'Login'],
  ['الموقع بيقع لما بضغط على زرار تسجيل الدخول', 'Login'],
  ['عند الضغط على زر تسجيل الدخول يتعطل الموقع', 'Login'],
  ['لما بضغط على زرار ال login الموقع بيقع', 'Login'],
  ['لما بدوس على زرار البحث مفيش حاجة بتحصل', 'Search'],
  ['لما بدوس على زرار الدفع بيظهر ايرور', 'Pay'],
  ['لما بضغط على زرار الحفظ السيستم بيهنج', 'Save'],
  ['لما بضغط على زرار إنشاء حساب مفيش حاجة بتحصل', 'Create account'],
  ['لما بضغط على زرار اضافة متدرب الابلكيشن بيقفل لوحده', 'Add trainee'],
  ['لما بضغط على زرار Add to cart مفيش حاجة بتحصل', 'Add to cart'],
  ['when I click the button login the site freezes', 'Login'],
  ['when I click Save the page freezes', 'Save'],
  ['when I click "Save as draft" an error appears', 'Save as draft'],
  ['when I press the forgot password button nothing happens', 'Forgot password']
];
for (const [text, name] of BUTTONS) test('keeps the button name: ' + text, () => {
  const r = parse(text);
  assert.ok(r.title.endsWith('when clicking the ' + name + ' button'), r.title);
  assert.ok(r.steps.includes('Click the ' + name + ' button.'), r.steps);
  assert.ok(r.actual.includes('the ' + name + ' button'), r.actual);
});

test('a button without a name is not given one, and the reporter is asked', () => {
  const r = parse('لما بدوس على الزرار الموقع بيقع');
  assert.equal(r.title, 'Website crashes when clicking the button');
  assert.ok(r.questions.some(q => q.ask === 'Which button did you click?'));
});

const EXPECTED = [
  ['the total price is wrong when I add two items to the cart', 'The total price is correct after adding two items to the cart. (State the correct value.)'],
  ['لما بضيف منتجين الاجمالي غلط', 'The total is correct after adding two items. (State the correct value.)'],
  ['سعر الكورس غلط في الفاتورة', 'The course price is correct in the invoice. (State the correct value.)'],
  ['the total shows 90 instead of 100 when I add two items', 'The total shows 100 after adding two items.'],
  ['the total is 90 but should be 100 when I add two items', 'The total is 100 after adding two items.'],
  ['the discount is not calculated correctly when I add a coupon', 'The discount is calculated correctly after adding a coupon. (State the correct value.)'],
  ['the report shows the wrong date', 'The report shows the correct date. (State the correct value.)'],
  ['search shows wrong results when I filter by city', 'Search shows the correct results when searching.'],
  ['the confirmation email is not sent when I register', 'The confirmation email is sent after registering.'],
  ['السعر مش بيظهر لما بفتح الكورس', 'The price appears when opening a course.'],
  ['زرار إضافة كورس مش بيظهر', 'The add course button appears.'],
  ['the user name is missing when I open the certificate', 'The user name is shown when opening a certificate.'],
  ['the order is created twice when I click Submit', 'The order is created only once after clicking the Submit button.'],
  ['the deleted trainee still appears after I delete it', 'The deleted trainee no longer appears after deleting.'],
  // The reporter's own action failed: its normal result is still what is expected.
  ["I can't login", 'The user is logged in and sees the home page.'],
  ['when create a training round the website crash', 'The training round is created and saved, and a confirmation is shown. The website keeps working.'],
  ['uploading a photo takes too long on iPhone', 'The photo is uploaded and shown with its name. This happens within an acceptable time (state the target).']
];
for (const [text, expected] of EXPECTED) test('expected result fits: ' + text, () => assert.equal(parse(text).expected, expected));

// Arabic: any person, tense, passive or negative form of a known verb, not only listed sentences.
const ARABIC = [
  ['لما بيضف حد لل crm الداتا مش بتظهر', "The data doesn't appear when adding a person to the CRM", 'CRM'],
  ['لما المستخدم بيضيف عميل السيستم بيقع', 'System crashes when adding a customer', 'Customer'],
  ['لما حد بيمسح فاتورة الموقع بيهنج', 'Website freezes when deleting an invoice', 'Invoice'],
  ['عندما يقوم المستخدم بإضافة عميل لا تظهر البيانات', "The data doesn't appear when adding a customer", 'Customer'],
  ['ضفت عميل ومظهرش في القايمة', "It doesn't appear in the list when adding a customer", 'Customer'],
  ['بعد ما ضغطت على زرار الحفظ البيانات متحفظتش', "The data isn't saved after clicking the Save button", 'To be confirmed'],
  ['الداتا مش راضية تتحفظ', "The data isn't saved", 'To be confirmed'],
  ['لما بمسح عميل بيفضل ظاهر في القايمة', 'It still shows in the list when deleting a customer', 'Customer'],
  ['لما بشيل منتج من السلة الاجمالي مبيتغيرش', "The total doesn't change when deleting an item from the cart", 'Cart'],
  ['لما برفع ملف اكسل بيديني ايرور', 'An error appears when uploading an Excel file', 'Excel File'],
  ['اليوزر مش قادر يفتح التقرير', "The user can't open the report", 'Report']
];
for (const [text, title, module] of ARABIC) test('reads Arabic: ' + text, () => {
  const r = parse(text);
  assert.equal(r.title, title);
  assert.equal(r.module, module);
  assert.ok(!r.questions.some(q => q.ask.includes('not understood')));
});

test('Arabic words that are not known are asked about, not guessed', () => {
  const r = parse('الحملة مش بتظهر في القايمة');
  assert.equal(r.title, "It doesn't appear in the list");
  assert.ok(r.questions[0].ask.includes('الحمله'));
});
