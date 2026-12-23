const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true}),failures=[],errors=[];
 const check=(name,ok,detail='')=>{console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name)};
 const context=await browser.newContext(),page=await context.newPage({viewport:{width:1440,height:900}});
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('http://127.0.0.1:4173/requirements-intelligence.html',{waitUntil:'networkidle'});
  await page.waitForTimeout(250);
  const standalone=await page.evaluate(()=>({url:location.href,topLevel:self===top,header:!!document.getElementById('quest-suite-global-header'),identity:document.querySelector('#quest-suite-global-header .qsg-work-product')?.textContent.trim(),position:document.getElementById('quest-suite-global-header')?getComputedStyle(document.getElementById('quest-suite-global-header')).position:null,links:[...document.querySelectorAll('#quest-suite-global-header a')].map(a=>a.textContent.trim()),version:document.querySelector('#quest-suite-global-header .qsg-version')?.textContent.trim()}));
  console.log('R2Q standalone runtime: '+JSON.stringify(standalone));
  check('R2Q standalone page injects the shared QUEST header',standalone.topLevel&&standalone.header,JSON.stringify(standalone));
  check('R2Q shared header identifies the R2Q work product',!!standalone.identity&&/Requirements-to-Quality-Engineering Intelligence|R2Q/i.test(standalone.identity),JSON.stringify(standalone));
  check('R2Q shared header contains Home, Tools and Projects navigation',['Home','Tools','Projects'].every(x=>standalone.links.includes(x)),JSON.stringify(standalone.links));
  check('R2Q version label is aligned to the package build',standalone.version==='QUEST - TestPRO v7.3.56',standalone.version||'missing');
  await page.evaluate(()=>window.scrollTo(0,700));await page.waitForTimeout(150);
  const sticky=await page.locator('#quest-suite-global-header').evaluate(e=>({top:e.getBoundingClientRect().top,position:getComputedStyle(e).position}));
  check('R2Q shared header remains sticky during scrolling',sticky.position==='sticky'&&Math.abs(sticky.top)<=1,JSON.stringify(sticky));
  for(const width of [768,390]){
   await page.setViewportSize({width,height:width===390?844:1024});await page.goto('http://127.0.0.1:4173/requirements-intelligence.html',{waitUntil:'networkidle'});
   const m=await page.evaluate(()=>({header:document.getElementById('quest-suite-global-header')?.getBoundingClientRect().width,viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,identity:document.querySelector('.qsg-work-product')?.textContent.trim()}));
   check('R2Q shared header is present at '+width+'px',!!m.header,JSON.stringify(m));
   check('R2Q has no horizontal overflow at '+width+'px',m.documentWidth<=m.viewport+1,JSON.stringify(m));
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'networkidle'});
  await page.locator('a[href="requirements-intelligence.html"]').click();
  await page.waitForURL('**/requirements-intelligence.html');
  await page.waitForSelector('#quest-suite-global-header');
  check('Home R2Q navigation opens the page with the shared header',await page.locator('#quest-suite-global-header').isVisible());
  // Embedded R2Q intentionally suppresses its duplicate header; parent suite must own the visible header.
  await page.setContent('<!doctype html><html><body style="margin:0"><header id="parent-shell" style="position:sticky;top:0;height:64px;background:#123;color:white">Parent suite shell</header><iframe id="r2q-frame" src="http://127.0.0.1:4173/requirements-intelligence.html" title="Embedded R2Q" style="display:block;width:100%;height:700px;border:0"></iframe></body></html>');
  const frame=page.frameLocator('#r2q-frame');await frame.locator('#r2qPageTitle').waitFor();
  check('Embedded R2Q does not inject a duplicate shared header',await frame.locator('#quest-suite-global-header').count()===0);
  check('Embedded R2Q has a visible parent shell above the iframe',await page.locator('#parent-shell').isVisible());
  check('R2Q browser has no uncaught runtime errors',errors.length===0,JSON.stringify(errors));
 }catch(e){console.error(e);failures.push(e.message)}finally{await browser.close()}
 if(failures.length){console.error('D10 R2Q shared header validation failed: '+failures.join('; '));process.exit(1)}
 console.log('All D10 R2Q shared-header checks passed.');
})();
