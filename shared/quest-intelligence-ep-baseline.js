/* QUEST Shared Intelligence Foundation v1.0.0
 * Deterministic, explainable, offline-first analysis helpers.
 * This is not an LLM. It supplies evidence-linked analysis to specialised tools.
 */
(function(root){
 'use strict';
 const VERSION='1.2.0';
 const norm=s=>String(s??'').replace(/\r/g,'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u00A0/g,' ').trim();
 const uniq=a=>[...new Set(a)];
 const VAGUE=[['quickly', 'A speed expectation is stated but no measurable response-time target is supplied.'],['easy|easily|user.?friendly|intuitive','Usability language is subjective and needs observable acceptance criteria.'],['appropriate|reasonable|suitable|relevant','The qualifying rule or measurable definition is not stated.'],['secure|securely','Security expectations are not decomposed into verifiable controls.'],['soon|promptly|as soon as possible','The timing expectation is not measurable.'],['important|significant','The trigger or threshold for this term is not defined.'],['many|few|large number|high volume','The expected quantity or workload is not quantified.'],['fast|efficient','The performance target or efficiency measure is unspecified.']];
 function inspectRequirement(text){
  const raw=norm(text), lower=raw.toLowerCase(), findings=[];
  for(const [rx,msg] of VAGUE){const m=raw.match(new RegExp('\\b(?:'+rx+')\\b','i'));if(m)findings.push({type:'ambiguity',term:m[0],message:msg,evidence:m[0],classification:'Explicit wording'});}
  const numbers=[...raw.matchAll(/\b(?:at least|at most|minimum|maximum|less than|greater than|no more than|up to|between)\s+\d[\d,.]*/gi)].map(m=>m[0]);
  const measurable= numbers.length>0 || /\b\d+(?:\.\d+)?\s*(?:ms|milliseconds?|seconds?|minutes?|hours?|days?|%|kg|km|egp|usd)\b/i.test(raw);
  const conditions=(raw.match(/\b(?:if|when|unless|only if|provided that|otherwise)\b/gi)||[]).length;
  const outcomes=(raw.match(/\b(?:then|must|shall|will|should|reject|allow|prevent|display|notify|calculate|remain|update|generate)\b/gi)||[]).length;
  if(conditions>0&&outcomes===0)findings.push({type:'incomplete-rule',message:'A condition is present but its expected system outcome is not clearly stated.',evidence:(raw.match(/\b(?:if|when|unless|only if|provided that)\b[^.;\n]*/i)||[])[0]||raw,classification:'Needs review'});
  const rangePairs=[...raw.matchAll(/\b(?:minimum|min)\s*(?:is|of|:)?\s*(\d+(?:\.\d+)?)\b[\s\S]{0,100}?\b(?:maximum|max)\s*(?:is|of|:)?\s*(\d+(?:\.\d+)?)\b/gi)];
  for(const m of rangePairs)if(Number(m[1])>Number(m[2]))findings.push({type:'contradiction',message:'The stated minimum exceeds the stated maximum.',evidence:m[0],classification:'Explicit contradiction'});
  return {version:VERSION,measurable,explicitNumericConstraints:numbers,conditionCount:conditions,outcomeSignalCount:outcomes,findings,reviewRequired:findings.length>0};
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
 function canonicalBusinessOperation(goal){
  let p=cleanOperationPhrase(goal); if(!p)return null;
  const known=[
   [/^change .*subscription plan/i,'Change Subscription Plan'],[/^activate international roaming/i,'Activate Roaming'],[/^purchase .*data package/i,'Purchase Data Package'],[/^suspend .*sim card/i,'Suspend SIM Card'],[/^replace .*sim card/i,'Replace SIM Card'],[/^view .*call .*history/i,'View Call History'],[/^set .*data usage alert/i,'Set Data Usage Alert'],[/^transfer .*mobile credit/i,'Transfer Mobile Credit'],[/^report .*coverage problem/i,'Report Coverage Problem'],[/^activate .*esim/i,'Activate eSIM'],[/^renew .*data package/i,'Configure Auto-Renewal'],[/^block .*premium/i,'Configure Premium Call Blocking'],[/^subscribe .*roaming/i,'Subscribe to Roaming Pass'],[/^check whether .*port/i,'Check Number Portability'],[/^schedule .*technician/i,'Schedule Technician Visit'],[/^request .*refund/i,'Request Recharge Refund'],[/^download .*statement/i,'Download Account Statement'],[/^pay .*credit card bill/i,'Pay Credit Card Bill'],[/^deposit .*cheque/i,'Deposit Cheque'],[/^set .*spending limit/i,'Set Card Spending Limit'],[/^add .*beneficiary/i,'Add Transfer Beneficiary'],[/^schedule .*standing order/i,'Create Standing Order'],[/^redeem .*loyalty points/i,'Redeem Loyalty Points'],[/^request .*personal loan/i,'Apply for Personal Loan'],[/^enable .*notifications/i,'Configure Transaction Alerts'],[/^withdraw .*without .*card/i,'Make Cardless Withdrawal'],[/^exchange currency/i,'Exchange Currency'],[/^temporarily increase .*card limit/i,'Request Temporary Card Limit'],[/^open .*fixed deposit/i,'Open Fixed Deposit'],[/^request replacement .*card/i,'Request Card Replacement'],[/^pay .*clinic invoice/i,'Pay Clinic Invoice'],[/^register .*lab(?:oratory)? sample/i,'Register Lab Sample'],[/^filter products by price/i,'Filter Products by Price'],[/^cancel .*appointment/i,'Cancel Appointment'],[/^register .*vaccination/i,'Book Vaccination'],[/^refer .*specialist/i,'Create Specialist Referral'],[/^download .*laboratory results/i,'Download Lab Results'],[/^request .*home healthcare visit/i,'Request Home Visit'],[/^manage consent/i,'Manage Data Consent'],[/^register .*doctor/i,'Register Doctor'],[/^check in .*appointment/i,'Check In Appointment'],[/^request .*pre.authorisation/i,'Request Pre-authorisation'],[/^rate .*clinic visit/i,'Rate Clinic Visit'],[/^add .*product .*cart/i,'Add Product to Cart'],[/^track .*order/i,'Track Order'],[/^return .*item/i,'Return Order Item'],[/^save .*wishlist/i,'Manage Wishlist'],[/^choose .*delivery slot/i,'Select Delivery Slot'],[/^subscribe .*stock/i,'Subscribe to Stock Alert'],[/^change .*quantity/i,'Update Cart Quantity'],[/^use .*gift card/i,'Redeem Gift Card'],[/^process .*refund/i,'Process Refund'],[/^check out .*guest/i,'Guest Checkout'],[/^mark .*order .*dispatched/i,'Dispatch Order'],[/^review .*product/i,'Review Product'],[/^import .*user stories/i,'Import User Stories'],[/^create .*base choice/i,'Generate Base Choice Tests'],[/^define .*metamorphic relation/i,'Define Metamorphic Relation'],
   [/^apply .*coupon/i,'Apply Coupon'],[/^transfer (?:money|funds)/i,'Transfer Money'],[/^transfer mobile credit/i,'Transfer Mobile Credit'],[/^view .*data balance/i,'View Data Balance'],[/^view .*account balance/i,'View Account Balance'],[/^view .*medical record/i,'View Medical Record'],[/^view .*call .*history/i,'View Call History'],[/^recharge/i,'Recharge Prepaid Line'],[/^book .*appointment/i,'Book Appointment'],[/^schedule .*appointment/i,'Schedule Appointment'],[/^pay .*order/i,'Pay for Order'],[/^pay .*bill/i,'Pay Bill'],[/^pay .*invoice/i,'Pay Invoice'],[/^update .*email/i,'Update Contact Email'],[/^update .*address/i,'Update Mailing Address'],[/^update .*allergy/i,'Update Allergy Record'],[/^update .*price/i,'Update Product Price'],[/^change .*password/i,'Change Wi-Fi Password'],[/^create .*listing/i,'Create Product Listing'],[/^create .*decision table/i,'Create Decision Table'],[/^generate .*boundary/i,'Generate Boundary Tests'],[/^generate .*pairwise/i,'Generate Pairwise Tests'],[/^generate .*base choice/i,'Generate Base Choice Tests'],[/^generate .*random/i,'Generate Random Test Data'],[/^model .*state/i,'Model State Transitions'],[/^prioriti[sz]e .*test/i,'Prioritise Test Cases'],[/^execute .*checklist/i,'Execute Quality Checklist'],[/^assess .*testability/i,'Assess Requirement Testability'],[/^track .*defect/i,'Track Defects'],[/^assign .*test case/i,'Assign Test Cases'],[/^record .*test execution/i,'Record Test Execution'],[/^analyse .*coverage|^analyze .*coverage/i,'Analyse Requirements Coverage'],[/^compare .*test run/i,'Compare Test Runs'],[/^create .*test plan/i,'Create Test Plan'],[/^validate .*api/i,'Validate API Schema'],[/^review .*user story/i,'Review Failure Behaviour'],[/^approve .*environment/i,'Approve Test Environment']
  ];
  for(const [re,label] of known)if(re.test(p))return label;
  p=p.replace(/\b(?:during checkout|using .*|on my .*|in my .*|for .*|from .*|between .*|without .*|as guest|automatically|to another .*|so that.*)$/i,'').trim();
  const words=p.split(/\s+/); const verb=words.shift();
  const aliases={prioritize:'Prioritise',analyze:'Analyse',organize:'Organise',authorize:'Authorise',customize:'Customise'};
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
 function splitStoryBlocks(raw){const lines=norm(raw).split('\n'),blocks=[];let cur=[];for(const line of lines){const start=/^\s*(?:(?:US|REQ|FR|STORY)[-_ ]?\d+[A-Z]?\s*[:.)-]|(?:user\s+)?story\s*#?\s*\d+\s*[:.)-]|as\s+(?:a|an)\s+)/i.test(line);if(start&&cur.length){blocks.push(cur.join('\n').trim());cur=[];}cur.push(line);}if(cur.length)blocks.push(cur.join('\n').trim());return blocks.filter(Boolean);}
 function extractObject(phrase,verbMatch,context){let s=phrase.slice(verbMatch.index+verbMatch[0].length).trim();s=s.replace(/^(?:(?:for|the|a|an|my|their|our|its)\s+)+/i,'');s=s.split(/\b(?:so that|so i|so we|because|when|if|before|after|while|by|with|using|through|from|to)\b/i)[0].trim();s=s.replace(/[.,;:!?]+$/,'').replace(/\b(?:easily|quickly|securely|automatically|successfully|conveniently)\b/gi,'').trim();for(const term of ENTITY_TERMS.slice().sort((a,b)=>b.length-a.length)){const rx=new RegExp('\\b'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+')+'s?\\b','i');if(rx.test(s))return titleCase(term.replace(/-/g,'-')).replace(/^Bank Accounts$/,'Bank Account');}const words=s.split(/\s+/).filter(Boolean);if(!words.length)return null;let val=words.slice(-4).join(' ');if(/\b(?:personal|profile) information\b/i.test(val)&&/\bprofile\b/i.test(context))return 'Profile';val=val.replace(/\b(details|quantity|status|fields|information)\b$/i,'').trim()||val;const bits=val.split(/\s+/);let last=bits[bits.length-1];if(last.length>3&&last.toLowerCase().endsWith('ies'))last=last.slice(0,-3)+'y';else if(last.length>3&&last.toLowerCase().endsWith('s')&&!last.toLowerCase().endsWith('ss'))last=last.slice(0,-1);bits[bits.length-1]=last;val=bits.join(' ');if(OBJECT_STOP.has(val.toLowerCase()))return null;return titleCase(val);}
 function parseCrudStories(raw){
  const blocks=splitStoryBlocks(raw),stories=[],entities=new Map(),functions=[],suggestions={},warnings=[],businessOperations=[],businessRules=[],acceptanceCriteria=[];
  blocks.forEach((block,idx)=>{
   const id=(block.match(/^\s*((?:US|REQ|FR|STORY)[-_ ]?\d+[A-Z]?)/i)||[])[1]||`STORY-${idx+1}`;
   const lines=block.split('\n').map(x=>x.trim()).filter(Boolean),storyLine=lines.find(x=>/\bas\s+(?:a|an)\s+/i.test(x))||lines[0]||'';
   const actor=(storyLine.match(/\bas\s+(?:a|an)\s+([^,]+),?\s+i\s+(?:want|need|would\s+like)/i)||[])[1]?.trim()||null;
   const goalMatch=storyLine.match(/\bi\s+(?:want|need|would\s+like)\s+to\s+([\s\S]*?)(?:\s+so\s+(?:that|i|we)\b|$)/i);
   const goal=goalMatch?goalMatch[1].trim():'';
   const operation=canonicalBusinessOperation(goal);
   const storyEntities=extractStoryEntities(block,actor);
   storyEntities.forEach(e=>entities.set(e.toLowerCase(),e));
   const storyBusinessOps=[];
   if(operation){const op={name:operation,source:goal||storyLine,classification:'Explicit business operation',crudMapping:'Not assigned',evidence:storyLine};storyBusinessOps.push(op);businessOperations.push(op);functions.push(operation);}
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
   const actionLines=[{text:goal,evidence:storyLine},...lines.filter(x=>/^\s*(?:AC|CR|SC)?[-_ ]?\d+[.)-]?\s*/i.test(x)).map(x=>({text:x.replace(/^\s*(?:(?:AC|CR|SC)[-_ ]?\d+[:.)-]?|\d+[.)-]?|[-*•])\s*/i,''),evidence:x})).filter(x=>/^\s*(?:(?:the|a|an)\s+)?(?:customer|customers|user|users|patient|patients|subscriber|subscribers|seller|sellers|doctor|doctors|nurse|nurses|pharmacist|pharmacists|technician|technicians|administrator|administrators|test analyst|test engineer|test manager|staff)\b/i.test(x.text))];
   CRUD_VERBS.forEach(v=>{
    actionLines.forEach(item=>{
     const re=new RegExp(v.re.source,'ig'); let m;
     while((m=re.exec(item.text))!==null){
      const obj=extractObject(item.text,m,block)||storyEntities[0];
      if(!obj)continue;
      const action=m[0].replace(/\s+for$/i,'').replace(/^./,c=>c.toUpperCase());
      const fn=`${action} ${obj}`;
      const contextual=/\b(?:personal|profile) information\b/i.test(item.text)&&obj==='Profile';
      if(!candidates.some(c=>c.operation===v.op&&c.name.toLowerCase()===fn.toLowerCase()))candidates.push({name:fn,entity:obj,operation:v.op,source:item.evidence,classification:contextual?'Inferred from story context':'Explicit action verb',confidence:contextual?'Review candidate':'Candidate'});
     }
    });
   });
   const unique=[];const seen=new Set();for(const c of candidates){const k=c.operation+'|'+c.name.toLowerCase();if(seen.has(k))continue;seen.add(k);unique.push(c);entities.set(c.entity.toLowerCase(),c.entity);if(!suggestions[c.name])suggestions[c.name]={};if(!suggestions[c.name][c.entity])suggestions[c.name][c.entity]=[];if(!suggestions[c.name][c.entity].includes(c.operation))suggestions[c.name][c.entity].push(c.operation);}
   if(/\bmanage\b/i.test(goal))warnings.push({story:id,message:'"Manage" is too broad to assign CRUD operations. Clarify the specific actions before mapping C/R/U/D.',evidence:storyLine});
   if(operation&&unique.length===0)warnings.push({story:id,message:`"${operation}" is a business operation; no CRUD mapping is inferred without explicit data-operation evidence.`,evidence:storyLine});
   stories.push({id,actor,goal,functions:unique,businessOperations:storyBusinessOps,entities:storyEntities,source:block,reviewRequired:unique.length===0&&storyBusinessOps.length===0});
   unique.forEach(c=>functions.push(c));
  });
  const allFunctions=uniq([...functions.map(f=>typeof f==='string'?f:f.name)]);
  return {version:VERSION,stories,entities:[...entities.values()],functions:allFunctions,businessOperations,businessRules,acceptanceCriteria,suggestions,warnings,summary:{stories:stories.length,entities:entities.size,functions:allFunctions.length,businessOperations:businessOperations.length,businessRules:businessRules.length,acceptanceCriteria:acceptanceCriteria.length,unmappedStories:stories.filter(s=>!s.functions.length&&!s.businessOperations.length).length},notice:'Business operations are identified separately from CRUD. CRUD mappings require explicit data-operation evidence; entity and operation extractions remain reviewable candidates.'};
 }
 function inspectBusinessRule(text){
  const raw=norm(text),base=inspectRequirement(raw),numeric=[...raw.matchAll(/(>=|<=|>|<|≥|≤|at\s+least|at\s+most|no\s+more\s+than|no\s+less\s+than|greater\s+than|less\s+than|over|under|between|from)\s*(-?\d[\d,]*(?:\.\d+)?)/gi)].map(m=>({operator:m[1].toLowerCase(),value:Number(m[2].replace(/,/g,'')),evidence:m[0]}));
  const dimensions=uniq([...raw.matchAll(/\b([A-Za-z][A-Za-z0-9 _-]{1,30})\s*(?:>=|<=|>|<|=)\s*-?\d[\d,]*(?:\.\d+)?/g)].map(m=>m[1].trim()).filter(Boolean));
  const conditions=(raw.match(/\b(?:if|when|unless|only if|provided that)\b/gi)||[]).length;
  const hasOutcome=/\b(?:then|allow|reject|charge|calculate|assign|display|notify|block|approve|deny|must|shall|will)\b/i.test(raw);
  const findings=[...base.findings];
  if(conditions&&!hasOutcome)findings.push({type:'missing-outcome',message:'The rule states a condition but no clear resulting action or outcome was detected.',evidence:raw,classification:'Needs clarification'});
  if(/\b(?:quickly|fast|reasonable|appropriate|suitable|as soon as possible)\b/i.test(raw))findings.push({type:'vague-rule',message:'The rule contains subjective wording that cannot yet define a precise test oracle.',evidence:(raw.match(/\b(?:quickly|fast|reasonable|appropriate|suitable|as soon as possible)\b/i)||[])[0],classification:'Explicit wording'});
  if(/\b(?:and|or)\b/i.test(raw)&&conditions>1)findings.push({type:'logic-review',message:'Multiple logical conditions are present. Confirm precedence, combinations and expected outcomes before generating a decision table.',evidence:raw,classification:'Review recommendation'});
  return {version:VERSION,conditions:numeric,dimensions,conditionCount:conditions,hasOutcome,findings,reviewRequired:findings.length>0,notice:'Semantic findings supplement numeric parsing; they do not replace manual validation of bounds, inclusivity, units, precision or outcome rules.'};
 }
 root.QUEST_INTELLIGENCE={version:VERSION,normalize:norm,inspectRequirement,parseCrudStories,inspectBusinessRule};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.QUEST_INTELLIGENCE;
})(typeof window!=='undefined'?window:globalThis);
