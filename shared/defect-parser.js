/* QUEST - TestPRO: turns a short description of a problem into a draft defect report.
   Rule based and local: nothing is sent anywhere. Every guess is marked so the reporter can check it. */
(function (root) {
  'use strict';
  const FIXES = [
    [/\bcrate(d|s)?\b/gi, 'create$1'], [/\b(?:whne|wehn)\b/gi, 'when'], [/\bcrashs\b/gi, 'crashes'], [/\bcraete\b/gi, 'create'], [/\bcreat\b/gi, 'create'], [/\bsumb?it+\b/gi, 'submit'], [/\bdelet\b/gi, 'delete'],
    [/\b(crach|crush|carsh)(es|ed|ing)?\b/gi, 'crash$2'], [/\beror\b|\berorr\b|\berrror\b/gi, 'error'], [/\bfreez\b/gi, 'freeze'], [/\bbuton\b|\bbotton\b/gi, 'button'],
    [/\bpasword\b|\bpassord\b/gi, 'password'], [/\bweb site\b/gi, 'website'], [/\b(log|sign)[ -]?in\b|\blogn\b/gi, 'login'], [/\blog[ -]out\b/gi, 'logout'], [/\bsign[ -]?up\b/gi, 'register'],
    [/\bdoesnt\b|\bdosent\b|\bdoes not\b/gi, "doesn't"], [/\bcant\b|\bcan not\b|\bcannot\b/gi, "can't"], [/\bwont\b|\bwill not\b/gi, "won't"], [/\bisnt\b|\bis not\b/gi, "isn't"]
  ];
  // [kind, pattern, defect type, severity, label]
  const SYMPTOMS = [
    ['security', /unauthori[sz]|invalid (?:password|user ?name|code)[^.]* accepts? |without (?:login|logging|a? ?password|permission)|see(?:s|ing)? (?:other|another) (?:user|people|customer|person)|password (?:is )?(?:shown|visible)/i, 'Security / Access', 'Critical', 'possible security problem'],
    ['dataloss', /(?:data|records?|files?|work)\b[^.]{0,20}\b(?:lost|deleted|gone|removed)\b|\b(?:system|app|application|website|site|it) deletes? (?:the |my |all )*(?:data|work|records?)|\blos(?:e|es|ing|t) (?:my |the |all )?(?:data|work|records?)/i, 'Data', 'Critical', 'data loss'],
    ['crash', /\bcrash(?:es|ed|ing)?\b|shuts? down|clos(?:es|ed) (?:suddenly|unexpectedly|by itself)|(?:white|blank|black) (?:screen|page)|goes? blank/i, 'Crash / Stability', 'Critical', 'crash'],
    ['freeze', /\bfr(?:eez|oz)\w*|\bhang(?:s|ing)?\b|\bstuck\b|(?:not|isn't|doesn't) respond\w*|unresponsive|keeps? loading|loading forever|spinning/i, 'Crash / Stability', 'Major', 'freeze or hang'],
    ['session', /logs? (?:me |the user )?out|logged out|session (?:expired|ends|lost)/i, 'Security / Access', 'Major', 'unexpected logout'],
    ['text', /\btypos?\b|spelling|translat\w+|wrong (?:word|language|text)/i, 'Text / Translation', 'Minor', 'wording problem'],
    ['ui', /overlap\w*|mis-?align\w*|not aligned|cut off|layout|too small|wrong colou?r|\bfont\b|out of (?:the )?screen/i, 'UI / Layout', 'Minor', 'layout problem'],
    ['slow', /\bslow\w*|takes? (?:too )?(?:long|much time|\d+ ?(?:s\b|sec\w*|min\w*))|\bdelay\w*|\blag\w*|time[ds]? ?out/i, 'Performance', 'Moderate', 'slow response'],
    ['duplicate', /\bduplicat\w+|\btwice\b|two times|double[d]?\b/i, 'Data', 'Moderate', 'duplicate result'],
    ['nothing', /nothing happens|does nothing|not working|doesn't work|isn't working|no response|not clickable/i, 'Functional', 'Major', 'no response'],
    ['cannot', /\bcan't\b|unable to|\bwon't\b|not able to|(?:doesn't|don't|didn't) (?:save|open|load|show|send|upload|download|print|submit|create|delete|update|appear|change)|(?:isn't|aren't|wasn't|weren't|not) (?:saved|saving|created|added|sent|opening|loading|showing|updated|deleted|received|uploaded|downloaded|printed|registered|cancelled|calculated(?! \w*ly\b))/i, 'Functional', 'Major', 'action blocked'],
    ['error', /\berror\b|\bexception\b|\b(?:400|401|403|404|500|502|503)\b|\bfail(?:s|ed|ure)?\b/i, 'Functional', 'Major', 'error'],
    ['wrong', /\bwrong\b|incorrect\w*|inaccurate|(?:not|isn't|aren't|wasn't) (?:\w+ )?(?:correct|correctly|properly|accurate|right)\b|(?:doesn't|don't) \w+ (?:correctly|properly)|(?:doesn't|don't) match|mismatch|instead of|not as expected|should (?:be|show)\b|still (?:shows?|showing|appears?|there|listed|visible|exists?|pending|the same|active|open|empty)/i, 'Functional', 'Major', 'wrong result'],
    ['missing', /\bmissing\b|disappear\w*|(?:not|isn't|aren't) (?:displayed|visible|found|shown)|empty (?:list|page|table)|(?:is|are) empty/i, 'Functional', 'Moderate', 'missing content']
  ];
  // [verb, forms, gerund, steps, expected]  {o} = object with article
  const ACTIONS = [
    ['create', 'create|creates|created|creating', 'creating', ['Start to create {o}.', 'Fill in all required fields.', 'Click Save / Submit.'], '{O} is created and saved, and a confirmation is shown.'],
    ['add', 'add|adds|added|adding', 'adding', ['Choose to add {o}.', 'Fill in the required details.', 'Confirm with Add / Save.'], '{O} is added and shown in the list.'],
    ['save', 'save|saves|saved|saving', 'saving', ['Enter or change the data of {o}.', 'Click Save.'], 'The changes to {o} are saved and a confirmation is shown.'],
    ['submit', 'submit|submits|submitted|submitting', 'submitting', ['Fill in {o}.', 'Click Submit.'], '{O} is submitted and a confirmation is shown.'],
    ['edit', 'edit|edits|edited|editing|update|updates|updated|updating|change|changes|changing', 'editing', ['Open {o}.', 'Change a value.', 'Click Save.'], '{O} is updated and shows the new values.'],
    ['delete', 'delete|deletes|deleted|deleting|remove|removes|removing', 'deleting', ['Select {o}.', 'Click Delete and confirm.'], '{O} is deleted and no longer listed.'],
    ['upload', 'upload|uploads|uploaded|uploading|attach|attaching', 'uploading', ['Choose {o} from the device.', 'Click Upload.'], '{O} is uploaded and shown with its name.'],
    ['download', 'download|downloads|downloaded|downloading|export|exports|exporting', 'downloading', ['Click Download / Export for {o}.'], 'The file for {o} is downloaded and opens correctly.'],
    ['login', 'login|logging in', 'logging in', ['Open the login page.', 'Enter a valid user name and password.', 'Click Login.'], 'The user is logged in and sees the home page.'],
    ['register', 'register|registers|registering|registration', 'registering', ['Open the registration page.', 'Enter valid details.', 'Click Register.'], 'The account is created and a confirmation is shown.'],
    ['search', 'search|searches|searching|filter|filtering', 'searching', ['Enter a search value that should return results.', 'Start the search.'], 'Matching results are shown.'],
    ['pay', 'pay|paying|payment|checkout|check out|checking out', 'paying', ['Go to payment.', 'Enter valid payment details.', 'Confirm the payment.'], 'The payment is completed once and a receipt is shown.'],
    ['send', 'send|sends|sending|sent', 'sending', ['Prepare {o}.', 'Click Send.'], '{O} is sent and a confirmation is shown.'],
    ['print', 'print|prints|printing', 'printing', ['Open {o}.', 'Click Print.'], '{O} prints completely and correctly.'],
    ['open', 'open|opens|opening|view|views|viewing|load|loading', 'opening', ['Open {o}.'], '{O} opens and shows its content.'],
    ['approve', 'approve|approves|approving|reject|rejecting|cancel|cancelling|canceling|book|booking', 'processing', ['Open {o}.', 'Choose the action and confirm.'], 'The action on {o} is completed and its status is updated.'],
    ['click', 'click|clicks|clicking|clicked|press|presses|pressing|pressed|tap|taps|tapping|tapped', 'clicking', ['Click {o}.'], 'The system performs the action of {o} and shows the result.']
  ];
  // Used only when no other action is mentioned.
  const WEAK = [
    ['select', 'select|selects|selected|selecting|choose|chooses|chose|choosing', 'selecting', ['Select {o}.'], '{O} is selected and its details are shown.'],
    ['enter', 'enter|enters|entered|entering', 'entering', ['Enter {o}.', 'Confirm.'], '{O} is checked and the right message or next step is shown.']
  ];
  const STOP = /^(?:in|on|at|from|to|with|for|and|then|the|a|an|it|is|are|was|i|we|the|does|doesn't|not|nothing|can't|won't|when|while|after|but|so|page|screen|crash\w*|freez\w*|fail\w*|error|shows?|gives?|get|got|takes?|too|very|slow\w*|long|still|isn't|logs?|overlap\w*|twice|button|urgent|asap|mobile|iphone|android)$/i;
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const title = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
  const clean = s => (s || '').replace(/^[\s,;:.\-]+|[\s,;:.\-]+$/g, '').replace(/^(?:and|then|but|so)\s+/i, '').trim();
  const article = o => /^(?:a|an|the)\s|\bdata$/i.test(o) || /s$/i.test(o) && !/ss$/i.test(o) ? o : (/^[aeiou]/i.test(o) ? 'an ' : 'a ') + o;

  function normalize(text) {
    let s = String(text || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
    const fixed = [];
    FIXES.forEach(([re, to]) => { s = s.replace(re, (...m) => { const out = m[0].replace(new RegExp(re.source, 'i'), to); if (out.toLowerCase() !== m[0].toLowerCase()) fixed.push(m[0] + ' → ' + out); return out; }); });
    return { text: s, fixed };
  }

  // Egyptian and standard Arabic phrases testers use, turned into the English the rules read.
  // "@" marks a noun: with "ال" in front it becomes "the ...".
  const CLICK = ['بدوس', 'بادوس', 'ادوس', 'بندوس', 'دوست', 'دست', 'بضغط', 'باضغط', 'اضغط', 'بنضغط', 'نضغط', 'ضغطت', 'الضغط', 'ضغط'].flatMap(v => [v + ' علي', v]).join('|');
  const ARABIC = [
    ['مش بيعمل حاجه|مش بتعمل حاجه|مبيعملش حاجه|لا يفعل شيء', 'does nothing'], ['بيدخل عادي|بيدخلني عادي|بيقبله عادي|بيقبلها عادي', ', the system accepts it'], ['بتبقي بيضا|بيبقي ابيض|بتطلع بيضا|بيضا', 'goes blank'], ['بيطلع فاضي|بتطلع فاضيه|بيظهر فاضي|بتظهر فاضيه', 'is empty'], ['مش موجود|مش موجوده', 'is missing'],
    ['مفيش حاجه بتحصل|مافيش حاجه بتحصل|مش بيحصل حاجه|لا يحدث شيء', 'nothing happens'],
    ['مش عارف ادخل|مش قادر ادخل|مش عارف اعمل login|مش عارف اعمل لوجين', "i can't login"],
    [['بسجل', 'اسجل', 'سجلت', 'بيسجل', 'يسجل', 'بنسجل', 'بتسجل'].flatMap(v => [v + ' دخول', v + ' الدخول']).join('|'), 'login'], ['محدش عارف|محدش قادر', "the user can't"], ['صغير جدا|صغيره جدا', 'is too small'],
    ['مش عارف احفظ|مش قادر احفظ', "i can't save"], ['مش عارف افتح|مش قادر افتح', "i can't open"], ['مش عارف ارفع|مش قادر ارفع', "i can't upload"],
    ['مش عارف|مش قادر|لا استطيع|لا يمكنني', "i can't"],
    ['مش بيحفظ|مش بتحفظ|مبيحفظش|لا يحفظ|لا يتم الحفظ|مش بيتحفظ', "doesn't save"], ['مش بيفتح|مش بتفتح|مبيفتحش|مبتفتحش|لا يفتح|لا تفتح', "doesn't open"],
    ['بيفضل موجود|بتفضل موجوده|بيفضل ظاهر|بتفضل ظاهره|لسه ظاهر|لسه ظاهره|لسه موجود|لسه موجوده|مازال يظهر', ', it still shows'],
    ['مش بيظهر|مش بتظهر|مش ظاهر|مش ظاهره|مبيظهرش|لا يظهر|لا تظهر|مختفي|مختفيه', "doesn't appear"], ['مش بيتبعت|مش بيبعت|لا يتم الارسال', "doesn't send"],
    ['مش بيحمل|مش بتحمل|لا يحمل', "doesn't load"], ['مش شغال|مش شغاله|مش بيشتغل|مش بتشتغل|مبيشتغلش|لا يعمل|لا تعمل', "isn't working"],
    ['بياخد وقت طويل|بياخد وقت|بتاخد وقت|تاخد وقت طويل|يستغرق وقت طويل', 'takes too long'], ['بطيء جدا|بطئ جدا|بطيء|بطئ|بطيئه|بطئه', 'is slow'],
    ['بيقع|بتقع|وقع|وقعت|بيكراش|بتكراش|كراش|بيقفل لوحده|بتقفل لوحدها|يتعطل|تعطل', 'crash'], ['بيهنج|بتهنج|هنج|هنجت|معلق|معلقه|بيعلق|بتعلق', 'freeze'],
    ...['ايرور', 'رساله خطا', 'خطا', 'error'].map(e => [['بيظهر', 'بتظهر', 'يظهر', 'تظهر', 'بيطلع', 'بتطلع', 'بيجيلي', 'بيديني', 'ظهر', 'ظهرت', 'طلع', 'حدث', 'يحدث', 'حصل', 'بيحصل'].flatMap(v => [v + ' ' + e, v + ' لي ' + e]).join('|'), 'an error appears']),
    ['بيخرجني|بيطلعني بره|بيعمل logout', 'logs me out'], ['رساله خطا|ايرور|خطا', 'error'], ['بيتحسب غلط|بتتحسب غلط|محسوب غلط|محسوبه غلط|بيطلع غلط|بتطلع غلط|بيظهر غلط|بتظهر غلط|غلط|غير صحيح|غير صحيحه|مش مظبوط|مش مظبوطه|مش صح', 'is wrong'],
    ['بيتسجل مرتين|بتتسجل مرتين|بيتحفظ مرتين|بتتحفظ مرتين|اتسجل مرتين|بيتكرر|بتتكرر', 'it is saved twice'], ['متكرر|مكرر|مكرره|مرتين', 'twice'], ['داخل في بعضه|داخله في بعضها|مش متظبط', 'overlaps'],
    ['من غير باسورد|بدون كلمه مرور|من غير صلاحيه|بدون صلاحيه', 'without permission'], ['البيانات اتمسحت|الداتا اتمسحت|البيانات ضاعت|الداتا ضاعت', 'the data is lost'],
    ['بيقول|بيقولي|بيقوللي|بيديني|بيجيلي', 'shows'], ['لما|وانا|اثناء|عند|عندما', 'when'], ['بعد ما|بعد', 'after'], ['وبعدين|بعدين|ثم', 'then'],
    ['بعمل|باعمل|اعمل|بنشئ|بانشئ|انشئ|انشاء', 'create'], ['بضيف|باضيف|اضيف|اضافه', 'add'], ['بحفظ|باحفظ|احفظ|بعمل save|حفظ', 'save'], ['بمسح|بامسح|امسح|بحذف|احذف|حذف', 'delete'],
    ['بعدل|باعدل|اعدل|تعديل', 'edit'], ['برفع|بارفع|ارفع|رفع', 'upload'], ['بنزل|بانزل|انزل|بحمل|تنزيل', 'download'], ['بدخل|بادخل|ادخل|تسجيل الدخول|لوجين', 'login'],
    ['بسجل|تسجيل', 'register'], ['بدور|بادور|بابحث|ابحث|البحث|بحث', 'search'], ['بدفع|بادفع|ادفع|الدفع', 'pay'], ['ببعت|بابعت|ابعت|ارسال', 'send'], ['بطبع|اطبع|طباعه', 'print'],
    ['بفتح|بافتح|افتح', 'open'], [CLICK, 'click'], ['بقدم|بعمل submit', 'submit'],
    ['@زرار|@زر', 'button'], ['@موقع|@ويبسايت', 'website'], ['@سيستم|@نظام', 'system'], ['@ابلكيشن|@تطبيق|@برنامج', 'app'], ['@صفحه', 'page'], ['@شاشه', 'screen'],
    ['@دوره تدريبيه|@جوله تدريبيه|@راوند تدريبي', 'training round'], ['@كورس|@دوره', 'course'], ['@متدرب|@طالب', 'trainee'], ['@مدرب', 'trainer'], ['@امتحان|@اختبار', 'exam'], ['@شهاده', 'certificate'],
    ['@تقرير', 'report'], ['@فاتوره', 'invoice'], ['@ملف', 'file'], ['@صوره', 'photo'], ['@عميل|@زبون', 'customer'], ['@عملاء|@زباين', 'customers'], ['@موظف', 'employee'], ['@موظفين', 'employees'], ['@مستخدم|@يوزر', 'user'], ['@مستخدمين|@يوزرز', 'users'], ['@شخص', 'person'], ['اي حد|حد', 'a person'], ['@مورد', 'supplier'], ['@شركه', 'company'], ['@قسم', 'department'], ['@مشروع', 'project'], ['@مهمه|@تاسك', 'task'], ['@عقد', 'contract'], ['@اشعار', 'notification'], ['@اشعارات', 'notifications'], ['@تغييرات|@تعديلات', 'changes'], ['بيقفل|بتقفل', 'closes unexpectedly'], ['@مرفق', 'attachment'],
    ['@متدربين|@طلاب|@طلبه', 'trainees'], ['@كورسات|@دورات', 'courses'], ['@فواتير', 'invoices'], ['@تقارير', 'reports'], ['@طلبات|@اوردرات', 'orders'], ['@ملفات', 'files'], ['@صور', 'photos'], ['@شهادات', 'certificates'], ['@امتحانات|@اختبارات', 'exams'], ['@اسعار', 'prices'], ['@رسايل|@رسائل', 'messages'],
    ['@ملف اكسل|@شيت اكسل|@اكسل شيت', 'Excel file'], ['@ايميل|@بريد الالكتروني', 'email'], ['كود التفعيل', 'the activation code'], ['@رقم الموبايل|@رقم التليفون', 'mobile number'], ['@خط', 'font'], ['@كود', 'code'], ['@عنوان', 'address'], ['@جدول', 'table'], ['@فورم|@نموذج', 'form'], ['@خانه|@حقل', 'field'], ['@كلام|@نص', 'text'], ['@قيمه', 'value'],
    ['@باسورد|@كلمه المرور|@كلمه السر', 'password'], ['@بيانات|@داتا', 'data'], ['اجمالي السعر|اجمالي المبلغ', 'the total price'], ['@سعر الاجمالي|@سعر الكلي|@مبلغ الاجمالي', 'total price'],
    ['@اجمالي|@مجموع|@توتال', 'total'], ['@سعر', 'price'], ['@مبلغ', 'amount'], ['@خصم', 'discount'], ['@ضريبه', 'tax'], ['@رصيد', 'balance'], ['@كميه', 'quantity'], ['@تاريخ', 'date'], ['@اسم', 'name'], ['@رقم', 'number'], ['@حاله', 'status'],
    ['منتجين', 'two items'], ['@منتجات', 'items'], ['@منتج', 'item'], ['@كوبون', 'coupon'], ['@سله|@عربه', 'cart'], ['@حساب', 'account'], ['@طلب|@اوردر', 'order'], ['@رساله', 'message'], ['@نتايج|@نتائج', 'results'], ['@نتيجه', 'result'], ['@قائمه|@قايمه|@ليست', 'list'], ['فلتر', 'filter'],
    ['دايما|كل مره', 'always'], ['احيانا|ساعات', 'sometimes'], ['ضروري|عاجل|مستعجل', ', urgent'], ['موبايل|الموبايل', 'mobile'], ['ايفون|الايفون', 'iPhone'], ['اندرويد', 'Android'], ['كروم', 'Chrome'],
    ['فاضي|فاضيه', 'is empty'], ['واقف|واقفه', 'freeze'], ['واقع|واقعه', 'crash'], ['@جديد|@جديده', 'new'], ['@قديم|@قديمه', 'old'], ['في|فى', 'in'], ['الي', 'to'], ['علي|على', 'on'], ['من', 'from'], ['مع', 'with'], ['و', 'and'], ['يا|ده|دي|دى|كده|خالص|جدا|بقي|اللي|انا|هو|هي|يقوم|تقوم|قام|بيقوم|عادي', '']
  ];
  const plain = s => s.replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  // Egyptian and standard Arabic verbs, for every person and tense: بيضيف، بنضيف، يضيف، ضاف، ضفت، اتضاف، مبيضيفش ...
  // [stems, stems after "ت" (passive), base, third person, passive]. "be" verbs describe what the system did.
  const VERBS = [
    ['ضيف|ضف|ضاف', 'ضاف|ضيف', 'add', 'adds', 'added'], ['انشئ|نشئ|انشا', 'نشا', 'create', 'creates', 'created'], ['حفظ', 'حفظ', 'save', 'saves', 'saved'],
    ['مسح|حذف|شيل|شال', 'مسح|حذف|شال', 'delete', 'deletes', 'deleted'], ['عدل|حدث', 'عدل|حدث', 'edit', 'edits', 'updated'], ['غير', '', 'change', 'changes', ''],
    ['رفع', 'رفع', 'upload', 'uploads', 'uploaded'], ['نزل|حمل', 'نزل|حمل', 'download', 'downloads', 'downloaded'], ['دخل', '', 'login', 'login', ''], ['سجل', 'سجل', 'register', 'registers', 'saved'],
    ['دور|بحث|سرش', '', 'search', 'searches', ''], ['دفع', 'دفع', 'pay', 'pays', 'paid'], ['بعت|رسل|ارسل', 'بعت|رسل', 'send', 'sends', 'sent'], ['طبع', 'طبع', 'print', 'prints', 'printed'], ['فتح', '', 'open', 'opens', ''],
    ['دوس|داس|دس|ضغط', '', 'click', 'clicks', ''], ['قدم', 'قدم', 'submit', 'submits', 'submitted'], ['وافق', '', 'approve', 'approves', ''], ['رفض', 'رفض', 'reject', 'rejects', 'rejected'], ['لغي|الغي|كنسل', 'لغي|كنسل', 'cancel', 'cancels', 'cancelled'],
    ['حجز', 'حجز', 'book', 'books', 'booked'], ['ختار|اختار|اختر', '', 'select', 'selects', ''], ['كتب', 'كتب', 'enter', 'enters', 'entered'], ['حسب', 'حسب', 'calculate', 'calculates', 'calculated']
  ];
  const BE = [
    ['ظهر|طلع', 'appear', 'appears'], ['تغير', 'change', 'changes'], ['تفتح', 'open', 'opens'], ['وصل', 'arrive', 'is received', "isn't received"], ['شتغل|اشتغل', 'work', 'works', "isn't working"], ['ستجيب|رد', 'respond', 'responds'],
    ['ختفي|اختفي|ختفت|اختفت', 'disappear', 'disappears'], ['قع|وقع|كراش|كرش', 'crash', 'crash'], ['هنج|علق', 'freeze', 'freeze']
  ];
  const MASDAR = { add: 'اضافه', save: 'حفظ', delete: 'حذف|مسح', edit: 'تعديل|تحديث|تغيير', upload: 'رفع', download: 'تنزيل|تحميل', print: 'طباعه', send: 'ارسال', search: 'بحث', pay: 'دفع', register: 'تسجيل', login: 'دخول', create: 'انشاء|عمل', open: 'فتح', select: 'اختيار', submit: 'تقديم' };
  // word -> [English, who]; who is "i" for the reporter's own action, "it" for somebody or something else.
  const FORMS = (() => {
    const forms = {};
    const put = (word, english, who) => { if (word.length > 2 && !(word in forms)) forms[word] = [english, who]; };
    const present = ['ب', 'ه', 'ح', ''];
    const object = ['', 'ه', 'ها', 'هم'], ends = ['', 'و', 'وا'].concat(object.slice(1));
    BE.forEach(([stems, base, third, no]) => stems.split('|').forEach(t => {
      ['', 'ي', 'لي', 'ني', 'و', 'وا'].forEach(e => present.forEach(b => ['ي', 'ت'].forEach(y => put(b + y + t + e, third, 'it'))));
      ['', 'ت', 'وا', 'ني', 'لي'].forEach(e => { put(t + e, third, 'it'); put('ا' + t + e, third, 'it'); });
      ['مبي', 'مبت', 'مابي', 'مابت', 'م', 'ما', 'مي', 'مت'].forEach(m => ['', 'ت', 'و', 'ني', 'لي'].forEach(e => put(m + t + e + 'ش', no || "doesn't " + base, 'no')));
    }));
    VERBS.forEach(([stems, passive, base, third, done]) => {
      (passive ? passive.split('|') : []).forEach(t => {
        ['', 'و', 'وا'].forEach(e => present.forEach(b => ['يت', 'تت', 'ين', 'تن'].forEach(y => put(b + y + t + e, 'is ' + done, 'it'))));
        ['', 'ت', 'وا'].forEach(e => put('ات' + t + e, 'is ' + done, 'it'));
        ['مبيت', 'مبتت', 'مابيت', 'مت', 'مات'].forEach(m => ['', 'ت', 'و'].forEach(e => put(m + t + e + 'ش', "isn't " + done, 'no')));
      });
      stems.split('|').forEach(t => {
        ends.forEach(e => { present.forEach(b => { put(b + 'ا' + t + e, base, 'i'); put(b + 'ن' + t + e, base, 'i'); put(b + 'ي' + t + e, third, 'it'); put(b + 'ت' + t + e, base, 'you'); }); put('ب' + t + e, base, 'i'); });
        ['ت', 'نا', 'ته', 'تها'].forEach(e => put(t + e, base, 'i'));
        if (!/^(?:غير|حدث|حمل)$/.test(t)) ['', 'وا', 'ها'].forEach(e => put(t + e, third, 'it'));
        ['مبي', 'مبت', 'مابي', 'م', 'ما'].forEach(m => ['', 'و'].forEach(e => put(m + t + e + 'ش', "doesn't " + base, 'no')));
      });
    });
    Object.entries(MASDAR).forEach(([base, words]) => words.split('|').forEach(w => ['ال', 'ب', 'بال', 'لل'].forEach(a => { forms[a + w] = [base, 'i']; })));
    return forms;
  })();
  const TYPED = /^(?:ال)?(?:باسورد|كلمه|كود|رقم|اسم|ايميل|بيانات|داتا|مبلغ|كميه|قيمه|تاريخ|يوزر|عنوان)$/;
  function arabicVerbs(s) {
    const words = s.trim().replace(/([,.!؟?])/g, ' $1 ').split(/\s+/);
    const out = [];
    for (let i = 0; i < words.length; i++) {
      let w = words[i], no = false, and = false;
      if (/^(?:مش|لا|لم|ما)$/.test(w) && words[i + 1]) {
        let j = i + 1;
        if (/^(?:راضي|راضيه|عايز|عايزه)$/.test(words[j]) && words[j + 1]) j++;
        if (FORMS[words[j]]) { no = true; i = j; w = words[j]; }
      }
      if (!FORMS[w] && w[0] === 'و' && FORMS[w.slice(1)]) { and = true; w = w.slice(1); }
      // "حفظ", "بحث" and similar names of actions are read by the phrase list.
      if (!FORMS[w] || (!no && !(/^login/.test(FORMS[w][0]) && TYPED.test(words[i + 1] || '')) && ARABIC.some(([f]) => typeof f === 'string' && !w.startsWith('ال') && f.split('|').some(x => plain(x) === w) && !/^(?:بي|بت)/.test(w)) && !and)) { out.push(words[i]); continue; }
      let [english, who] = FORMS[w];
      const next = words[i + 1] || '';
      if (/^logins?$/.test(english) && TYPED.test(next)) english = who === 'it' ? 'enters' : 'enter';
      // "سجلت طلب" is creating an order, not signing up.
      if (/^registers?$/.test(english) && next && !/^(?:في|من|علي|ب|و|ال?موقع|ال?سيستم|بعد|لما|,|\.|[a-z])/.test(next) && !/^ال(?:موقع|سيستم|ابلكيشن|تطبيق|صفحه)$/.test(next)) english = who === 'it' ? 'creates' : 'create';
      const b = no && VERBS.find(v => v[2] === english || v[3] === english);
      const be = no && BE.find(v => v[2] === english);
      if (no && !/^isn't|^doesn't/.test(english)) english = be ? be[3] || "doesn't " + be[1] : /^is /.test(english) ? english.replace('is ', "isn't ") : "doesn't " + (b ? b[2] : english);
      else if (!no && who === 'you' && /^ال/.test(words[i - 1] || '')) english = (VERBS.find(v => v[2] === english) || [])[3] || english;
      if (and) english = who === 'i' || who === 'you' ? 'then ' + english : ', it ' + english;
      out.push(english);
      if (/click/.test(english) && next === 'علي') i++;
    }
    return ' ' + out.join(' ') + ' ';
  }

  // Button names, with or without "ال". A noun can follow: "زرار اضافة متدرب" is "the add trainee button".
  const BUTTONS = [
    ['تسجيل الدخول|تسجيل دخول|دخول|لوجين', 'login'], ['تسجيل الخروج|تسجيل خروج|خروج', 'logout'], ['انشاء حساب', 'create account'], ['نسيت كلمه المرور|نسيت كلمه السر|نسيت الباسورد', 'forgot password'],
    ['اضافه الي السله|اضافه للسله|اضف للسله|اضف الي السله', 'add to cart'], ['تسجيل', 'register'], ['حفظ|سيف', 'save'], ['بحث|سيرش', 'search'], ['دفع', 'pay'], ['ارسال', 'send'], ['اضافه', 'add'], ['انشاء', 'create'],
    ['تعديل', 'edit'], ['تحديث', 'update'], ['حذف|مسح', 'delete'], ['رفع', 'upload'], ['تحميل|تنزيل', 'download'], ['طباعه', 'print'], ['تصدير', 'export'], ['الغاء', 'cancel'], ['تاكيد', 'confirm'], ['موافقه', 'approve'], ['رفض', 'reject'],
    ['شراء', 'buy'], ['حجز', 'book'], ['تقديم', 'submit'], ['التالي|تالي', 'next'], ['رجوع|السابق', 'back'], ['اغلاق|قفل', 'close'], ['متابعه', 'continue'], ['فلتر|تصفيه', 'filter']
  ];
  const END = '(?=$|[\\s,.!؟?])';

  function arabicButtons(s) {
    const nouns = {};
    ARABIC.filter(([f, e]) => f.startsWith('@') && !/^(?:button|website|system|app|page|screen)$/.test(e)).forEach(([f, e]) => f.split('|').forEach(w => { nouns[plain(w.replace('@', ''))] = e; }));
    const either = list => list.sort((a, b) => b.length - a.length).join('|');
    const names = {};
    BUTTONS.forEach(([f, e]) => f.split('|').forEach(w => { names[w] = e; }));
    const button = '(?:ال|لل|بال|ب)?(?:زرار|زر|بوتون)';
    const click = '(?:' + either(CLICK.split('|')) + ')';
    // The noun belongs to the name only after a name without "ال", and not when it is what the tester calls wrong.
    s = s.replace(new RegExp('(\\s)(?:' + button + '|(و?' + click + ')(?: ' + button + ')?) (ال)?(' + either(Object.keys(names)) + ')(?: (?:ال)?(' + either(Object.keys(nouns)) + ')(?! (?:غلط|غير|بيتحسب|مش (?:مظبوط|صح)))' + END + ')?' + END, 'g'),
      (m, space, clicked, article, name, noun) => {
        const tail = noun && article ? m.slice(m.lastIndexOf(name) + name.length) : '';
        return space + (clicked ? clicked + ' ' : '') + 'the ' + names[name] + (noun && !article ? ' ' + nouns[noun] : '') + ' button' + tail;
      });
    // A name typed in English: "زرار Add to cart".
    return s.replace(new RegExp('(\\s)' + button + '(?: ال)? ?["“]?([A-Za-z][A-Za-z ]*[A-Za-z])["”]?' + END, 'g'), '$1the $2 button');
  }

  function fromArabic(input) {
    if (!/[\u0600-\u06FF]/.test(input)) return { text: input, unknown: [] };
    let s = ' ' + plain(input).replace(/،/g, ',').replace(/(\u0640|[\u0600-\u06FF])(?=[A-Za-z])|([A-Za-z])(?=[\u0600-\u06FF])/g, '$& ') + ' ';
    s = arabicButtons(s);
    s = s.replace(/(\s)(?:في ال|في)(?= [A-Za-z])/g, '$1in the').replace(/(\s)(?:لل|لـ|الي ال)(?= [A-Za-z])/g, '$1to the').replace(/(\s)(?:ال|بال)(?= [A-Za-z])/g, '$1the');
    const translate = wanted => ARABIC.forEach(([forms, english]) => forms.split('|').filter(f => / /.test(f) === wanted && f !== CLICK).forEach(form => {
      const noun = form.startsWith('@'), word = plain(noun ? form.slice(1) : form);
      const lead = noun ? '(ال|لل|بال|ل|وال)?' : '()';
      const body = noun ? word.replace(/ /g, ' (?:ال)?') : word;
      s = s.replace(new RegExp('(\\s)و?' + lead + body + END, 'g'), (m, space, article) => space + (article === 'بال' ? 'with the ' : article === 'لل' ? 'to the ' : article === 'ل' ? 'to ' : article ? 'the ' : '') + english);
    }));
    // Whole phrases first, then verbs, then single words.
    translate(true);
    s = arabicVerbs(s);
    translate(false);
    const unknown = s.match(/[\u0600-\u06FF]+/g) || [];
    s = s.replace(/[\u0600-\u06FF؟]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/\b([a-z]+) (?:the )?(new|old)\b/gi, '$2 $1')
      .replace(/^(the (?:\w+ )?\w+)\s*, it still\b/i, '$1 still').replace(/\breceived to\b/gi, 'received by').replace(/\bshows (\w+) is wrong\b/gi, 'shows the wrong $1').replace(/\b(login|register) logs me out\b/gi, '$1, it logs me out')
      // "the trainer i can't adds" is "the trainer can't add".
      .replace(/\b(the \w+|a person) i can't (\w+)\b/gi, (m, who, v) => { const verb = VERBS.find(x => x[3] === v); return verb ? who + " can't " + verb[2] : m; })
      .replace(/\benters? (the )?(\w+) is wrong\b/gi, 'enter an invalid $2')
      // "doesn't appear the data" is "the data doesn't appear".
      .replace(/\b(doesn't (?:appear|change|open|work|respond)|appears|disappears|isn't \w+|is \w+ed) (the (?:\w+ (?:price|code)|\w+))\b(?! (?:is|isn't|doesn't)\b)/gi, '$2 $1')
      // "save the report doesn't appear": what failed is the thing just mentioned.
      .replace(/\b((?:add|edit|change|delete|save|create|open|upload|send|print|select|submit|enter)s? (?:(?:the|a|an) )?(?!the\b)[\w-]+(?: (?!the\b|is\b|and\b|then\b|to\b|in\b|on\b|from\b|it\b)[\w-]+)?(?: (?:to|in) the [\w-]+)?) (doesn't|isn't|is (?!a\b)|appears|disappears|shows)/gi, (m, a, b) => (/ button$/i.test(a) ? m : a + ', it ' + b))
      .replace(/\bcreate (filter|export|print|send|checkout|login|logout|search|upload|download|save|delete|submit|register|edit)\b/gi, '$1')
      .replace(/\b(website|system|app|page|screen) (is )?(slow|wrong)\b/gi, '$1 is $3')
      // Arabic puts the page name after the word "page": "page the trainee" is "the trainee page".
      .replace(/\b(page|screen) the (training round|[a-z]+)\b/gi, 'the $2 $1')
      // "price the course" is "the course price"; "crash the website" is "the website crash".
      .replace(/(^|[^e] |[^h]e |[^t]he )(price|name|date|number|status|quantity|total|data|email|address|code) the (?!website|system|app|page|screen|total|price)([a-z]+)\b/gi, '$1the $3 $2')
      .replace(/\b(crash|freeze) the (website|system|app|page|screen)\b/gi, 'the $2 $1')
      .replace(/^(doesn't|isn't)\b/i, (unknown.length ? 'it' : 'the system') + ' $1').replace(/ ,/g, ',');
    // A word that was not understood can leave its preposition behind.
    if (unknown.length) s = s.replace(/\s*\b(?:in|on|to|from|with)(?: the)?\s*(?=$|,)/gi, '');
    const PLURAL = /\b((?:results|items|customers|employees|users|trainees|courses|invoices|reports|orders|files|photos|certificates|exams|prices|messages|notifications|changes)) (is|isn't|doesn't|appears|disappears|opens)\b/gi;
    s = s.replace(PLURAL, (m, noun, v) => noun + ' ' + ({ is: 'are', "isn't": "aren't", "doesn't": "don't" }[v] || v.replace(/s$/, '')));
    return { text: s.replace(/^then /i, ''), unknown };
  }

  // One mistyped, missing, extra or swapped letter in a longer word.
  const WORDS = 'training create submit delete upload download register search crash crashes freeze freezes error website button password payment report missing wrong nothing happens working system application duplicate profile incorrect update loading'.split(' ');
  function near(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  function spell(text, extra, fixed) {
    const words = WORDS.concat(extra);
    return text.replace(/\b[a-z]{5,}\b/gi, w => {
      const low = w.toLowerCase();
      // Endings such as -s, -d and -ed are grammar, not spelling mistakes.
      if (words.includes(low) || words.some(x => (low.startsWith(x) && /^(?:s|es|d|ed|r|rs|ly|ing)$/.test(low.slice(x.length))) || (x.startsWith(low) && /^(?:s|es)$/.test(x.slice(low.length))) || low === x.slice(0, -1) + 'd')) return w;
      const hit = words.find(x => x.length >= 5 && near(low, x));
      if (!hit) return w;
      fixed.push(w + ' → ' + hit);
      return hit;
    });
  }

  // The name of a button is kept as one word ("add_to_cart button") so that no rule reads its parts as an action or a page.
  const PUSH = '(?:click|press|tap)(?:s|es|ed|ing|ped|ping)?';
  const NAMES = 'save|submit|send|delete|add|create|export|print|search|login|logout|register|upload|download|cancel|approve|pay|ok|next|update|edit|confirm|close|continue|back|filter|buy|book|reject';
  function nameButtons(text) {
    const names = {};
    const join = name => { const key = name.trim().replace(/[^\w]+/g, '_').replace(/^_|_$/g, ''); names[key] = name.trim(); return key; };
    const stop = new RegExp('^(?:the|a|an|this|that|my|our|on|in|at|i|we|when|while|if|after|and|then|is|are|see|use|using|' + PUSH + ')$', 'i');
    const out = text
      .replace(/(?:\bthe )?["“]([^"”]{2,40})["”] button\b|(?:\bthe )?\bbutton (?:called |named |labell?ed )?["“]([^"”]{2,40})["”]/gi, (m, a, b) => 'the ' + join(a || b) + ' button')
      .replace(new RegExp('\\b(' + PUSH + ')( on)? ["“]([^"”]{2,40})["”]', 'gi'), (m, verb, on, name) => verb + (on || '') + ' the ' + join(name) + ' button')
      .replace(new RegExp('(?:\\bthe )?\\bbutton (?:called |named |labell?ed )?(' + NAMES + ')\\b', 'gi'), 'the $1 button')
      .replace(/((?:[\w'-]+ )+)button\b/gi, (m, before) => {
        const words = before.trim().split(' ');
        let i = words.length;
        while (i > 0 && words.length - i < 4 && !stop.test(words[i - 1])) i--;
        if (words.length - i < 2) return m;
        return words.slice(0, i).concat(join(words.slice(i).join(' '))).join(' ') + ' button';
      });
    const restore = s => Object.keys(names).sort((a, b) => b.length - a.length).reduce((t, key) => t.replace(new RegExp('\\b' + key + '\\b', 'gi'), k => k[0] === key[0] ? names[key] : cap(names[key])), s)
      .replace(/\b(?:crm|erp|sms|otp|pdf|api)\b/gi, k => k.toUpperCase()).replace(/\bexcel\b/g, 'Excel');
    return { text: out, restore };
  }

  // "Module name: other word, other word" - one module per line.
  function readModules(value) {
    return String(value || '').split(/\n/).map(line => {
      const [name, ...rest] = line.split(':');
      const terms = [name, ...rest.join(':').split(',')].map(t => t.trim()).filter(t => t.length > 1);
      return name.trim() ? { name: name.trim(), terms } : null;
    }).filter(Boolean);
  }
  function findModule(text, modules) {
    let best = null;
    modules.forEach(m => m.terms.forEach(term => {
      const arabic = /[\u0600-\u06FF]/.test(term);
      const safe = (arabic ? plain(term) : term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = arabic ? new RegExp(safe) : new RegExp('\\b' + safe + '(?:s|es)?\\b', 'i');
      if (re.test(arabic ? plain(text.original) : text.english) && (!best || term.length > best.length)) best = { name: m.name, length: term.length };
    }));
    return best && best.name;
  }

  function split(s) {
    const symptom = SYMPTOMS.map(x => s.search(x[1])).filter(i => i >= 0).sort((a, b) => a - b)[0];
    const link = s.match(/\b(when(?:ever)?|while|after|once|if|during)\b\s*/i);
    if (link && link.index > 0 && symptom !== undefined && symptom < link.index) return { context: clean(s.slice(link.index + link[0].length)), symptom: clean(s.slice(0, link.index)) };
    if (link && link.index > 0 && symptom === undefined) return { context: clean(s.slice(link.index + link[0].length)), symptom: clean(s.slice(0, link.index)) };
    const body = link ? clean(s.slice(0, link.index) + ' ' + s.slice(link.index + link[0].length)) : s;
    const at = SYMPTOMS.map(x => body.search(x[1])).filter(i => i >= 0).sort((a, b) => a - b)[0];
    if (at === undefined) {
      const comma = body.indexOf(',');
      return comma > 0 ? { context: clean(body.slice(0, comma)), symptom: clean(body.slice(comma)) } : { context: body, symptom: body };
    }
    // The symptom starts at its subject: "the website", "the save button", "it", "I".
    const subject = /\b(?:an error|(?:the|a|an|my) (?:[\w-]+ )?(?:website|site|app|application|system|page|screen|browser|button|list|table|form|report|file|image|photo|invoice|order|total|price|amount|discount|tax|balance|quantity|number|status|result|results|text|changes|items|notifications?|email|code|customer|employee|trainee|old \w+|message|menu|link|field|data|date|name)|website|app|system|it|i|we|nothing|everything|there)\b/gi;
    let start = 0, m;
    let pushed = 0;
    while ((m = subject.exec(body)) && m.index <= at) {
      // "the report shows the wrong date": the report is the subject, not the date.
      if (/\b(?:shows?|displays?|prints?|gives?|has|have|gets?|sees?|receives?|returns?|throws?|causes?|is|with|got)\s*$/i.test(body.slice(0, m.index))) continue;
      // "click the save button": the button is what was clicked, not what went wrong.
      if (/button$/i.test(m[0]) && new RegExp('\\b' + PUSH + '(?: on)?\\s*$', 'i').test(body.slice(0, m.index))) pushed = m.index + m[0].length;
      else start = m.index;
    }
    if (start < pushed) start = pushed < at && body.slice(0, pushed).search(/\S/) === 0 && !/^\s*(?:does|gives?|causes?|shows?|makes?|takes?|is|isn't|doesn't)\b/i.test(body.slice(pushed)) ? pushed : 0;
    // "uploading a photo takes too long": the action itself is the subject.
    if (/^\s*[a-z]+ing\s*$/i.test(body.slice(0, start))) return { context: '', symptom: clean(body) };
    if (!start) {
      const cut = Math.max(body.lastIndexOf(',', at), body.toLowerCase().lastIndexOf(' then ', at));
      start = cut > 0 ? cut : 0;
    }
    return { context: clean(body.slice(0, start)), symptom: clean(body.slice(start)) };
  }

  const CLICKING = ACTIONS[ACTIONS.length - 1];
  function pressing(name) {
    const low = name.toLowerCase(), looks = /^(?:red|green|blue|orange|grey|gray|black|white|new|same|first|second|last|big|small|main)$/.test(low);
    const label = looks ? low : cap(low), object = 'the ' + label + ' button';
    // Login, Register, Search and Pay have one clear result, so their own steps are used.
    const own = ACTIONS.find(a => a[0] === low && ['login', 'register', 'search', 'pay'].includes(low));
    const action = own ? [own[0], own[1], 'clicking', own[3].slice(0, -1).concat('Click {o}.'), own[4]] : CLICKING;
    return { action, object, bare: label, button: true };
  }

  // The expected result answers the reported problem: the sentence is turned into what should have happened.
  const WAS = '(is|are|was|were)', now = b => (/^(?:are|were)$/i.test(b) ? 'are' : 'is');
  const NOT = "(isn't|aren't|wasn't|weren't|is not|are not|was not|were not)", positive = n => (/^(?:are|were)/i.test(n) ? 'are' : 'is');
  const third = v => (/(?:s|sh|ch|x|o)$/i.test(v) ? v + 'es' : /[^aeiou]y$/i.test(v) ? v.slice(0, -1) + 'ies' : v + 's');
  const the = x => (/^(?:the|a|an|their|this|that|all|only)\s/i.test(x) ? x : 'the ' + x);
  const NOUN = "([\\w'-]+(?: (?!is\\b|are\\b|was\\b|in\\b|on\\b|for\\b|at\\b|of\\b|from\\b|to\\b|with\\b|appears?\\b|displayed\\b|shown\\b)[\\w'-]+)?)";
  const RIGHT = {
    wrong: [
      [/^(.*?)\s*,?\s*(?:but |and )?(?:it )?should (be|show) (.+)$/i, (m, x, v, value) => { const who = x.match(/^(.*?) (is|are|was|were|shows?|equals?)\b/i); return (who ? who[1] : x) + (v === 'be' ? ' is ' : ' shows ') + value; }],
      [/^(.*?)\b(shows?|displays?|gives?|is|are) (.+?) instead of (.+)$/i, '$1$2 $4'],
      [/\b(is|are) still\b/i, '$1 no longer'], [/\bstill (?:showing|there|listed|visible|exists?)\b/i, 'is no longer shown'], [/\bstill\b/i, 'no longer'],
      [new RegExp('\\b' + WAS + ' (\\w+ )?(?:wrong|wrongly|incorrect|incorrectly|inaccurate)\\b', 'i'), (m, b, v) => now(b) + ' ' + (v ? v + 'correctly' : 'correct')],
      [new RegExp('\\b' + NOT + ' ((?:\\w+ )?(?:correct|correctly|properly|accurate|right|as expected))\\b', 'i'), (m, n, v) => positive(n) + ' ' + v],
      [/\b(?:doesn't|don't) match\b/i, 'matches'], [/\bdoesn't (\w+) ((?:\w+ ){0,3})(correctly|properly)/i, (m, v, o, how) => third(v) + ' ' + o + how], [/\bdon't (\w+) (correctly|properly)/i, '$1 $2'],
      [new RegExp('^(?:an? |the )?(?:wrong|incorrect) ' + NOUN + '(?=$| (?:in|on|for|at|of|from|to|with)\\b)', 'i'), (m, x) => 'the ' + x + (/[^s]s$/i.test(x) ? ' are' : ' is') + ' correct'],
      [/\b(?:an? |the )?(?:wrong|incorrect)\b/i, 'the correct']
    ],
    missing: [
      [new RegExp('\\b' + WAS + ' missing\\b', 'i'), (m, b) => now(b) + ' shown'], [new RegExp('\\b' + WAS + ' empty\\b', 'i'), (m, b) => (now(b) === 'is' ? 'shows its' : 'show their') + ' content'], [new RegExp('\\b' + NOT + ' (displayed|visible|found|shown)\\b', 'i'), (m, n, v) => positive(n) + ' ' + v],
      [/\b(?:not|is not) (displayed|visible|found|shown)\b/i, 'is $1'], [/\b(?:disappears|disappeared|disappear)\b/i, 'stays visible'],
      [new RegExp('^(?:an? |the )?missing ' + NOUN, 'i'), (m, x) => 'the ' + x + (/[^s]s$/i.test(x) ? ' are' : ' is') + ' shown'], [/\b(?:an? |the )?empty (list|page|table)\b/i, 'the $1 with its content']
    ],
    cannot: [
      [new RegExp('\\b' + NOT + ' ', 'i'), (m, n) => positive(n) + ' '], [/\bnot (saved|created|sent|updated|deleted|received)\b/i, 'is $1'],
      [/\b(?:doesn't|won't|didn't) (\w+)/i, (m, v) => third(v)], [/\bdon't (\w+)/i, '$1'], [/\bcan't\b/i, 'can'], [/\bunable to\b/i, 'able to']
    ],
    duplicate: [
      [/\b(?:twice|two times)\b/i, 'only once'], [new RegExp('\\b' + WAS + ' (?:duplicated?|doubled?)\\b', 'i'), (m, b) => now(b) + ' recorded only once'],
      [/^(?:an? |the )?(?:duplicated?|double) ([\w-]+)\b.*$/i, (m, x) => 'only one ' + x.replace(/([^s])s$/i, '$1') + ' is recorded']
    ]
  };
  const VALUE = /\b(?:total|price|amount|sum|discount|tax|balance|fee|cost|number|count|quantity|percentage|score|rate|date|time)s?\b/i;
  function correct(kind, symptom, when) {
    const s = clean(symptom);
    if (kind === 'security') return 'The user sees and does only what their permission allows.';
    if (kind === 'dataloss') return 'All data stays saved' + when + '.';
    if (kind === 'session') return 'The user stays logged in' + when + '.';
    if (kind === 'ui' || kind === 'text') return 'The screen is shown correctly' + when + ', as in the approved ' + (kind === 'ui' ? 'design.' : 'wording and language.');
    // "save the course twice" has no subject to put right.
    if (kind === 'duplicate' && new RegExp('^(?:' + ACTIONS.map(a => a[0]).join('|') + ')\\b(?! (?:is|was|button)\\b)', 'i').test(s)) return 'The action is done only once.';
    for (const [re, to] of RIGHT[kind] || []) {
      if (!re.test(s)) continue;
      const out = s.replace(re, to);
      const given = /\binstead of\b|\bshould\b/i.test(s);
      return cap(/^(?:it|there|only|search shows)\b/i.test(out) ? out : the(out)) + when + '.' + (kind === 'wrong' && !given && !/no longer/.test(out) && VALUE.test(out) ? ' (State the correct value.)' : '');
    }
    return '';
  }

  function findAction(s) {
    let best = null;
    const look = a => {
      const m = s.match(new RegExp('\\b(?:' + a[1] + ')\\b', 'i'));
      if (m && (!best || m.index < best.index)) best = { action: a, index: m.index, word: m[0] };
    };
    ACTIONS.forEach(look);
    if (!best) WEAK.forEach(look);
    // "the save button": the verb is the name of a button.
    const button = s.match(/\b([\w-]+) button\b/i);
    if (button && !/^(?:the|a|an|this|that|my|on|clicks?|clicking|press|pressing|tap|tapping)$/i.test(button[1])) return pressing(button[1]);
    const pressed = best && best.action[0] === 'click' && s.slice(best.index + best.word.length).match(new RegExp('^\\s*(?:on )?(?:the )?(' + NAMES + ')\\b', 'i'));
    if (pressed) return pressing(pressed[1]);
    if (/\bbutton\b/i.test(s) && (!best || best.action[0] === 'click')) return { action: CLICKING, object: 'the button', bare: 'button', button: true, unnamed: true };
    if (!best) return null;
    const rest = s.slice(best.index + best.word.length).replace(/^\s*(?:on|to)\s+/i, ' ').trim().split(/\s+/);
    while (rest.length && /^(?:a|an|the|my|new|this|some)$/i.test(rest[0])) rest.shift();
    const words = [];
    for (const w of rest) {
      const bare = w.replace(/[^\w-]/g, '');
      if (!bare || STOP.test(bare) || words.length === 3) break;
      words.push(bare.toLowerCase());
      if (/[,.;]$/.test(w)) break;
    }
    // "adding a customer to the CRM": the place is kept in the title.
    const place = words.length && rest.slice(words.length).join(' ').match(/^(?:to|into|from) (?:the )?[\w-]+/i);
    return { action: best.action, object: words.length ? article(words.join(' ')) : '', bare: words.join(' '), place: place ? ' ' + place[0] : '' };
  }

  const speak = s => s.replace(/\bi am\b/gi, 'the user is').replace(/\bi (get|see|receive|click|press|try|have|find|apply|enter|choose|select|use|go|change|add|remove)\b/gi, (m, v) => 'the user ' + (v.toLowerCase() === 'have' ? 'has' : third(v)))
    .replace(/\bi\b/gi, 'the user').replace(/\bmy\b/gi, 'their').replace(/\bme\b/gi, 'the user').replace(/\b(website|site|app|application|system|page|screen|it|browser) (crash|freeze|hang|fail|show|give|close|load|stop)\b/gi, (m, a, v) => a + ' ' + v + (/sh$/.test(v) ? 'es' : 's'));

  function environment(s) {
    const found = [];
    [[/\bchrome\b/i, 'Chrome'], [/\bfirefox\b/i, 'Firefox'], [/\bsafari\b/i, 'Safari'], [/\bedge\b/i, 'Edge'], [/\biphone\b|\bios\b/i, 'iPhone / iOS'], [/\bipad\b/i, 'iPad'], [/\bandroid\b/i, 'Android'],
      [/\bwindows\b/i, 'Windows'], [/\bmac ?os\b|\bmacbook\b/i, 'macOS'], [/\bmobile\b|\bphone\b/i, 'Mobile'], [/\bproduction\b|\bprod\b|\blive\b/i, 'Production'], [/\buat\b/i, 'UAT'], [/\bstaging\b|\btest env\w*/i, 'Test / Staging']]
      .forEach(([re, name]) => { if (re.test(s)) found.push(name); });
    const version = s.match(/\b(?:version|v)\s?(\d+(?:\.\d+)+)\b/i);
    if (version) found.push('Version ' + version[1]);
    return found.join(', ');
  }

  function parse(input, options) {
    const modules = readModules(options && options.modules);
    const translated = fromArabic(String(input || ''));
    const normal = normalize(translated.text);
    const fixed = normal.fixed;
    const typed = spell(normal.text, modules.flatMap(m => m.terms).filter(t => /^[a-z]{5,}$/i.test(t)).map(t => t.toLowerCase()), fixed);
    if (typed.length < 4) return null;
    const { text, restore } = nameButtons(typed);
    const readable = restore(text);
    const hit = SYMPTOMS.find(x => x[1].test(text));
    const [kind, , type, baseSeverity, label] = hit || ['unknown', null, 'Functional', 'Moderate', 'problem'];
    const parts = split(text);
    const fromContext = parts.context && parts.context !== parts.symptom ? findAction(parts.context) : null;
    const found = fromContext || findAction(text);
    const verb = found && found.action[0];
    const object = found ? found.object : '';
    const plural = !!(found && !found.button && /[^s]s$/i.test(found.bare));
    const fill = t => {
      const out = t.replace(/\{o\}/g, object || 'the item').replace(/\{O\}/g, cap((object || 'the item').replace(/^(?:a|an) /i, 'the ')));
      return plural ? out.replace(/ is (created|added|saved|submitted|updated|deleted|uploaded|sent)/g, ' are $1').replace(' opens and shows its ', ' open and show their ') : out;
    };

    const named = text.match(/\b(?:in|on|at|from|under) (?:the )?([\w-]+(?: [\w-]+)?) (module|page|screen|section|tab|menu|form)\b/i);
    const special = { login: 'Login', register: 'Registration', search: 'Search', pay: 'Payment' };
    let module = '', moduleGuess = true, readFrom = '';
    const listed = findModule({ english: readable, original: String(input) }, modules);
    if (listed) { module = listed; moduleGuess = false; }
    else if (named) { module = title(named[1].replace(/^(?:the|a|an) /i, '')); moduleGuess = false; }
    else if (special[verb]) module = special[verb];
    else {
      const place = readable.match(/\b(cart|basket|dashboard|home|profile|settings|checkout|inbox|calendar|crm|erp)\b/i);
      const noun = found && !found.button ? found.bare.replace(/^(?:\d+|one|two|three|four|five|some|many|several|all) /i, '') : '';
      if (place) module = title(place[1].toLowerCase());
      else if (noun) { module = title(noun); readFrom = noun; }
      else {
        const thing = text.match(/\bthe (report|invoice|file|exam|certificate|course|trainee|trainer|payment)\b/i);
        if (thing) { readFrom = thing[1].toLowerCase(); module = title(readFrom); }
      }
    }

    const platform = /\bapp\b|\bapplication\b/i.test(text) ? 'application' : /\bsystem\b/i.test(text) ? 'system' : /\b(?:website|site|page|browser)\b/i.test(text) ? 'website' : 'application';
    const env = environment(readable);
    // Urgency and environment words are not part of what the user did.
    // When Arabic words were not understood, a half-read sentence is left out and the question asks about it.
    const where = parts.context && parts.context !== parts.symptom && (fromContext || !translated.unknown.length) ? clean(parts.context.replace(/,?\s*\b(?:urgent|asap)\b/gi, '').replace(/\s*\b(?:in|on) (?:production|prod|uat|staging|live)\b/gi, '')) : '';

    // Steps the reporter wrote ("... then ...") are kept; otherwise typical steps are proposed.
    const written = /\bthen\b|after that/i.test(where) ? where.split(/\s*(?:,|;|\band then\b|\bthen\b|\bafter that\b)\s*/i).map(clean).filter(x => x.length > 2) : [];
    const steps = [{ text: 'Open the ' + platform + '.', assumed: true }];
    if (module && !special[verb]) steps.push({ text: 'Go to the ' + module + ' section.', assumed: true });
    if (written.length > 1) written.forEach(x => steps.push({ text: cap(speak(x.replace(/^(?:i|we) /i, ''))) + '.', assumed: false }));
    else if (found && found.button && (/^(?:missing|ui|text)$/.test(kind) || /button (?:doesn't|won't|didn't) (?:appear|show)/i.test(text))) steps.push({ text: 'Go to the screen that has ' + object + '.', assumed: true });
    else if (found) found.action[3].forEach(x => steps.push({ text: fill(x), assumed: true }));
    else if (where) steps.push({ text: cap(speak(where)) + '.', assumed: false });
    steps.push({ text: 'Observe the result.', assumed: true });

    const frequencyWord = /^(?:some ?times|always|randomly|often)\s+/i;
    const symptomText = speak(parts.symptom.replace(frequencyWord, '').replace(/,?\s*\b(?:urgent|asap)\b/gi, '')).replace(/^there is /i, '');
    const joint = /\bafter\b/i.test(text) ? 'after' : 'when';
    let phrase = '';
    if (fromContext && where) {
      phrase = found.button ? 'clicking ' + object : found.action[2] + (object && !['login', 'register', 'search', 'pay'].includes(verb) ? ' ' + object + (found.place || '') : '');
    }
    let head = symptomText;
    if (phrase) head += ' ' + joint + ' ' + phrase;
    else if (where) head += ' ' + joint + ' ' + speak(where);
    head = cap(clean(head)).replace(/^The (website|app|application|system)/, (m, a) => cap(a));
    if (head.length > 110) head = head.slice(0, 107).replace(/\s\S*$/, '') + '…';

    const actual = cap(clean(symptomText)) + (phrase ? ' ' + (joint === 'after' ? 'after ' : 'while ') + phrase : where ? ' (' + speak(where) + ')' : '') + '.';
    // When the reporter's own action failed, its normal result is expected; otherwise the reported fault is put right.
    const own = kind === 'cannot' && found && (/^(?:the user|(?:the \w+|a person) can't|it|they|(?:the )?(?:website|site|app|application|system|browser)|(?:the )?[\w-]* ?button)\b/i.test(clean(symptomText))) && !/button (?:doesn't|won't|didn't) (?:appear|show)/i.test(symptomText);
    const during = ['open', 'print', 'download', 'search'].includes(verb) && joint === 'when' ? ' when ' : ' after ';
    const righted = own ? '' : correct(kind, symptomText, phrase ? during + phrase : where ? ' ' + joint + ' ' + speak(where) : '');
    const expected = righted ? righted : found ? fill(found.action[4]) + (/crash|freeze/.test(kind) ? ' The ' + platform + ' keeps working.' : kind === 'slow' ? ' This happens within an acceptable time (state the target).' : '')
      : 'The ' + platform + ' completes the action without this problem.';

    const frequency = /\balways\b|every ?time|each time|100%/i.test(text) ? 'Always' : /some ?times|randomly|not always|intermittent/i.test(text) ? 'Sometimes' : /\bonce\b(?! i| the)|one time/i.test(text) ? 'Once' : '';
    const reasons = ['"' + label + '" points to ' + baseSeverity + ' severity'];
    const levels = ['Minor', 'Moderate', 'Major', 'Critical'];
    let severity = levels.indexOf(baseSeverity);
    if (/work ?around|but (?:i|we) can|can still/i.test(text) && severity > 0) { severity--; reasons.push('a workaround is mentioned'); }
    let priority = [0, 1, 2, 2][severity];
    if (/urgent|asap|blocker|blocking|critical|production|\bprod\b|\blive\b|all (?:users|customers)|every(?:one| user)|go.?live|demo/i.test(text)) { priority = Math.min(3, priority + 1); reasons.push('urgency or wide impact is mentioned'); }
    if (frequency === 'Sometimes' || frequency === 'Once') { priority = Math.max(0, priority - 1); reasons.push('it does not happen every time'); }

    const code = text.match(/\b(400|401|403|404|500|502|503)\b|["“]([^"”]{4,})["”]/);
    const questions = [];
    if (!env) questions.push({ field: 'environment', ask: 'Which device and browser or app version?', hint: 'e.g. Windows 11, Chrome, UAT' });
    if (moduleGuess) questions.push({ field: 'module', ask: module ? 'Is "' + restore(module) + '" the right module or screen?' : 'Which module or screen?', hint: 'e.g. Training Rounds' });
    if (!frequency) questions.push({ field: 'frequency', ask: 'Does it happen every time, sometimes, or once?', hint: 'Always / Sometimes / Once' });
    if (found && found.unnamed) questions.push({ field: 'evidence', ask: 'Which button did you click?', hint: 'The name written on the button' });
    if (kind === 'error' && !code) questions.push({ field: 'evidence', ask: 'What is the exact error message?', hint: 'Copy the message text' });
    if (kind === 'wrong') questions.push({ field: 'evidence', ask: 'What value did you see, and what should it be?', hint: 'e.g. Total shows 90, should be 100' });
    if (kind === 'slow') questions.push({ field: 'evidence', ask: 'How long did it take, and how long is acceptable?', hint: 'e.g. 20 seconds, should be under 3' });
    if (kind === 'unknown' || !found) questions.push({ field: 'evidence', ask: 'What were you doing, and what did you see?', hint: 'One sentence each' });
    if (translated.unknown.length) questions.unshift({ field: 'evidence', ask: 'These words were not understood: ' + translated.unknown.join('، ') + '. What did you mean?', hint: 'A few words in English' });
    questions.push({ field: 'testData', ask: 'Which data or user did you use?', hint: 'e.g. admin user, round name "Test 1"' });

    return {
      reported: String(input).trim(), title: restore(head), module: restore(module) || 'To be confirmed', type, severity: levels[severity],
      priority: ['Low', 'Medium', 'High', 'Urgent'][priority], reason: reasons.join('; ') + '.', frequency: frequency || 'Not stated',
      environment: env, preconditions: verb === 'login' || verb === 'register' ? 'A test account is available.' : 'The user is logged in with access to ' + (restore(module) || 'the feature') + '.',
      steps: steps.map((x, i) => (i + 1) + '. ' + restore(x.text)).join('\n'), actual: restore(actual), expected: restore(expected), testData: '', evidence: code ? (code[2] || 'Error code ' + code[1]) : '',
      guessed: ['title', 'type', 'preconditions', 'steps', 'expected', 'severity', 'priority'].concat(moduleGuess ? ['module'] : []).concat(env ? [] : ['environment']),
      corrections: fixed, questions, recognized: !!(hit && found),
      // What the module was read from, so a correction can be remembered.
      term: readFrom, suggestedModule: restore(module),
      translated: translated.text !== String(input || '') ? readable : ''
    };
  }

  const api = { parse, readModules };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QUESTDefectParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
