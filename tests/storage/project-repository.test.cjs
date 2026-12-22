const test = require("node:test");
const assert = require("node:assert/strict");
const { indexedDB, IDBKeyRange } = require("fake-indexeddb");

globalThis.indexedDB = indexedDB;
globalThis.IDBKeyRange = IDBKeyRange;

const repository = require("../../shared/project-repository.js");

test("creates and lists isolated projects", async () => {
  const a = await repository.createProject({ name: "Alpha" });
  const b = await repository.createProject({ name: "Beta" });
  assert.ok(a.id);
  assert.notEqual(a.id, b.id);
  assert.deepEqual((await repository.listProjects()).map(p => p.name).sort(), ["Alpha", "Beta"]);
});

test("rejects duplicate project IDs without overwriting", async () => {
  const project = await repository.createProject({ id: "fixed-id", name: "Original" });
  await assert.rejects(repository.createProject({ id: "fixed-id", name: "Replacement" }), /already exists/);
  assert.equal((await repository.getProject(project.id)).name, "Original");
});

test("saves tool data without erasing other tool namespaces", async () => {
  const project = await repository.createProject({ name: "Tool isolation" });
  await repository.saveToolData(project.id, "base-choice", { cases: [1, 2] });
  await repository.saveToolData(project.id, "checklist-workbench", { checks: ["A"] });
  assert.deepEqual(await repository.getToolData(project.id, "base-choice"), { cases: [1, 2] });
  assert.deepEqual(await repository.getToolData(project.id, "checklist-workbench"), { checks: ["A"] });
});

test("rejects invalid tool keys and non-object tool data", async () => {
  const project = await repository.createProject({ name: "Validation" });
  await assert.rejects(repository.saveToolData(project.id, "../bad", {}), /stable tool key/);
  await assert.rejects(repository.saveToolData(project.id, "base-choice", []), /must be an object/);
});

test("detects stale project revisions instead of silently overwriting", async () => {
  const project = await repository.createProject({ name: "Conflict" });
  const first = await repository.getProject(project.id);
  const second = await repository.getProject(project.id);
  const saved = await repository.saveProject({ ...first, name: "First update" });
  assert.equal(saved.revision, 2);
  await assert.rejects(
    repository.saveProject({ ...second, name: "Stale update" }),
    error => error.code === "QUEST_PROJECT_CONFLICT"
  );
  assert.equal((await repository.getProject(project.id)).name, "First update");
});

test("sets and clears the active project when deleted", async () => {
  const project = await repository.createProject({ name: "Active" });
  await repository.setActiveProjectId(project.id);
  assert.equal(await repository.getActiveProjectId(), project.id);
  await repository.deleteProject(project.id);
  assert.equal(await repository.getActiveProjectId(), null);
  assert.equal(await repository.getProject(project.id), undefined);
});

test("exports and imports a project under a new ID by default", async () => {
  const project = await repository.createProject({ name: "Backup", data: { tools: { "base-choice": { rows: [1] } } } });
  const payload = await repository.exportProject(project.id, "QUEST - TestPRO v7.3.54");
  const imported = await repository.importProject(payload);
  assert.notEqual(imported.id, project.id);
  assert.equal(imported.name, project.name);
  assert.deepEqual(imported.data, project.data);
  assert.equal(payload.appVersion, "QUEST - TestPRO v7.3.54");
});

test("rejects unsupported backup formats and versions", async () => {
  await assert.rejects(repository.importProject({ format: "OTHER", formatVersion: 1 }), /not a QUEST/);
  await assert.rejects(repository.importProject({ format: "QUEST-TEST-ANALYSIS-PROJECT", formatVersion: 99 }), /Unsupported/);
});

test("does not overwrite a project when importing with preserveId", async () => {
  const project = await repository.createProject({ id: "import-collision", name: "Keep me" });
  const payload = await repository.exportProject(project.id);
  await assert.rejects(repository.importProject(payload, { preserveId: true }), /did not overwrite/);
  assert.equal((await repository.getProject(project.id)).name, "Keep me");
});

test("namespaced tool saves reject stale revisions without overwriting newer project data", async () => {
  const project = await repository.createProject({ name: "Tool save conflict" });
  const first = await repository.getProject(project.id);
  const second = await repository.getProject(project.id);
  const saved = await repository.saveToolData(project.id, "base-choice", { factors: [{ name: "Latest" } ] }, { expectedRevision: first.revision });
  assert.equal(saved.revision, first.revision + 1);
  await assert.rejects(
    repository.saveToolData(project.id, "base-choice", { factors: [{ name: "Stale" }] }, { expectedRevision: second.revision }),
    error => error.code === "QUEST_PROJECT_CONFLICT"
  );
  assert.deepEqual(await repository.getToolData(project.id, "base-choice"), { factors: [{ name: "Latest" }] });
});
