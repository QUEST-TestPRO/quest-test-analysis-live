const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "..");
const pages = [
  "analysis-suite.html",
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
const expected = "QUEST - TestPRO v7.3.53.1";

test("all suite and tool pages display the same tested build", () => {
  for (const relative of pages) {
    const html = fs.readFileSync(path.join(root, relative), "utf8");
    assert.ok(html.includes(expected), relative + " is missing " + expected);
    assert.doesNotMatch(html, /QUEST\s*-\s*TestPRO(?:\s+TA)?\s*v7\.3\.(?:46|50|53)(?!\.1)/, relative + " contains an obsolete version label");
  }
});

test("R2Q header actions are right-aligned and can wrap", () => {
  const html = fs.readFileSync(path.join(root, "requirements-intelligence.html"), "utf8");
  assert.match(html, /\.header-actions\{[^}]*justify-content:flex-end/);
  assert.match(html, /\.header-actions\{[^}]*margin-left:auto/);
  assert.match(html, /flex-wrap:wrap/);
});
