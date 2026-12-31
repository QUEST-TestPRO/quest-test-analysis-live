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
    ['security', /unauthori[sz]|without (?:login|logging|a? ?password|permission)|see(?:s|ing)? (?:other|another) (?:user|people|customer|person)|password (?:is )?(?:shown|visible)/i, 'Security / Access', 'Critical', 'possible security problem'],
    ['dataloss', /(?:data|records?|files?|work)\b[^.]{0,20}\b(?:lost|deleted|gone|removed)\b|\blos(?:e|es|ing|t) (?:my |the |all )?(?:data|work|records?)/i, 'Data', 'Critical', 'data loss'],
    ['crash', /\bcrash(?:es|ed|ing)?\b|shuts? down|clos(?:es|ed) (?:suddenly|unexpectedly|by itself)|(?:white|blank|black) (?:screen|page)/i, 'Crash / Stability', 'Critical', 'crash'],
    ['freeze', /\bfr(?:eez|oz)\w*|\bhang(?:s|ing)?\b|\bstuck\b|not respond\w*|unresponsive|keeps? loading|loading forever|spinning/i, 'Crash / Stability', 'Major', 'freeze or hang'],
    ['session', /logs? (?:me |the user )?out|logged out|session (?:expired|ends|lost)/i, 'Security / Access', 'Major', 'unexpected logout'],
    ['text', /\btypos?\b|spelling|translat\w+|wrong (?:word|language|text)/i, 'Text / Translation', 'Minor', 'wording problem'],
    ['ui', /overlap\w*|mis-?align\w*|not aligned|cut off|layout|too small|wrong colou?r|\bfont\b|out of (?:the )?screen/i, 'UI / Layout', 'Minor', 'layout problem'],
    ['slow', /\bslow\w*|takes? (?:too )?(?:long|much time|\d+ ?(?:s\b|sec\w*|min\w*))|\bdelay\w*|\blag\w*|time[ds]? ?out/i, 'Performance', 'Moderate', 'slow response'],
    ['duplicate', /\bduplicat\w+|\btwice\b|two times|double[d]?\b/i, 'Data', 'Moderate', 'duplicate result'],
    ['nothing', /nothing happens|does nothing|not working|doesn't work|isn't working|no response|not clickable/i, 'Functional', 'Major', 'no response'],
    ['cannot', /\bcan't\b|unable to|\bwon't\b|not able to|doesn't (?:save|open|load|show|send|upload|download|print|submit|create|delete|update|appear)|(?:isn't|not) (?:saved|saving|created|sent|opening|loading|showing|updated|deleted|received)/i, 'Functional', 'Major', 'action blocked'],
    ['error', /\berror\b|\bexception\b|\b(?:400|401|403|404|500|502|503)\b|\bfail(?:s|ed|ure)?\b/i, 'Functional', 'Major', 'error'],
    ['wrong', /\bwrong\b|incorrect\w*|not correct|mismatch|instead of|not as expected|still (?:shows?|showing|appears?|there|listed|visible|exists?)/i, 'Functional', 'Major', 'wrong result'],
    ['missing', /\bmissing\b|disappear\w*|not displayed|not visible|not found|empty (?:list|page|table)/i, 'Functional', 'Moderate', 'missing content']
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
    ['click', 'click|clicks|clicking|clicked|press|pressing', 'clicking', ['Click {o}.'], 'The system performs the action of {o} and shows the result.']
  ];
  const STOP = /^(?:in|on|at|from|to|with|for|and|then|the|a|an|it|is|are|was|i|we|the|does|doesn't|not|nothing|can't|won't|when|while|after|but|so|page|screen|crash\w*|freez\w*|fail\w*|error|shows?|gives?|get|got|takes?|too|very|slow\w*|long|still|isn't|logs?|overlap\w*|twice|button|urgent|asap|mobile|iphone|android)$/i;
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const title = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
  const clean = s => (s || '').replace(/^[\s,;:.\-]+|[\s,;:.\-]+$/g, '').replace(/^(?:and|then|but|so)\s+/i, '').trim();
  const article = o => /^(?:a|an|the)\s/i.test(o) || /s$/i.test(o) && !/ss$/i.test(o) ? o : (/^[aeiou]/i.test(o) ? 'an ' : 'a ') + o;

  function normalize(text) {
    let s = String(text || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
    const fixed = [];
    FIXES.forEach(([re, to]) => { s = s.replace(re, (...m) => { const out = m[0].replace(new RegExp(re.source, 'i'), to); if (out.toLowerCase() !== m[0].toLowerCase()) fixed.push(m[0] + ' → ' + out); return out; }); });
    return { text: s, fixed };
  }

  // Egyptian and standard Arabic phrases testers use, turned into the English the rules read.
  // "@" marks a noun: with "ال" in front it becomes "the ...".
  const ARABIC = [
    ['مفيش حاجه بتحصل|مافيش حاجه بتحصل|مش بيحصل حاجه|لا يحدث شيء', 'nothing happens'],
    ['مش عارف ادخل|مش قادر ادخل|مش عارف اعمل login|مش عارف اعمل لوجين', "i can't login"],
    ['مش عارف احفظ|مش قادر احفظ', "i can't save"], ['مش عارف افتح|مش قادر افتح', "i can't open"], ['مش عارف ارفع|مش قادر ارفع', "i can't upload"],
    ['مش عارف|مش قادر|لا استطيع|لا يمكنني', "i can't"],
    ['مش بيحفظ|مش بتحفظ|مبيحفظش|لا يحفظ|لا يتم الحفظ|مش بيتحفظ', "doesn't save"], ['مش بيفتح|مش بتفتح|مبيفتحش|مبتفتحش|لا يفتح|لا تفتح', "doesn't open"],
    ['لسه ظاهر|لسه ظاهره|لسه موجود|لسه موجوده|مازال يظهر', ', it still shows'],
    ['مش بيظهر|مش بتظهر|مش ظاهر|مش ظاهره|مبيظهرش|لا يظهر|لا تظهر|مختفي|مختفيه', "doesn't appear"], ['مش بيتبعت|مش بيبعت|لا يتم الارسال', "doesn't send"],
    ['مش بيحمل|مش بتحمل|لا يحمل', "doesn't load"], ['مش شغال|مش شغاله|مش بيشتغل|مش بتشتغل|مبيشتغلش|لا يعمل|لا تعمل', "isn't working"],
    ['بياخد وقت طويل|بياخد وقت|بتاخد وقت|تاخد وقت طويل|يستغرق وقت طويل', 'takes too long'], ['بطيء جدا|بطئ جدا|بطيء|بطئ|بطيئه|بطئه', 'is slow'],
    ['بيقع|بتقع|وقع|وقعت|بيكراش|بتكراش|كراش|بيقفل لوحده|بتقفل لوحدها|يتعطل|تعطل', 'crash'], ['بيهنج|بتهنج|هنج|هنجت|معلق|معلقه|بيعلق|بتعلق', 'freeze'],
    ['بيخرجني|بيطلعني بره|بيعمل logout', 'logs me out'], ['رساله خطا|ايرور|خطا', 'error'], ['غلط|غير صحيح|مش مظبوط|مش صح', 'is wrong'],
    ['متكرر|مكرر|مكرره|مرتين', 'twice'], ['داخل في بعضه|داخله في بعضها|مش متظبط', 'overlap'],
    ['من غير باسورد|بدون كلمه مرور|من غير صلاحيه|بدون صلاحيه', 'without permission'], ['البيانات اتمسحت|الداتا اتمسحت|البيانات ضاعت|الداتا ضاعت', 'the data is lost'],
    ['لما|وانا|اثناء|عند|عندما', 'when'], ['بعد ما|بعد', 'after'], ['وبعدين|بعدين|ثم', 'then'],
    ['بعمل|باعمل|اعمل|بنشئ|بانشئ|انشئ|انشاء', 'create'], ['بضيف|باضيف|اضيف|اضافه', 'add'], ['بحفظ|باحفظ|احفظ|بعمل save|حفظ', 'save'], ['بمسح|بامسح|امسح|بحذف|احذف|حذف', 'delete'],
    ['بعدل|باعدل|اعدل|تعديل', 'edit'], ['برفع|بارفع|ارفع|رفع', 'upload'], ['بنزل|بانزل|انزل|بحمل|تنزيل', 'download'], ['بدخل|بادخل|ادخل|تسجيل الدخول|لوجين', 'login'],
    ['بسجل|تسجيل', 'register'], ['بدور|بادور|بابحث|ابحث|البحث|بحث', 'search'], ['بدفع|بادفع|ادفع|الدفع', 'pay'], ['ببعت|بابعت|ابعت|ارسال', 'send'], ['بطبع|اطبع|طباعه', 'print'],
    ['بفتح|بافتح|افتح', 'open'], ['بدوس علي|بدوس|بضغط علي|بضغط|اضغط', 'click'], ['بقدم|بعمل submit', 'submit'],
    ['زرار الحفظ|زر الحفظ', 'the save button'], ['@زرار|@زر', 'button'], ['@موقع|@ويبسايت', 'website'], ['@سيستم|@نظام', 'system'], ['@ابلكيشن|@تطبيق|@برنامج', 'app'], ['@صفحه', 'page'], ['@شاشه', 'screen'],
    ['@دوره تدريبيه|@جوله تدريبيه|@راوند تدريبي', 'training round'], ['@كورس|@دوره', 'course'], ['@متدرب|@طالب', 'trainee'], ['@مدرب', 'trainer'], ['@امتحان|@اختبار', 'exam'], ['@شهاده', 'certificate'],
    ['@تقرير', 'report'], ['@فاتوره', 'invoice'], ['@ملف', 'file'], ['@صوره', 'photo'], ['@باسورد|@كلمه المرور|@كلمه السر', 'password'], ['@بيانات|@داتا', 'data'], ['@اجمالي|@مجموع|@توتال', 'total'], ['@سعر', 'price'], ['@قائمه|@ليست', 'list'],
    ['دايما|كل مره', 'always'], ['احيانا|ساعات', 'sometimes'], ['ضروري|عاجل|مستعجل', ', urgent'], ['موبايل|الموبايل', 'mobile'], ['ايفون|الايفون', 'iPhone'], ['اندرويد', 'Android'], ['كروم', 'Chrome'],
    ['في|فى', 'in'], ['علي|على', 'on'], ['من', 'from'], ['مع', 'with'], ['و', 'and'], ['يا|ده|دي|دى|كده|خالص|جدا|بقي|اللي|الي|انا|هو|هي', '']
  ];
  const plain = s => s.replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const END = '(?=$|[\\s,.!؟?])';

  function fromArabic(input) {
    if (!/[\u0600-\u06FF]/.test(input)) return { text: input, unknown: [] };
    let s = ' ' + plain(input).replace(/،/g, ',').replace(/(\u0640|[\u0600-\u06FF])(?=[A-Za-z])|([A-Za-z])(?=[\u0600-\u06FF])/g, '$& ') + ' ';
    ARABIC.forEach(([forms, english]) => forms.split('|').forEach(form => {
      const noun = form.startsWith('@'), word = plain(noun ? form.slice(1) : form);
      const lead = noun ? '(ال|لل|بال)?' : '()';
      const body = noun ? word.replace(/ /g, ' (?:ال)?') : word;
      s = s.replace(new RegExp('(\\s)و?' + lead + body + END, 'g'), (m, space, article) => space + (article === 'بال' ? 'with the ' : article ? 'the ' : '') + english);
    }));
    const unknown = s.match(/[\u0600-\u06FF]+/g) || [];
    s = s.replace(/[\u0600-\u06FF؟]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/\bcreate (login|logout|search|upload|download|save|delete|submit|register|edit)\b/gi, '$1')
      .replace(/\b(website|system|app|page|screen) (is )?(slow|wrong)\b/gi, '$1 is $3')
      // Arabic puts the page name after the word "page": "page the trainee" is "the trainee page".
      .replace(/\b(page|screen) the (training round|[a-z]+)\b/gi, 'the $2 $1')
      .replace(/^(doesn't|isn't)\b/i, 'the system $1').replace(/ ,/g, ',');
    return { text: s, unknown };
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
    const body = link ? clean(s.slice(0, link.index) + ' ' + s.slice(link.index + link[0].length)) : s;
    const at = SYMPTOMS.map(x => body.search(x[1])).filter(i => i >= 0).sort((a, b) => a - b)[0];
    if (at === undefined) {
      const comma = body.indexOf(',');
      return comma > 0 ? { context: clean(body.slice(0, comma)), symptom: clean(body.slice(comma)) } : { context: body, symptom: body };
    }
    // The symptom starts at its subject: "the website", "the save button", "it", "I".
    const subject = /\b(?:(?:the|a|an|my) (?:[\w-]+ )?(?:website|site|app|application|system|page|screen|browser|button|list|table|form|report|file|image|total|price|amount|message|menu|link|field|data|date|name)|website|app|system|it|i|we|nothing|everything|there)\b/gi;
    let start = 0, m;
    while ((m = subject.exec(body)) && m.index <= at) start = m.index;
    if (!start) {
      const cut = Math.max(body.lastIndexOf(',', at), body.toLowerCase().lastIndexOf(' then ', at));
      start = cut > 0 ? cut : 0;
    }
    return { context: clean(body.slice(0, start)), symptom: clean(body.slice(start)) };
  }

  function findAction(s) {
    let best = null;
    ACTIONS.forEach(a => {
      const m = s.match(new RegExp('\\b(?:' + a[1] + ')\\b', 'i'));
      if (m && (!best || m.index < best.index)) best = { action: a, index: m.index, word: m[0] };
    });
    if (!best) return null;
    // "the save button": the verb is the name of a button.
    const button = s.match(/\b([\w-]+) button\b/i);
    if (button && !/^(?:the|a|an|this|that|my|on)$/i.test(button[1])) {
      return { action: ACTIONS[ACTIONS.length - 1], object: 'the ' + cap(button[1].toLowerCase()) + ' button', bare: cap(button[1].toLowerCase()), button: true };
    }
    const pressed = best.action[0] === 'click' && s.slice(best.index + best.word.length).match(/^\s*(?:on )?(?:the )?(save|submit|send|delete|add|create|export|print|search|login|register|upload|download|cancel|approve|pay|ok|next|update|edit)\b/i);
    if (pressed) return { action: best.action, object: 'the ' + cap(pressed[1].toLowerCase()) + ' button', bare: cap(pressed[1].toLowerCase()), button: true };
    const rest = s.slice(best.index + best.word.length).replace(/^\s*(?:on|to)\s+/i, ' ').trim().split(/\s+/);
    while (rest.length && /^(?:a|an|the|my|new|this|some)$/i.test(rest[0])) rest.shift();
    const words = [];
    for (const w of rest) {
      const bare = w.replace(/[^\w-]/g, '');
      if (!bare || STOP.test(bare) || words.length === 3) break;
      words.push(bare.toLowerCase());
      if (/[,.;]$/.test(w)) break;
    }
    return { action: best.action, object: words.length ? article(words.join(' ')) : '', bare: words.join(' ') };
  }

  const speak = s => s.replace(/\bi am\b/gi, 'the user is').replace(/\bi (get|see|receive|click|press|try|have|find)\b/gi, (m, v) => 'the user ' + (v.toLowerCase() === 'try' ? 'tries' : v.toLowerCase() === 'have' ? 'has' : v + 's'))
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
    const text = spell(normal.text, modules.flatMap(m => m.terms).filter(t => /^[a-z]{5,}$/i.test(t)).map(t => t.toLowerCase()), fixed);
    if (text.length < 4) return null;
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
      return plural ? out.replace(/ is (created|added|saved|submitted|updated|deleted|uploaded|sent)/g, ' are $1') : out;
    };

    const named = text.match(/\b(?:in|on|at|from|under) (?:the )?([\w-]+(?: [\w-]+)?) (module|page|screen|section|tab|menu|form)\b/i);
    const special = { login: 'Login', register: 'Registration', search: 'Search', pay: 'Payment' };
    let module = '', moduleGuess = true, readFrom = '';
    const listed = findModule({ english: text, original: String(input) }, modules);
    if (listed) { module = listed; moduleGuess = false; }
    else if (named) { module = title(named[1].replace(/^(?:the|a|an) /i, '')); moduleGuess = false; }
    else if (special[verb]) module = special[verb];
    else {
      const place = text.match(/\b(cart|basket|dashboard|home|profile|settings|checkout|inbox|calendar)\b/i);
      const noun = found && !found.button ? found.bare.replace(/^(?:\d+|one|two|three|four|five|some|many|several|all) /i, '') : '';
      if (place) module = title(place[1].toLowerCase());
      else if (noun) { module = title(noun); readFrom = noun; }
      else {
        const thing = text.match(/\bthe (report|invoice|file|exam|certificate|course|trainee|trainer|payment)\b/i);
        if (thing) { readFrom = thing[1].toLowerCase(); module = title(readFrom); }
      }
    }

    const platform = /\bapp\b|\bapplication\b/i.test(text) ? 'application' : /\bsystem\b/i.test(text) ? 'system' : /\b(?:website|site|page|browser)\b/i.test(text) ? 'website' : 'application';
    const env = environment(text);
    // Urgency and environment words are not part of what the user did.
    const where = parts.context && parts.context !== parts.symptom ? clean(parts.context.replace(/,?\s*\b(?:urgent|asap)\b/gi, '').replace(/\s*\b(?:in|on) (?:production|prod|uat|staging|live)\b/gi, '')) : '';

    // Steps the reporter wrote ("... then ...") are kept; otherwise typical steps are proposed.
    const written = /\bthen\b|after that/i.test(where) ? where.split(/\s*(?:,|;|\band then\b|\bthen\b|\bafter that\b)\s*/i).map(clean).filter(x => x.length > 2) : [];
    const steps = [{ text: 'Open the ' + platform + '.', assumed: true }];
    if (module && !special[verb]) steps.push({ text: 'Go to the ' + module + ' section.', assumed: true });
    if (written.length > 1) written.forEach(x => steps.push({ text: cap(speak(x.replace(/^(?:i|we) /i, ''))) + '.', assumed: false }));
    else if (found) found.action[3].forEach(x => steps.push({ text: fill(x), assumed: true }));
    else if (where) steps.push({ text: cap(speak(where)) + '.', assumed: false });
    steps.push({ text: 'Observe the result.', assumed: true });

    const frequencyWord = /^(?:some ?times|always|randomly|often)\s+/i;
    const symptomText = speak(parts.symptom.replace(frequencyWord, '').replace(/,?\s*\b(?:urgent|asap)\b/gi, '')).replace(/^there is /i, '');
    const joint = /\bafter\b/i.test(text) ? 'after' : 'when';
    let phrase = '';
    if (fromContext && where) {
      phrase = found.button ? 'clicking ' + object : found.action[2] + (object && !['login', 'register', 'search', 'pay'].includes(verb) ? ' ' + object : '');
    }
    let head = symptomText;
    if (phrase) head += ' ' + joint + ' ' + phrase;
    else if (where) head += ' ' + joint + ' ' + speak(where);
    head = cap(clean(head)).replace(/^The (website|app|application|system)/, (m, a) => cap(a));
    if (head.length > 110) head = head.slice(0, 107).replace(/\s\S*$/, '') + '…';

    const actual = cap(clean(symptomText)) + (phrase ? ' ' + (joint === 'after' ? 'after ' : 'while ') + phrase : where ? ' (' + speak(where) + ')' : '') + '.';
    const expected = found ? fill(found.action[4]) + (/crash|freeze/.test(kind) ? ' The ' + platform + ' keeps working.' : kind === 'slow' ? ' This happens within an acceptable time (state the target).' : '')
      : kind === 'ui' || kind === 'text' ? 'The screen is shown correctly, as in the approved design and wording.' : 'The ' + platform + ' completes the action without this problem.';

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
    if (moduleGuess) questions.push({ field: 'module', ask: module ? 'Is "' + module + '" the right module or screen?' : 'Which module or screen?', hint: 'e.g. Training Rounds' });
    if (!frequency) questions.push({ field: 'frequency', ask: 'Does it happen every time, sometimes, or once?', hint: 'Always / Sometimes / Once' });
    if (kind === 'error' && !code) questions.push({ field: 'evidence', ask: 'What is the exact error message?', hint: 'Copy the message text' });
    if (kind === 'wrong') questions.push({ field: 'evidence', ask: 'What value did you see, and what should it be?', hint: 'e.g. Total shows 90, should be 100' });
    if (kind === 'slow') questions.push({ field: 'evidence', ask: 'How long did it take, and how long is acceptable?', hint: 'e.g. 20 seconds, should be under 3' });
    if (kind === 'unknown' || !found) questions.push({ field: 'evidence', ask: 'What were you doing, and what did you see?', hint: 'One sentence each' });
    if (translated.unknown.length) questions.unshift({ field: 'evidence', ask: 'These words were not understood: ' + translated.unknown.join('، ') + '. What did you mean?', hint: 'A few words in English' });
    questions.push({ field: 'testData', ask: 'Which data or user did you use?', hint: 'e.g. admin user, round name "Test 1"' });

    return {
      reported: String(input).trim(), title: head, module: module || 'To be confirmed', type, severity: levels[severity],
      priority: ['Low', 'Medium', 'High', 'Urgent'][priority], reason: reasons.join('; ') + '.', frequency: frequency || 'Not stated',
      environment: env, preconditions: verb === 'login' || verb === 'register' ? 'A test account is available.' : 'The user is logged in with access to ' + (module || 'the feature') + '.',
      steps: steps.map((x, i) => (i + 1) + '. ' + x.text).join('\n'), actual, expected, testData: '', evidence: code ? (code[2] || 'Error code ' + code[1]) : '',
      guessed: ['title', 'type', 'preconditions', 'steps', 'expected', 'severity', 'priority'].concat(moduleGuess ? ['module'] : []).concat(env ? [] : ['environment']),
      corrections: fixed, questions, recognized: !!(hit && found),
      // What the module was read from, so a correction can be remembered.
      term: readFrom, suggestedModule: module,
      translated: translated.text !== String(input || '') ? text : ''
    };
  }

  const api = { parse, readModules };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QUESTDefectParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
