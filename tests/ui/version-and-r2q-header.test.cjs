const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "..");
const pages = [
  "index.html",
  "analysis-suite.html",
  "project-portfolio.html",
  "requirements-intelligence.html",
  "tools/base-choice.html",
  "tools/black-box-techniques-lab.html",
  "tools/checklist-workbench.html",
  "tools/crud-testing.html",
  "tools/decision-table.html",
  "tools/exploratory-testing-workbench.html",
  "tools/metamorphic-testing.html",
  "tools/pairwise-all-pairs.html",
  "tools/random-test-data.html",
  "tools/rbt-register.html",
  "tools/state-transition.html"
];
const expected = "QUEST - TestPRO v7.3.57";

test("all suite and tool pages display only the same tested build", () => {
  for (const relative of pages) {
    const html = fs.readFileSync(path.join(root, relative), "utf8");
    assert.ok(html.includes(expected), relative + " is missing " + expected);
    const versions = [...new Set([...html.matchAll(/v7\.3\.\d+(?:\.\d+)?/g)].map(match => match[0]))];
    assert.deepEqual(versions, ["v7.3.57"], relative + " contains inconsistent version labels: " + versions.join(", "));
  }
});

test("all non-Home pages load the shared suite header", () => { for (const relative of pages.filter(p => p !== "index.html")) { const html = fs.readFileSync(path.join(root, relative), "utf8"); const src = relative.startsWith("tools/") ? "../shared/global-header.js" : "shared/global-header.js"; assert.ok(html.includes(src), relative + " is missing the shared header"); } const script = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8"); assert.match(script, /quest-suite-global-header/); assert.match(script, /Project: loading/); assert.ok(script.includes("@media(max-width:760px)"), "mobile breakpoint missing"); });

test("standalone HTML export actions are clearly distinguished from project saving", () => { for (const relative of pages) { const html = fs.readFileSync(path.join(root, relative), "utf8"); assert.ok(!html.includes("Save Tool (.html)"), relative + " still uses the ambiguous Save Tool label"); } });

test("R2Q uses a freshly rebuilt non-sticky page identity row", () => {
  const html = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(html, /<section class="r2q-page-heading"/);
  assert.match(html, /r2q-page-heading__brand/);
  assert.match(html, /R2Q Wizard/);
  assert.match(html, /QUEST - TestPRO v7.3.57/);
  assert.match(html, /r2q-page-heading__back/);
  assert.doesNotMatch(html, /<header class="quest-master-header">/);
  assert.match(html, /\.r2q-page-heading\{[^}]*grid-template-columns/);
  assert.match(html, /@media\(max-width:760px\)/);
});

test("Home remains free of the shared suite header", () => {
  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!home.includes("shared/global-header.js"));
});

test("shared responsive baseline supports mobile overflow and compact navigation", () => {
  const script = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8");
  assert.match(script, /overflow-x:clip/);
  assert.match(script, /overflow-x:auto/);
  assert.match(script, /min-height:36px/);
  assert.match(script, /grid-template-columns:minmax\(0,1fr\)/);
});

test("shared header exposes the named-design manager actions", () => {
  const header = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8");
  for (const token of ["Saved Designs", "Save Design", "Save As", "Open", "Rename", "Duplicate", "Delete"]) assert.ok(header.includes(token), "missing shared design action: " + token);
});

test("Saved Designs row actions do not submit and close the dialog form", () => {
  const header = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8");
  for (const action of ["open", "rename", "duplicate", "del"]) {
    assert.match(header, new RegExp("const " + action + "=document\\.createElement\\('button'\\);" + action + "\\.type='button';"), action + " must be a non-submit dialog action");
  }
});

test("Base Choice and R2Q expose named design snapshot and restore adapters", () => {
  const base = fs.readFileSync(path.join(root, "tools/base-choice.html"), "utf8");
  const r2q = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  for (const token of ["toolKey: 'base-choice'", "listDesigns:", "snapshot:", "loadDesign:", "saveDesign:"]) assert.ok(base.includes(token), "Base Choice adapter missing " + token);
  for (const token of ["toolKey:'r2q'", "listDesigns:", "snapshot:", "loadDesign:", "saveDesign:"]) assert.ok(r2q.includes(token), "R2Q adapter missing " + token);
});


test("Home places the build label with the TestPRO identity and exposes Projects navigation", () => {
  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(home, /class="brand-descriptor"[\s\S]*?class="quest-version">QUEST - TestPRO v7\.3\.57/);
  assert.match(home, /<nav class="home-nav"[\s\S]*?href="project-portfolio\.html">Projects/);
  assert.match(home, /@media\(max-width:1024px\)/);
});

test("shared header does not repeat the tool name and Save Now requests a name for unnamed work", () => {
  const header = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8");
  assert.doesNotMatch(header, /qsg-work-product/);
  assert.match(header, /currentDesignId/);
  assert.match(header, /Name this design in Saved Designs/);
  assert.match(header, /Enter a name, then choose Save Design/);
});

test("R2Q design restore leaves analysis available and does not immediately overwrite the restored design", () => {
  const r2q = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(r2q, /loadDesign:async\(design\)=>\{[\s\S]*?r2qSaveDirty=false;document\.getElementById\('analyzeButton'\)\.disabled=false/);
  assert.match(r2q, /render\(QUEST_R2Q_ENGINE\.analyze\(normalized,\{domain:domainSelect\.value\}\)\);if\(typeof r2qScheduleSave==='function'\)r2qScheduleSave\(\)/);
  assert.doesNotMatch(r2q, /activeR2QDesignId=design\.id;[\s\S]{0,300}r2qScheduleSave\(\);r2qSaveStatus\('Loaded design/);
});
