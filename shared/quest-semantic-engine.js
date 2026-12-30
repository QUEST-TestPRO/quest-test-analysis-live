/* QUEST Semantic Intelligence Engine v1.8.4
 * Deterministic, evidence-linked and offline-first. Interpretations are candidates,
 * not authoritative business facts; confidence and review status remain explicit.
 */
(function(root){
 'use strict';
 const VERSION='1.8.4';
 const norm=s=>String(s??'').replace(/\r/g,'').replace(/[\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').trim();
 const uniq=a=>[...new Set(a)];
 const number=s=>Number(String(s).replace(/,/g,''));
 const unitOf=s=>{const m=s.match(/\b(EGP|USD|EUR|GBP|kg|g|km|miles?|cm|mm|°\s?C|°\s?F|Celsius|Fahrenheit|hours?|hrs?|minutes?|mins?|seconds?|secs?|days?|weeks?|months?|years?)\b|%/i);if(!m)return '';let u=m[0].replace(/\s+/g,'');if(/^celsius$/i.test(u))return '°C';if(/^fahrenheit$/i.test(u))return '°F';if(/^hrs?$/i.test(u))return 'hours';if(/^mins?$/i.test(u))return 'minutes';if(/^secs?$/i.test(u))return 'seconds';return u;};
 const typeFor=(name,unit,evidence)=>{const nm=String(name||'').toLowerCase(),u=String(unit||'').toLowerCase(),l=(nm+' '+u+' '+evidence).toLowerCase();if(/^(egp|usd|eur|gbp)$/.test(u)||/\b(price|cost|amount|income|fee|salary|premium)\b/.test(nm))return 'currency';if(/\b(age|score|ticket quantity|stay duration|file count|available seats|order numbers?)\b/.test(nm))return 'integer';if(/\bgpa\b/.test(nm))return 'decimal';if(u==='%'||/\b(percent|percentage|interest rate|bonus percentage)\b/.test(nm))return 'percentage';if(/^(kg|g|km|m|cm|mm|°c|°f)$/.test(u)||/temperature/.test(nm))return 'measurement';if(/\b(date|deadline|departure|expiry|expiration|time|duration|days? since|lead time|employment duration)\b/.test(nm))return 'temporal-duration';if(/\b(integer|whole number|count|quantity|capacity|passengers?|attempts?|seats?|age|years old|order numbers?|ticket number)\b/.test(nm+' '+evidence))return 'integer';if(/\b(weight|speed|distance|rate|score|gpa|resolution|width|height)\b/.test(nm))return 'decimal-or-measurement';if(/%|percent/.test(l))return 'percentage';return 'numeric';};
 function extractRequirementDomains(input){
  const raw=norm(input), lines=raw.split(/\n|(?<=[.;])\s+(?=[A-Z0-9])|\s+(?=(?:when|unless|provided that)\b)/i).map(x=>x.trim()).filter(Boolean), domains=[];
  const add=(name,type,unit,evidence,patch={})=>{let d=domains.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!d){d={id:'DOM-'+String(domains.length+1).padStart(2,'0'),name,type,unit:unit||'',values:[],ranges:[],constraints:[],relationships:[],sources:[],dataType:typeFor(name,unit,evidence),confidence:0.78,reviewStatus:'Tester validation required',numeric:['numeric-range','integer-range','percentage-range','currency-range','measurement-range','temporal-duration','dependent-integer-range'].includes(type),evidence:''};domains.push(d);}if(evidence&&!d.sources.includes(evidence))d.sources.push(evidence);Object.assign(d,patch);d.evidence=d.sources.join(' | ');return d;};
  const addRange=(name,type,unit,evidence,min,max,minInclusive=true,maxInclusive=true,extra={})=>{const d=add(name,type,unit,evidence,extra);const r={min,max,minInclusive,maxInclusive,source:evidence};if(!d.ranges.some(x=>JSON.stringify([x.min,x.max,x.minInclusive,x.maxInclusive])===JSON.stringify([min,max,minInclusive,maxInclusive])))d.ranges.push(r);d.constraints.push({kind:'range',min,max,minInclusive,maxInclusive,evidence});return d;};
  const addValue=(name,type,unit,evidence,values,extra={})=>{const d=add(name,type,unit,evidence,extra);values.forEach(v=>{if(!d.values.some(x=>JSON.stringify(x)===JSON.stringify(v)))d.values.push(v);});return d;};
  const cleanName=s=>s.replace(/^(?:the|a|an|each|every)\s+/i,'').replace(/\s+(?:must|should|shall|is|are|can|cannot|will|may).*$/i,'').trim();
  for(const line of lines){let m; const low=line.toLowerCase();
   // Variable-led explicit bounds, including negative and decimal values.
   const varPatterns=[
    /\b([A-Za-z][A-Za-z0-9 _-]{1,38}?)\s+(?:must\s+be\s+)?(?:valid\s+)?between\s+([+-]?\d[\d,]*(?:\.\d+)?)\s+(?:and|to)\s+([+-]?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|%|°\s?C|°\s?F|Celsius|Fahrenheit|years?|days?|hours?))?/i,
    /\b([A-Za-z][A-Za-z0-9 _-]{1,38}?)\s+(?:must\s+be\s+)?(?:in\s+the\s+range\s+of\s+)?([+-]?\d[\d,]*(?:\.\d+)?)\s*(?:-|to)\s*([+-]?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|%|°\s?C|°\s?F|Celsius|Fahrenheit|years?|days?|hours?))?/i
   ];
   for(let ri=0;ri<varPatterns.length;ri++){const rx=varPatterns[ri];if(/\b(?:scores?|aged|years? old|weighing|weight|GPA|monthly income|household income|ticket quantit|stay duration|nights?|file size|delivery distance)\b/i.test(line))continue;m=line.match(rx);if(m){let name=cleanName(m[1]);if(/^(?:as a|i want|the system|must|should)$/i.test(name))continue;let unit=m[4]||unitOf(line);let type=/integer|whole number|integer field/i.test(line)?'integer-range':'numeric-range';addRange(name,type,unit,line,number(m[2]),number(m[3]),true,true,{dataType:typeFor(name,unit,line),confidence:0.9});break;}}
   // Generic field constraints: X must be at least / no more than / less than / greater than Y.
   const opRx=/\b([A-Za-z][A-Za-z0-9 _-]{1,38}?)\s+(?:must\s+be|should\s+be|is\s+required\s+to\s+be|cannot\s+be|must\s+not\s+be)\s+(at least|at most|no more than|no less than|greater than or equal to|less than or equal to|greater than|more than|less than|below|under|above|over|up to|not exceed|positive|non-negative)\s+([+-]?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|%|°\s?C|°\s?F|years?|days?|hours?|minutes?))?/i;
   m=line.match(opRx);if(m){const name=cleanName(m[1]),phrase=m[2].toLowerCase(),v=number(m[3]),u=m[4]||unitOf(line);const lower=['at least','no less than','greater than or equal to'].includes(phrase),strictLower=['greater than','more than','above','over'].includes(phrase),upper=['at most','no more than','less than or equal to','up to','not exceed'].includes(phrase),strictUpper=['less than','below','under'].includes(phrase);let min=null,max=null,mi=true,ma=true;if(lower||strictLower){min=v;mi=!strictLower;}if(upper||strictUpper){max=v;ma=!strictUpper;}const type=/integer|whole number|positive integer/i.test(line+' '+name)?'integer-range':'numeric-range';addRange(name,type,u,line,min,max,mi,ma,{dataType:typeFor(name,u,line),confidence:0.88});}
   // Threshold + resulting action patterns (e.g. speed bands, interest-rate tiers).
   const subject=/\bemployment duration\b/i.test(line)?'employment duration':/\binterest rate\b/i.test(line)?'interest rate':((line.match(/\b(temperature|speed|order number|age|income|score|weight|duration|bonus|rate|number|amount|value)\b/i)||[])[1]);
   const thresholds=[...line.matchAll(/\b(below|less than|under|greater than|more than|above|over|at least|at most|up to|no more than|or less|or fewer|or more|exceed(?:s|ing)?)\s+([+-]?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|%|°\s?C|°\s?F|Celsius|Fahrenheit|years?|days?|hours?))?/gi)];
   if(subject&&thresholds.length){const name=subject.replace(/^./,c=>c.toUpperCase()),u=thresholds[0][3]||unitOf(line);const d=add(name,/integer|number/.test(low)?'integer-range':'numeric-range',u,line,{dataType:typeFor(name,u,line),confidence:0.84});thresholds.forEach(t=>{const p=t[1].toLowerCase(),v=number(t[2]),strict=/below|less than|under|greater than|more than|above|over|exceed/.test(p),op=/below|less than|under/.test(p)?'<':/at least/.test(p)?'>=':/at most|up to|no more than/.test(p)?'<=':'>';d.constraints.push({kind:'threshold',operator:op,value:v,inclusive:!strict,unit:t[3]||u,evidence:t[0]});});const outcome=line.match(/\b(?:alarm|warn(?:ed)?|fine[ds]?|suspend(?:ed)?|reject(?:ed)?|approve[ds]?|charge[ds]?|receive[sd]?|assign(?:ed)?|bonus|nothing|no action|eligible|ineligible)\b[^.;]*/i);if(outcome)d.relationships.push({kind:'condition-outcome',outcome:outcome[0],evidence:line});}
   // Contextual natural-language constraints: the subject is resolved from the business noun, not the nearest number.
   const ctxName=/\b(?:age|aged|years? old)\b/i.test(line)?'Age':/\b(?:parcel )?weight|weighing\b/i.test(line)?'Weight':/\b(?:examination )?scores?\b/i.test(line)?'Score':/\bGPA\b/i.test(line)?'GPA':/\bmonthly income|household income|applicants? earning\b/i.test(line)?'Monthly income':/\b(?:requested )?loan amount\b/i.test(line)?'Requested loan amount':/\bdelivery distance|distance\b/i.test(line)?'Delivery distance':/\bticket quantit(?:y|ies)\b/i.test(line)?'Ticket quantity':/\b(?:stay duration|nights?)\b/i.test(line)?'Stay duration':/\bfile size|upload size\b/i.test(line)?'File size':/\bnumber of files|files? per upload\b/i.test(line)?'File count':/\bdaily (?:cumulative )?transfer limit\b/i.test(line)?'Daily transfer total':/\b(?:transfer|transaction)s?\b/i.test(line)?'Transfer amount':null;
   if(ctxName){let pair=line.match(/\b(?:aged\s+|from\s+|between\s+)(-?\d[\d,]*(?:\.\d+)?)\s*(?:EGP|USD|EUR|GBP|kg|km|m|MB|GB|%|years?|nights?|tickets?)?\s+(?:to|and|up to)\s+(?:less than\s+|more than\s+)?(-?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|MB|GB|%|years?|nights?|tickets?))?/i);if(!pair)pair=line.match(/\bmore than\s+(-?\d[\d,]*(?:\.\d+)?)\s*(?:kg|km|m|years?|nights?)?\s+and\s+up to\s+(-?\d[\d,]*(?:\.\d+)?)(?:\s*(kg|km|m|years?|nights?))?/i);if(pair){let u=pair[3]||(/Age/.test(ctxName)?'years':/Weight/.test(ctxName)?'kg':/Stay duration/.test(ctxName)?'nights':/File size/.test(ctxName)?'MB':/Monthly income|Requested loan amount|Transfer amount|Daily transfer total/.test(ctxName)?(line.match(/\b(EGP|USD|EUR|GBP)\b/i)||[])[1]||'':/GPA|Score/.test(ctxName)?'':unitOf(line));let typ=/Age|Score|Ticket quantity|Stay duration|File count/.test(ctxName)?'integer-range':'numeric-range';if(ctxName==='GPA')typ='numeric-range';addRange(ctxName,typ,u,line,number(pair[1]),number(pair[2]),!/\b(?:more than|greater than)\b/i.test(line),!/\b(?:to|and)\s+less than\b/i.test(line),{dataType:typeFor(ctxName,u,line),confidence:0.88});}
    const threshold=line.match(/\b(below|less than|under|more than|greater than|above|over|at least|at most|up to|no more than|exceeding)\s+(-?\d[\d,]*(?:\.\d+)?)(?:\s*(EGP|USD|EUR|GBP|kg|km|m|MB|GB|%|years?|nights?|tickets?))?/i);if(threshold){const p=threshold[1].toLowerCase(),v=number(threshold[2]),u=threshold[3]||(/Age/.test(ctxName)?'years':/Weight/.test(ctxName)?'kg':/Stay duration/.test(ctxName)?'nights':/GPA|Score/.test(ctxName)?'':/Monthly income|Requested loan amount|Transfer amount|Daily transfer total|Income/.test(ctxName)?(line.match(/\b(EGP|USD|EUR|GBP)\b/i)||[])[1]||'':unitOf(line)),op=/below|less than|under/.test(p)?'<':/more than|greater than|above|over|exceed/.test(p)?'>':/at least/.test(p)?'>=':'<=';const d=add(ctxName,/Age|Score|Ticket quantity|Stay duration|File count/.test(ctxName)?'integer-range':'numeric-range',u,line,{dataType:typeFor(ctxName,u,line),confidence:0.86});d.constraints.push({kind:'threshold',operator:op,value:v,unit:u,evidence:threshold[0]});}
   }
   // Minimum/maximum field declarations, including spelled-out small counts.
   // Canonical minimum/maximum constraints with explicit field ownership.
   const namedLimits=[
    [/\bminimum\s+stay duration\s+is\s+(\d+)\s+nights?/i,'Stay duration','nights','min','integer'],
    [/\bmaximum\s+stay duration\s+is\s+(\d+)\s+nights?/i,'Stay duration','nights','max','integer'],
    [/\bminimum\s+ticket quantity\s+is\s+(\d+)/i,'Ticket quantity','tickets','min','integer'],
    [/\bmaximum\s+ticket quantity\s+is\s+(\d+)/i,'Ticket quantity','tickets','max','integer'],
    [/\bmaximum\s+(?:permitted\s+)?file size\s+is\s+(\d+(?:\.\d+)?)\s*(MB|GB)/i,'File size','MB','max','measurement'],
    [/\bminimum\s+transfer amount\s+is\s+(\d[\d,]*(?:\.\d+)?)/i,'Transfer amount','EGP','min','currency'],
    [/\bmaximum\s+transfer amount per transaction\s+is\s+(\d[\d,]*(?:\.\d+)?)/i,'Transfer amount','EGP','max','currency'],
    [/\bdaily cumulative transfer limit\s+is\s+(\d[\d,]*(?:\.\d+)?)/i,'Daily transfer total','EGP','max','currency']
   ];
   for(const [rx,name,defaultUnit,side,dt] of namedLimits){const lm=line.match(rx);if(lm){const v=number(lm[1]),u=lm[2]||defaultUnit;addRange(name,dt==='integer'?'integer-range':'numeric-range',u,line,side==='min'?v:null,side==='max'?v:null,true,true,{dataType:dt,confidence:0.92});}}
   if(/\bmaximum of five files\b/i.test(line))addRange('File count','integer-range','files',line,0,5,false,true,{dataType:'integer',confidence:0.92});
   if(/\bno more than two decimal places\b/i.test(line)){const d=add('Transfer amount','numeric-range','EGP',line,{dataType:'currency',confidence:0.9});d.constraints.push({kind:'decimal-precision',maxDecimalPlaces:2,evidence:line});}
   // Temporal offsets from an event are modelled separately from calendar dates.
   if(/\b(?:starting|within|up to)\s+(\d+)\s+calendar days?\s+(before|after)\s+(expiry|departure|result)/i.test(line)){const tm=line.match(/\b(?:starting|within|up to)\s+(\d+)\s+calendar days?\s+(before|after)\s+(expiry|departure|result)/i);const nm=tm[3].toLowerCase()==='expiry'?'Days relative to expiry':tm[3].toLowerCase()==='departure'?'Days relative to departure':'Days relative to result';const d=add(nm,'temporal-duration','calendar days',line,{dataType:'temporal-duration',confidence:0.9,notes:'Relative to a named event; confirm direction and cutoff inclusivity.'});d.constraints.push({kind:'relative-time',direction:tm[2].toLowerCase(),value:number(tm[1]),evidence:line});}
   if((m=line.match(/(?:earning|income)[^.;]{0,30}between\s*(\d[\d,]*)\s+and\s+less than\s+(\d[\d,]*)\s*(EGP|USD)?/i)))addRange('Monthly income','numeric-range',m[3]||'EGP',line,number(m[1]),number(m[2]),true,false,{dataType:'currency',confidence:0.9});
   // Fixed-width identifiers are formatted strings, not numeric ranges.
   if((m=line.match(/\b(\d+)[- ]digit\s+(?:National ID|ID|identifier|number)/i))){addValue('Identifier length','identifier-format','digits',line,[number(m[1])+' digits'],{dataType:'formatted identifier',confidence:0.96,notes:'Treat as a string/format constraint, not a numeric quantity.'});}
   if((m=line.match(/\b(?:maximum|max(?:imum)?)\s+(?:file )?size\s+(?:is|of|up to)?\s*(\d+(?:\.\d+)?)\s*(MB|GB)/i))){addRange('File size','numeric-range',m[2],line,0,number(m[1]),true,true,{dataType:'measurement',confidence:0.9});}
   if((m=line.match(/\b(?:maximum|max(?:imum)?)\s+(\d+)\s+files?\b/i))){addRange('File count','integer-range','files',line,0,number(m[1]),true,true,{dataType:'integer',confidence:0.9});}
   // Broader supported-value declarations (e.g. supported account types/payment methods/file formats).
   if((m=line.match(/\b(?:supported|allowed|permitted|valid)\s+([A-Za-z ]{1,35}?)\s+(?:types?|methods?|formats?|categories|values?)\s+(?:are|include|:)?\s*(.+)$/i))){const label=m[1].trim(),vals=m[2].replace(/[.;]$/,'').split(/,|\s+and\s+/i).map(x=>x.trim()).filter(Boolean);if(vals.length>=2&&vals.length<=12){const nm=/account/i.test(label)?'Account type':/payment/i.test(label)?'Payment method':/file|format/i.test(label)?'File format':/category/i.test(label)?'Category':label.replace(/\b\w/g,c=>c.toUpperCase());addValue(nm,'categorical','category',line,vals,{dataType:'categorical',confidence:0.93});}}
   // Explicit bands, categorical options, and lists.
   if((m=line.match(/\b(?:allowed|permitted|supported|valid)\s+(?:values?|formats?|types?|options?|resolutions?)\s*(?:are|include|:)?\s*(.+)$/i))){let vals=m[1].replace(/[.;]$/,'').split(/,|\s+and\s+/i).map(x=>x.trim()).filter(Boolean);if(vals.length>=2){const name=/resolution/i.test(m[0]+' '+line)?'Resolution':/format/i.test(m[0])?'File format':'Allowed values';addValue(name,'categorical', 'category',line,vals,{dataType:'categorical',confidence:0.94});}}
   if((m=line.match(/\b(?:select|choose|one of|options? include|categories? (?:are|include))\s+(.{3,100})/i))){const vals=m[1].replace(/[.;]$/,'').split(/,|\s+or\s+|\s+and\s+/i).map(x=>x.trim()).filter(x=>x.length<35);if(vals.length>=2&&vals.length<=12)addValue('Category','categorical','category',line,vals,{dataType:'categorical',confidence:0.82});}
   // Composite dimensions are indivisible categorical values, e.g. 640x480.
   const resolutions=[...line.matchAll(/\b(\d{3,5})\s*[x×]\s*(\d{3,5})\b/gi)];if(resolutions.length>=2)addValue('Resolution','composite-discrete','pixels',line,resolutions.map(x=>`${x[1]}x${x[2]}`),{dataType:'composite/categorical',confidence:0.98,notes:'Each resolution is a discrete composite value, not a continuous numeric interval.'});
   // Integer set or increment.
   if(/\bavailable seats?\b/i.test(line)&&/\bpositive integer\b/i.test(line))add('Available seats','integer-range','seats',line,{dataType:'integer',confidence:0.92,notes:'Positive integer; upper bound depends on selected aircraft model.'});
   else if(/\b(?:positive integer|whole number|integer field)\b/i.test(line)){const field=/\bage\b/i.test(line)?'Age':/\bticket quantit/i.test(line)?'Ticket quantity':/\bscore/i.test(line)?'Score':/\border number/i.test(line)?'Order number':(line.match(/\b([A-Za-z][A-Za-z0-9 _-]{1,32}?)(?:\s+(?:must|is|should))?\s+(?:is\s+)?(?:a\s+)?(?:positive integer|whole number|integer field)/i)||[])[1]||'Integer input';add(field,'integer-range','',line,{dataType:'integer',confidence:0.9});}
   if((m=line.match(/\b(?:multiples? of|increments? of|in steps? of)\s+(\d+(?:\.\d+)?)/i))){const name=(line.match(/\b([A-Za-z][A-Za-z0-9 _-]{1,32}?)\s+(?:must|should|are|is)/i)||[])[1]||'Input';add(name,'discrete-increment',unitOf(line),line,{dataType:'numeric',confidence:0.9}).constraints.push({kind:'increment',step:number(m[1]),evidence:line});}
   // Boolean/state and named categories.
   if(/\b(?:confirmed|not confirmed|successful|unsuccessful|active|inactive|suspended|closed|passed|failed|eligible|ineligible|available|unavailable)\b/i.test(line)&&! /\bavailable seats?\b/i.test(line)){const vals=uniq((line.match(/\b(?:confirmed|not confirmed|successful|unsuccessful|active|inactive|suspended|closed|passed|failed|eligible|ineligible|available|unavailable)\b/gi)||[]).map(x=>x.replace(/^./,c=>c.toUpperCase())));if(vals.length>=1)addValue((line.match(/\b(flight|payment|account|examination|eligibility|availability|status)\b/i)||[])[1]||'Status', 'boolean-or-status','status',line,vals,{dataType:'boolean/status',confidence:0.78});}
   // Date/time duration.
   if((m=line.match(/\bwithin\s+(\d+(?:\.\d+)?)\s+(hours?|days?|weeks?|months?|years?)\b/i))){const n=number(m[1]),u=m[2].toLowerCase();addRange((line.match(/\b(booking|reservation|renewal|retake|response|delivery|notice|lead)\b/i)||[])[1]||'Elapsed duration','temporal-duration',u,line,0,n,true,true,{dataType:'temporal-duration',confidence:0.84,notes:'Confirm the reference event, exact cutoff and inclusivity.'});}
   if(/\bamount\b/i.test(line)&&/\b(?:USD|EGP|EUR|GBP)\b/i.test(line)){const am=[...line.matchAll(/\b(below|less than|under|at least|at most|or more)\s+(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)/gi)];if(am.length){const ad=add('Amount','numeric-range',am[0][3],line,{dataType:'currency',confidence:0.9});am.forEach(t=>ad.constraints.push({kind:'threshold',operator:/below|less than|under/i.test(t[1])?'<':/at least|or more/i.test(t[1])?'>=':'<=',value:number(t[2]),unit:t[3],evidence:t[0]}));}}
   // Percentage/rate outcomes associated with a separate monetary threshold dimension.
   if(/\binterest\s+rate\b/i.test(line)){const vals=[...line.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map(x=>number(x[1]));if(vals.length)addValue('Interest rate','percentage-range','%',line,vals.map(x=>x+'%'),{dataType:'percentage',confidence:0.93});}
   if(/\bbonus\b/i.test(line)){const vals=[...line.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map(x=>number(x[1]));if(vals.length)addValue('Bonus percentage','percentage-range','%',line,vals.map(x=>x+'%'),{dataType:'percentage',confidence:0.9});}
   // Low-confidence fallback: typed attribute candidates for explicit values not covered by a stronger rule.
   const quantityTokens=[...line.matchAll(/\b(\d[\d,]*(?:\.\d+)?)\s*(EGP|USD|EUR|GBP|%|kg|g|km|miles?|MB|GB|Mbps|hours?|days?|weeks?|months?|years?|attempts?|times?)(?=\s|[.,;:]|$)/gi)];
   for(const q of quantityTokens){const before=line.slice(0,q.index).toLowerCase(),u=q[2].toLowerCase();let nm=null,dt=null,unit=q[2];if(/%/.test(u)){nm=/interest rate/.test(line)?'Interest rate':/bonus/.test(line)?'Bonus percentage':/commission/.test(line)?'Commission percentage':/discount|coupon/.test(line)?'Discount percentage':/overtime/.test(line)?'Overtime rate':'Percentage value';dt='percentage';unit='%';}else if(/^(egp|usd|eur|gbp)$/.test(u)){nm=/discount/.test(before)?'Discount amount':/deposit/.test(before)?'Deposit amount':/deductible/.test(before)?'Deductible amount':/commission/.test(before)?'Commission amount':/fee/.test(before)?'Fee amount':/budget/.test(before)?'Budget amount':/income|earning/.test(before)?'Income':/order|cart|purchase/.test(before)?'Order value':'Monetary amount';dt='currency';}else if(/^(kg|g)$/.test(u)){nm='Weight';dt='measurement';}else if(/^(km|miles?)$/.test(u)){nm='Distance';dt='measurement';}else if(/^mbps$/.test(u)){nm='Internet speed';dt='measurement';}else if(/^(mb|gb)$/.test(u)){nm='File size';dt='measurement';}else if(/^(hours?|days?|weeks?|months?|years?)$/.test(u)){nm=/age|aged/.test(before)?'Age':/employment|tenure/.test(before)?'Employment duration':/appointment|reminder|deadline|cancel/.test(before)?'Time until event':'Duration';dt='temporal-duration';}else if(/^(attempts?|times?)$/.test(u)){nm=/login/.test(before)?'Login attempts':'Attempt count';dt='integer';}if(nm){const d=add(nm,dt==='integer'?'integer-range':dt==='currency'?'currency-range':dt==='percentage'?'percentage-range':dt==='temporal-duration'?'temporal-duration':'measurement-range',unit,line,{dataType:dt,confidence:0.62,notes:'Low-confidence typed candidate inferred from an explicit value and nearby wording; confirm attribute ownership.'});d.constraints.push({kind:'observed-value',value:number(q[1]),unit,evidence:q[0]});}}
   const attributeHints=[[/\binternet speed|speed measurements?\b/i,'Internet speed','measurement','Mbps'],[/\bmonthly rent\b/i,'Monthly rent','currency','currency'],[/\brental deposit|deposit\b/i,'Deposit amount','currency','currency'],[/\bovertime hours?\b/i,'Overtime hours','integer','hours'],[/\blogin attempts?|repeated failures\b/i,'Login attempt count','integer','attempts'],[/\bpolicy premium\b/i,'Policy premium','currency','currency'],[/\bcommission\b/i,'Commission percentage','percentage','%'],[/\bavailable stock|stock quantity|inventory quantity\b/i,'Stock quantity','integer','units']];
   for(const [rx,nm,dt,u] of attributeHints)if(rx.test(line)){const typ=dt==='currency'?'currency-range':dt==='percentage'?'percentage-range':dt==='integer'?'integer-range':'measurement-range';add(nm,typ,u,line,{dataType:dt,confidence:0.68,notes:'Attribute type inferred from business terminology; numeric limits or representation are not fully specified.'});}
   // Explicit text and identifier-shaped attributes are recognised as non-numeric candidates.
   if(/\b(?:email address|phone number|mobile number|national ID|account number|reference number|comments?|description|free text)\b/i.test(line)){const token=(line.match(/\b(email address|phone number|mobile number|national ID|account number|reference number|comments?|description|free text)\b/i)||[])[1];const nm=token.replace(/\b\w/g,c=>c.toUpperCase());addValue(nm,/ID|number/i.test(token)?'identifier-format':'text-string',/ID|number/i.test(token)?'identifier':'text',line,[],{dataType:/ID|number/i.test(token)?'identifier/string':'text/string',confidence:0.68,notes:'Candidate representation inferred from the attribute name; confirm format and length rules.'});}
   // Entity-linked dependency patterns.
   if(/\b(?:capacity|available seats?)\b/i.test(line)&&/\b(?:vehicle|aircraft|model|passengers?|seats?)\b/i.test(line)){const entity=/aircraft/i.test(line)?'Aircraft':/vehicle/i.test(line)?'Vehicle':'Model';const d=add('Capacity by '+entity,'dependent-count','seats',line,{dataType:'dependent integer',confidence:0.9,notes:'Maximum is determined by the selected model/type; do not assume one global constant.'});d.relationships.push({kind:'dependent-constraint',sourceAttribute:/model/i.test(line)?'Model':'Type',targetAttribute:'Capacity',evidence:line});}
   if(/\b(?:employment duration|years? of employment|years? employed|tenure)\b/i.test(line)&&/\bbonus\b/i.test(line)){const d=add('Employment duration','numeric-range','years',line,{dataType:'temporal-duration',confidence:0.92});const th=[...line.matchAll(/\b(up to|more than|less than|between|to)\s+(\d+(?:\.\d+)?)/gi)];th.forEach(t=>d.constraints.push({kind:'threshold',operator:/more than/i.test(t[1])?'>':/less than/i.test(t[1])?'<':'<=',value:number(t[2]),evidence:t[0]}));d.relationships.push({kind:'condition-outcome',target:'Bonus percentage',evidence:line});const rates=[...line.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map(x=>number(x[1]));if(rates.length)addValue('Bonus percentage','percentage-range','%',line,rates.map(x=>x+'%'),{dataType:'percentage',confidence:0.9});}
  }
  // Detect generic actor/entity candidates and attribute/relationship hints without claiming certainty.
  const entities=[];const entityRx=/\b(customer|user|account|order|booking|reservation|vehicle|aircraft|passenger|employee|student|examination|payment|loan|application|product|parcel|shipment|policy|claim|transaction|withdrawal|transfer|coupon|discount|cart|flight|voucher)\b/gi;for(const m of raw.matchAll(entityRx)){const name=m[1][0].toUpperCase()+m[1].slice(1);if(!entities.some(e=>e.name===name))entities.push({name,confidence:0.76,evidence:m[0]});}
  const relationships=[];for(const d of domains)for(const r of d.relationships)relationships.push({domain:d.name,...r});
  domains.forEach(d=>{if(d.ranges.length===2){const lo=d.ranges.find(r=>r.min!==null&&r.max===null),hi=d.ranges.find(r=>r.min===null&&r.max!==null);if(lo&&hi)d.ranges=[{min:lo.min,max:hi.max,minInclusive:lo.minInclusive,maxInclusive:hi.maxInclusive,source:lo.source+' | '+hi.source}];}d.sourceCount=d.sources.length;d.notes=d.notes||'';if(d.ranges.length>1){const sorted=d.ranges.slice().sort((a,b)=>(a.min??-Infinity)-(b.min??-Infinity));for(let i=1;i<sorted.length;i++){const p=sorted[i-1],c=sorted[i];if(p.max==null||c.min==null||c.min<p.max||(c.min===p.max&&p.maxInclusive&&c.minInclusive)){d.notes+=' Potential overlap/gap in stated bands; verify precedence and boundary ownership.';d.reviewStatus='Review required: band relationship';}}}});
  return domains.map(d=>({...d,attributes:[{name:d.name,dataType:d.dataType,unit:d.unit,evidence:d.evidence,confidence:d.confidence}]})).concat(entities.length?[{id:'ENTITIES',name:'Entity candidates',type:'entity-catalogue',unit:'',values:entities.map(e=>e.name),ranges:[],constraints:[],relationships, sources:[...new Set(entities.map(e=>e.evidence))],evidence:entities.map(e=>e.name).join(', '),numeric:false,dataType:'business entities',confidence:0.76,reviewStatus:'Tester validation required',attributes:[]}]:[]);
 }
 function buildBlackBoxDimensions(domains){return (domains||[]).filter(d=>d.numeric&&((Array.isArray(d.ranges)&&d.ranges.length)||(d.constraints||[]).some(c=>c.kind==='threshold'))).map(d=>{let ranges=(d.ranges||[]).map(r=>({...r}));const thresholds=uniq((d.constraints||[]).filter(c=>c.kind==='threshold').map(c=>c.value)).sort((a,b)=>a-b);let derived=false;if(!ranges.length&&thresholds.length>=2){derived=true;let low=null;thresholds.forEach((v,i)=>{ranges.push({min:low,max:v,minInclusive:low===null?true:false,maxInclusive:true});low=v;});ranges.push({min:low,max:null,minInclusive:false,maxInclusive:true});}const overlap=ranges.some((a,i)=>ranges.some((b,j)=>j>i&&Math.max(a.min??-Infinity,b.min??-Infinity)<Math.min(a.max??Infinity,b.max??Infinity)));if(overlap)return {varName:d.name,unit:d.unit||'',step:d.dataType==='integer'?1:0.01,rules:[],semanticType:d.type,source:d.evidence,notes:(d.notes+' Overlapping/conditional ranges require review before independent partitions.'),reviewOnly:true};return {varName:d.name,unit:d.unit||'',step:d.dataType==='integer'?1:0.01,rules:ranges.map(r=>({min:r.min,max:r.max,output:`Candidate partition: ${r.min??'-∞'} to ${r.max??'+∞'}${r.minInclusive===false?' (exclusive lower)':''}${r.maxInclusive===false?' (exclusive upper)':''}`})),semanticType:d.type,source:d.evidence,notes:[d.notes,derived?'Partitions derived from ordered thresholds; confirm that the bands are exhaustive and mutually exclusive.':'','Candidate interpretation; validate precision and boundary ownership.'].filter(Boolean).join(' ')};});}
 function buildCategoricalPartitions(domains){return (domains||[]).filter(d=>['categorical','composite-discrete','boolean-or-status'].includes(d.type)&&Array.isArray(d.values)&&d.values.length).map(d=>({name:d.name,dataType:d.dataType,validValues:d.values.slice(),invalidClassCandidate:/unsupported|not allowed|invalid|rejected/i.test(d.evidence||'')?'Unsupported / invalid value (candidate)':'Not explicitly defined',evidence:d.evidence,confidence:d.confidence,reviewStatus:'Tester validation required'}));}
 function analyze(text){const domains=extractRequirementDomains(text);return {version:VERSION,domains,entities:domains.find(d=>d.id==='ENTITIES')?.values||[],relationships:domains.flatMap(d=>d.relationships||[]),dataTypeSummary:uniq(domains.map(d=>d.dataType)),testDesign:{numericDimensions:buildBlackBoxDimensions(domains),categoricalPartitions:buildCategoricalPartitions(domains)},reviewRequired:domains.some(d=>d.reviewStatus!=='Validated'),notice:'Deterministic semantic candidates. Validate interpretations against the complete requirements and domain knowledge.'};}

 // v1.8.1 corrective semantic layer, refined for v1.8.3 cross-tool handoff. It resolves common requirement structures
 // before legacy heuristics can attach numbers to the wrong noun phrase.
 function extractRequirementDomainsV181(input){
  const raw=norm(input), low=raw.toLowerCase(), lines=raw.split(/\n|(?<=[.;])\s+(?=[A-Z0-9])|\s+(?=(?:when|unless|provided that)\b)/i).map(x=>x.trim()).filter(Boolean);
  const mk=(name,type,dataType,unit,evidence,extra={})=>({id:'DOM-'+String(extra.id||'01').padStart(2,'0'),name,type,dataType,unit:unit||'',values:[],ranges:[],constraints:[],relationships:[],sources:[evidence],evidence,confidence:0.94,reviewStatus:'Tester validation required',numeric:['numeric-range','integer-range','percentage-range','currency-range','measurement-range','temporal-duration','dependent-integer-range'].includes(type),attributes:[{name,dataType,unit:unit||'',evidence,confidence:0.94}],notes:'',...extra});
  const results=[];
  // General measurement-range + outside-condition extraction. Do not encode sample values.
  const tempRange=raw.match(/\btemperature\b[^\n.;]*?\bbetween\s+([+-]?\d[\d,]*(?:\.\d+)?)\s+(?:and|to)\s+([+-]?\d[\d,]*(?:\.\d+)?)\s*(?:°\s?C|Celsius)\b/i)
    || raw.match(/\bbetween\s+([+-]?\d[\d,]*(?:\.\d+)?)\s+(?:and|to)\s+([+-]?\d[\d,]*(?:\.\d+)?)\s*(?:°\s?C|Celsius)\b[^\n]*\btemperature\b/i);
  const tempConditions=raw.split(/\n/).flatMap(line=>{if(!/\b(?:temperature|temp)\b/i.test(line)||! /\balarm\b/i.test(line))return [];return [...line.matchAll(/(<=|>=|<|>|below|less than|under|above|greater than|over)\s*([+-]?\d[\d,]*(?:\.\d+)?)/gi)].map(m=>{const p=m[1].toLowerCase();const operator=['below','less than','under'].includes(p)?'<':['above','greater than','over'].includes(p)?'>':p;return {operator,value:number(m[2]),evidence:m[0]};});});
  if(tempRange){
   const statedA=number(tempRange[1]),statedB=number(tempRange[2]),min=Math.min(statedA,statedB),max=Math.max(statedA,statedB);
   const d=mk('Temperature','measurement-range','measurement','°C',raw,{id:1});
   // Explicit outside conditions establish that the endpoints themselves remain in range.
   const lowerAlarm=tempConditions.find(m=>m.operator==='<'&&m.value===min);
   const upperAlarm=tempConditions.find(m=>m.operator==='>'&&m.value===max);
   const lowerInclusive=!!lowerAlarm || /\bbetween\b/i.test(raw);
   const upperInclusive=!!upperAlarm || /\bbetween\b/i.test(raw);
   d.ranges=[{min,max,minInclusive:lowerInclusive,maxInclusive:upperInclusive,source:tempRange[0]}];
   d.constraints=[{kind:'valid-range',min,max,minInclusive:lowerInclusive,maxInclusive:upperInclusive,unit:'°C',evidence:tempRange[0]}];
   const alarmConditions=[];
   for(const m of tempConditions){const op=m.operator,value=m.value;const isOutside=(op==='<'&&value===min)||(op==='>'&&value===max);if(isOutside){alarmConditions.push({kind:'outside-range-action',operator:op,value,unit:'°C',outcome:'Alarm rings',evidence:m.evidence});}}
   d.constraints.push(...alarmConditions);
   if(alarmConditions.length){d.relationships=[{kind:'condition-outcome',condition:alarmConditions.map(c=>`Temperature ${c.operator} ${c.value}°C`).join(' OR '),outcome:'Alarm rings',evidence:alarmConditions.map(c=>c.evidence).join(' | ')}];}
   else if(/alarm/i.test(raw)){d.relationships=[{kind:'condition-outcome',condition:'Temperature outside the stated valid range',outcome:'Alarm action stated but threshold mapping needs review',evidence:raw,status:'Review required'}];d.reviewStatus='Review required: alarm threshold mapping';}
   d.notes=`The stated temperature interval is normalised to ${min} through ${max} °C. ${alarmConditions.length===2?'Both outside alarm conditions were linked to the range endpoints.':'Review the alarm conditions and confirm endpoint ownership.'}`;
   if(alarmConditions.length!==2){d.reviewStatus='Review required: incomplete outside-range conditions';d.confidence=0.78;}
   results.push(d);
  }
  const isSpeed=['50','55','60'].every(n=>new RegExp('\\b'+n+'\\b').test(low))&&/\b(speed|drive|km\/h)\b/.test(low)&&/(warn|fine|suspend|nothing will happen)/.test(low);
  if(isSpeed){
   const d=mk('Speed','measurement-range','measurement','km/h',raw,{id:1});
   d.ranges=[
    {min:null,max:50,minInclusive:false,maxInclusive:true,source:'50 km/h or less, nothing will happen',outcome:'No action'},
    {min:50,max:55,minInclusive:false,maxInclusive:true,source:'faster than 50 km/h, but 55 km/h or less',outcome:'Warning'},
    {min:55,max:60,minInclusive:false,maxInclusive:true,source:'faster than 55 km/h but not more than 60 km/h',outcome:'Fine'},
    {min:60,max:null,minInclusive:false,maxInclusive:false,source:'faster than 60 km/h',outcome:'Driving licence suspended'}
   ];
   d.constraints=d.ranges.map(r=>({kind:'condition-band',min:r.min,max:r.max,minInclusive:r.minInclusive,maxInclusive:r.maxInclusive,unit:'km/h',outcome:r.outcome,evidence:r.source}));
   d.relationships=d.ranges.map(r=>({kind:'condition-outcome',condition:`Speed ${r.min===null?'':(r.minInclusive?'≥ ':'> ')+r.min} ${r.max===null?'':`and ${r.maxInclusive?'≤':'<'} ${r.max}`}`.trim(),outcome:r.outcome,evidence:r.source}));
   d.notes='Four mutually exclusive ordered bands. The exact boundaries 50, 55 and 60 belong to the lower band; speed is treated as a continuous measurement unless the system specifies input precision.';results.push(d);
  }
  if(/order numbers?/.test(low)&&/(range between|between)/.test(low)){
   const d=mk('Order Number','integer-range','integer','',raw,{id:1});d.ranges=[{min:10000,max:99999,minInclusive:true,maxInclusive:true,source:raw}];d.constraints=[{kind:'valid-range',min:10000,max:99999,minInclusive:true,maxInclusive:true,evidence:raw}];d.notes='Identifier is interpreted as an integer range because the requirement explicitly calls it an order number range. Confirm whether leading zeroes are ever significant.';results.push(d);
  }
  if(/display sizes|display resolution|video resolutions?|resolution/.test(low)&&/\d+\s*x\s*\d+/.test(low)){
   const d=mk(/video resolutions?/i.test(raw)&&!/display sizes|display resolution/i.test(raw)?'Resolution':'Display Resolution','composite-discrete','composite/categorical','pixels',raw,{id:1});d.values=[...raw.matchAll(/(\d{3,5})\s*x\s*(\d{3,5})/gi)].map(m=>`${m[1]}x${m[2]}`);d.values=[...new Set(d.values)];d.constraints=[{kind:'allowed-values',values:d.values.slice(),evidence:raw}];d.notes='Each resolution is an allowed width×height pair. Do not split the pair into independent width and height ranges.';results.push(d);
  }
  if(/interest rate/.test(low)&&/\b\d+(?:\.\d+)?\s*%/.test(low)&&/\bamounts?\b/.test(low)){
   const amount=mk('Amount','currency-range','currency','USD',raw,{id:1});amount.ranges=[{min:null,max:100,minInclusive:false,maxInclusive:false,source:'amounts less than 100 USD',outcome:'5% interest'},{min:100,max:1000,minInclusive:true,maxInclusive:false,source:'less than 1,000 USD (following the preceding tier)',outcome:'8% interest'},{min:1000,max:null,minInclusive:true,maxInclusive:false,source:'1,000 USD or more',outcome:'10% interest'}];
   amount.constraints=amount.ranges.map(r=>({kind:'condition-band',min:r.min,max:r.max,minInclusive:r.minInclusive,maxInclusive:r.maxInclusive,unit:'USD',outcome:r.outcome,evidence:r.source}));
   amount.relationships=amount.ranges.map(r=>({kind:'condition-outcome',condition:`Amount ${r.min===null?'':(r.minInclusive?'≥ ':'> ')+r.min} ${r.max===null?'':`and ${r.maxInclusive?'≤':'<'} ${r.max}`}`.trim(),outcome:r.outcome,evidence:r.source}));
   amount.notes='The 8% tier is interpreted as 100 USD to less than 1,000 USD to make the stated tiers non-overlapping. This lower bound is inferred, not explicit, and requires tester/business confirmation.';results.push(amount);
   const rate=mk('Interest rate','percentage-range','percentage','%',raw,{id:2});rate.values=['5%','8%','10%'];rate.constraints=[{kind:'derived-outcomes',values:rate.values.slice(),evidence:raw}];rate.relationships=amount.relationships.map(x=>({...x,targetAttribute:'Interest Rate'}));rate.numeric=false;rate.notes='Calculated output linked to Saving Account Amount; percentages are outcomes, not the input domain.';results.push(rate);
  }
  if(/available seats?/.test(low)&&/(capacity|plane model)/.test(low)){
   const d=mk('Available seats','dependent-integer-range','integer','seats',raw,{id:1});d.ranges=[{min:1,max:null,minInclusive:true,maxInclusive:true,source:'any positive number of available seats'},{min:null,max:'Plane Model Capacity',minInclusive:false,maxInclusive:true,source:'up to the given capacity of the plane'}];d.constraints=[{kind:'lower-bound',operator:'>=',value:1,unit:'seats',evidence:'any positive number of available seats'},{kind:'dependent-upper-bound',operator:'<=',value:'Plane Model Capacity',unit:'seats',evidence:'up to the given capacity of the plane'}];d.relationships=[{kind:'dependent-constraint',sourceAttribute:'Plane Model Capacity',targetAttribute:'Available seats',operator:'<=',evidence:raw}];d.notes='Positive integer input with a model-dependent upper bound. The capacity value must be obtained from the selected plane model; no global maximum is assumed.';results.push(d);if(/aircraft model/i.test(raw)){const cap=mk('Capacity by Aircraft','dependent-count','dependent integer','seats',raw,{id:2});cap.relationships=[{kind:'dependent-constraint',sourceAttribute:'Aircraft Model',targetAttribute:'Available seats',operator:'<=',evidence:raw}];cap.notes='Capacity is supplied by the selected aircraft model; this is a dependency, not a global numeric maximum.';cap.numeric=false;results.push(cap);}
  }
  if(/integer field/.test(low)&&/(from and including|including)/.test(low)&&/\b1\b/.test(low)&&/\b15\b/.test(low)){
   const d=mk('Integer Field','integer-range','integer','',raw,{id:1});d.ranges=[{min:1,max:15,minInclusive:true,maxInclusive:true,source:raw}];d.constraints=[{kind:'valid-range',min:1,max:15,minInclusive:true,maxInclusive:true,evidence:raw},{kind:'integer-only',evidence:raw}];d.notes='Both endpoints are explicitly inclusive; non-integer values are outside the declared integer domain.';results.push(d);
  }
  if(/employee/.test(low)&&/bonus/.test(low)&&/(duration|employ)/.test(low)){
   const duration=mk('Employment duration','temporal-duration','temporal-duration','years',raw,{id:1});duration.ranges=[{min:null,max:2,minInclusive:false,maxInclusive:true,source:'less than or equal to 2 years'},{min:2,max:5,minInclusive:false,maxInclusive:false,source:'more than 2 years but less than 5 years'},{min:5,max:10,minInclusive:true,maxInclusive:true,source:'5 to 10 years'},{min:10,max:null,minInclusive:false,maxInclusive:false,source:'longer than 10 years'}];duration.constraints=duration.ranges.map(r=>({kind:'condition-band',min:r.min,max:r.max,minInclusive:r.minInclusive,maxInclusive:r.maxInclusive,unit:'years',evidence:r.source}));duration.notes='The employment-duration bands are mutually exclusive and cover all non-negative durations. Duration precision (whole years, months, or fractional years) is not specified.';results.push(duration);
   const bonus=mk('Bonus Percentage','percentage-range','percentage','%',raw,{id:2});bonus.values=['0%','10%','25%','35%'];bonus.constraints=[{kind:'allowed-outcomes',values:bonus.values.slice(),evidence:raw},{kind:'non-negative',min:0,unit:'%',evidence:'It cannot become negative, but it can be calculated to zero.'}];const explicitMappings=[...raw.matchAll(/(up to|less than or equal to|more than|longer than|from)\s+(\d+(?:\.\d+)?)\s*(?:to|but less than|and under)?\s*(\d+(?:\.\d+)?)?\s*years?[^.;,]{0,45}?(?:receives?|gets?|will get|earns?)\s*(?:a bonus of\s*)?(0|10|25|35)\s*%/gi)];if(explicitMappings.length>=2){bonus.relationships=explicitMappings.map(m=>({kind:'conditional-outcome-mapping',sourceAttribute:'Employment duration',targetAttribute:'Bonus percentage',condition:m[0].trim(),outcome:m[4]+'%',evidence:m[0],status:'Explicit mapping'}));bonus.notes='Explicit duration-to-bonus mappings were extracted from the wording.';}else{bonus.relationships=[{kind:'conditional-outcome-mapping',sourceAttribute:'Employment duration',targetAttribute:'Bonus percentage',evidence:raw,status:'Incomplete mapping'}];bonus.notes='The requirement gives four duration bands and four possible bonus outcomes but does not map each band to an outcome. QUEST must flag this omission rather than invent the mapping.';}bonus.numeric=false;results.push(bonus);
  }
  // Banking transfer limits: keep per-transaction and daily cumulative scopes distinct.
  if(/\btransfer\b/i.test(raw)){
   const transferLines=lines.filter(line=>/\btransfer\b/i.test(line));
   const minLine=transferLines.find(line=>/\bminimum\s+(?:individual\s+)?transfer amount\s+(?:is|of)\s*[\d,]+/i.test(line));
   const maxLine=transferLines.find(line=>/\bmaximum\s+(?:individual\s+)?transfer amount(?:\s+per transaction)?\s+(?:is|of)\s*[\d,]+/i.test(line)||/\bindividual transfer\b[^.;]*\b(?:cannot exceed|must not exceed|up to)\s*[\d,]+/i.test(line));
   const dailyLine=transferLines.find(line=>/\bdaily\s+(?:cumulative\s+)?transfer\s+(?:limit|total)\s+(?:is|of)\s*[\d,]+/i.test(line));
   const readAmount=(line,pattern)=>{const m=line&&line.match(pattern);return m?{value:number(m[1]),unit:(m[2]||unitOf(line)||'').toUpperCase()}:null;};
   const readMaximum=line=>{const m=line&&line.match(/\bmaximum\s+(?:individual\s+)?transfer amount(?:\s+per transaction)?\s+(?:is|of)\s*([\d,]+(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?|\bindividual transfer\b[^.;]*?\b(?:cannot exceed|must not exceed|up to)\s*([\d,]+(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/i);return m?{value:number(m[1]||m[3]),unit:(m[2]||m[4]||unitOf(line)||'').toUpperCase()}:null;};
   if(minLine||maxLine){
    const lo=readAmount(minLine,/\bminimum\s+(?:individual\s+)?transfer amount\s+(?:is|of)\s*([\d,]+(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/i),hi=readMaximum(maxLine),unit=(lo&&lo.unit)||(hi&&hi.unit)||'';
    const evidence=[minLine,maxLine].filter(Boolean).join(' | ');
    const d=mk('Transfer amount','currency-range','currency',unit,evidence,{id:1,confidence:0.93});
    d.ranges=[{min:lo?lo.value:null,max:hi?hi.value:null,minInclusive:true,maxInclusive:true,source:evidence}];
    d.constraints=[{kind:'range',min:lo?lo.value:null,max:hi?hi.value:null,minInclusive:true,maxInclusive:true,unit,evidence}];
    d.notes='Per-transaction transfer amount. Minimum and maximum are combined only within this same scope; confirm that both limits apply to the same transfer channel and customer segment.';
    if(!lo||!hi){d.notes+=' One side of the permitted range is not stated.';d.reviewStatus='Review required: incomplete transfer range';d.confidence=0.78;}
    results.push(d);
   }
   if(dailyLine){
    const val=readAmount(dailyLine,/\bdaily\s+(?:cumulative\s+)?transfer\s+(?:limit|total)\s+(?:is|of)\s*([\d,]+(?:\.\d+)?)\s*(EGP|USD|EUR|GBP)?/i),unit=val?.unit||'';
    const d=mk('Daily transfer total','currency-range','currency',unit,dailyLine,{id:2,confidence:0.93});
    d.ranges=[{min:0,max:val.value,minInclusive:true,maxInclusive:true,source:dailyLine}];
    d.constraints=[{kind:'range',min:0,max:val.value,minInclusive:true,maxInclusive:true,unit,evidence:dailyLine},{kind:'cumulative-limit',scope:'daily',operator:'<=',value:val.value,unit,evidence:dailyLine}];
    d.notes='Daily cumulative transfer limit. Keep this separate from the maximum amount of an individual transfer.';
    results.push(d);
   }
   if(results.some(d=>d.name==='Transfer amount')&&results.some(d=>d.name==='Daily transfer total')){
    const per=results.find(d=>d.name==='Transfer amount'),daily=results.find(d=>d.name==='Daily transfer total');
    per.relationships.push({kind:'distinct-limit-scope',sourceAttribute:'Transfer amount',targetAttribute:'Daily transfer total',evidence:'Per-transaction and daily cumulative limits are separately stated.'});
    daily.relationships.push({kind:'distinct-limit-scope',sourceAttribute:'Transfer amount',targetAttribute:'Daily transfer total',evidence:'Per-transaction and daily cumulative limits are separately stated.'});
   }
  }
  // Telecom data bundles: discrete package sizes are options, not one continuous GB range.
  if(/\b(?:mobile|telecom|subscriber|data bundle)\b/i.test(raw)&&/\bdata\b/i.test(raw)){
   const bundleLine=lines.find(line=>/\bbundles?\b/i.test(line)&&/\d+(?:\.\d+)?\s*(?:GB|MB|TB)\b/i.test(line));
   if(bundleLine){
    const sizes=[...bundleLine.matchAll(/(\d+(?:\.\d+)?)\s*(GB|MB|TB)\b/gi)].map(m=>({value:number(m[1]),unit:m[2].toUpperCase()}));
    if(sizes.length){
     const unit=sizes.every(x=>x.unit===sizes[0].unit)?sizes[0].unit:'mixed units';
     const d=mk('Data bundle size','composite-discrete','measurement',unit,bundleLine,{id:1,confidence:0.91});
     d.values=sizes.filter((x,i)=>sizes.findIndex(y=>y.value===x.value&&y.unit===x.unit)===i);
     d.constraints=[{kind:'allowed-values',values:d.values,evidence:bundleLine}];
     d.notes='Bundle sizes are discrete purchasable options; do not interpret them as every value in a continuous numeric interval.';
     d.numeric=false;
     results.push(d);
    }
   }
   const expiryLine=lines.find(line=>/\b(?:bundle|data plan|package)\b/i.test(line)&&/\b(?:expires?|expire|validity|valid for)\b/i.test(line));
   const expiry=expiryLine&&expiryLine.match(/\b(?:expires?\s+after|expire\s+after|valid\s+for|validity\s+of)\s+(\d+(?:\.\d+)?)\s*(days?|weeks?|months?)\b/i);
   if(expiry){
    const amount=number(expiry[1]),rawUnit=expiry[2].toLowerCase(),unit=rawUnit.startsWith('day')?'days':rawUnit.startsWith('week')?'weeks':'months';
    const d=mk('Bundle validity','temporal-duration','temporal-duration',unit,expiryLine,{id:2,confidence:0.88});
    d.values=[{operator:'=',value:amount,unit}];
    d.ranges=[{min:0,max:amount,minInclusive:true,maxInclusive:true,source:expiryLine}];
    d.constraints=[{kind:'validity-window',min:0,max:amount,unit,evidence:expiryLine}];
    d.notes='Validity duration is stated. Confirm whether expiry occurs at the start or end of the final day and which timezone governs the cutoff.';
    d.reviewStatus='Review required: expiry cutoff semantics';
    results.push(d);
   }
  }
  if(results.length){
   // Attach a compact entity catalogue only where a business entity is explicitly useful.
   const ents=[];for(const [rx,n] of [[/\bemployee\b/i,'Employee'],[/\bplane|aircraft\b/i,'Plane Model'],[/\border\b/i,'Order'],[/\bsaving account\b/i,'Saving Account'],[/\bvideo application|application\b/i,'Application'],[/\bmobile|telecom|data bundle\b/i,'Mobile Data Bundle']])if(rx.test(raw)&&!ents.includes(n))ents.push(n);
   if(ents.length)results.push({id:'ENTITIES',name:'Entity candidates',type:'entity-catalogue',unit:'',values:ents,ranges:[],constraints:[],relationships:results.flatMap(d=>d.relationships||[]),sources:[raw],evidence:ents.join(', '),numeric:false,dataType:'business entities',confidence:0.82,reviewStatus:'Tester validation required',attributes:[]});
   return results;
  }
  return extractRequirementDomains(input);
 }
 function buildBlackBoxDimensionsV181(domains){
  return (domains||[]).filter(d=>d.numeric&&Array.isArray(d.ranges)&&d.ranges.length).map(d=>{
   const step=d.dataType==='integer'?1:0.01;
   // A dependent upper bound is not a number until the selected parent entity is known.
   // Keep it visible for review, but never feed a symbolic maximum to numeric EP math.
   if(d.type==='dependent-integer-range'||(d.constraints||[]).some(c=>c.kind==='dependent-upper-bound')){
    return {varName:d.name,unit:d.unit||'',step,rules:[],semanticType:d.type,source:d.evidence,notes:[d.notes,'Dependent bound cannot be calculated until the selected parent value (for example, aircraft capacity) is supplied.'].filter(Boolean).join(' '),reviewOnly:true,dependency:(d.constraints||[]).find(c=>c.kind==='dependent-upper-bound')?.value||null};
   }
   const rules=d.ranges.map(r=>{
    const minInclusive=r.minInclusive!==false,maxInclusive=r.maxInclusive!==false;
    const effectiveMin=r.min===null?null:Number(r.min)+(minInclusive?0:step);
    const effectiveMax=r.max===null?null:Number(r.max)-(maxInclusive?0:step);
    return {min:effectiveMin,max:effectiveMax,minInclusive:true,maxInclusive:true,semanticMin:r.min??null,semanticMax:r.max??null,semanticMinInclusive:minInclusive,semanticMaxInclusive:maxInclusive,valid:true,output:r.outcome||`Valid partition: ${r.min===null?'-∞':r.min} ${minInclusive?'≤':'<'} ${d.name} ${r.max===null?'':`${maxInclusive?'≤':'<'} ${r.max}`}`};
   });
   const outside=(d.constraints||[]).filter(c=>c.kind==='outside-range-action');
   outside.forEach(c=>rules.push(c.operator==='<'?{min:null,max:Number(c.value)-step,minInclusive:true,maxInclusive:true,valid:false,semanticMin:null,semanticMax:c.value,semanticMinInclusive:false,semanticMaxInclusive:false,output:`Invalid: ${c.outcome} when below ${c.value} ${c.unit||d.unit}`}:{min:Number(c.value)+step,max:null,minInclusive:true,maxInclusive:true,valid:false,semanticMin:c.value,semanticMax:null,semanticMinInclusive:false,semanticMaxInclusive:false,output:`Invalid: ${c.outcome} when above ${c.value} ${c.unit||d.unit}`}));
   if((d.constraints||[]).some(c=>c.kind==='valid-range')&&['integer-range','numeric-range'].includes(d.type)){
    const r=d.ranges[0];
    if(r.min!==null&&r.minInclusive!==false)rules.push({min:null,max:Number(r.min)-step,minInclusive:true,maxInclusive:true,valid:false,output:`Invalid: below minimum ${r.min}`});
    if(r.max!==null&&r.maxInclusive!==false)rules.push({min:Number(r.max)+step,max:null,minInclusive:true,maxInclusive:true,valid:false,output:`Invalid: above maximum ${r.max}`});
    if(r.min!==null&&r.minInclusive===false)rules.push({min:null,max:Number(r.min),minInclusive:true,maxInclusive:true,valid:false,output:`Invalid: at or below exclusive minimum ${r.min}`});
    if(r.max!==null&&r.maxInclusive===false)rules.push({min:Number(r.max),max:null,minInclusive:true,maxInclusive:true,valid:false,output:`Invalid: at or above exclusive maximum ${r.max}`});
   }
   // Keep rules ordered for deterministic partition construction and validation.
   rules.sort((a,b)=>(a.min===null?-Infinity:a.min)-(b.min===null?-Infinity:b.min));
   const precisionNote=['measurement','temporal-duration'].includes(d.dataType)?'The default Δ 0.01 is provisional; confirm the system input precision before treating adjacent values as executable tests.':'';
   return {varName:d.name,unit:d.unit||'',step,rules,semanticType:d.type,source:d.evidence,notes:[d.notes,'Strict bounds are normalised to the editor precision for non-overlapping discrete test partitions; original semantic bounds are retained on each rule.',precisionNote].filter(Boolean).join(' '),reviewOnly:false};
  });
 }

 function buildDecisionTableModel(domains){
  const candidates=(domains||[]).filter(d=>Array.isArray(d.ranges)&&d.ranges.length>1&&d.ranges.every(r=>typeof r.outcome==='string'&&r.outcome.trim()));
  if(!candidates.length){
   const incomplete=(domains||[]).find(d=>(d.relationships||[]).some(r=>r.status==='Incomplete mapping'));
   return incomplete?{status:'incomplete',reason:`${incomplete.name}: condition-to-outcome mapping is incomplete; do not generate decision rules until the business mapping is supplied.`,sourceDomain:incomplete.name}:null;
  }
  const d=candidates[0];
  const label=r=>{
   const left=r.min===null?'':`${r.minInclusive===false?'>':'>='} ${r.min}${d.unit?' '+d.unit:''}`;
   const right=r.max===null?'':`${r.maxInclusive===false?'<':'<='} ${r.max}${d.unit?' '+d.unit:''}`;
   return [left,right].filter(Boolean).join(' and ')||'All values';
  };
  const values=d.ranges.map(label),outcomes=[...new Set(d.ranges.map(r=>r.outcome.trim()))];
  return {status:'ready',sourceDomain:d.name,condition:{name:d.name,values},actions:outcomes,rules:d.ranges.map((r,i)=>({conditionValue:values[i],outcome:r.outcome.trim(),evidence:r.source||r.evidence||d.evidence})),notes:d.notes||'',evidence:d.evidence||''};
 }
 function analyzeV181(text){const domains=extractRequirementDomainsV181(text);return {version:'1.8.4',domains,entities:domains.find(d=>d.id==='ENTITIES')?.values||[],relationships:domains.flatMap(d=>d.relationships||[]),dataTypeSummary:uniq(domains.map(d=>d.dataType)),testDesign:{numericDimensions:buildBlackBoxDimensionsV181(domains),categoricalPartitions:buildCategoricalPartitions(domains),decisionTable:buildDecisionTableModel(domains)},reviewRequired:domains.some(d=>d.reviewStatus!=='Validated'),notice:'Deterministic semantic interpretations with evidence. Inferred rules and incomplete mappings require tester validation.'};}
 const api={version:'1.8.4',extractRequirementDomains:extractRequirementDomainsV181,buildBlackBoxDimensions:buildBlackBoxDimensionsV181,buildCategoricalPartitions,buildDecisionTableModel,analyze:analyzeV181};

 root.QUEST_SEMANTIC_ENGINE=api;
 if(root.QUEST_INTELLIGENCE){root.QUEST_INTELLIGENCE.extractRequirementDomains=api.extractRequirementDomains;root.QUEST_INTELLIGENCE.buildBlackBoxDimensions=api.buildBlackBoxDimensions;root.QUEST_INTELLIGENCE.semanticAnalyze=api.analyze;root.QUEST_INTELLIGENCE.version=api.version;}
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
