'use strict';
// CRUD and Checklist work is saved in the project; pages without a project say so; Base Choice keeps the rule form.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = 'http://127.0.0.1:4173/';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [], dialogs = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => { dialogs.push(d.type()); d.accept(); });
  const open = async tool => { await page.goto(base + 'tools/' + tool + '.html'); await page.waitForFunction(() => !/loading/.test(document.querySelector('.qsg-project').textContent)); };
  const saved = () => page.waitForFunction(() => [...document.querySelectorAll('.qsg-project')].some(e => e.textContent === 'Saved'));
  const warning = () => page.locator('#quest-no-project-warning').count();
  try {
    // No project: the page says so, and asks before typed work is lost.
    await open('crud-testing');
    await page.locator('#quest-no-project-warning a').waitFor();
    await page.fill('#txtUserStories', 'typed without a project');
    await page.goto(base + 'analysis-suite.html');
    assert.deepEqual(dialogs, ['beforeunload']);
    await open('defect-reporter');
    await page.waitForTimeout(200);
    assert.equal(await warning(), 0, 'Defect Reporter keeps its own draft');

    // Choosing the second factor keeps the first choice.
    await open('base-choice');
    if (await page.locator('#ruleFactorA option').count() < 2) await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /preset|sample|example/i.test(b.textContent) && b.id)?.click());
    const pick = async (id, i) => page.selectOption(id, { index: i });
    await pick('#ruleChoiceA', 1);
    const chosen = await page.inputValue('#ruleChoiceA');
    await pick('#ruleFactorB', (await page.locator('#ruleFactorB option').count()) - 1);
    assert.equal(await page.inputValue('#ruleChoiceA'), chosen);
    await pick('#ruleChoiceB', 1);
    const second = await page.inputValue('#ruleChoiceB');
    await pick('#ruleFactorA', 1);
    assert.equal(await page.inputValue('#ruleChoiceB'), second);

    await page.goto(base + 'project-portfolio.html');
    await page.click('#newProjectBtn');
    await page.fill('#projectName', 'Save test');
    await page.fill('#projectCode', 'SAVE-1');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await page.locator('.project').filter({ hasText: 'Save test' }).waitFor();
    const activate = page.getByRole('button', { name: 'Set Active' });
    if (await activate.count()) await activate.click();
    await page.locator('.notice.ok').waitFor();

    // CRUD
    await open('crud-testing');
    assert.equal(await warning(), 0);
    await page.fill('#txtUserStories', 'As a user I create an order');
    await page.evaluate(() => { document.getElementById('btnLoadUber').click(); document.getElementById('btnPushToMatrix').click(); });
    await page.waitForTimeout(100);
    await page.locator('[data-tc-id]').first().check();
    await saved();
    const crud = () => page.evaluate(() => JSON.stringify(window.QUESTToolPersistence.snapshot()));
    const before = await crud();
    assert.ok(JSON.parse(before).entities.length && JSON.parse(before).executed.length === 1);
    await page.waitForTimeout(800);
    await page.reload();
    await page.waitForFunction(() => window.QUESTToolPersistence.snapshot().entities.length > 0);
    assert.equal(await crud(), before);
    assert.ok(await page.locator('[data-tc-id]').first().isChecked());

    // Checklist: the custom list, a finding, and an answer in a library checklist.
    await open('checklist-workbench');
    await page.fill('#custom-name', 'Checkout list');
    await page.fill('#new-item-question', 'Is the total right? <b>x</b>');
    await page.press('#new-item-question', 'Enter');
    await page.getByRole('button', { name: 'No', exact: true }).first().click();
    await page.locator('.defect-note-row input').first().fill('Wrong total');
    await page.evaluate(() => setLibraryItemStatus(2, 'Yes'));
    await page.locator('#custom-scope').fill('Web');
    await page.waitForTimeout(900);
    const list = await crud();
    await page.reload();
    await page.waitForFunction(() => document.getElementById('custom-name').value === 'Checkout list');
    assert.equal(await crud(), list);
    assert.equal(await page.locator('.defect-note-row input').first().inputValue(), 'Wrong total');
    assert.equal(JSON.parse(list).library.length, 1);

    // Saved Designs: an open design is not overwritten by clearing the list.
    const names = await page.evaluate(async () => {
      const p = window.QUESTToolPersistence;
      const design = await p.saveDesign('First');
      clearCustomChecklist();
      await p.saveNow();
      const kept = (await p.listDesigns())[0];
      await p.loadDesign(kept);
      return [design.name, kept.data.custom.name, document.getElementById('custom-name').value];
    });
    assert.deepEqual(names, ['First', 'Checkout list', 'Checkout list']);
    assert.deepEqual(errors, []);
    console.log('Project save, no-project warning and Base Choice rule form: passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
