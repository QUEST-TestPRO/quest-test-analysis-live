const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("tools/metamorphic-testing.html", "utf8");

test("workbench starts without assuming an average-calculator function", () => {
  assert.match(html, /function startBlank\(\)/);
  assert.match(html, /startBlank\(\);\s*\}\)\(\);/);
  assert.doesNotMatch(html, /loadAverage\(\);\s*\}\)\(\);/);
});

test("average calculator remains an explicit optional teaching preset", () => {
  assert.match(html, /id="loadAverage"/);
  assert.match(html, /\$\('loadAverage'\)\.onclick=loadAverage/);
  assert.match(html, /Average Calculator Preset/);
  assert.match(html, /Use the Average Calculator Preset when you want a worked example/);
});
