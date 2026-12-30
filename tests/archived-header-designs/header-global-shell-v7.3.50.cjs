const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, condition, detail='') => {
    console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}${detail ? ' — ' + detail : ''}`);
    if (!condition) failures.push(name);
  };
  async function validateStandalone(url, globalId, mastheadSelector, toolbarId, title) {
    await page.goto(url);
    await page.waitForSelector('#' + globalId);
    await page.waitForSelector('#' + toolbarId);
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(100);
    const initial = await page.evaluate(({globalId,mastheadSelector,toolbarId}) => {
      const g=document.getElementById(globalId), m=document.querySelector(mastheadSelector), t=document.getElementById(toolbarId);
      return {globalPosition:getComputedStyle(g).position,mastheadPosition:getComputedStyle(m).position,toolbarPosition:getComputedStyle(t).position,headerHeight:g.getBoundingClientRect().height,toolbarTop:t.getBoundingClientRect().top,globalBottom:g.getBoundingClientRect().bottom};
    },{globalId,mastheadSelector,toolbarId});
    check(title + ': global QUEST header is present and sticky', initial.globalPosition==='sticky', JSON.stringify(initial));
    check(title + ': large tool masthead is movable', initial.mastheadPosition==='static', JSON.stringify(initial));
    check(title + ': compact toolbar is sticky', initial.toolbarPosition==='sticky', JSON.stringify(initial));
    await page.evaluate(()=>window.scrollTo(0,850));
    await page.waitForTimeout(200);
    const scrolled=await page.evaluate(({globalId,mastheadSelector,toolbarId})=>{
      const g=document.getElementById(globalId),m=document.querySelector(mastheadSelector),t=document.getElementById(toolbarId);
      return {globalTop:g.getBoundingClientRect().top,globalBottom:g.getBoundingClientRect().bottom,mastheadBottom:m.getBoundingClientRect().bottom,toolbarTop:t.getBoundingClientRect().top};
    },{globalId,mastheadSelector,toolbarId});
    check(title + ': global header remains pinned while scrolling',Math.abs(scrolled.globalTop)<=1,JSON.stringify(scrolled));
    check(title + ': large masthead scrolls away',scrolled.mastheadBottom<=scrolled.globalBottom+1,JSON.stringify(scrolled));
    check(title + ': compact toolbar stays directly under global header',Math.abs(scrolled.toolbarTop-scrolled.globalBottom)<=1,JSON.stringify(scrolled));
  }
  try {
    await validateStandalone('http://127.0.0.1:4173/requirements-intelligence.html','quest-standalone-global-header','body > header:not(#quest-standalone-global-header)','quest-r2q-sticky-toolbar','R2Q');
    await page.locator('#quest-standalone-global-header button').click();
    await page.waitForURL('**/analysis-suite.html');
    check('R2Q standalone Tools action opens suite',page.url().endsWith('/analysis-suite.html'));

    await page.setViewportSize({width:390,height:844});
    await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
    await page.waitForSelector('#quest-standalone-global-header');
    const r2qMobile=await page.evaluate(()=>({globalWidth:document.getElementById('quest-standalone-global-header').getBoundingClientRect().width,toolbarWidth:document.getElementById('quest-r2q-sticky-toolbar').getBoundingClientRect().width,viewport:innerWidth}));
    check('R2Q mobile global header and toolbar fit',r2qMobile.globalWidth<=r2qMobile.viewport+1&&r2qMobile.toolbarWidth<=r2qMobile.viewport+1,JSON.stringify(r2qMobile));

    await page.setViewportSize({width:1440,height:900});
    await validateStandalone('http://127.0.0.1:4173/tools/exploratory-testing-workbench.html','quest-standalone-global-header','body > header.no-print','quest-charter-sticky-toolbar','Test Charter');
    check('Test Charter tabs row is not sticky',await page.locator('.tabs-bar').evaluate(e=>getComputedStyle(e).position!=='sticky'&&getComputedStyle(e).position!=='fixed'));
    const downloadPromise=page.waitForEvent('download');
    await page.locator('#quest-charter-sticky-toolbar button',{hasText:'Backup Data'}).click();
    const download=await downloadPromise;
    check('Test Charter Backup action still downloads JSON',download.suggestedFilename().endsWith('.json'),download.suggestedFilename());
    const chooserPromise=page.waitForEvent('filechooser');
    await page.locator('#quest-charter-sticky-toolbar button',{hasText:'Import Data'}).click();
    await chooserPromise;
    check('Test Charter Import action opens file picker',true);

    await page.setViewportSize({width:390,height:844});
    await page.goto('http://127.0.0.1:4173/tools/exploratory-testing-workbench.html');
    await page.waitForSelector('#quest-standalone-global-header');
    const charterMobile=await page.evaluate(()=>({globalWidth:document.getElementById('quest-standalone-global-header').getBoundingClientRect().width,toolbarWidth:document.getElementById('quest-charter-sticky-toolbar').getBoundingClientRect().width,viewport:innerWidth}));
    check('Test Charter mobile global header and toolbar fit',charterMobile.globalWidth<=charterMobile.viewport+1&&charterMobile.toolbarWidth<=charterMobile.viewport+1,JSON.stringify(charterMobile));

    // Embedded mode: the suite owns the global header, so the iframe must not inject a duplicate.
    await page.setContent('<!doctype html><html><body style="margin:0"><header id="parent-global" style="position:sticky;top:0;height:96px;background:#0b192c;color:white;z-index:1000">Parent QUEST header</header><iframe id="toolFrame" title="Embedded R2Q" src="http://127.0.0.1:4173/requirements-intelligence.html" style="display:block;width:100%;height:700px;border:0"></iframe></body></html>');
    const frame=page.frameLocator('#toolFrame');
    await frame.locator('#quest-r2q-sticky-toolbar').waitFor();
    check('Embedded R2Q does not duplicate the parent global header',await frame.locator('#quest-standalone-global-header').count()===0);
    check('Embedded R2Q toolbar remains sticky at iframe viewport top',await frame.locator('#quest-r2q-sticky-toolbar').evaluate(e=>getComputedStyle(e).position==='sticky'&&getComputedStyle(e).top==='0px'));
    check('Parent global header remains visible above iframe',await page.locator('#parent-global').evaluate(e=>getComputedStyle(e).position==='sticky'));

    await page.goto('http://127.0.0.1:4173/tools/base-choice.html');
    await page.waitForSelector('#testpro-sticky-toolbar');
    check('Base Choice approved reference remains intact',await page.locator('#testpro-sticky-toolbar').evaluate(e=>getComputedStyle(e).position==='sticky')&&await page.locator('body > header').evaluate(e=>getComputedStyle(e).position==='static'));
  } catch(error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  if(failures.length){console.error('Header UX validation failed:',failures.join('; '));process.exit(1);}
  console.log('All global-header and compact-toolbar browser checks passed.');
})();
