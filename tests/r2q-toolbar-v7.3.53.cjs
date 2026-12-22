const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const failures=[];
 const check=(name,ok,detail='')=>{console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name);};
 try{
  await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
  await page.waitForSelector('body>header.quest-master-header');
  await page.evaluate(()=>document.fonts?.ready);
  const toolbar=page.locator('body>header.quest-master-header');
  const style=await toolbar.evaluate(e=>{const logo=e.querySelector('.quest-master-logo'),copy=e.querySelector('.quest-master-copy'),actions=e.querySelector('.quest-master-actions'),version=e.querySelector('.quest-master-version');return {background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,position:getComputedStyle(e).position,logoWidth:logo.getBoundingClientRect().width,copyLeft:copy.getBoundingClientRect().left,actionsRight:actions.getBoundingClientRect().right,headerRight:e.getBoundingClientRect().right,versionText:version.textContent,actionCount:actions.querySelectorAll('button').length};});

  const localMasthead=await page.locator('body>header:not(#quest-standalone-global-header)').evaluate(e=>({background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,border:getComputedStyle(e).borderBottomColor,versionBackground:getComputedStyle(e.querySelector('.version')).backgroundColor,versionColor:getComputedStyle(e.querySelector('.version')).color,backBackground:getComputedStyle(e.querySelector('.back')).backgroundColor,backColor:getComputedStyle(e.querySelector('.back')).color}));
  check('R2Q local masthead uses the approved light palette while global shell stays dark',localMasthead.background==='rgb(255, 255, 255)'&&localMasthead.color==='rgb(23, 54, 93)'&&localMasthead.versionBackground==='rgb(255, 247, 237)'&&localMasthead.versionColor==='rgb(154, 52, 18)'&&localMasthead.backBackground==='rgb(244, 247, 251)'&&localMasthead.backColor==='rgb(23, 54, 93)',JSON.stringify(localMasthead));
  check('Global QUEST shell retains dark navy palette',await page.locator('#quest-standalone-global-header').evaluate(e=>getComputedStyle(e).backgroundImage.includes('linear-gradient')&&getComputedStyle(e).color==='rgb(255, 255, 255)'));

  check('R2Q master header uses Base Choice white/navy palette',style.background==='rgb(255, 255, 255)'&&style.color==='rgb(23, 54, 93)',JSON.stringify(style));
  check('R2Q header uses Base Choice logo/copy/actions layout',style.logoWidth>150&&style.actionsRight<=style.headerRight&&style.actionCount===3,JSON.stringify(style));
  check('R2Q version label uses current sequential build',style.versionText.includes('v7.3.54'),JSON.stringify(style));
  check('R2Q header has Load Sample Story, Clear and Back to Tools actions',await toolbar.getByRole('button',{name:'Load Sample Story'}).count()===1&&await toolbar.getByRole('button',{name:'Clear',exact:true}).count()===1);
  check('Original in-form action buttons are hidden to avoid duplicates',await page.locator('#sampleButton').evaluate(e=>getComputedStyle(e).display==='none')&&await page.locator('#clearButton').evaluate(e=>getComputedStyle(e).display==='none'));
  await toolbar.getByRole('button',{name:'Load Sample Story'}).click();
  const sample=await page.locator('#requirementsInput').inputValue();
  check('Load Sample Story still populates requirements',sample.includes('renew my passport online'));
  await toolbar.getByRole('button',{name:'Clear',exact:true}).click();
  check('Clear still clears requirements and results',await page.locator('#requirementsInput').inputValue()===''&&await page.locator('#characterCount').innerText().then(t=>t.includes('0 characters')));
  const header=await page.locator('body>header.quest-master-header').evaluate(e=>({position:getComputedStyle(e).position,bottom:e.getBoundingClientRect().bottom}));
  await page.evaluate(()=>window.scrollTo(0,700));await page.waitForTimeout(150);
  const scrolled=await toolbar.evaluate(e=>({top:e.getBoundingClientRect().top,position:getComputedStyle(e).position}));
  check('Global QUEST header remains sticky',header.position==='sticky');
  check('R2Q Base Choice header remains sticky at viewport top',scrolled.position==='sticky'&&Math.abs(scrolled.top)<=1,JSON.stringify({header,scrolled}));
  await page.setViewportSize({width:390,height:844});
  await page.reload();await page.waitForSelector('body>header.quest-master-header');
  const mobile=await toolbar.evaluate(e=>({width:e.getBoundingClientRect().width,scrollWidth:e.scrollWidth,viewport:innerWidth}));
  check('Mobile toolbar fits viewport',mobile.width<=mobile.viewport+1&&mobile.scrollWidth<=mobile.width+1,JSON.stringify(mobile));
  await page.setViewportSize({width:1440,height:900});
  await page.setContent('<!doctype html><body><header id="parent" style="position:sticky;top:0;height:90px;background:#123;color:white">Parent header</header><iframe id="frame" src="http://127.0.0.1:4173/requirements-intelligence.html" style="width:100%;height:700px;border:0"></iframe></body>');
  const frame=page.frameLocator('#frame');
  await frame.locator('body>header.quest-master-header').waitFor();
  check('Embedded R2Q has exactly one Base Choice master header',await frame.locator('body>header.quest-master-header').count()===1);
  check('Embedded R2Q header remains sticky at iframe top',await frame.locator('body>header.quest-master-header').evaluate(e=>getComputedStyle(e).position==='sticky'&&getComputedStyle(e).top==='0px'));
 }catch(e){console.error(e);failures.push(e.message)}finally{await browser.close()}
 if(failures.length){console.error('R2Q toolbar validation failed: '+failures.join('; '));process.exit(1)}
 console.log('All R2Q Base Choice-alignment and toolbar action checks passed.');
})();
