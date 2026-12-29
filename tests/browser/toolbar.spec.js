const { test, expect } = require('@playwright/test');

const toolPages = [
  { name: 'Base Choice', path: '/tools/base-choice.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Black Box Techniques', path: '/tools/black-box-techniques-lab.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Checklist Workbench', path: '/tools/checklist-workbench.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'CRUD Testing', path: '/tools/crud-testing.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Decision Table', path: '/tools/decision-table.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Exploratory Testing / Test Charter', path: '/tools/exploratory-testing-workbench.html', toolbar: '#quest-charter-sticky-toolbar' },
  { name: 'Metamorphic Testing', path: '/tools/metamorphic-testing.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Pairwise Testing', path: '/tools/pairwise-all-pairs.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'Random Test Data', path: '/tools/random-test-data.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'RBT Register', path: '/tools/rbt-register.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'State Transition', path: '/tools/state-transition.html', toolbar: '#testpro-sticky-toolbar' },
  { name: 'R2Q Wizard', path: '/requirements-intelligence.html', toolbar: '#quest-r2q-sticky-toolbar' }
];

for (const tool of toolPages) {
  test(`${tool.name}: toolbar exists and remains pinned during page scroll`, async ({ page }, testInfo) => {
    await page.goto(tool.path);
    const toolbar = page.locator(tool.toolbar);
    await expect(toolbar, 'Expected the tool compact toolbar to be rendered').toBeVisible();

    // Test-only scroll space ensures short pages can still exercise sticky positioning.
    await page.evaluate(() => {
      const spacer = document.createElement('div');
      spacer.id = '__quest_playwright_scroll_probe';
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.cssText = 'height:1400px;pointer-events:none;';
      document.body.appendChild(spacer);
    });

    const before = await toolbar.evaluate(el => ({
      top: el.getBoundingClientRect().top,
      position: getComputedStyle(el).position
    }));
    expect(before.position).toBe('sticky');

    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(120);
    const after = await toolbar.evaluate(el => el.getBoundingClientRect().top);
    const computedTop = await toolbar.evaluate(el => parseFloat(getComputedStyle(el).top) || 0);

    expect(Math.abs(after - computedTop)).toBeLessThanOrEqual(3);
    await page.screenshot({ path: testInfo.outputPath('toolbar-after-scroll.png'), fullPage: false });
  });
}

test('R2Q and Test Charter standalone shell headers remain sticky above their toolbars', async ({ page }) => {
  for (const entry of [
    { path: '/requirements-intelligence.html', header: '#quest-standalone-global-header', toolbar: '#quest-r2q-sticky-toolbar' },
    { path: '/tools/exploratory-testing-workbench.html', header: '#quest-standalone-global-header', toolbar: '#quest-charter-sticky-toolbar' }
  ]) {
    await page.goto(entry.path);
    const header = page.locator(entry.header);
    const toolbar = page.locator(entry.toolbar);
    await expect(header).toBeVisible();
    await expect(toolbar).toBeVisible();

    await page.evaluate(() => {
      const spacer = document.createElement('div');
      spacer.style.cssText = 'height:1200px;pointer-events:none;';
      document.body.appendChild(spacer);
      window.scrollTo(0, 600);
    });
    await page.waitForTimeout(120);

    const positions = await page.evaluate(({ headerSelector, toolbarSelector }) => {
      const h = document.querySelector(headerSelector).getBoundingClientRect();
      const t = document.querySelector(toolbarSelector).getBoundingClientRect();
      return { headerTop: h.top, headerBottom: h.bottom, toolbarTop: t.top };
    }, { headerSelector: entry.header, toolbarSelector: entry.toolbar });

    expect(positions.headerTop).toBeGreaterThanOrEqual(-1);
    expect(positions.toolbarTop).toBeGreaterThanOrEqual(positions.headerBottom - 3);
  }
});

test('home page and suite landing page load with a visible QUEST header', async ({ page }) => {
  for (const path of ['/index.html', '/analysis-suite.html']) {
    await page.goto(path);
    await expect(page.locator('body > header').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('404 Not Found');
  }
});
