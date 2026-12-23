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
          const header = document.getElementById('quest-suite-global-header');
          const inner = header?.querySelector('.qsg-inner');
          const identity = header?.querySelector('.qsg-work-product');
          const expected = (document.title.split('|')[1] || document.querySelector('h1')?.textContent || 'Test Analysis Workspace').trim();
          const rect = el => {
            const r = el.getBoundingClientRect();
            return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};
          };
          return {
            exists: !!header && !!inner && !!identity,
            insideHeader: !!header && !!identity && header.contains(identity),
            afterNavigationRow: !!inner && !!identity && identity.compareDocumentPosition(inner) & Node.DOCUMENT_POSITION_PRECEDING,
            text: identity?.textContent.trim() || '',
            expected,
            header: header ? rect(header) : null,
            inner: inner ? rect(inner) : null,
            identity: identity ? rect(identity) : null,
            viewport: innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            identityStyle: identity ? {display:getComputedStyle(identity).display,position:getComputedStyle(identity).position,whiteSpace:getComputedStyle(identity).whiteSpace,overflow:getComputedStyle(identity).overflow,textOverflow:getComputedStyle(identity).textOverflow} : null
          };
        });
        check(path + ' ' + viewport.label + ': identity row exists within shared header', result.exists && result.insideHeader, JSON.stringify(result));
        check(path + ' ' + viewport.label + ': identity row follows main navigation row', result.afterNavigationRow && result.identity.top >= result.inner.bottom - 1, JSON.stringify({inner:result.inner,identity:result.identity}));
        check(path + ' ' + viewport.label + ': identity matches current tool title', result.text === result.expected, JSON.stringify({actual:result.text,expected:result.expected}));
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
    check('Base Choice shared header (including identity row) remains sticky during page scroll',Math.abs(before-after)<=1,JSON.stringify({before,after}));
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
