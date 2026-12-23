const { chromium } = require('playwright');
const pages = [
  'analysis-suite.html','project-portfolio.html',
  'tools/base-choice.html','tools/black-box-techniques-lab.html','tools/checklist-workbench.html',
  'tools/crud-testing.html','tools/decision-table.html','tools/exploratory-testing-workbench.html',
  'tools/metamorphic-testing.html','tools/pairwise-all-pairs.html','tools/random-test-data.html',
  'tools/rbt-register.html','tools/state-transition.html'
];
(async()=>{
 const browser=await chromium.launch({headless:true}), failures=[];
 let checks=0;
 const check=(name,ok,detail='')=>{checks++;console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name)};
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  for(const path of pages){
   for(const vp of [{width:1440,height:900,label:'desktop'},{width:390,height:844,label:'mobile'}]){
    await page.setViewportSize({width:vp.width,height:vp.height});
    await page.goto('http://127.0.0.1:4173/'+path,{waitUntil:'networkidle'});
    await page.waitForSelector('#quest-suite-global-header');
    await page.evaluate(()=>window.scrollTo(0,900));
    await page.waitForTimeout(120);
    const data=await page.evaluate(()=>{
     const global=document.getElementById('quest-suite-global-header');
     const globalRect=global.getBoundingClientRect();
     const selectors=['#testpro-sticky-toolbar','#quest-charter-sticky-toolbar','#quest-r2q-sticky-toolbar','.quest-master-header','body > header:not(#quest-suite-global-header)'];
     const found=new Map();
     for(const selector of selectors) for(const el of document.querySelectorAll(selector)){
      const cs=getComputedStyle(el);
      if(cs.position==='sticky'||cs.position==='fixed'){
       const r=el.getBoundingClientRect();
       const naturalTop=r.top+scrollY;
       const threshold=Math.max(0,naturalTop-globalRect.bottom);
       found.set(el,{selector,position:cs.position,cssTop:cs.top,top:r.top,bottom:r.bottom,height:r.height,naturalTop,threshold,tag:el.tagName,id:el.id,cls:typeof el.className==='string'?el.className:''});
      }
     }
     return {scrollY:scrollY,global:{top:globalRect.top,bottom:globalRect.bottom,height:globalRect.height,position:getComputedStyle(global).position},candidates:[...found.values()],documentWidth:document.documentElement.scrollWidth,viewport:innerWidth};
    });
    check(path+' '+vp.label+': shared header is sticky at viewport top',data.global.position==='sticky'&&Math.abs(data.global.top)<=1,JSON.stringify(data.global));
    check(path+' '+vp.label+': no horizontal overflow',data.documentWidth<=data.viewport+1,JSON.stringify({documentWidth:data.documentWidth,viewport:data.viewport}));
    for(const c of data.candidates){
     const reached=c.position==='fixed'||data.scrollY>=c.threshold-2;
     const isExpected=reached?Math.abs(c.top-data.global.bottom)<=2:Math.abs((c.top+data.scrollY)-c.naturalTop)<=2;
     check(path+' '+vp.label+': '+(c.id||c.cls||c.tag)+(reached?' sticks directly below shared header':' remains in flow before sticky threshold'),isExpected,JSON.stringify({candidate:c,globalBottom:data.global.bottom,scrollY:data.scrollY,reached}));
    }
   }
  }
 }catch(e){console.error(e);failures.push(e.message)}
 finally{await browser.close()}
 console.log(`D07 sticky-header checks: ${checks-failures.length}/${checks} passed.`);
 if(failures.length){console.error('D07 validation failed: '+failures.join('; '));process.exit(1)}
 console.log('All D07 cross-tool sticky-header checks passed.');
})();
