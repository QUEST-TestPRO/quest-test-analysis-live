const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const failures=[];
 const check=(name,ok,detail='')=>{console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name);};
 try{
  await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
  await page.waitForSelector('#quest-r2q-sticky-toolbar');
  await page.evaluate(()=>document.fonts?.ready);
  const toolbar=page.locator('#quest-r2q-sticky-toolbar');
  const style=await toolbar.evaluate(e=>{const title=e.querySelector('.r2q-toolbar-title'),actions=e.querySelector('.r2q-toolbar-actions'),version=e.querySelector('.r2q-version-tag');return {background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,position:getComputedStyle(e).position,justify:getComputedStyle(e).justifyContent,titleLeft:title.getBoundingClientRect().left,actionsRight:actions.getBoundingClientRect().right,toolbarRight:e.getBoundingClientRect().right,actionsJustify:getComputedStyle(actions).justifyContent,versionBackground:getComputedStyle(version).backgroundColor,versionColor:getComputedStyle(version).color,versionText:version.textContent};});

  const localMasthead=await page.locator('body>header:not(#quest-standalone-global-header)').evaluate(e=>({background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,border:getComputedStyle(e).borderBottomColor,versionBackground:getComputedStyle(e.querySelector('.version')).backgroundColor,versionColor:getComputedStyle(e.querySelector('.version')).color,backBackground:getComputedStyle(e.querySelector('.back')).backgroundColor,backColor:getComputedStyle(e.querySelector('.back')).color}));
  check('R2Q local masthead uses the approved light palette while global shell stays dark',localMasthead.background==='rgb(255, 255, 255)'&&localMasthead.color==='rgb(23, 54, 93)'&&localMasthead.versionBackground==='rgb(255, 247, 237)'&&localMasthead.versionColor==='rgb(154, 52, 18)'&&localMasthead.backBackground==='rgb(244, 247, 251)'&&localMasthead.backColor==='rgb(23, 54, 93)',JSON.stringify(localMasthead));
  check('Global QUEST shell retains dark navy palette',await page.locator('#quest-standalone-global-header').evaluate(e=>getComputedStyle(e).backgroundImage.includes('linear-gradient')&&getComputedStyle(e).color==='rgb(255, 255, 255)'));

  check('R2Q toolbar matches Base Choice white/navy palette',style.background==='rgb(255, 255, 255)'&&style.color==='rgb(23, 54, 93)',JSON.stringify(style));
  check('R2Q title is left and action group is right aligned',style.justify==='space-between'&&['flex-end','flow-end'].includes(style.actionsJustify)&&Math.abs(style.actionsRight-(style.toolbarRight-18))<2,JSON.stringify(style));
  check('R2Q version pill matches Base Choice orange styling',style.versionBackground==='rgb(255, 247, 237)'&&style.versionColor==='rgb(154, 52, 18)'&&style.versionText.includes('v7.3.53'),JSON.stringify(style));
  check('R2Q toolbar has Load Sample Story and Clear actions',await toolbar.getByRole('button',{name:'Load Sample Story'}).count()===1&&await toolbar.getByRole('button',{name:'Clear',exact:true}).count()===1);
  check('Original in-form action buttons are hidden to avoid duplicates',await page.locator('#sampleButton').evaluate(e=>getComputedStyle(e).display==='none')&&await page.locator('#clearButton').evaluate(e=>getComputedStyle(e).display==='none'));
  await toolbar.getByRole('button',{name:'Load Sample Story'}).click();
  const sample=await page.locator('#requirementsInput').inputValue();
  check('Load Sample Story still populates requirements',sample.includes('renew my passport online'));
  await toolbar.getByRole('button',{name:'Clear',exact:true}).click();
  check('Clear still clears requirements and results',await page.locator('#requirementsInput').inputValue()===''&&await page.locator('#characterCount').innerText().then(t=>t.includes('0 characters')));
  const header=await page.locator('#quest-standalone-global-header').evaluate(e=>({position:getComputedStyle(e).position,bottom:e.getBoundingClientRect().bottom}));
  await page.evaluate(()=>window.scrollTo(0,700));await page.waitForTimeout(150);
  const scrolled=await toolbar.evaluate(e=>({top:e.getBoundingClientRect().top,position:getComputedStyle(e).position}));
  check('Global QUEST header remains sticky',header.position==='sticky');
  check('R2Q compact toolbar remains sticky below global header',scrolled.position==='sticky'&&Math.abs(scrolled.top-header.bottom)<=1,JSON.stringify({header,scrolled}));
  await page.setViewportSize({width:390,height:844});
  await page.reload();await page.waitForSelector('#quest-r2q-sticky-toolbar');
  const mobile=await toolbar.evaluate(e=>({width:e.getBoundingClientRect().width,scrollWidth:e.scrollWidth,viewport:innerWidth}));
  check('Mobile toolbar fits viewport',mobile.width<=mobile.viewport+1&&mobile.scrollWidth<=mobile.width+1,JSON.stringify(mobile));
  await page.setViewportSize({width:1440,height:900});
  await page.setContent('<!doctype html><body><header id="parent" style="position:sticky;top:0;height:90px;background:#123;color:white">Parent header</header><iframe id="frame" src="http://127.0.0.1:4173/requirements-intelligence.html" style="width:100%;height:700px;border:0"></iframe></body>');
  const frame=page.frameLocator('#frame');
  await frame.locator('#quest-r2q-sticky-toolbar').waitFor();
  check('Embedded R2Q does not inject a duplicate global header',await frame.locator('#quest-standalone-global-header').count()===0);
  check('Embedded R2Q toolbar remains sticky at iframe top',await frame.locator('#quest-r2q-sticky-toolbar').evaluate(e=>getComputedStyle(e).position==='sticky'&&getComputedStyle(e).top==='0px'));
 }catch(e){console.error(e);failures.push(e.message)}finally{await browser.close()}
 if(failures.length){console.error('R2Q toolbar validation failed: '+failures.join('; '));process.exit(1)}
 console.log('All R2Q Base Choice-alignment and toolbar action checks passed.');
})();
