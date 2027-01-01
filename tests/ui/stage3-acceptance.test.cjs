const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..", "..");

// Stage 3 acceptance regression checks; run with the existing UI suite.
test("Stage 3 Home header matches the production layout", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.includes('class="home-right"'));
  assert.ok(html.includes('class="quest-version">QUEST - TestPRO v7.3.57'));
  assert.ok(html.includes('<nav class="home-nav" aria-label="Home navigation"><span class="quest-version">QUEST - TestPRO v7.3.57</span><a href="project-portfolio.html">Projects</a></nav>'));
  assert.ok(html.includes('class="topnote">A connected workspace for modern testing teams'));
  assert.ok(!html.includes('>Test Analysis</a>'));
  assert.ok(html.includes("@media(max-width:1024px)"));
});

test("Stage 3 shared header exposes one tool name and named Save Now flow", () => {
  const js = fs.readFileSync(path.join(root, "shared", "global-header.js"), "utf8");
  assert.doesNotMatch(js, /qsg-work-product/);
  assert.match(js, /quest-heading-away/);
  assert.match(js, /currentDesignId/);
  assert.match(js, /Name this design in Saved Designs/);
});

test("Stage 3 R2Q design restore preserves the Analyze action", () => {
  const html = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(html, /r2qSaveDirty=false;document\.getElementById\('analyzeButton'\)\.disabled=false/);
  assert.match(html, /render\(QUEST_R2Q_ENGINE\.analyze\(normalized,\{domain:domainSelect\.value\}\)\);if\(typeof r2qScheduleSave==='function'\)r2qScheduleSave\(\)/);
});
