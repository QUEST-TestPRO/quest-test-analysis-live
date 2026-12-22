const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const portfolio = fs.readFileSync(path.join(root, "project-portfolio.html"), "utf8");
const suite = fs.readFileSync(path.join(root, "analysis-suite.html"), "utf8");

test("project portfolio loads the central repository service", () => {
  assert.match(portfolio, /shared\/project-repository\.js/);
  assert.match(portfolio, /QUESTTestAnalysisProjectRepository/);
});

test("suite header provides access to the project portfolio", () => {
  assert.match(suite, /href="project-portfolio\.html"/);
  assert.match(suite, />Projects<\/a>/);
});

test("portfolio exposes project create, search, import, export and delete actions", () => {
  for (const marker of ["newProjectBtn", "search", "importBtn", "exportProject", "deleteProject"]) {
    assert.ok(portfolio.includes(marker), "Missing portfolio action: " + marker);
  }
});

test("portfolio warns before destructive project deletion", () => {
  assert.match(portfolio, /confirm\(/);
  assert.match(portfolio, /Export a backup first/);
});

test("portfolio does not directly use localStorage", () => {
  assert.doesNotMatch(portfolio, /localStorage/);
});
