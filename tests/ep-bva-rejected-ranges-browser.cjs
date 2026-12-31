'use strict';
// EP/BVA: rejected ranges, "Name (range, range)" text, empty Min and unstated gaps.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = 'http://127.0.0.1:4173/';
const story = 'sun hours (less than 1 , between 2 and 5 , greater than 5 but max 10)\npower (from 1 to 4 accepted, from 5 to 10 rejected)';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  const open = () => page.goto(base + 'tools/black-box-techniques-lab.html');
  const table = () => page.evaluate(() => [...document.querySelectorAll('#mdBody tr')].map(tr => [...tr.querySelectorAll('input,select')].map(i => i.value)));
  const tests = async tab => {
    await page.click(`[data-tab=${tab}]`);
    return page.evaluate(() => [...document.querySelectorAll('#mdTests tr')].map(tr => [...tr.cells].map(c => c.textContent)));
  };
  const single = async text => {
    await open();
    await page.fill('#caseText', text);
    await page.click('#btnAnalyzeCase');
    return page.evaluate(() => ({
      rules: [...document.querySelectorAll('#rulesEditorBody tr')].map(tr => [...tr.querySelectorAll('input')].map(i => i.value)),
      ep: document.getElementById('epTableBody').innerText, review: document.getElementById('epValidationPanel').innerText
    }));
  };
  try {
    // The original case, typed as text.
    await open();
    await page.click('#btnModeMulti');
    await page.fill('#mdText', story);
    await page.click('#btnMdFill');
    const row = (name, min, max, result) => [name, min, max, '', '1', '', '', '', result];
    const expected = [row('sun hours', '', '0', 'Accepted'), row('sun hours', '2', '5', 'Accepted'), row('sun hours', '6', '10', 'Accepted'),
      row('power', '1', '4', 'Accepted'), row('power', '5', '10', 'Rejected')];
    assert.deepEqual(await table(), expected);
    const review = await page.innerText('#mdReview');
    for (const part of ['read as 0 or less, because the step is 1', 'sun hours: the text does not say', 'Min is empty', 'no rule is given for 1.', 'power: no rule is given for 11 or more']) assert.ok(review.includes(part), `${part}\n${review}`);

    let bva = await tests('tabBva');
    const result = (rows, i, name, value) => rows.find(r => r[3].includes(`${name} = ${value} (`))?.[4];
    for (const [value, outcome] of [[0, 'Reject'], [1, 'Accept'], [4, 'Accept'], [5, 'Reject'], [10, 'Reject'], [11, 'Reject']]) assert.equal(result(bva, 1, 'power', value), outcome, `power ${value}`);
    assert.equal(result(bva, 0, 'sun hours', 0), 'Accept', 'a boundary equal to the typical value stays labelled');
    const ep = await tests('tabEp');
    assert.ok(ep.every(r => Number(r[1]) >= 0), 'no silent negative sun hours');
    assert.ok(ep.some(r => Number(r[2]) >= 5 && Number(r[2]) <= 10 && r[4] === 'Reject'), 'EP covers the stated rejected range');
    const domain = await tests('tabDomain');
    assert.equal(result(domain, 1, 'power', 10), 'Reject');

    // A variable needs at least one accepted range.
    await page.locator('#mdBody tr').nth(3).locator('select').selectOption('Rejected');
    await page.click('#btnMdRun');
    assert.match(await page.innerText('#mdError'), /power: enter at least one accepted range/);

    // Dependent limits keep working next to a rejected range.
    await page.evaluate(() => document.querySelectorAll('#mdBody tr button').forEach(b => b.click()));
    const rows = [['Age', '18', '60', '', '1', '', '', '', 'Accepted'], ['Age', '61', '70', '', '1', '', '', '', 'Rejected'],
      ['Weight', '60', '80', '', '1', 'Age', '18', '40', 'Accepted'], ['Weight', '70', '90', '', '1', 'Age', '41', '60', 'Accepted']];
    for (const r of rows) {
      await page.click('#btnMdAdd');
      const tr = page.locator('#mdBody tr').last();
      for (let i = 0; i < 8; i++) await tr.locator('input').nth(i).fill(r[i]);
      await tr.locator('select').selectOption(r[8]);
    }
    await page.click('#btnMdRun');
    assert.equal(await page.innerText('#mdError'), '');
    bva = await tests('tabBva');
    assert.equal(result(bva, 0, 'Age', 60), 'Accept');
    assert.equal(result(bva, 0, 'Age', 61), 'Reject');
    assert.equal(result(bva, 0, 'Age', 70), 'Reject');

    // Single Domain.
    let s = await single('Power from 1 to 4 is accepted\nPower from 5 to 10 is rejected');
    assert.deepEqual(s.rules.map(r => r[2]), ['Valid partition (1 to 4)', 'System rejects input']);
    assert.equal((s.ep.match(/\bInvalid\b/gi) || []).length >= 3, true);
    s = await single('Sun hours greater than 5 but max 10');
    assert.deepEqual(s.rules[0].slice(0, 2), ['6', '10']);
    for (const text of ['Power between 1 and 4, otherwise rejected', 'Values from 1 to 4 are not rejected', 'Power must be between 1 and 4 or the request is rejected']) {
      s = await single(text);
      assert.ok(!/System rejects input$/.test(s.rules[0][2]), text);
    }

    // The Result column survives save and reload, and old rows without it load as Accepted.
    await page.goto(base + 'project-portfolio.html');
    await page.click('#newProjectBtn');
    await page.fill('#projectName', 'Rejected ranges');
    await page.fill('#projectCode', 'REJ');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await page.locator('.project').filter({ hasText: 'Rejected ranges' }).waitFor();
    await open();
    await page.waitForFunction(() => window.QUESTToolPersistence.saveNow().catch(() => false), null, { timeout: 10000 });
    await page.click('#btnModeMulti');
    await page.fill('#mdText', story);
    await page.click('#btnMdFill');
    await page.evaluate(() => window.QUESTToolPersistence.saveNow());
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('#mdBody tr').length === 5);
    assert.deepEqual(await table(), expected);
    assert.deepEqual(pageErrors, []);
    console.log('PASS: EP/BVA rejected ranges, text reading, review notes and persistence.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
