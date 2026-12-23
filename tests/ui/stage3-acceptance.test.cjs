const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..", "..");

// Stage 3 acceptance regression checks; run with the existing UI suite.\ntest("Stage 3 Home header exposes Projects and build identity", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /class="quest-version">QUEST - TestPRO v7\.3\.57/);
  assert.match(html, /href="project-portfolio\.html">Projects/);
  assert.match(html, /@media\(max-width:1024px\)/);
});

test("Stage 3 shared header exposes work-product identity and named Save Now flow", () => {
  const js = fs.readFileSync(path.join(root, "shared", "global-header.js"), "utf8");
  assert.match(js, /qsg-work-product/);
  assert.match(js, /currentDesignId/);
  assert.match(js, /Name this design in Saved Designs/);
});

test("Stage 3 R2Q design restore preserves the Analyze action", () => {
  const html = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(html, /r2qSaveDirty=false;document\.getElementById\('analyzeButton'\)\.disabled=false/);
  assert.match(html, /render\(QUEST_R2Q_ENGINE\.analyze\(normalized,\{domain:domainSelect\.value\}\)\);if\(typeof r2qScheduleSave==='function'\)r2qScheduleSave\(\)/);
});
