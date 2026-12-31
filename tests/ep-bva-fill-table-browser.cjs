'use strict';
// EP/BVA Multiple Domains: "Fill Table from Sentence" reads "name: ranges" text and says what it could not read.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  const fill = async text => {
    await page.goto('http://127.0.0.1:4173/tools/black-box-techniques-lab.html');
    await page.click('#btnModeMulti');
    await page.fill('#mdText', text);
    await page.click('#btnMdFill');
    return page.evaluate(() => ({
      rows: [...document.querySelectorAll('#mdBody tr')].map(tr => { const v = [...tr.querySelectorAll('input,select')].map(i => i.value); return [v[0], v[1], v[2], v[8]].join('|'); }),
      review: document.getElementById('mdReview').innerText, error: document.getElementById('mdFillError').innerText
    }));
  };
  const water = '\nwater: 5 to 9 accepted, 10 and more rejected';
  const expected = ['sun|1|2|Accepted', 'sun|3|4|Rejected', 'water|5|9|Accepted', 'water|10||Rejected'];
  try {
    // The reported text comes first, then other ways to write the same rule.
    for (const text of [
      'sun: 1 to 2 accepted, 3 to 4 rejected' + water,
      `(sun: 1 to 2 accepted, 3 to 4 rejected${water})`,
      'sun 1-2 accepted and 3-4 rejected; water 5 to 9 liters is accepted, 10+ rejected',
      'sun: accepted 1 to 2, rejected 3 to 4, water: accepted 5 to 9, rejected above 9',
      'sun:\n- 1 to 2 accepted\n- 3 to 4 rejected\nwater:\n- at least 5 and at most 9 valid\n- 10 or higher invalid',
      'sun (1 to 2 accepted, 3 to 4 rejected) water (accepted 5 to 9, rejected 10 and more)'
    ]) assert.deepEqual((await fill(text)).rows, expected, text);

    let r = await fill('sun: 1 to 2 accepted, 3 to 4 rejected' + water);
    assert.match(r.review, /sun: values were read as whole numbers\. If decimals are allowed, no rule is given between 2 and 3/);
    await page.click('[data-tab=tabBva]');
    const tests = await page.evaluate(() => [...document.querySelectorAll('#mdTests tr')].map(tr => [...tr.cells].map(c => c.textContent)));
    const outcome = (i, name, value) => tests.find(t => Number(t[i]) === value && t[3].includes(`${name} = ${value} (`))?.[4];
    for (const [value, want] of [[0, 'Reject'], [1, 'Accept'], [2, 'Accept'], [3, 'Reject'], [4, 'Reject'], [5, 'Reject']]) assert.equal(outcome(1, 'sun', value), want, `sun ${value}`);
    for (const [value, want] of [[4, 'Reject'], [5, 'Accept'], [9, 'Accept'], [10, 'Reject']]) assert.equal(outcome(2, 'water', value), want, `water ${value}`);

    assert.deepEqual((await fill('sun 1 to 2 and water 5 to 9')).rows, ['sun|1|2|Accepted', 'water|5|9|Accepted']);
    assert.deepEqual((await fill('Age must be between 18 and 60 and Weight between 60 and 80')).rows, ['Age|18|60|Accepted', 'Weight|60|80|Accepted']);
    assert.deepEqual((await fill('Monthly_Salary > 10,000 EGP AND Credit_Score >= 650')).rows, ['Monthly Salary|10001||Accepted', 'Credit Score|650||Accepted']);

    // Nothing is dropped silently, and the message is on screen.
    for (const [text, message] of [
      ['', /Type the requirement first/],
      ['hello there', /Could not read: "hello there"/],
      ['sun: 1 to 2 accepted, 3 to 4 maybe' + water, /Could not read: "3 to 4 maybe"/],
      ['sun: 1 to 2 accepted', /Only one variable was found \(sun\)/]
    ]) {
      r = await fill(text);
      assert.match(r.error, message);
      assert.deepEqual(r.rows, ['|||Accepted', '|||Accepted'], 'the table is unchanged');
      const box = await page.locator('#mdFillError').boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= 650, 'message is visible without scrolling');
    }
    await page.fill('#mdText', 'sun: 1 to 2 accepted, 3 to 4 rejected' + water);
    await page.click('#btnMdFill');
    assert.equal(await page.locator('#mdFillError').isVisible(), false, 'the message goes away after a good fill');

    // Single Domain: labels with a range are still outcomes, not variables.
    await page.click('#btnModeSingle');
    await page.fill('#caseText', 'Gold: from 1 to 5\nSilver: from 6 to 10');
    await page.click('#btnAnalyzeCase');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rulesEditorBody tr')].map(tr => [...tr.querySelectorAll('input')].map(i => i.value).join('|'))), ['1|5|Gold', '6|10|Silver']);
    assert.deepEqual(pageErrors, []);
    console.log('PASS: Fill Table reads "name: ranges" text and reports what it could not read.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
