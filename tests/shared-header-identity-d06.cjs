const { chromium } = require('playwright');
const pages = [
  'analysis-suite.html',
  'project-portfolio.html',
  'tools/base-choice.html',
  'tools/black-box-techniques-lab.html',
  'tools/checklist-workbench.html',
  'tools/crud-testing.html',
  'tools/decision-table.html',
  'tools/exploratory-testing-workbench.html',
  'tools/metamorphic-testing.html',
  'tools/pairwise-all-pairs.html',
  'tools/random-test-data.html',
  'tools/rbt-register.html',
  'tools/state-transition.html'
];
(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  let checks = 0;
  const check = (name, ok, detail='') => {
    checks++;
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ' — ' + detail : ''}`);
    if (!ok) failures.push(name);
  };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    for (const path of pages) {
      for (const viewport of [{width:1440,height:900,label:'desktop'},{width:390,height:844,label:'mobile'}]) {
        await page.setViewportSize({width:viewport.width,height:viewport.height});
        await page.goto('http://127.0.0.1:4173/' + path, {waitUntil:'networkidle'});
        const result = await page.evaluate(() => {
          const seen = el => !!el && el.checkVisibility({visibilityProperty:true});
          const heading = [...document.querySelectorAll('h1')].find(seen);
          const name = heading?.textContent.trim() || '';
          const repeats = [...document.querySelectorAll('.qsg-work-product,.tp-toolbar-title,.charter-toolbar-title')].filter(seen).map(el => el.textContent.trim());
          return {
            exists: !!document.querySelector('#quest-suite-global-header .qsg-inner'),
            name, repeats,
            viewport: innerWidth,
            documentWidth: document.documentElement.scrollWidth
          };
        });
        check(path + ' ' + viewport.label + ': shared header and page name are shown', result.exists && !!result.name, JSON.stringify(result));
        check(path + ' ' + viewport.label + ': page name is not repeated under or above it', result.repeats.length === 0, JSON.stringify(result));
        check(path + ' ' + viewport.label + ': no horizontal page overflow', result.documentWidth <= result.viewport + 1, JSON.stringify({documentWidth:result.documentWidth,viewport:result.viewport}));
        if (viewport.label === 'desktop' && ['tools/base-choice.html','tools/exploratory-testing-workbench.html','tools/black-box-techniques-lab.html'].includes(path)) {
          await page.screenshot({path:'artifacts/d06-' + path.split('/').pop().replace('.html','') + '-desktop.png',fullPage:false});
        }
        if (viewport.label === 'mobile' && ['tools/base-choice.html','tools/exploratory-testing-workbench.html','tools/black-box-techniques-lab.html'].includes(path)) {
          await page.screenshot({path:'artifacts/d06-' + path.split('/').pop().replace('.html','') + '-mobile.png',fullPage:false});
        }
      }
    }
    await page.setViewportSize({width:1440,height:900});
    await page.goto('http://127.0.0.1:4173/tools/base-choice.html', {waitUntil:'networkidle'});
    const before = await page.locator('#quest-suite-global-header').evaluate(e=>e.getBoundingClientRect().top);
    await page.evaluate(()=>window.scrollTo(0,700));
    await page.waitForTimeout(150);
    const after = await page.locator('#quest-suite-global-header').evaluate(e=>e.getBoundingClientRect().top);
    check('Base Choice shared header remains sticky during page scroll',Math.abs(before-after)<=1,JSON.stringify({before,after}));
    for (const [path,title] of [['tools/base-choice.html','.tp-toolbar-title'],['tools/exploratory-testing-workbench.html','.charter-toolbar-title']]) {
      await page.goto('http://127.0.0.1:4173/' + path, {waitUntil:'networkidle'});
      await page.evaluate(()=>window.scrollTo(0,400));
      await page.waitForTimeout(150);
      check(path + ': toolbar names the tool once its heading has scrolled away', await page.locator(title).isVisible());
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.waitForTimeout(150);
      check(path + ': toolbar name hides again at the top', !(await page.locator(title).isVisible()));
    }
    const sticky = await page.locator('#quest-suite-global-header').evaluate(e=>getComputedStyle(e).position);
    check('Shared header sticky positioning is active',sticky==='sticky',sticky);
  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  console.log(`D06 browser checks: ${checks - failures.length}/${checks} passed.`);
  if (failures.length) {
    console.error('D06 validation failed: ' + failures.join('; '));
    process.exit(1);
  }
  console.log('All D06 work-product identity browser checks passed.');
})();
