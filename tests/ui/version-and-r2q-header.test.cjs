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
const expected = "QUEST - TestPRO v7.3.55";

test("all suite and tool pages display only the same tested build", () => {
  for (const relative of pages) {
    const html = fs.readFileSync(path.join(root, relative), "utf8");
    assert.ok(html.includes(expected), relative + " is missing " + expected);
    const versions = [...new Set([...html.matchAll(/v7\.3\.\d+(?:\.\d+)?/g)].map(match => match[0]))];
    assert.deepEqual(versions, ["v7.3.55"], relative + " contains inconsistent version labels: " + versions.join(", "));
  }
});

test("all pages load the shared suite header", () => { for (const relative of pages) { const html = fs.readFileSync(path.join(root, relative), "utf8"); const src = relative.startsWith("tools/") ? "../shared/global-header.js" : "shared/global-header.js"; assert.ok(html.includes(src), relative + " is missing the shared header"); } const script = fs.readFileSync(path.join(root, "shared/global-header.js"), "utf8"); assert.match(script, /quest-suite-global-header/); assert.match(script, /Project: loading/); });

test("standalone HTML export actions are clearly distinguished from project saving", () => { for (const relative of pages) { const html = fs.readFileSync(path.join(root, relative), "utf8"); assert.ok(!html.includes("Save Tool (.html)"), relative + " still uses the ambiguous Save Tool label"); } });

test("R2Q uses the Base Choice master header with sticky positioning and right-aligned actions", () => {
  const html = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(html, /<header class="quest-master-header">/);
  assert.match(html, /position:sticky;top:0;z-index:1000/);
  assert.match(html, /\.quest-master-actions\{[^}]*justify-content:flex-end/);
  assert.match(html, /\.quest-master-actions\{[^}]*margin-left:auto/);
  assert.match(html, /flex-wrap:wrap/);
});
