const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, condition, detail='') => {
    console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}${detail ? ' — ' + detail : ''}`);
    if (!condition) failures.push(name);
  };
  try {
    await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
    await page.waitForSelector('#quest-r2q-sticky-toolbar');
    const masthead = page.locator('body > header:not(#quest-standalone-global-header)');
    check('R2Q masthead scrolls normally', await masthead.evaluate(e => getComputedStyle(e).position === 'static'));
    check('R2Q compact toolbar is sticky', await page.locator('#quest-r2q-sticky-toolbar').evaluate(e => getComputedStyle(e).position === 'sticky'));
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(150);
    const r2qScroll = await page.evaluate(() => ({
      toolbarTop: document.querySelector('#quest-r2q-sticky-toolbar').getBoundingClientRect().top,
      shellBottom: document.querySelector('#quest-standalone-global-header').getBoundingClientRect().bottom,
      mastheadBottom: document.querySelector('body > header:not(#quest-standalone-global-header)').getBoundingClientRect().bottom
    }));
    check('R2Q toolbar remains pinned after scroll', Math.abs(r2qScroll.toolbarTop - r2qScroll.shellBottom) <= 1, JSON.stringify(r2qScroll));
    check('R2Q large masthead has scrolled away', r2qScroll.mastheadBottom <= 1, JSON.stringify(r2qScroll));
    await page.locator('#backToTools').click();
    await page.waitForURL('**/analysis-suite.html');
    check('R2Q Back to Tools action works', page.url().endsWith('/analysis-suite.html'));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
    await page.waitForSelector('#quest-r2q-sticky-toolbar');
    const r2qMobile = await page.locator('#quest-r2q-sticky-toolbar').evaluate(e => ({width:e.getBoundingClientRect().width, scrollWidth:e.scrollWidth, viewport:innerWidth}));
    check('R2Q mobile toolbar fits viewport', r2qMobile.width <= r2qMobile.viewport + 1 && r2qMobile.scrollWidth <= r2qMobile.width + 1, JSON.stringify(r2qMobile));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://127.0.0.1:4173/tools/exploratory-testing-workbench.html');
    await page.waitForSelector('#quest-charter-sticky-toolbar');
    const charterMasthead = page.locator('body > header.no-print');
    check('Test Charter masthead scrolls normally', await charterMasthead.evaluate(e => getComputedStyle(e).position === 'static'));
    check('Test Charter compact toolbar is sticky', await page.locator('#quest-charter-sticky-toolbar').evaluate(e => getComputedStyle(e).position === 'sticky'));
    check('Test Charter tabs row is not sticky', await page.locator('.tabs-bar').evaluate(e => getComputedStyle(e).position !== 'sticky' && getComputedStyle(e).position !== 'fixed'));
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(150);
    const charterScroll = await page.evaluate(() => ({
      toolbarTop: document.querySelector('#quest-charter-sticky-toolbar').getBoundingClientRect().top,
      shellBottom: document.querySelector('#quest-standalone-global-header').getBoundingClientRect().bottom,
      mastheadBottom: document.querySelector('body > header.no-print').getBoundingClientRect().bottom,
      tabsTop: document.querySelector('.tabs-bar').getBoundingClientRect().top
    }));
    check('Test Charter toolbar remains pinned below global shell header', Math.abs(charterScroll.toolbarTop - charterScroll.shellBottom) <= 1, JSON.stringify(charterScroll));
    check('Test Charter masthead scrolls away', charterScroll.mastheadBottom <= 1, JSON.stringify(charterScroll));
    check('Test Charter tabs scroll with content', charterScroll.tabsTop < 0, JSON.stringify(charterScroll));

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#quest-charter-sticky-toolbar button', { hasText: 'Backup Data' }).click();
    const download = await downloadPromise;
    check('Test Charter Backup action still downloads data', download.suggestedFilename().endsWith('.json'), download.suggestedFilename());

    const chooserPromise = page.waitForEvent('filechooser');
    await page.locator('#quest-charter-sticky-toolbar button', { hasText: 'Import Data' }).click();
    await chooserPromise;
    check('Test Charter Import action opens file picker', true);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:4173/tools/exploratory-testing-workbench.html');
    await page.waitForSelector('#quest-charter-sticky-toolbar');
    const charterMobile = await page.locator('#quest-charter-sticky-toolbar').evaluate(e => ({width:e.getBoundingClientRect().width, scrollWidth:e.scrollWidth, viewport:innerWidth}));
    check('Test Charter mobile toolbar fits viewport', charterMobile.width <= charterMobile.viewport + 1 && charterMobile.scrollWidth <= charterMobile.width + 1, JSON.stringify(charterMobile));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://127.0.0.1:4173/tools/base-choice.html');
    await page.waitForSelector('#testpro-sticky-toolbar');
    check('Base Choice approved reference remains intact', await page.locator('#testpro-sticky-toolbar').evaluate(e => getComputedStyle(e).position === 'sticky') && await page.locator('body > header').evaluate(e => getComputedStyle(e).position === 'static'));
  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error('Header UX validation failed:', failures.join('; '));
    process.exit(1);
  }
  console.log('All header UX browser checks passed.');
})();
