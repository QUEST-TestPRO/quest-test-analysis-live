const { chromium } = require('playwright');
const pages = [
  'analysis-suite.html','project-portfolio.html',
  'tools/base-choice.html','tools/black-box-techniques-lab.html','tools/checklist-workbench.html',
  'tools/crud-testing.html','tools/decision-table.html','tools/exploratory-testing-workbench.html',
  'tools/metamorphic-testing.html','tools/pairwise-all-pairs.html','tools/random-test-data.html',
  'tools/rbt-register.html','tools/state-transition.html'
];
(async()=>{
 const browser=await chromium.launch({headless:true}), failures=[];let checks=0;
 const check=(name,ok,detail='')=>{checks++;console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name)};
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  for(const path of pages) for(const vp of [{width:1440,height:900,label:'desktop'},{width:390,height:844,label:'mobile'}]){
   await page.setViewportSize({width:vp.width,height:vp.height});
   await page.goto('http://127.0.0.1:4173/'+path,{waitUntil:'networkidle'});
   await page.waitForSelector('#quest-suite-global-header');
   const initial=await page.evaluate(()=>{
    const g=document.getElementById('quest-suite-global-header'),selectors=['#testpro-sticky-toolbar','#quest-charter-sticky-toolbar','#quest-r2q-sticky-toolbar','.quest-master-header','body > header:not(#quest-suite-global-header)'],items=[];
    for(const selector of selectors) for(const el of document.querySelectorAll(selector)){
     const cs=getComputedStyle(el);if(cs.position==='sticky'||cs.position==='fixed'){
      const r=el.getBoundingClientRect(),key=el.id||el.className||el.tagName;
      items.push({key,selector,position:cs.position,naturalTop:r.top+scrollY,globalBottom:g.getBoundingClientRect().bottom});
     }
    }
    return items;
   });
   await page.evaluate(()=>window.scrollTo(0,900));await page.waitForTimeout(120);
   const data=await page.evaluate(()=>{
    const g=document.getElementById('quest-suite-global-header'),r=g.getBoundingClientRect(),selectors=['#testpro-sticky-toolbar','#quest-charter-sticky-toolbar','#quest-r2q-sticky-toolbar','.quest-master-header','body > header:not(#quest-suite-global-header)'],items=[];
    for(const selector of selectors) for(const el of document.querySelectorAll(selector)){
     const cs=getComputedStyle(el);if(cs.position==='sticky'||cs.position==='fixed'){
      const b=el.getBoundingClientRect();items.push({key:el.id||el.className||el.tagName,top:b.top,bottom:b.bottom,position:cs.position,cssTop:cs.top});
     }
    }
    return {scrollY,global:{top:r.top,bottom:r.bottom,height:r.height,position:getComputedStyle(g).position},items,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth};
   });
   check(path+' '+vp.label+': shared header is sticky at viewport top',data.global.position==='sticky'&&Math.abs(data.global.top)<=1,JSON.stringify(data.global));
   check(path+' '+vp.label+': no horizontal overflow',data.documentWidth<=data.viewport+1,JSON.stringify({documentWidth:data.documentWidth,viewport:data.viewport}));
   for(const start of initial){
    const current=data.items.find(x=>x.key===start.key);
    if(!current){check(path+' '+vp.label+': '+start.key+' remains present',false);continue;}
    const expectedTop=start.position==='fixed'?data.global.bottom:Math.max(start.naturalTop-data.scrollY,data.global.bottom);
    check(path+' '+vp.label+': '+start.key+' follows consistent sticky offset',Math.abs(current.top-expectedTop)<=2,JSON.stringify({initial:start,current,expectedTop,globalBottom:data.global.bottom,scrollY:data.scrollY}));
   }
  }
 }catch(e){console.error(e);failures.push(e.message)}finally{await browser.close()}
 console.log(`D07 sticky-header checks: ${checks-failures.length}/${checks} passed.`);
 if(failures.length){console.error('D07 validation failed: '+failures.join('; '));process.exit(1)}
 console.log('All D07 cross-tool sticky-header checks passed.');
})();
