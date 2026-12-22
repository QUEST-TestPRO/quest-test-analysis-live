const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, ok, detail = '') => {
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ' — ' + detail : ''}`);
    if (!ok) failures.push(name);
  };
  try {
    await page.goto('http://127.0.0.1:4173/requirements-intelligence.html');
    const suite = page.locator('#quest-suite-global-header');
    const heading = page.locator('.r2q-page-heading');
    await suite.waitFor();
    await heading.waitFor();
    const initial = await heading.evaluate(el => ({
      position: getComputedStyle(el).position,
      logo: el.querySelector('img')?.getAttribute('src'),
      title: el.querySelector('h1')?.textContent,
      version: el.querySelector('.r2q-page-heading__version')?.textContent,
      width: el.getBoundingClientRect().width,
      scrollWidth: el.scrollWidth
    }));
    check('R2Q page heading is freshly rebuilt and non-sticky', initial.position !== 'sticky' && initial.position !== 'fixed', JSON.stringify(initial));
    check('R2Q page heading contains approved QUEST logo and identity', initial.logo === 'assets/quest-logo-v1.webp' && initial.title === 'R2Q Wizard');
    check('R2Q page heading shows v7.3.56', initial.version.includes('v7.3.56'));
    check('R2Q shared suite header remains the only sticky navigation header', await suite.evaluate(el => getComputedStyle(el).position === 'sticky'));
    check('R2Q has no legacy quest-master-header element', await page.locator('.quest-master-header').count() === 0);
    const actions = page.locator('#quest-suite-global-header');
    check('Shared header exposes sample and clear actions', await actions.getByRole('button', { name: /Load Sample Story/ }).count() === 1 && await actions.getByRole('button', { name: /^Clear$/ }).count() === 1);
    await actions.getByRole('button', { name: /Load Sample Story/ }).click();
    check('Load Sample Story still populates requirements', (await page.locator('#requirementsInput').inputValue()).includes('renew my passport online'));
    await actions.getByRole('button', { name: /^Clear$/ }).click();
    check('Clear still clears requirements', await page.locator('#requirementsInput').inputValue() === '');
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(120);
    const afterScroll = await heading.evaluate(el => ({ top: el.getBoundingClientRect().top, position: getComputedStyle(el).position }));
    check('R2Q page identity row scrolls naturally without sticky overlap', afterScroll.position !== 'sticky' && afterScroll.top < 0, JSON.stringify(afterScroll));
    check('Shared suite header stays visible while scrolling', await suite.evaluate(el => getComputedStyle(el).position === 'sticky' && el.getBoundingClientRect().top === 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await heading.waitFor();
    const mobile = await heading.evaluate(el => ({ width: el.getBoundingClientRect().width, scrollWidth: el.scrollWidth, viewport: innerWidth }));
    check('Rewritten R2Q heading fits a 390px mobile viewport', mobile.width <= mobile.viewport + 1 && mobile.scrollWidth <= mobile.width + 1, JSON.stringify(mobile));
    await page.setViewportSize({ width: 768, height: 1024 });
    const tablet = await heading.evaluate(el => ({ width: el.getBoundingClientRect().width, scrollWidth: el.scrollWidth }));
    check('Rewritten R2Q heading fits a 768px tablet viewport', tablet.scrollWidth <= tablet.width + 1, JSON.stringify(tablet));
  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error('R2Q heading validation failed: ' + failures.join('; '));
    process.exit(1);
  }
  console.log('All rewritten R2Q page-heading checks passed.');
})();
