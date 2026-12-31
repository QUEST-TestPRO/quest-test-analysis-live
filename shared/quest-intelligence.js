/* QUEST Shared Intelligence Foundation v1.0.0
 * Deterministic, explainable, offline-first analysis helpers.
 * This is not an LLM. It supplies evidence-linked analysis to specialised tools.
 */
(function(root){
 'use strict';
 const VERSION='1.4.0';
 const norm=s=>String(s??'').replace(/\r/g,'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u00A0/g,' ').trim();
 const uniq=a=>[...new Set(a)];
 const DEFECT_TAXONOMY=[{id:'ambiguity',label:'Ambiguity',definition:'More than one interpretation is possible.'},{id:'omission',label:'Omission',definition:'A requirement exists but necessary information within it is incomplete.'},{id:'inconsistency',label:'Inconsistency',definition:'A requirement conflicts with another requirement in the supplied scope.'},{id:'contradiction',label:'Contradiction',definition:'A requirement conflicts with authoritative domain knowledge or preceding documents.'},{id:'inaccuracy',label:'Inaccuracy',definition:'A statement is factually or technically incorrect against an authoritative source.'},{id:'superfluous',label:'Superfluous statement',definition:'A statement is irrelevant to the problem or agreed scope.'},{id:'missing',label:'Missing',definition:'An expected requirement, rule or element is not found in the available scope.'},{id:'duplicate',label:'Duplicate',definition:'The same requirement or rule is repeated unnecessarily.'}];
 const VAGUE=[['quickly', 'A speed expectation is stated but no measurable response-time target is supplied.'],['easy|easily|user.?friendly|intuitive','Usability language is subjective and needs observable acceptance criteria.'],['appropriate|reasonable|suitable|relevant','The qualifying rule or measurable definition is not stated.'],['secure|securely','Security expectations are not decomposed into verifiable controls.'],['soon|promptly|as soon as possible','The timing expectation is not measurable.'],['important|significant','The trigger or threshold for this term is not defined.'],['many|few|large number|high volume','The expected quantity or workload is not quantified.'],['fast|efficient','The performance target or efficiency measure is unspecified.']];
 function extractNumericDimensions(raw){
  const text=norm(raw), out=[];
  const patterns=[
   {re:/\bminimum\s+(?:withdrawal\s+)?amount\s+(?:is|of)\s*(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/gi, name:'Withdrawal amount', scope:'per transaction', kind:'minimum'},
   {re:/\bmaximum\s+(?:withdrawal\s+)?amount\s+per\s+transaction\s+(?:is|of)\s*(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/gi, name:'Withdrawal amount', scope:'per transaction', kind:'maximum'},
   {re:/\b(?:daily|per\s+day)\s+(?:withdrawal\s+)?limit\s+(?:is|of)\s*(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/gi, name:'Withdrawal amount', scope:'daily cumulative', kind:'maximum'},
   {re:/\b(?:withdrawal\s+)?amounts?\s+must\s+be\s+multiples?\s+of\s*(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/gi, name:'Withdrawal amount', scope:'discrete increment', kind:'increment'}
  ];
  patterns.forEach(p=>{for(const m of text.matchAll(p.re))out.push({dimension:p.name,scope:p.scope,kind:p.kind,value:Number(m[1].replace(/,/g,'')),unit:m[2]||'',evidence:m[0]});});
  return out;
 }
 function inspectRequirement(text){
  const raw=norm(text), lower=raw.toLowerCase(), findings=[];
  const numericDimensions=extractNumericDimensions(raw);
  const addFinding=(type,message,evidence,classification='Needs tester review')=>{if(!findings.some(f=>f.type===type&&f.evidence===evidence))findings.push({type,message,evidence,classification});};
  for(const [rx,msg] of VAGUE){const m=raw.match(new RegExp('\\b(?:'+rx+')\\b','i'));if(m)findings.push({type:'ambiguity',term:m[0],message:msg,evidence:m[0],classification:'Explicit wording'});}
  const numbers=[...raw.matchAll(/\b(?:at least|at most|minimum|maximum|less than|greater than|no more than|up to|between)\s+\d[\d,.]*/gi)].map(m=>m[0]);
  const measurable= numbers.length>0 || /\b\d+(?:\.\d+)?\s*(?:ms|milliseconds?|seconds?|minutes?|hours?|days?|%|kg|km|egp|usd)\b/i.test(raw);
  const conditions=(raw.match(/\b(?:if|when|unless|only if|provided that|otherwise)\b/gi)||[]).length;
  const outcomes=(raw.match(/\b(?:then|must|shall|will|should|reject|allow|prevent|display|notify|calculate|remain|update|generate)\b/gi)||[]).length;
  if(conditions>0&&outcomes===0)addFinding('omission','A condition is present but its expected system outcome is not clearly stated.',(raw.match(/\b(?:if|when|unless|only if|provided that)\b[^.;\n]*/i)||[])[0]||raw);
  if(/\bbelow\s+50\s*%/i.test(raw)&&/\bpassed\b/i.test(raw))addFinding('ambiguity','The pass/fail boundary may be unclear: the requirement says below 50% qualifies, while passed students cannot retake. Confirm how a score of exactly 50% is classified.',raw.match(/[^.;\n]*\b(?:below\s+50\s*%|passed)\b[^.;\n]*/i)?.[0]||raw);
  if(/\bone\s+retake\s+per\s+examination\b/i.test(raw))addFinding('omission','The one-retake rule does not state whether the allowance is per student and examination across all sittings, or per examination attempt/session.',raw.match(/[^.;\n]*\bone\s+retake\s+per\s+examination\b[^.;\n]*/i)?.[0]||raw);
  if(/\bwithin\s+30\s+days\b/i.test(raw))addFinding('ambiguity','The 30-day deadline is stated, but the exact cutoff, time zone and whether day 30 is inclusive are not explicit.',raw.match(/[^.;\n]*\bwithin\s+30\s+days\b[^.;\n]*/i)?.[0]||raw);
  if(/\b(?:original|retake)\s+scores?\b/i.test(raw)&&/\bseparately\b/i.test(raw))addFinding('omission','Separate score recording is required, but the relationship between the original result, retake result and final academic result is not defined.',raw.match(/[^.;\n]*\b(?:original|retake)\s+scores?\b[^.;\n]*/i)?.[0]||raw);
  const rangePairs=[...raw.matchAll(/\b(?:minimum|min)\s*(?:is|of|:)?\s*(\d+(?:\.\d+)?)\b[\s\S]{0,100}?\b(?:maximum|max)\s*(?:is|of|:)?\s*(\d+(?:\.\d+)?)\b/gi)];
  for(const m of rangePairs)if(Number(m[1])>Number(m[2]))addFinding('inconsistency','The stated minimum exceeds the stated maximum.',m[0],'Potential inconsistency');
  if(/\b(?:suitable|appropriate|reasonable|relevant)\b/i.test(raw))addFinding('ambiguity','A subjective business term is used without defining the qualifying rule or observable meaning.',raw.match(/[^.;\n]*\b(?:suitable|appropriate|reasonable|relevant)\b[^.;\n]*/i)?.[0]||raw);
  if(/\b(?:in.?stock|availability|available stock|out of stock)\b/i.test(raw)&&/\b(?:filter|exclude|display|show)\b/i.test(raw)&&!/(?:stock\s+quantity\s*(?:>|greater than|above)|quantity\s+available|inventory\s+service|availability\s+status\s+(?:is|means)|available\s+when)/i.test(raw))addFinding('omission','The requirement uses product availability as a decision condition, but its business definition or source is not stated in this story. Check the complete requirements scope before classifying it as missing.',raw.match(/[^.;\n]*\b(?:in.?stock|availability|available stock|out of stock)\b[^.;\n]*/i)?.[0]||raw);
  const extraRule=raw.match(/[^.;\n]*\b(?:additional|extra)\s+(?:discount|fee|charge|benefit)\b[^.;\n]*/i);if(extraRule&&!/(?:\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*(?:EGP|USD)|formula|defined amount)/i.test(extraRule[0]))addFinding('omission','An additional financial adjustment is mentioned without a value or calculation rule.',extraRule[0]);
  if(/\b(?:final total|final amount|net total|total payable)\b/i.test(raw)&&/\b(?:discount|tax|fee|charge)\b/i.test(raw)&&!/(?:round(?:ing)?|calculation order|applied before|applied after|formula)/i.test(raw))addFinding('omission','A final financial result depends on adjustments, but calculation order or rounding is not specified.',raw.match(/[^.;\n]*\b(?:final total|final amount|net total|total payable)\b[^.;\n]*/i)?.[0]||raw);
  // Compare discount rules that refer to the same order-value dimension.
  const discountRules=[...raw.matchAll(/(?:orders?|purchases?|cart values?)\s+(?:of\s+)?(?:exceeding|over|greater than|above|at least|or more|of)\s*(\d[\d,]*(?:\.\d+)?)\s*(?:EGP)?[^.\n]{0,100}?(\d+(?:\.\d+)?)\s*%\s+discount/gi)].map(m=>({limit:Number(m[1].replace(/,/g,'')),rate:Number(m[2]),evidence:m[0]}));
  for(let i=0;i<discountRules.length;i++)for(let j=i+1;j<discountRules.length;j++){const a=discountRules[i],b=discountRules[j];if(a.limit===b.limit&&a.rate!==b.rate){addFinding('inconsistency','The same order-value boundary is associated with different discount rates within the supplied requirements. Confirm which rule takes precedence.',a.evidence+' | '+b.evidence,'Potential inconsistency');}else if(Math.abs(a.limit-b.limit)<0.000001&&a.rate!==b.rate){addFinding('inconsistency','Overlapping order-value discount conditions may assign different rates at the same boundary. Confirm mutually exclusive tiers and precedence.',a.evidence+' | '+b.evidence,'Potential inconsistency');}}
  if(/\b(?:premium|vip|gold|platinum)\s+customers?\b/i.test(raw)&&/\b(?:additional|extra)\s+discount\b/i.test(raw)&&!/(?:\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*(?:EGP|USD))/i.test(raw))addFinding('omission','A customer segment receives an additional discount, but the amount or calculation is not specified.',raw.match(/[^.;\n]*\b(?:premium|vip|gold|platinum)\s+customers?\b[^.;\n]*/i)?.[0]||raw);
  if(/\b(?:discount|fee|charge|tax)\b/i.test(raw)&&/\b(?:cannot exceed|must not exceed|maximum|capped at)\b/i.test(raw)&&/\b(?:additional|extra|premium)\b/i.test(raw))addFinding('omission','The scope and order of applying the cap relative to additional adjustments are not stated.',raw.match(/[^.;\n]*\b(?:cannot exceed|must not exceed|maximum|capped at)\b[^.;\n]*/i)?.[0]||raw);
  return {version:VERSION,measurable,explicitNumericConstraints:numbers,numericDimensions,conditionCount:conditions,outcomeSignalCount:outcomes,findings,reviewRequired:findings.length>0};
 }
 const BUSINESS_VERBS=[
  {re:/\bapply\s+(?:a\s+)?(?:discount\s+)?coupon\b/i,label:'Apply Coupon'},
  {re:/\btransfer\s+(?:money|funds|credit)\b/i,label:null},
  {re:/\b(?:recharge|top\s+up)\b/i,label:null},
  {re:/\b(?:book|schedule|cancel|reschedule)\s+(?:an?\s+)?appointment\b/i,label:null},
  {re:/\b(?:pay|settle)\s+(?:for\s+)?(?:the\s+)?(?:an?\s+)?(?:order|invoice|bill)\b/i,label:null},
  {re:/\b(?:freeze|block|activate|deactivate|suspend|replace|close|open)\s+(?:the\s+)?(?:my\s+)?(?:debit\s+card|credit\s+card|card|sim\s+card|esim|account|subscription|service)\b/i,label:null},
  {re:/\b(?:redeem|exchange|withdraw|deposit|refund|dispute|return|dispatch|dispense|refer|report|rate|review|track|compare|filter|select|join|issue|approve|import|export|generate|validate|model|prioritise|prioritize|assign|record|analyse|analyze|execute|configure|enable|disable|subscribe|renew|purchase|add|remove|create|register|update|change|modify|view|download|check|request|set|manage|submit|confirm|verify|search|find|save|pay|book|transfer|apply|apply\s+for|collect|approve|test)\b/i,label:null}
 ];
 const CRUD_VERBS=[
  {re:/\b(?:search(?:\s+for)?|find|look\s+up|browse|view|display|show|read|list)\b/i,label:'Read',op:'R'},
  {re:/\b(?:create|add|register)\b/i,label:'Create',op:'C'},
  {re:/\b(?:update|edit|modify)\b/i,label:'Update',op:'U'},
  {re:/\b(?:delete|remove|erase)\b/i,label:'Delete',op:'D'}
 ];
 const STOP=new Set(('a an the my your their our his her its this that these those for by with to from in on at of into upon before after while during between through about against without within and or as if so than also only just all any each every both few more most other some no nor not own same too very can will should would could may might must have has had do does did be been being is are was were want need able available suitable new existing accurate online offline securely conveniently easily effectively quickly automatically manually directly informed scheduled selected active inactive past valid invalid current previous next final total full partial specific general recent relevant proper etc user users admin admins administrator administrators system customer customers client clients rider riders driver drivers staff manager employee employees member members guest guests visitor visitors buyer seller owner owners needs decision time times date dates way plans plan details detail quantity selection history completion status operations platform item items data information record records list lists page screen form field fields manage').split(' '));
 const OBJECT_STOP=new Set(['it','them','this','that','something','everything','data','information','details','record','records','system']);
 const ENTITY_TERMS=[
  'transaction pin','subscriber number','card limit','cart item','item in my cart','currency','daily transfer limit','available balance','transfer amount','bank accounts','international roaming','roaming data pass','roaming service','call usage history','call history','mobile credit','network coverage problem','coverage problem','premium rate calls','premium-rate calls','number portability','wifi password','wi-fi password','laboratory results','lab results','home healthcare visit','insurance pre-authorisation','insurance preauthorization','clinic visit','cart quantity','requirements analysis tool','random test data','test combinations','subscriber account','bank account','source account','destination account','savings account','fixed deposit','credit card','debit card','card transaction','card spending limit','spending limit','account balance','data balance','subscriber number','prepaid line','subscription plan','roaming service','data package','sim card','esim profile','call record','usage alert','coverage report','broadband fault','wifi password','contact email','replacement request','credit transfer','roaming pass','portability request','technician visit','transaction reference','transaction','beneficiary','standing order','loyalty points','personal loan','loan application','credit assessment','notification preference','withdrawal code','cash withdrawal','currency exchange','cheque deposit','cheque','statement','address','audit record','appointment','medical record','prescription','renewal request','clinic invoice','invoice','allergy','observation','vaccination appointment','vaccine','referral','lab result','laboratory sample','sample','test order','home visit','medicine','dispensing record','consultation session','consultation','consent','medical data','professional licence','medical certificate','insurance policy','pre authorisation request','pre-authorisation request','visit rating','shopping cart','cart item','product listing','product image','discount','coupon','order item','order','shipment','carrier','wishlist','delivery slot','stock alert','price change','gift card','refund','price filter','delivery address','pickup location','collection code','product','payment reference','payment','receipt','import batch','requirement','boundary test case','decision table','condition','outcome','rule','state model','state','transition','parameter value','parameter','test combination','base value','test case','risk','mitigation','test data set','generator configuration','input','output','metamorphic relation','checklist item','checklist','evidence','quality finding','defect','test cycle','status history','tester','assignment','execution result','coverage link','test run','test plan','test activity','milestone','api response','schema','validation finding','clarification question','test environment','environment check','approval'
 ];
 function titleCase(s){const special={sim:'SIM',esim:'eSIM',pin:'PIN',api:'API',egp:'EGP',usd:'USD',wifi:'Wi-Fi'};return String(s||'').trim().split(/\s+/).map(w=>special[w.toLowerCase()]||(w?w.charAt(0).toUpperCase()+w.slice(1).toLowerCase():'')).join(' ');}
 function cleanOperationPhrase(phrase){
  let p=norm(phrase).replace(/^to\s+/i,'').replace(/^(?:the|a|an|my|our|their)\s+/i,'').trim();
  p=p.split(/\b(?:so\s+(?:that|i|we)|because|in order to)\b/i)[0].trim();
  p=p.replace(/[.,;:!?]+$/,'').replace(/\b(?:so that i can|so i can|so that we can)\b[\s\S]*$/i,'').trim();
  p=p.replace(/\bmy\s+/gi,'').replace(/\b(?:the|a|an)\s+/gi,'').replace(/\s+/g,' ');
  return p;
 }
 function canonicalBusinessOperation(goal,knownOnly){
  let p=cleanOperationPhrase(goal); if(!p)return null;
  const known=[
   [/^change .*subscription plan/i,'Change Subscription Plan'],[/^activate international roaming/i,'Activate Roaming'],[/^purchase .*data package/i,'Purchase Data Package'],[/^suspend .*sim card/i,'Suspend SIM Card'],[/^replace .*sim card/i,'Replace SIM Card'],[/^view .*call .*history/i,'View Call History'],[/^set .*data usage alert/i,'Set Data Usage Alert'],[/^transfer .*mobile credit/i,'Transfer Mobile Credit'],[/^report .*coverage problem/i,'Report Coverage Problem'],[/^activate .*esim/i,'Activate eSIM'],[/^renew .*data package/i,'Configure Auto-Renewal'],[/^block .*premium/i,'Configure Premium Call Blocking'],[/^subscribe .*roaming/i,'Subscribe to Roaming Pass'],[/^check whether .*port/i,'Check Number Portability'],[/^schedule .*technician/i,'Schedule Technician Visit'],[/^request .*refund/i,'Request Recharge Refund'],[/^download .*statement/i,'Download Account Statement'],[/^pay .*credit card bill/i,'Pay Credit Card Bill'],[/^deposit .*cheque/i,'Deposit Cheque'],[/^set .*spending limit/i,'Set Card Spending Limit'],[/^add .*beneficiary/i,'Add Transfer Beneficiary'],[/^schedule .*standing order/i,'Create Standing Order'],[/^redeem .*loyalty points/i,'Redeem Loyalty Points'],[/^request .*personal loan/i,'Apply for Personal Loan'],[/^enable .*notifications/i,'Configure Transaction Alerts'],[/^withdraw .*without .*card/i,'Make Cardless Withdrawal'],[/^exchange currency/i,'Exchange Currency'],[/^temporarily increase .*card limit/i,'Request Temporary Card Limit'],[/^open .*fixed deposit/i,'Open Fixed Deposit'],[/^request replacement .*card/i,'Request Card Replacement'],[/^pay .*clinic invoice/i,'Pay Clinic Invoice'],[/^register .*lab(?:oratory)? sample/i,'Register Lab Sample'],[/^filter products by price/i,'Filter Products by Price'],[/^cancel .*appointment/i,'Cancel Appointment'],[/^register .*vaccination/i,'Book Vaccination'],[/^refer .*specialist/i,'Create Specialist Referral'],[/^download .*laboratory results/i,'Download Lab Results'],[/^request .*home healthcare visit/i,'Request Home Visit'],[/^manage consent/i,'Manage Data Consent'],[/^register .*doctor/i,'Register Doctor'],[/^check in .*appointment/i,'Check In Appointment'],[/^request .*pre.authorisation/i,'Request Pre-authorisation'],[/^rate .*clinic visit/i,'Rate Clinic Visit'],[/^add .*product .*cart/i,'Add Product to Cart'],[/^track .*order/i,'Track Order'],[/^return .*item/i,'Return Order Item'],[/^save .*wishlist/i,'Manage Wishlist'],[/^choose .*delivery slot/i,'Select Delivery Slot'],[/^subscribe .*stock/i,'Subscribe to Stock Alert'],[/^change .*quantity/i,'Update Cart Quantity'],[/^use .*gift card/i,'Redeem Gift Card'],[/^process .*refund/i,'Process Refund'],[/^check out .*guest/i,'Guest Checkout'],[/^mark .*order .*dispatched/i,'Dispatch Order'],[/^review .*product/i,'Review Product'],[/^import .*user stories/i,'Import User Stories'],[/^create .*base choice/i,'Generate Base Choice Tests'],[/^define .*metamorphic relation/i,'Define Metamorphic Relation'],
   [/^apply .*coupon/i,'Apply Coupon'],[/^transfer (?:money|funds)/i,'Transfer Money'],[/^transfer mobile credit/i,'Transfer Mobile Credit'],[/^view .*data balance/i,'View Data Balance'],[/^view .*account balance/i,'View Account Balance'],[/^view .*medical record/i,'View Medical Record'],[/^view .*call .*history/i,'View Call History'],[/^recharge/i,'Recharge Prepaid Line'],[/^book .*appointment/i,'Book Appointment'],[/^schedule .*appointment/i,'Schedule Appointment'],[/^pay .*order/i,'Pay for Order'],[/^pay .*bill/i,'Pay Bill'],[/^pay .*invoice/i,'Pay Invoice'],[/^update .*email/i,'Update Contact Email'],[/^update .*address/i,'Update Mailing Address'],[/^update .*allergy/i,'Update Allergy Record'],[/^update .*price/i,'Update Product Price'],[/^change .*password/i,'Change Wi-Fi Password'],[/^create .*listing/i,'Create Product Listing'],[/^create .*decision table/i,'Create Decision Table'],[/^generate .*boundary/i,'Generate Boundary Tests'],[/^generate .*pairwise/i,'Generate Pairwise Tests'],[/^generate .*base choice/i,'Generate Base Choice Tests'],[/^generate .*random/i,'Generate Random Test Data'],[/^model .*state/i,'Model State Transitions'],[/^prioriti[sz]e .*test/i,'Prioritise Test Cases'],[/^execute .*checklist/i,'Execute Quality Checklist'],[/^assess .*testability/i,'Assess Requirement Testability'],[/^track .*defect/i,'Track Defects'],[/^assign .*test case/i,'Assign Test Cases'],[/^record .*test execution/i,'Record Test Execution'],[/^analyse .*coverage|^analyze .*coverage/i,'Analyse Requirements Coverage'],[/^compare .*test run/i,'Compare Test Runs'],[/^create .*test plan/i,'Create Test Plan'],[/^validate .*api/i,'Validate API Schema'],[/^review .*user story/i,'Review Failure Behaviour'],[/^approve .*environment/i,'Approve Test Environment']
  ];
  for(const [re,label] of known)if(re.test(p))return label;
  if(knownOnly)return null;
  p=p.replace(/\b(?:during checkout|using .*|on my .*|in my .*|for .*|from .*|between .*|without .*|as guest|automatically|to another .*|(?:before|after|when|if|unless|while|during|based|with|at) .*|so that.*)$/i,'').trim();
  const words=p.split(/\s+/); const verb=words.shift();
  const aliases={prioritize:'Prioritise',analyze:'Analyse',organize:'Organise',authorize:'Authorise',customize:'Customise'};
  const recognised=new Set('access add allocate apply approve assign analyse analyze borrow book browse calculate cancel change check choose close compare configure confirm control create detect delete deliver deposit dispatch download earn enable exchange execute extend filter find generate identify import inspect issue join list manage modify monitor notify open pay process purchase rate recharge record redeem refund register remove renew reorder replace report request reserve reset retake review save schedule search select send set share show sort submit subscribe suspend track transfer update validate verify view withdraw receive expire lock'.split(' '));
  if(!recognised.has(String(verb).toLowerCase()))return null;
  return titleCase([aliases[verb.toLowerCase()]||verb,...words].join(' '));
 }
 function extractStoryEntities(text,actor){
  const low=norm(text).toLowerCase(), found=[];
  if(/subscriber/i.test(actor||'')&&/\bnumber\b/i.test(low))found.push('Subscriber Number');
  if(/online shopper|shopper|customer/i.test(actor||'')&&/\bitem\b/i.test(low)&&/\bcart\b/i.test(low))found.push('Cart Item');
  if(/\bcard\b/i.test(low)&&/\blimit\b/i.test(low))found.push('Card Limit');
  for(const term of ENTITY_TERMS.slice().sort((a,b)=>b.length-a.length)){
   const escaped=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+').replace(/(\w+)$/,'$1s?');
   if(new RegExp('\\b'+escaped+'\\b','i').test(low)){
    const canonical=titleCase(term.replace(/-/g,'-')).replace(/^Bank Accounts$/,'Bank Account');
    if(!found.some(x=>x.toLowerCase()===canonical.toLowerCase()))found.push(canonical);
   }
  }
  // Avoid generic words and retain only specific entity candidates.
  return found.filter(x=>!['Condition','Outcome','Rule','State','Parameter','Input','Output','Evidence','Approval'].includes(x));
 }
 function splitStoryBlocks(raw){
  const lines=norm(raw).split('\n'),blocks=[];let cur=[];
  const cleanHead=line=>String(line||'').replace(/^\s*#{1,6}\s*/,'').replace(/^\s*>\s*/,'').trim();
  const isIdHead=line=>/^(?:US|REQ|FR|NFR|BR|STORY)[-_ ]?\d+[A-Z]?\s*[:.)-]/i.test(cleanHead(line));
  const isStoryHead=line=>/^(?:user\s+)?story\s*#?\s*\d+\s*[:.)-]/i.test(cleanHead(line));
  const isAsLine=line=>/^as\s+(?:a|an)\s+.{2,55}?,?\s+i\s+(?:want|need|would\s+like)\b/i.test(cleanHead(line));
  for(const line of lines){
    const start=isIdHead(line)||isStoryHead(line)||isAsLine(line);
    if(start&&cur.length){const existing=cur.join('\n').trim();const waitingForStory=isAsLine(line)&&/^(?:\s*#{1,6}\s*)?(?:US|REQ|FR|NFR|BR|STORY)[-_ ]?\d+/im.test(existing)&&! /\bas\s+(?:a|an)\s+/i.test(existing);if(!waitingForStory){if(/\bas\s+(?:a|an)\s+/i.test(existing))blocks.push(existing);cur=[];}}
    cur.push(line);
  }
  if(cur.length){const block=cur.join('\n').trim();if(/\bas\s+(?:a|an)\s+/i.test(block))blocks.push(block);}
  return blocks;
 }
 // --- CRUD object reading -------------------------------------------------
 const CRUD_LEAD='search(?:\\s+for)?|find|look\\s+up|browse|view|display|show|read|list|create|add|register|update|edit|modify|delete|remove|erase';
 // Words that are always verbs before an object, and words that may also be nouns ("order status", "book title").
 const CLEAR_VERBS='check\\s+in|check\\s+out|log\\s+in|sign\\s+(?:in|up)|find|browse|view|create|add|register|update|edit|modify|delete|remove|erase|cancel|approve|reject|submit|select|choose|assign|download|upload|import|export|share|send|pay|manage|confirm|save|track|filter|sort|receive|apply|renew|close|open|print|rename|reset|compare';
 const NOUN_VERBS='search|display|show|read|list|request|book|order|report|record|review|rate|check|schedule|reserve|transfer|return|copy';
 const DETERMINERS='the|a|an|my|our|their|its|his|her|your|new|existing|all|any|them|it|for';
 const NEXT_ACTION='(?=(?:'+CLEAR_VERBS+')\\b|(?:'+NOUN_VERBS+')\\s+(?:(?:'+DETERMINERS+')\\b|(?!details\\b|items\\b|numbers\\b|lines\\b|dates\\b|totals\\b|entries\\b|records\\b|notes\\b)[a-z]+[^s\\W]s\\b))';
 const CLAUSE_SPLIT=new RegExp('\\s*,?\\s+(?:and\\s+then|and|or|then)\\s+'+NEXT_ACTION+'|\\s*,\\s*'+NEXT_ACTION,'i');
 const LEADING_ADVERBS=/^(?:(?:easily|quickly|securely|automatically|successfully|conveniently|directly|manually|also|then|to)\s+)+/i;
 const OBJECT_END=/\s*(?:[,.;:!?]|\b(?:so|because|when|whenever|if|unless|before|after|while|during|until|based|by|with|without|using|through|via|from|to|into|for|on|in|at|that|which|who|where|as|online|once)\b)[\s\S]*$/i;
 const QUALIFIERS=new Set('the a an my our their its his her your this that these those all any each every some other new old existing available active inactive past present previous current upcoming recent latest saved selected valid invalid expired personal own multiple several many different full complete detailed specific individual more interesting remaining outstanding unavailable completed forgotten'.split(' '));
 const ATTRIBUTES=new Set('detail details information status history quantity quantities field fields list lists selection selections'.split(' '));
 function singularWord(w){
  const low=w.toLowerCase();
  if(low.length<4||/(?:ss|us|is)$/.test(low)||/^(?:news|series|species|gps|sms|address|access|canvas|atlas|alias|bias|gas|lens|chaos)$/.test(low))return w;
  if(/ies$/.test(low)&&low.length>4&&!/^(?:movies|cookies|ties|pies)$/.test(low))return w.slice(0,-3)+'y';
  if(/(?:sses|shes|ches|xes|zzes|uses|oes)$/.test(low)&&!/(?:shoes|causes|houses|warehouses|clauses|excuses|expenses|caches)$/.test(low))return w.slice(0,-2);
  return /s$/.test(low)?w.slice(0,-1):w;
 }
 function splitClauses(goal){return norm(goal).split(CLAUSE_SPLIT).map(x=>(x||'').trim().replace(LEADING_ADVERBS,'')).filter(Boolean);}
 // Returns the things an action works on: "price and stock quantity of a product" -> Product; "phone number and email address" -> both.
 function extractObjects(rest,context){
  let s=norm(rest).replace(/^(?:for\s+)/i,'').replace(CLAUSE_SPLIT,'\u0000').split('\u0000')[0].replace(OBJECT_END,'').trim();
  if(!s||/^(?:them|it)\b/i.test(s))return [];
  if(/\b(?:personal|profile) information\b/i.test(s)&&/\bprofile\b/i.test(context))return ['Profile'];
  if(/\bof\b/i.test(s)){const m=s.match(/^([\s\S]*?)\s+of\s+([\s\S]+)$/i);if(m)s=m[2];}
  const out=[];
  for(const part of s.split(/\s*(?:,|&|\/|\b(?:and|or)\b)\s*/i)){
   let words=part.replace(/^[\s\S]*?\b[a-z]+['\u2019]s?\s+(?=[a-z])/i,'').replace(/[^A-Za-z0-9\u00C0-\u024F'\u2019\s-]/g,' ').split(/\s+/).filter(Boolean);
   while(words.length&&(QUALIFIERS.has(words[0].toLowerCase())||/ly$/i.test(words[0])&&!/^(?:family|supply|reply|assembly|monthly|daily|weekly|yearly)$/i.test(words[0])))words.shift();
   while(words.length>1&&/ly$/i.test(words[words.length-1])&&!/^(?:family|supply|reply|assembly)$/i.test(words[words.length-1]))words.pop();
   while(words.length>1&&ATTRIBUTES.has(words[words.length-1].toLowerCase())&&!/al$/i.test(words[words.length-2]))words.pop();
   if(!words.length||words.length>5)continue;
   if(words.length===1&&(ATTRIBUTES.has(words[0].toLowerCase())||OBJECT_STOP.has(words[0].toLowerCase())||/^(?:them|both|one|ones|me|us|him|and|or)$/i.test(words[0])))continue;
   words[words.length-1]=singularWord(words[words.length-1]);
   const name=titleCase(words.join(' '));
   if(!out.some(x=>x.toLowerCase()===name.toLowerCase()))out.push(name);
  }
  return out;
 }
 // One entry for each action in the goal. An action without its own object ("create, edit and delete assignments",
 // "browse events and view their details") takes the object of the neighbouring action.
 function readGoalActions(goal){
  const lead=new RegExp('^('+CRUD_LEAD+'|'+CLEAR_VERBS+'|'+NOUN_VERBS+')\\b','i');
  const actions=splitClauses(goal).map(text=>{const m=text.match(lead);if(!m)return {text,verb:null,op:null,objects:[]};
   const crud=CRUD_VERBS.find(v=>new RegExp('^(?:'+v.re.source+')$','i').test(m[1].replace(/\s+/g,' ')));
   const rest=text.slice(m[0].length);
   return {text,verb:m[1].replace(/\s+for$/i,'').replace(/\s+/g,' ').replace(/^./,c=>c.toUpperCase()).replace(/^(\S)(.*)$/,(_,a,b)=>a+b.toLowerCase()),op:crud?crud.op:null,objects:extractObjects(rest,goal),bare:!rest.trim()};});
  actions.forEach((a,i)=>{if(!a.verb||a.objects.length)return;const next=a.bare?actions.slice(i+1).find(x=>x.objects.length):null;const prev=actions.slice(0,i).reverse().find(x=>x.objects.length);const from=next||prev;if(from)a.objects=from.objects.slice();});
  return actions;
 }
 function parseCrudStories(raw){
  const blocks=splitStoryBlocks(raw),stories=[],entities=new Map(),functions=[],suggestions={},warnings=[],businessOperations=[],businessRules=[],acceptanceCriteria=[];
  blocks.forEach((block,idx)=>{
   const id=(block.match(/^\s*(?:#{1,6}\s*)?((?:US|REQ|FR|NFR|BR|STORY)[-_ ]?\d+[A-Z]?)/i)||[])[1]?.replace(/\s/g,'').toUpperCase()||`STORY-${idx+1}`;
   const lines=block.split('\n').map(x=>x.trim()).filter(Boolean),storyLine=lines.find(x=>/\bas\s+(?:a|an)\s+/i.test(x))||lines[0]||'';
   const actor=(storyLine.match(/\bas\s+(?:a|an)\s+([^,]+),?\s+i\s+(?:want|need|would\s+like)/i)||[])[1]?.trim()||null;
   const goalMatch=storyLine.match(/\bi\s+(?:want|need|would\s+like)\s+(?:to\s+)?([\s\S]*?)(?:[\s,]+so\s+(?:that|i|we|he|she|they|it|a|an|the|my|our|their|each|every)\b|[\s,]+so\s+\w+(?:\s+\w+){0,2}\s+(?:can|could|will|is|are|stays?)\b|$)/i);
   const goal=goalMatch?goalMatch[1].trim().replace(/^be\s+able\s+to\s+/i,''):'';
   const goalActions=readGoalActions(goal),knownOperation=canonicalBusinessOperation(goal,true);
   const operation=canonicalBusinessOperation(goal)||(/\b(?:hours?|amount|balance|total|fee|score|value|commission|overtime)\s+(?:calculated|computed|recalculated)\b/i.test(goal)?'Calculate '+titleCase(goal.replace(/\b(?:should\s+be\s+)?(?:calculated|computed|recalculated)\b/i,'').trim()):/\b(?:reminders?|alerts?|notifications?)\b/i.test(goal)?'Configure '+titleCase(goal):/\bcredits?\s+for\b/i.test(goal)?'Earn '+titleCase(goal):/\b(?:sessions?|accounts?)\s+(?:to\s+)?(?:expire|locked)\b/i.test(goal)?'Enforce '+titleCase(goal):null);
   // Entities come from what the user acts on, not from the reason ("so that ...") or a condition ("before payment").
   const entityText=goal?block.replace(storyLine,()=>`As a ${actor||'user'}, I want to ${goal.replace(/\s+(?:before|after|when|whenever|if|unless|while|during|until)\b[\s\S]*$/i,'')}`):block;
   const storyEntities=extractStoryEntities(entityText,actor).filter(e=>!/^Requirement$/i.test(e));
   const addEntity=(name,rx)=>{if(rx.test(entityText)&&!storyEntities.some(e=>e.toLowerCase()===name.toLowerCase()))storyEntities.push(name);};
   addEntity('Withdrawal',/\bwithdrawals?\b/i);
   addEntity('Account',/\b(?:account|available balance)\b/i);
   addEntity('Transaction',/\btransactions?\b/i);
   addEntity('Student',/\bstudents?\b/i);
   addEntity('Examination',/\bexaminations?\b/i);
   addEntity('Retake',/\bretakes?\b/i);
   const entityHints=[
    ['Applicant',/\bapplicants?\b/i],['Student',/\bstudents?\b/i],['Parcel',/\bparcels?\b/i],['Weight',/\bweight\b/i],['Insurance Category',/\binsurance categor(?:y|ies)\b/i],['Insurance Plan',/\binsurance plans?\b/i],['Delivery Service',/\bdelivery service\b/i],['Grade',/\bgrades?\b/i],['Account Type',/\baccount types?\b/i],['Account Status',/\baccount status|suspended accounts?|closed accounts?|active status\b/i],['Mobile Service',/\bmobile service\b/i],['Bundle',/\bbundles?\b/i],['Payment Method',/\bpayment methods?\b/i],['Payment',/\bpayments?\b/i],['Card',/\bcards?\b/i],['Digital Wallet',/\bdigital wallets?|wallet identifier\b/i],['National ID',/\bnational id\b/i],['Renewal Application',/\brenewal|renew\b/i],['Expiry Date',/\bexpiry date\b/i],['Transfer',/\btransfers?\b/i],['Ticket',/\btickets?\b/i],['Ticket Tier',/\bticket tier\b/i],['Booking',/\bbookings?\b/i],['Accommodation',/\baccommodation\b/i],['Reservation',/\breservations?\b/i],['Guest',/\bguest\b/i],['File',/\bfiles?\b/i],['Document',/\bdocuments?\b/i],['Submission',/\bsubmissions?\b/i],['Loan',/\bloans?\b/i],['Loan Application',/\bloan applications?\b/i],['Income',/\bincome\b/i],['Credit Score',/\bcredit score\b/i],['Shipment',/\bshipping|shipment\b/i],['Distance',/\bdistance\b/i],['Delivery Fee',/\bdelivery fee|shipping fees?\b/i],['Scholarship',/\bscholarships?\b/i],['GPA',/\bGPA\b/i],['Household Income',/\bhousehold monthly income\b/i],['Tuition Fee',/\btuition fees?\b/i],['Vehicle',/\bvehicles?\b/i],['Driving Experience',/\bdriving experience\b/i],['Rental Category',/\brental categories\b/i],['Coverage',/\bcoverage types?|coverage\b/i],['Insurance Premium',/\b(?:insurance )?premiums?\b/i],['Examination',/\bexaminations?\b/i],['Score',/\bscores?\b/i],['Age',/\bage|aged\b/i],['Quantity',/\bquantit(?:y|ies)\b/i],['Stay Duration',/\bstay duration|number of nights\b/i],['File Format',/\bfile formats?\b/i]
   ];
   entityHints.forEach(([name,rx])=>addEntity(name,rx));

   addEntity('Examination Result',/\b(?:original|retake)\s+(?:examination\s+)?results?\b|\b(?:original|retake)\s+scores?\b/i);
   if(/\b(?:premium|vip|gold|platinum)\s+customers?\b/i.test(block)&&!storyEntities.some(e=>e.toLowerCase()==='customer'))storyEntities.push('Customer');
   // "View trip receipt" is about Trip Receipt, so the shorter "Receipt" is not listed again; "ticket quantity" is a Ticket.
   const goalObjects=uniq(goalActions.flatMap(a=>a.objects)),criteriaText=block.replace(storyLine,'');
   for(let i=storyEntities.length-1;i>=0;i--){const e=storyEntities[i].toLowerCase();if(!criteriaText.trim()&&!goalObjects.some(o=>o.toLowerCase()===e)&&goalObjects.length&&(ATTRIBUTES.has(e)||goalObjects.some(o=>(' '+o.toLowerCase()+' ').includes(' '+e+' '))))storyEntities.splice(i,1);}
   if(!knownOperation)goalActions.filter(a=>a.verb&&!a.op).forEach(a=>a.objects.forEach(o=>{if(!storyEntities.some(e=>o.toLowerCase().includes(e.toLowerCase())))storyEntities.push(o);}));
   storyEntities.forEach(e=>entities.set(e.toLowerCase(),e));
   const storyBusinessOps=[];
   const pushOperation=(name,listed)=>{const op={name,source:goal||storyLine,classification:'Explicit business operation',crudMapping:'Not assigned',evidence:storyLine};storyBusinessOps.push(op);businessOperations.push(op);if(listed)functions.push(name);};
   const actionsWithVerb=goalActions.filter(a=>a.verb);
   if(operation&&(knownOperation||actionsWithVerb.length<2)){
    // A plain CRUD goal is listed once, as the action on its entity below.
    const only=actionsWithVerb[0],label=/^\w+$/.test(operation)&&only&&only.objects.length?`${only.verb}${/^\w+\s+for\b/i.test(only.text)?' For':''} ${only.objects.join(' And ')}`:operation;
    pushOperation(label,!!knownOperation&&!actionsWithVerb.some(a=>a.op&&a.objects.length>1)||!actionsWithVerb.some(a=>a.op&&a.objects.length));
   }else if(actionsWithVerb.length>1){
    actionsWithVerb.filter(a=>!a.op||!a.objects.length).forEach(a=>{const name=a.objects.length?`${a.verb} ${a.objects.join(' And ')}`:canonicalBusinessOperation(a.text);if(name)pushOperation(name,true);});
   }
   const candidates=[];
   lines.forEach(line=>{
    if(/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(line)||/^\s*[-*•]\s+/.test(line)){
     const clean=line.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,'').trim();
     if(clean){
      const ac={story:id,evidence:line,text:clean,classification:'Explicit acceptance criterion'};
      acceptanceCriteria.push(ac);
      if(/\b(?:minimum|maximum|at least|at most|no more than|only|if|when|unless|valid|invalid|expired|active|inactive|limit|amount|balance|must|shall|reject|accept|within|exceed|success|fail|generate|confirm|one per)\b|\d+(?:[,.]\d+)?\s*(?:%|egp|usd|ms|seconds?|minutes?|hours?|days?)(?![a-z])/i.test(clean)){
       businessRules.push({story:id,evidence:line,rule:clean,classification:'Acceptance criterion — candidate business rule'});
      }
     }
    }
   });
   const actionLines=[{text:goal,evidence:storyLine},...lines.filter(x=>/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(x)).map(x=>({text:x.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,''),evidence:x})).filter(x=>x.text.length>0)];
   // Acceptance-criterion functions are business operations, not automatic CRUD mappings.
   const criterionFunctions=[];
   const explicitConstraintFunctions=[
    [/\b(?:daily|per\s+day)\s+(?:withdrawal\s+)?limit\b/i, 'Enforce daily withdrawal limit'],
    [/\b(?:maximum|max)\s+(?:withdrawal\s+)?amount\s+per\s+transaction\b/i, 'Enforce per-transaction maximum'],
    [/\b(?:minimum|min)\s+(?:withdrawal\s+)?amount\b/i, 'Enforce minimum withdrawal amount'],
    [/\b(?:withdrawal\s+)?amounts?\s+must\s+be\s+multiples?\s+of\b/i, 'Validate withdrawal increment'],
    [/\b(?:withdrawals?|transactions?)\s+(?:exceeding|above)\s+(?:the\s+)?available\s+balance\b/i, 'Validate available balance'],
    [/\bstudents?\s+scoring\s+below\s+\d+(?:\.\d+)?%\s+qualify\s+for\s+a\s+retake\b/i, 'Determine retake eligibility from examination score'],
    [/\bone\s+retake\s+per\s+examination\b/i, 'Enforce retake attempt limit per examination'],
    [/\bretakes?\s+must\s+be\s+completed\s+within\s+\d+\s+days?\b/i, 'Enforce retake completion deadline'],
    [/\bpassed\s+(?:the\s+)?original\s+examination\s+cannot\s+request\s+a\s+retake\b/i, 'Prevent retake requests for passed examinations'],
    [/\brecords?\s+the\s+original\s+and\s+retake\s+scores?\s+separately\b/i, 'Record original and retake scores separately'],
    [/\b(?:exceed|exceeds|exceeding)\s+(?:the\s+)?available\s+balance\b/i, 'Reject withdrawal exceeding available balance'],
   ];
   for(const line of lines){
    if(!/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(line))continue;
    const clean=line.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,'').trim();
    for(const [rx,name] of explicitConstraintFunctions){
     if(rx.test(clean) && !criterionFunctions.some(f=>f.name.toLowerCase()===name.toLowerCase())){
      criterionFunctions.push({name,source:line,classification:'Business function candidate from acceptance criterion',crudMapping:'Not assigned',confidence:'Review candidate'});
     }
    }
   }
   const functionPatterns=[
    [/\bcalculat(?:e|es|ing)\b[^.;]*/i,'Calculate'],[/\bfilter(?:s|ing)?\b[^.;]*/i,'Filter'],[/\bvalidat(?:e|es|ing)\b[^.;]*/i,'Validate'],[/\bappl(?:y|ies|ied|ying)\b[^.;]*/i,'Apply'],[/\b(?:cannot|must not|may not)\s+exceed\b[^.;]*/i,'Enforce'],[/\bdetermin(?:e|es|ing)\b[^.;]*/i,'Determine'],[/\bverify(?:ing|ies)?\b[^.;]*/i,'Verify'],[/\bprevent(?:s|ing)?\b[^.;]*/i,'Prevent'],[/\bexclud(?:e|es|ing)\b[^.;]*/i,'Exclude'],[/\bdisplay(?:s|ing)?\b[^.;]*/i,'Display'],[/\bassign(?:s|ing)?\b[^.;]*/i,'Assign'],[/\bapprov(?:e|es|ing)\b[^.;]*/i,'Approve'],[/\breceiv(?:e|es|ing)\b[^.;]*/i,'Receive'],[/\benforc(?:e|es|ing)\b[^.;]*/i,'Enforce'],[/\bnotif(?:y|ies|ying)\b[^.;]*/i,'Notify']
   ];
   for(const line of lines){if(!/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(line))continue;const clean=line.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,'').trim();for(const [rx,verb] of functionPatterns){const m=clean.match(rx);if(m){const phrase=m[0].replace(/[.;,]+$/,'').trim();const name=verb==='Enforce'?'Enforce Discount Cap':verb+' '+phrase.replace(new RegExp('^'+verb.replace(/e$/,'e?')+'s?\\s*','i'),'').replace(/^s\s+/i,'').trim();if(!criterionFunctions.some(f=>f.name.toLowerCase()===name.toLowerCase()))criterionFunctions.push({name,source:line,classification:'Business function candidate from acceptance criterion',crudMapping:'Not assigned',confidence:'Review candidate'});break;}}}
   const operationRules=[
    [/\b(?:are|is) classified as\b|\bclassif(?:y|ies|ied)\b/i,'Classify input'],[/\b(?:is|are) rejected\b|\breject(?:s|ed)?\b/i,'Reject invalid input'],[/\b(?:can|may) activate\b|\bactivate\b/i,'Activate eligible service'],[/\b(?:is|are) accepted\b|\baccept(?:s|ed)?\b/i,'Accept eligible input'],[/\b(?:must be|must contain|requires?)\b/i,'Validate required input'],[/\b(?:records?|recorded)\b/i,'Record information'],[/\b(?:generate|generates|generated)\b/i,'Generate output'],[/\b(?:calculates?|calculated|equals?)\b/i,'Calculate result'],[/\b(?:confirm|confirmed)\b/i,'Confirm transaction'],[/\b(?:renew|renewal)\b/i,'Process renewal'],[/\b(?:upload|uploaded)\b/i,'Validate and upload file'],[/\b(?:purchase|purchases)\b/i,'Purchase items'],[/\b(?:reserve|reservation|reserving)\b/i,'Create reservation'],[/\b(?:apply|applications?)\b/i,'Process application'],[/\b(?:eligible|eligibility)\b/i,'Determine eligibility']
   ];
   for(const line of lines){if(!/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(line))continue;const clean=line.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,'').trim();for(const [rx,label] of operationRules){if(rx.test(clean)){const subject=(clean.match(/\b(?:ages?|weights?|scores?|accounts?|payments?|cards?|wallets?|transfers?|tickets?|stays?|files?|loans?|income|distances?|GPA|vehicles?|coverage|premiums?|parcels?|bookings?|reservations?|documents?|quantit(?:y|ies)|amounts?|dates?|IDs?)\b/i)||[])[0];if(!subject)continue;const name=`${label}: ${titleCase(subject)}`;if(!criterionFunctions.some(f=>f.name.toLowerCase()===name.toLowerCase()))criterionFunctions.push({name,source:line,classification:'Business function candidate from acceptance criterion',crudMapping:'Not assigned',confidence:'Review candidate'});break;}}}
   criterionFunctions.forEach(f=>{storyBusinessOps.push(f);businessOperations.push(f);functions.push(f.name);});
   const addCandidate=(verb,obj,op,evidence,contextual)=>{const name=`${verb} ${obj}`;if(!candidates.some(c=>c.operation===op&&c.name.toLowerCase()===name.toLowerCase()))candidates.push({name,entity:obj,operation:op,source:evidence,classification:contextual?'Inferred from story context':'Explicit action verb',confidence:contextual?'Review candidate':'Candidate'});};
   const isProfile=(text,obj)=>/\b(?:personal|profile) information\b/i.test(text)&&obj==='Profile';
   goalActions.forEach(a=>{if(a.op)a.objects.forEach(obj=>addCandidate(a.verb,obj,a.op,storyLine,isProfile(a.text,obj)));});
   CRUD_VERBS.forEach(v=>{
    actionLines.forEach((item,index)=>{
     if(index===0&&goalActions.some(a=>a.verb))return; // the goal was already read action by action
     const re=new RegExp(v.re.source,'ig'); let m;
     while((m=re.exec(item.text))!==null){
      if(/^list$/i.test(m[0])&&!/(?:^|\b(?:to|can|may|must|shall|should|will|and|or)|,)\s*$/i.test(item.text.slice(0,m.index)))continue; // "waiting list" is a noun
      const found=extractObjects(item.text.slice(m.index+m[0].length),block),objects=found.length?found:storyEntities.slice(0,1);
      const action=m[0].replace(/\s+for$/i,'').replace(/^./,c=>c.toUpperCase());
      objects.forEach(obj=>addCandidate(action,obj,v.op,item.evidence,isProfile(item.text,obj)));
     }
    });
   });
   const unique=[];const seen=new Set();for(const c of candidates){const k=c.operation+'|'+c.name.toLowerCase();if(seen.has(k))continue;seen.add(k);unique.push(c);entities.set(c.entity.toLowerCase(),c.entity);if(!suggestions[c.name])suggestions[c.name]={};if(!suggestions[c.name][c.entity])suggestions[c.name][c.entity]=[];if(!suggestions[c.name][c.entity].includes(c.operation))suggestions[c.name][c.entity].push(c.operation);}
   if(/\bmanage\b/i.test(goal))warnings.push({story:id,message:'"Manage" is too broad to assign CRUD operations. Clarify the specific actions before mapping C/R/U/D.',evidence:storyLine});
   if(operation&&unique.length===0)warnings.push({story:id,message:`"${operation}" is a business operation; no CRUD mapping is inferred without explicit data-operation evidence.`,evidence:storyLine});
   stories.push({id,actor,goal,functions:unique,businessOperations:storyBusinessOps,entities:storyEntities,source:block,acceptanceCriterionFunctions:criterionFunctions,reviewRequired:unique.length===0&&storyBusinessOps.length===0});
   unique.forEach(c=>functions.push(c));
  });
  const allFunctions=uniq([...functions.map(f=>typeof f==='string'?f:f.name)]);
  return {version:VERSION,semanticModel:(root.QUEST_SEMANTIC_ENGINE&&root.QUEST_SEMANTIC_ENGINE.analyze?root.QUEST_SEMANTIC_ENGINE.analyze(raw):null),stories,entities:[...entities.values()],functions:allFunctions,businessOperations,businessRules,acceptanceCriteria,suggestions,warnings,summary:{stories:stories.length,entities:entities.size,functions:allFunctions.length,businessOperations:businessOperations.length,businessRules:businessRules.length,acceptanceCriteria:acceptanceCriteria.length,unmappedStories:stories.filter(s=>!s.functions.length&&!s.businessOperations.length).length},notice:'Business operations are identified separately from CRUD. CRUD mappings require explicit data-operation evidence; entity and operation extractions remain reviewable candidates.'};
 }
 function inspectBusinessRule(text){
  const raw=norm(text),base=inspectRequirement(raw),numeric=[...raw.matchAll(/(>=|<=|>|<|≥|≤|at\s+least|at\s+most|no\s+more\s+than|no\s+less\s+than|greater\s+than|less\s+than|over|under|between|from)\s*(-?\d[\d,]*(?:\.\d+)?)/gi)].map(m=>({operator:m[1].toLowerCase(),value:Number(m[2].replace(/,/g,'')),evidence:m[0]}));
  const constraints=[];
  const addConstraint=(dimension,operator,value,unit,evidence,kind='numeric-bound')=>{dimension=dimension.trim().replace(/^(?:the|a|an)\s+/i,'');const key=[dimension.toLowerCase(),operator,value,unit||''].join('|');if(!constraints.some(x=>x.key===key))constraints.push({dimension,operator,value:Number(value),unit:unit||'',evidence,kind,key});};
  const declarationPatterns=[
   {rx:/\bminimum\s+([A-Za-z][A-Za-z0-9 _-]{1,40})\s+(?:is|of)\s*(-?\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP|%|kg|days?|hours?|minutes?|seconds?)?/gi,op:'>=',kind:'minimum-declaration'},
   {rx:/\bmaximum\s+([A-Za-z][A-Za-z0-9 _-]{1,40})\s+(?:is|of)\s*(-?\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP|%|kg|days?|hours?|minutes?|seconds?)?/gi,op:'<=',kind:'maximum-declaration'},
   {rx:/\b([A-Za-z][A-Za-z0-9 _-]{1,35}?)\s+(?:must\s+be\s+)?entered\s+in\s+increments?\s+of\s*(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP|%|kg|days?|hours?|minutes?|seconds?)?/gi,op:'multiple-of',kind:'increment'},
   {rx:/\b([A-Za-z][A-Za-z0-9 _-]{1,30}?)\s+exceeding\s+(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP|%|kg|days?|hours?|minutes?|seconds?)?/gi,op:'>',kind:'threshold'}
  ];
  for(const p of declarationPatterns){let m;while((m=p.rx.exec(raw))!==null)addConstraint(m[1],p.op,Number(m[2].replace(/,/g,'')),m[3]||'',m[0],p.kind);}
  const percentage=[...raw.matchAll(/\b(\d+(?:\.\d+)?)\s*%/g)].map(m=>({value:Number(m[1]),unit:'%',evidence:m[0],kind:'percentage'}));
  const dimensions=uniq([...raw.matchAll(/\b([A-Za-z][A-Za-z0-9 _-]{1,30})\s*(?:>=|<=|>|<|=)\s*-?\d[\d,]*(?:\.\d+)?/g)].map(m=>m[1].trim()).filter(Boolean));
  for(const c of constraints)if(!dimensions.some(d=>d.toLowerCase()===c.dimension.toLowerCase()))dimensions.push(c.dimension);
  const conditions=(raw.match(/\b(?:if|when|unless|only if|provided that)\b/gi)||[]).length;
  const hasOutcome=/\b(?:then|allow|reject|charge|calculate|assign|display|notify|block|approve|deny|must|shall|will|applies?|receive|gets?)\b/i.test(raw);
  const findings=[...base.findings];
  if(conditions&&!hasOutcome)findings.push({type:'missing-outcome',message:'The rule states a condition but no clear resulting action or outcome was detected.',evidence:raw,classification:'Needs clarification'});
  if(/\b(?:quickly|fast|reasonable|appropriate|suitable|as soon as possible)\b/i.test(raw))findings.push({type:'vague-rule',message:'The rule contains subjective wording that cannot yet define a precise test oracle.',evidence:(raw.match(/\b(?:quickly|fast|reasonable|appropriate|suitable|as soon as possible)\b/i)||[])[0],classification:'Explicit wording'});
  if(/\b(?:and|or)\b/i.test(raw)&&conditions>0)findings.push({type:'logic-review',message:'The rule combines conditions or alternatives. Confirm precedence, combinations and expected outcomes before generating a decision table.',evidence:raw,classification:'Review recommendation'});
  return {version:VERSION,conditions:numeric,dimensions,naturalConstraints:constraints.map(({key,...x})=>x),percentages:percentage,conditionCount:conditions,hasOutcome,findings,reviewRequired:findings.length>0,notice:'Semantic findings supplement numeric parsing; they do not replace manual validation of bounds, inclusivity, units, precision or outcome rules.'};
 }

 function extractRequirementDomains(text){
  const raw=norm(text), lines=raw.split(/\n/).map(x=>x.trim()).filter(Boolean), domains=[];
  const n=x=>Number(String(x).replace(/,/g,''));
  const add=(name,type,unit,line,values=[],range=null,notes='')=>{let d=domains.find(x=>x.name===name&&x.type===type);if(!d){d={name,type,unit:unit||'',values:[],ranges:[],constraints:[],sources:[],notes:'',numeric:['numeric-range','integer-range','integer-exact','temporal-duration'].includes(type)};domains.push(d);}values.forEach(v=>{if(!d.values.some(x=>JSON.stringify(x)===JSON.stringify(v)))d.values.push(v);});if(range&&!d.ranges.some(x=>x.min===range.min&&x.max===range.max&&x.minInclusive===range.minInclusive&&x.maxInclusive===range.maxInclusive))d.ranges.push({...range,source:line});if(line&&!d.sources.includes(line))d.sources.push(line);if(notes&&!d.notes.includes(notes))d.notes=[d.notes,notes].filter(Boolean).join(' ');return d;};
  const between=(line,rx)=>{const m=line.match(rx);return m?[n(m[1]),n(m[2])]:null;};
  for(const line0 of lines){const line=line0.replace(/^\s*\d+[.)]\s*/,'');let m,pair,d;
   // Age and driving experience are distinct dimensions even when stated in one criterion.
   if(/\b(?:age|aged|years? old|driver age)\b/i.test(line)){
    pair=between(line,/\b(?:between|from|aged)\s+(\d+(?:\.\d+)?)\s+(?:and|to)\s+(\d+(?:\.\d+)?)(?:\s+years?\s+old)?/i);
    if(pair)add('Age','numeric-range','years',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\b(?:minimum\s+driver\s+age|age)\s+(?:of|is|at least)?\s*(\d+(?:\.\d+)?)\s*years?/i))|| (m=line.match(/\bat least\s+(\d+(?:\.\d+)?)\s+years?\s+old/i)))add('Age','numeric-range','years',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\b(?:older than|exceeding)\s+(\d+(?:\.\d+)?)\s+years?\s+of\s+age/i)))add('Age','numeric-range','years',line,[{operator:'>',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:false,maxInclusive:true});
   }
   if(/\bdriving experience\b/i.test(line)){
    m=line.match(/\b(?:at least|minimum(?: of)?)\s+(\d+(?:\.\d+)?)\s+years?\s+of\s+driving experience/i)||line.match(/driving experience\s+(?:of|is)\s+(\d+(?:\.\d+)?)/i);
    if(m)add('Driving experience','integer-range','years',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true},'Completed whole years are required where specified.');
   }
   if(/\b(?:parcel\s+)?(?:weight|weighing)\b/i.test(line)){
    pair=between(line,/\b(?:between|from)\s+(\d[\d,]*(?:\.\d+)?)\s+(?:and|to)\s+(\d[\d,]*(?:\.\d+)?)/i);
    if(pair)add('Weight','numeric-range','kg',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\bfrom\s+(\d[\d,]*(?:\.\d+)?)\s+kg\s+up to\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Weight','numeric-range','kg',line,[{operator:'between',min:n(m[1]),max:n(m[2])}],{min:n(m[1]),max:n(m[2]),minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\bmore than\s+(\d[\d,]*(?:\.\d+)?)\s+kg\s+and\s+up to\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Weight','numeric-range','kg',line,[{operator:'between',min:n(m[1]),max:n(m[2])}],{min:n(m[1]),max:n(m[2]),minInclusive:false,maxInclusive:true});
    else if((m=line.match(/\b(?:less than|below|under|weighing less than)\s+(\d[\d,]*(?:\.\d+)?)/i))){const d=add('Weight','numeric-range','kg',line,[{operator:'<',value:n(m[1])}],null,'Review threshold role against the overall valid weight range.');d.constraints.push({kind:'threshold',operator:'<',value:n(m[1]),evidence:line});}
    else if((m=line.match(/\b(?:more than|greater than|exceeding|over)\s+(\d[\d,]*(?:\.\d+)?)/i))){const d=add('Weight','numeric-range','kg',line,[{operator:'>',value:n(m[1])}],null,'Review threshold role against the overall valid weight range.');d.constraints.push({kind:'threshold',operator:'>',value:n(m[1]),evidence:line});}
    else if((m=line.match(/\bup to\s+(\d[\d,]*(?:\.\d+)?)/i))){const d=add('Weight','numeric-range','kg',line,[{operator:'<=',value:n(m[1])}],null,'Review threshold role against the overall valid weight range.');d.constraints.push({kind:'threshold',operator:'<=',value:n(m[1]),evidence:line});}
   }
   if(/\b(?:examination\s+)?scores?\b/i.test(line)&&!/credit score/i.test(line)){
    pair=between(line,/\b(?:from|between)\s+(-?\d+(?:\.\d+)?)\s+(?:to|and)\s+(-?\d+(?:\.\d+)?)/i);
    if(pair)add('Examination score','numeric-range','%',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});
    for(const mm of line.matchAll(/\b(below|less than|under|above|over|greater than)\s+(-?\d+(?:\.\d+)?)/gi)){const op=/below|less than|under/i.test(mm[1])?'<':'>';add('Examination score','numeric-range','%',line,[{operator:op,value:n(mm[2])}],op==='<'?{min:null,max:n(mm[2]),minInclusive:true,maxInclusive:false}:{min:n(mm[2]),max:null,minInclusive:false,maxInclusive:true});}
   }
   if(/\b(?:income|earning)\b/i.test(line)&&/\b(?:EGP|income|earning)\b/i.test(line)){
    const im=[...line.matchAll(/(?:income|earning|earnings)[^.;]{0,45}?(?:below|less than|under|at least|or more|equal to or above)\s+(\d[\d,]*(?:\.\d+)?)/gi)];
    const im2=[...line.matchAll(/(?:household income|income)\s+(?:below|less than|under|at least)\s+(\d[\d,]*(?:\.\d+)?)/gi)];
    const all=[...im,...im2];if(all.length){const m2=all[0],v=n(m2[1]),op=/below|less than|under/i.test(m2[0])?'<':'>=';add('Household income','numeric-range','EGP',line,[{operator:op,value:v}],op==='<'?{min:0,max:v,minInclusive:true,maxInclusive:false}:{min:v,max:null,minInclusive:true,maxInclusive:true});}
   }
   if(/\bGPA\b/i.test(line)&&(m=line.match(/\bbelow\s+(\d+(?:\.\d+)?)/i)))add('GPA','numeric-range','',line,[{operator:'<',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:false},'Below-threshold class is ineligible; confirm GPA precision.');
   if(/\bGPA\b/i.test(line)){
    pair=between(line,/\b(?:between|from)\s+(\d+(?:\.\d+)?)\s+(?:and|to)\s+(?:less than\s+)?(\d+(?:\.\d+)?)/i);
    if(pair)add('GPA','numeric-range','',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:false});
    else if((m=line.match(/\bGPA\s+(?:of\s+)?(\d+(?:\.\d+)?)\s+or\s+above/i)))add('GPA','numeric-range','',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\bGPA\s+must\s+be\s+between\s+(\d+(?:\.\d+)?)\s+and\s+(\d+(?:\.\d+)?)/i)))add('GPA','numeric-range','',line,[{operator:'between',min:n(m[1]),max:n(m[2])}],{min:n(m[1]),max:n(m[2]),minInclusive:true,maxInclusive:true});
   }
   if(/\b(?:household\s+monthly\s+income|monthly\s+income|household\s+income|income)\b/i.test(line)){
    m=line.match(/\b(?:income)\s+(?:is\s+)?(?:below|less than|under)\s+(\d[\d,]*(?:\.\d+)?)/i)||line.match(/\b(?:income)\s+(?:is\s+)?(?:at least|of|>=)\s*(\d[\d,]*(?:\.\d+)?)/i)||line.match(/\bincome\s+equal\s+to\s+or\s+above\s+(\d[\d,]*(?:\.\d+)?)/i);
    if(m){const isBelow=/below|less than|under/i.test(m[0]);const v=n(m[1]);add('Household income','numeric-range','EGP',line,[{operator:isBelow?'<':'>=',value:v}],isBelow?{min:null,max:v,minInclusive:true,maxInclusive:false}:{min:v,max:null,minInclusive:true,maxInclusive:true});}
   }
   if(/\b(?:monthly income|household monthly income)\b/i.test(line)&&(m=line.match(/\bat least\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Household income','numeric-range','EGP',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
   if(/\bapplicants? earning\b/i.test(line)&&(m=line.match(/\bearning between\s+(\d[\d,]*)\s+and\s+less than\s+(\d[\d,]*)\s+EGP/i)))add('Household income','numeric-range','EGP',line,[{operator:'between',min:n(m[1]),max:n(m[2])}],{min:n(m[1]),max:n(m[2]),minInclusive:true,maxInclusive:false});
   if(/\bapplicants? earning\b/i.test(line)&&(m=line.match(/\bearning\s+(\d[\d,]*)\s+EGP\s+or more/i)))add('Household income','numeric-range','EGP',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
   if(/\b(?:loan amount|requested loan amount)\b/i.test(line)){
    pair=between(line,/\bbetween\s+(\d[\d,]*(?:\.\d+)?)\s+and\s+(\d[\d,]*(?:\.\d+)?)/i);
    if(pair)add('Loan amount','numeric-range','EGP',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});
    else if((m=line.match(/\b(?:up to|maximum)\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Loan amount','numeric-range','EGP',line,[{operator:'<=',value:n(m[1])}],{min:null,max:n(m[1]),minInclusive:true,maxInclusive:true});
   }
   if(/\b(?:transfer amount|transaction limit|daily cumulative transfer limit|available balance)\b/i.test(line)){
    if((m=line.match(/\bminimum transfer amount\s+is\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Transfer amount','numeric-range','EGP',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bmaximum transfer amount per transaction\s+is\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Transfer amount','numeric-range','EGP',line,[{operator:'<=',value:n(m[1])}],{min:null,max:n(m[1]),minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bdaily cumulative transfer limit\s+is\s+(\d[\d,]*(?:\.\d+)?)/i)))add('Daily transfer total','numeric-range','EGP',line,[{operator:'<=',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:true});
   }
   if(/\b(?:loans?|loan amount)\b/i.test(line)&&(m=line.match(/\b(?:up to|maximum of)\s+(\d[\d,]*(?:\.\d+)?)/i))){const d=add('Loan amount','numeric-range','EGP',line,[{operator:'<=',value:n(m[1])}],null,'Income-category-specific loan cap; analyse together with applicant income.');d.constraints.push({kind:'conditional-cap',max:n(m[1]),evidence:line});}
   if(/\b(?:credit score)\b/i.test(line)&&(m=line.match(/\bbelow\s+(\d+)/i)))add('Credit score','numeric-range','',line,[{operator:'<',value:n(m[1])}],{min:null,max:n(m[1]),minInclusive:true,maxInclusive:false});
   if(/\b(?:ticket )?quantit(?:y|ies)\b/i.test(line)){
    if((m=line.match(/\bminimum ticket quantity\s+is\s+(\d+)/i)))add('Ticket quantity','integer-range','tickets',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bmaximum ticket quantity\s+is\s+(\d+)/i)))add('Ticket quantity','integer-range','tickets',line,[{operator:'<=',value:n(m[1])}],{min:null,max:n(m[1]),minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bwhole number\b/i)))add('Ticket quantity','integer-range','tickets',line,[{operator:'integer'}],null,'Whole-number values only.');
   }
   if(/\b(?:stay duration|nights?)\b/i.test(line)){
    if((m=line.match(/\bminimum stay duration\s+is\s+(\d+)/i)))add('Stay duration','integer-range','nights',line,[{operator:'>=',value:n(m[1])}],{min:n(m[1]),max:null,minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bmaximum stay duration\s+is\s+(\d+)/i)))add('Stay duration','integer-range','nights',line,[{operator:'<=',value:n(m[1])}],{min:null,max:n(m[1]),minInclusive:true,maxInclusive:true});
   }
   if(/\bfile size\b/i.test(line)&&(m=line.match(/\bmaximum permitted file size\s+is\s+(\d+(?:\.\d+)?)\s*MB/i)))add('File size','numeric-range','MB',line,[{operator:'<=',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:true});
   if(/\bmaximum of five files|maximum of (\d+) files|more than five files/i.test(line))add('File count','integer-range','files',line,[{operator:'<=',value:5}],{min:1,max:5,minInclusive:true,maxInclusive:true});
   if(/\b14-digit national id\b/i.test(line))add('National ID length','integer-exact','digits',line,[{operator:'exact-length',value:14}],{min:14,max:14,minInclusive:true,maxInclusive:true});
   if(/\b(?:renewal|applications submitted|expired national ids)\b/i.test(line)){
    if((m=line.match(/\b(\d+)\s+calendar days? before (?:the )?(?:national id )?expiry(?: date)?/i)))add('Days before expiry','temporal-duration','days',line,[{operator:'<=',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:true});
    if((m=line.match(/\b(\d+)\s+calendar days? before expiry/i)))add('Days before expiry','temporal-duration','days',line,[{operator:'<=',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:true});
    if((m=line.match(/\bup to\s+(\d+)\s+calendar days? after expiry/i)))add('Days after expiry','temporal-duration','days',line,[{operator:'<=',value:n(m[1])}],{min:0,max:n(m[1]),minInclusive:true,maxInclusive:true});
   }
   if(/\bdelivery distance\b/i.test(line)){
    pair=between(line,/\bbetween\s+(\d+)\s+and\s+(\d+)\s*km/i);if(pair)add('Delivery distance','numeric-range','km',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});
   }
   if(/\bparcel weight\b/i.test(line)&&/between/i.test(line)){pair=between(line,/\bbetween\s+(\d+(?:\.\d+)?)\s+and\s+(\d+(?:\.\d+)?)/i);if(pair)add('Weight','numeric-range','kg',line,[{operator:'between',min:pair[0],max:pair[1]}],{min:pair[0],max:pair[1],minInclusive:true,maxInclusive:true});}
  }
  const premiumLines=lines.filter(x=>/base annual premium of\s+\d[\d,]*(?:\.\d+)?\s*EGP/i.test(x));
  premiumLines.forEach(line=>{const m=line.match(/base annual premium of\s+(\d[\d,]*(?:\.\d+)?)\s*EGP/i);if(m)add('Base annual premium','numeric-range','EGP',line,[{operator:'=',value:n(m[1])}],{min:n(m[1]),max:n(m[1]),minInclusive:true,maxInclusive:true});});
  const surcharge=[...raw.matchAll(/(\d+(?:\.\d+)?)\s*%\s+surcharge/gi)];if(surcharge.length){surcharge.forEach(m=>add('Age surcharge','numeric-range','%',m[0],[{operator:'=',value:n(m[1])}],{min:n(m[1]),max:n(m[1]),minInclusive:true,maxInclusive:true}));}
  // Categorical value sets and explicit binary domains.
  const cats=[[/supported account types? are ([^.;\n]+)/i,'Account type'],[/supported payment methods? are ([^.;\n]+)/i,'Payment method'],[/supported file formats? are ([^.;\n]+)/i,'File format'],[/rental categories include ([^.;\n]+)/i,'Vehicle category'],[/coverage types include ([^.;\n]+)/i,'Coverage type']];
  for(const [rx,name] of cats){const m=raw.match(rx);if(m){const vals=m[1].split(/,|\s+and\s+/i).map(x=>x.trim()).filter(Boolean);add(name,'categorical','category',m[0],vals,null,'Confirm list completeness and unsupported-value behaviour.');}}
  if(/\b(?:active|suspended|closed) accounts?\b/i.test(raw))add('Account status','categorical','status',raw.match(/[^.\n]*(?:active|suspended|closed) accounts?[^.\n]*/i)?.[0],['Active','Suspended','Closed'],null,'Status controls activation eligibility.');
  if(/\b(?:confirmed flights?)\b/i.test(raw))add('Flight confirmation','boolean','status',raw.match(/[^.\n]*confirmed flights?[^.\n]*/i)?.[0],['Confirmed','Not confirmed'],null,'Eligibility depends on flight confirmation.');
  if(/\b(?:domestic orders?)\b/i.test(raw))add('Order origin','categorical','category',raw.match(/[^.\n]*domestic orders?[^.\n]*/i)?.[0],['Domestic','Non-domestic'],null,'Cash on Delivery is restricted to domestic orders.');
  if(/\b(?:prepaid|postpaid|business) bundles?\b/i.test(raw))add('Bundle type','categorical','category','Prepaid, Postpaid and Business bundles',['Prepaid','Postpaid','Business'],null,'Bundle type must match account type.');
  if(/\b(?:small|medium|large)\b/i.test(raw)&&/\bparcel|weight\b/i.test(raw))add('Parcel category','categorical','category','Small, Medium and Large parcel classifications',['Small','Medium','Large']);
  if(/\b(?:economy|standard|luxury)\b/i.test(raw)&&/\bvehicle|rental\b/i.test(raw))add('Vehicle category','categorical','category','Economy, Standard and Luxury',['Economy','Standard','Luxury']);
  if(/\b(?:basic|standard|premium)\b/i.test(raw)&&/\bcoverage\b/i.test(raw)&&!domains.some(d=>d.name==='Coverage type'))add('Coverage type','categorical','category','Basic, Standard and Premium',['Basic','Standard','Premium']);
  if(/\b(?:credit card|debit card|digital wallet|cash on delivery)\b/i.test(raw)&&!domains.some(d=>d.name==='Payment method'))add('Payment method','categorical','category','Payment method alternatives',['Credit Card','Debit Card','Digital Wallet','Cash on Delivery']);
  if(/\b(?:passed|failed|eligible|not eligible)\b/i.test(raw)&&!/\bpassed\s+(?:the\s+)?original\s+examination\b/i.test(raw))add('Eligibility class','categorical','status','Eligibility and exclusion conditions',['Eligible','Ineligible']);
  // Retake and other cross-domain regression cases retained as typed review candidates.
  const retakeScore=raw.match(/\bstudents?\s+scoring\s+below\s+(\d+(?:\.\d+)?)\s*%/i);if(retakeScore)add('Examination score','numeric-range','%',retakeScore[0],[{operator:'<',value:n(retakeScore[1])}],{min:null,max:n(retakeScore[1]),minInclusive:true,maxInclusive:false},'Score precision and lower bound are not specified.');
  const retakeAttempt=raw.match(/\bone\s+retake\s+per\s+examination\b/i);if(retakeAttempt)add('Retake attempts per examination','integer-range','attempts',retakeAttempt[0],[{operator:'<=',value:1},{operator:'>=',value:0}],{min:0,max:1,minInclusive:true,maxInclusive:true},'Confirm whether the allowance is per student across all sittings.');
  const retakeDeadline=raw.match(/\bwithin\s+(\d+)\s+days?\s+of\s+the\s+original\s+result\b/i);if(retakeDeadline)add('Days since original result','temporal-duration','days',retakeDeadline[0],[{operator:'>=',value:0},{operator:'<=',value:n(retakeDeadline[1])}],{min:0,max:n(retakeDeadline[1]),minInclusive:true,maxInclusive:true},'Confirm inclusive cutoff and date/time calculation.');
  const originalOutcome=raw.match(/\b(?:students? who\s+)?passed\s+(?:the\s+)?original\s+examination\b/i);if(originalOutcome)add('Original examination outcome','categorical','category',originalOutcome[0],['Passed','Failed'],null,'Passed is explicitly ineligible; failed is a candidate eligible class subject to other rules.');
  if(/\boriginal\s+and\s+retake\s+scores?\b/i.test(raw))add('Score record type','data-integrity','record type',raw.match(/[^.\n]*original\s+and\s+retake\s+scores?[^.\n]*/i)?.[0],['Original score','Retake score'],null,'Separate score records are required; not a numeric EP input domain.');
  if(/\b(?:minimum|maximum)\s+withdrawal\s+amount\b|\bdaily\s+withdrawal\s+limit\b/i.test(raw)){
    const min=raw.match(/minimum withdrawal amount is\s+(\d[\d,]*)\s*EGP/i),max=raw.match(/maximum withdrawal amount per transaction is\s+(\d[\d,]*)\s*EGP/i),daily=raw.match(/daily withdrawal limit is\s+(\d[\d,]*)\s*EGP/i);
    if(min||max)add('Withdrawal amount','numeric-range','EGP',raw,[...(min?[{operator:'>=',value:n(min[1])}]:[]),...(max?[{operator:'<=',value:n(max[1])}]:[])],min&&max?{min:n(min[1]),max:n(max[1]),minInclusive:true,maxInclusive:true}:min?{min:n(min[1]),max:null,minInclusive:true,maxInclusive:true}:{min:null,max:n(max[1]),minInclusive:true,maxInclusive:true});
    if(daily)add('Daily withdrawal total','numeric-range','EGP',daily[0],[{operator:'<=',value:n(daily[1])}],{min:0,max:n(daily[1]),minInclusive:true,maxInclusive:true});
  }
  if(/\b(?:sedan|SUV|minibus)\b/i.test(raw)&&/\bpassengers?\b/i.test(raw))add('Vehicle type','categorical','category','Sedan, SUV and Minibus',['Sedan','SUV','Minibus'],null,'Vehicle capacity depends on selected type.');
  if(/\b(?:sedans?|SUVs?|minibuses?)\s+accommodate\s+up\s+to\s+\d+\s+passengers?/i.test(raw)){const caps=[...raw.matchAll(/\b(Sedans?|SUVs?|Minibuses?)\s+accommodate\s+up\s+to\s+(\d+)\s+passengers?/gi)].map(m=>({category:/^minibuses?$/i.test(m[1])?'Minibus':m[1].replace(/s$/i,''),capacity:n(m[2]),evidence:m[0]}));add('Vehicle passenger capacity','dependent-count','passengers',caps.map(x=>x.evidence).join(' | '),caps,null,'Capacity is conditional on selected vehicle type; analyse the type-capacity relationship, not one independent range.');}
  if(/\b(?:lounge access|standard access|premium access)\b/i.test(raw))add('Lounge access type','categorical','category','Standard and Premium lounge access',['Standard','Premium'],null,'Access price depends on selected access type.');
  if(/\bstandard access costs?\s+\d[\d,]*\s*EGP/i.test(raw)||/\bpremium access costs?\s+\d[\d,]*\s*EGP/i.test(raw)){const prices=[...raw.matchAll(/\b(Standard|Premium) access costs?\s+(\d[\d,]*)\s*EGP/gi)].map(m=>({accessType:m[1],price:n(m[2]),unit:'EGP'}));add('Lounge access price','dependent-amount','EGP',prices.map(x=>`${x.accessType}: ${x.price} EGP`).join(' | '),prices,null,'Price is determined by access type; keep the mapping linked rather than treating prices as an unrestricted input range.');}
  if(/\b(?:confirmed flights?)\b/i.test(raw))add('Flight confirmation','boolean','status',raw.match(/[^.\n]*confirmed flights?[^.\n]*/i)?.[0],['Confirmed','Not confirmed'],null,'Eligibility depends on flight confirmation.');
  if(/\b(?:successful payments?|payment success)\b/i.test(raw))add('Payment outcome','boolean','status',raw.match(/[^.\n]*successful payments?[^.\n]*/i)?.[0],['Successful','Unsuccessful'],null,'Voucher generation depends on successful payment.');
  const loungeLead=raw.match(/\b(?:within|up to)\s+(\d+)\s+hours?\s+before\s+departure/i);if(loungeLead)add('Booking lead time','temporal-duration','hours',loungeLead[0],[{operator:'<=',value:n(loungeLead[1])}],{min:0,max:n(loungeLead[1]),minInclusive:true,maxInclusive:true},'Clarify whether the phrase means no later than 24 hours before departure or at least 24 hours in advance.');
  // Merge a simple lower/upper pair for the same variable. Preserve multiple business tiers as separate partitions.
  domains.forEach(d=>{
    if(d.numeric&&d.ranges.length===2){const lower=d.ranges.find(r=>r.min!==null&&r.max===null),upper=d.ranges.find(r=>r.min===null&&r.max!==null);if(lower&&upper){d.ranges=[{min:lower.min,max:upper.max,minInclusive:lower.minInclusive!==false,maxInclusive:upper.maxInclusive!==false,source:d.evidence}];}}
    d.sources=d.sources||[];d.evidence=d.sources.join(' | ');d.sourceCount=d.sources.length;
  });
  return domains;
 }

 function buildBlackBoxDimensions(domains){
  return (domains||[]).filter(d=>d.numeric&&Array.isArray(d.ranges)&&d.ranges.length).map(d=>{
   let ranges=d.ranges.filter(r=>!/\b(?:rejected|not eligible|ineligible|cannot be|unsupported)\b/i.test(r.source||''));
   // Remove a broad envelope when more specific category bands sit inside it.
   ranges=ranges.filter(r=>{if(r.min==null||r.max==null)return true;const inner=ranges.filter(x=>x!==r&&x.min!=null&&x.max!=null&&x.min>=r.min&&x.max<=r.max&&(x.min>r.min||x.max<r.max));return inner.length<2;});
   // A separately stated minimum and maximum can be combined into one domain interval.
   if(ranges.length===2){const lo=ranges.find(r=>r.min!=null&&r.max==null),hi=ranges.find(r=>r.min==null&&r.max!=null);if(lo&&hi)ranges=[{min:lo.min,max:hi.max,minInclusive:lo.minInclusive!==false,maxInclusive:hi.maxInclusive!==false,source:d.evidence}];}
   // Drop a general lower bound that duplicates the start of explicit tier partitions.
   ranges=ranges.filter(r=>!(r.min!=null&&r.max==null&&ranges.some(x=>x!==r&&x.min===r.min&&x.max!=null)));
   const overlaps=(a,b)=>{const amin=a.min==null?-Infinity:a.min,amax=a.max==null?Infinity:a.max,bmin=b.min==null?-Infinity:b.min,bmax=b.max==null?Infinity:b.max;const low=Math.max(amin,bmin),high=Math.min(amax,bmax);if(low<high)return true;if(low>high)return false;const aExcludes=low===a.min&&a.minInclusive===false||low===a.max&&a.maxInclusive===false;const bExcludes=low===b.min&&b.minInclusive===false||low===b.max&&b.maxInclusive===false;return !(aExcludes||bExcludes);};
   const hasOverlap=ranges.some((r,i)=>ranges.some((x,j)=>j>i&&overlaps(r,x)));
   const step=d.step||(d.type==='integer-range'||d.type==='integer-exact'?1:1);
   const precisionNote=d.type==='numeric-range'&&!d.step?'Input precision/step was not specified; the displayed step is provisional and must be confirmed.':'';
   if(hasOverlap)return {varName:d.name,unit:d.unit||'',step,rules:[],semanticType:d.type,source:d.evidence,notes:[d.notes,'Detected thresholds overlap or are conditional on another input. Review the relationship before generating independent EP partitions.',precisionNote].filter(Boolean).join(' '),reviewOnly:true};
   const rules=ranges.map(r=>({min:r.min==null?null:r.min,max:r.max==null?null:r.max,output:`Review partition: ${r.min==null?'-∞':r.min} to ${r.max==null?'+∞':r.max}${r.minInclusive===false?' (lower boundary exclusive)':''}${r.maxInclusive===false?' (upper boundary exclusive)':''}`}));
   return {varName:d.name,unit:d.unit||'',step,rules,semanticType:d.type,source:d.evidence,notes:[d.notes,precisionNote].filter(Boolean).join(' ')};
  }).filter(d=>d.rules.length);
 }

 root.QUEST_INTELLIGENCE={version:VERSION,normalize:norm,inspectRequirement,parseCrudStories,inspectBusinessRule,extractRequirementDomains,buildBlackBoxDimensions,DEFECT_TAXONOMY};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.QUEST_INTELLIGENCE;
})(typeof window!=='undefined'?window:globalThis);
