const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const html = fs.readFileSync(path.join(root, "tools/base-choice.html"), "utf8");

function mainToolScript() {
  const start = html.indexOf("<script>", html.indexOf("btnDownloadCsv"));
  const end = html.indexOf("</script>", start);
  assert.ok(start >= 0 && end > start, "Base Choice main script must be present");
  return html.slice(start + 8, end);
}

test("Base Choice project integration script is syntactically valid", () => {
  assert.doesNotThrow(() => new vm.Script(mainToolScript()));
});

test("Base Choice loads and saves only its own project namespace", () => {
  assert.match(html, /getActiveProjectId\(\)/);
  assert.match(html, /getToolData\(activeProjectId, 'base-choice'\)/);
  assert.match(html, /saveToolData\([\s\S]*?activeProjectId, 'base-choice', snapshot, \{ expectedRevision: projectSaveRevision \}\)/);
});

test("Base Choice autosaves factor and rule changes", () => {
  assert.match(html, /function scheduleProjectSave\(\)/);
  assert.match(html, /setTimeout\(\(\) => \{/);
  assert.match(html, /scheduleProjectSave\(\);/);
  assert.match(html, /data-factor-name/);
  assert.match(html, /btnAddRule/);
  assert.match(html, /data-del-rule/);
});

test("Base Choice remains usable when no project is active", () => {
  assert.match(html, /No active project/);
  assert.match(html, /loadHotelPreset\(\)/);
});

test("Base Choice passes the loaded project revision to namespaced saves", () => {
  assert.match(html, /projectSaveRevision = Number\.isInteger\(project\.revision\)/);
  assert.match(html, /saveToolData\([\s\S]*?\{ expectedRevision: projectSaveRevision \}/);
});

test("Base Choice warns before navigating away with unsaved changes", () => {
  assert.match(html, /projectSaveDirty = true/);
  assert.match(html, /addEventListener\('beforeunload'/);
  assert.match(html, /event\.returnValue = ''/);
});
