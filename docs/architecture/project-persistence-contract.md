# QUEST Test Analysis — Project Persistence Contract

Status: Design proposal for review. This document does not change application behaviour.

## 1. Scope and boundaries

- Applies only to QUEST Test Analysis.
- Test Management remains a separate application and repository.
- Browser-local storage is the initial and only persistence target. No login, cloud database, or sync.
- All Test Analysis tools use one repository API. A tool must not create its own project database or write directly to IndexedDB/localStorage.
- Existing tool workflows and standalone exports remain available during migration unless a later approved change replaces them.

## 2. Proposed IndexedDB database

Database name: `quest-test-analysis`

Initial database version: `1`

Object stores:

| Store | Key | Purpose |
|---|---|---|
| `projects` | `id` | Complete project records |
| `metadata` | `key` | Active project ID and repository-level preferences |

Indexes on `projects`:
- `updatedAt` (non-unique)
- `name` (non-unique)

Database version and project schema version are separate. IndexedDB upgrades must be additive and must not delete existing records.

## 3. Project record envelope

```js
{
  id: "stable-uuid",
  schemaVersion: 1,
  name: "Project name",
  code: "PROJECT-CODE",
  description: "",
  status: "Active",
  createdAt: "ISO-8601",
  updatedAt: "ISO-8601",
  data: {
    tools: {
      "base-choice": {},
      "black-box-techniques": {},
      "checklist-workbench": {},
      "crud-testing": {},
      "decision-table": {},
      "exploratory-testing": {},
      "metamorphic-testing": {},
      "pairwise-testing": {},
      "random-test-data": {},
      "rbt-register": {},
      "state-transition": {},
      "requirements-intelligence": {}
    }
  }
}
```

The tool keys are stable identifiers, not page titles or display labels. Each tool owns only its namespace. A tool must preserve unknown namespaces when saving a project so that one tool cannot erase another tool's data.

Tool data is stored as a serializable JSON-compatible object. DOM nodes, functions, Blob URLs, browser handles, and transient UI state must not be persisted.

## 4. Repository API contract

The application-facing service should expose:

- `listProjects()`
- `getProject(id)`
- `createProject(input)`
- `saveProject(project, options)`
- `deleteProject(id)`
- `getActiveProjectId()`
- `setActiveProjectId(id)`
- `exportProject(id)`
- `importProject(package, options)`

Tool-facing helpers should expose namespaced operations:

- `getToolData(projectId, toolKey)`
- `saveToolData(projectId, toolKey, data)`

A namespaced save must read the latest project record and update only the specified tool namespace within one read-write transaction. It must preserve every other tool namespace and project metadata.

## 5. Save and recovery behaviour

- Autosave should be debounced to avoid writing on every keystroke.
- Save state must be visible: Saving, Saved, or Save failed.
- A success indicator is shown only after the IndexedDB transaction completes.
- On failure, keep the in-memory working state and show a recoverable error. Never silently fall back to localStorage.
- Do not overwrite the last successfully saved record with an invalid or incomplete payload.
- Project switching and deletion must warn when there are unsaved changes.
- Deletion requires explicit confirmation.
- Handle unavailable IndexedDB, quota errors, transaction failures, and blocked upgrades.
- Multiple tabs must not silently overwrite newer project data. Use a record revision or updatedAt comparison and surface a conflict that allows the user to reload or deliberately retry.

## 6. Project backup and restore

Portable backup extension: `.quest`. File content is JSON with a versioned envelope:

```js
{
  format: "QUEST-TEST-ANALYSIS-PROJECT",
  formatVersion: 1,
  exportedAt: "ISO-8601",
  appVersion: "QUEST - TestPRO v7.3.xx",
  project: { /* complete project record */ }
}
```

Import validation must check:
- Format identifier and supported format version.
- Required project fields and valid data shape.
- Payload size before parsing/writing.
- Tool namespaces are objects and are JSON-serializable.
- Unsupported future versions are rejected safely.

Default import behaviour creates a new project ID. Import must never silently replace an existing project. Any future replace operation must be separate, explicit, and confirmed.

Legacy per-tool JSON export/import remains supported during the migration period.

## 7. Existing data and migration

The source audit found:
- Exploratory Testing / Test Charter has LocalStorage autosave and JSON backup.
- Metamorphic Testing has JSON export/import.
- State Transition has JSON export/import.
- Other audited tools expose varying export capabilities but no common project persistence layer.

Migration rules:
1. Preserve the existing Test Charter LocalStorage key and contents.
2. Read and validate legacy data before writing to IndexedDB.
3. Map the existing Test Charter state into the `exploratory-testing` namespace.
4. Read the migrated value back and compare it with the source.
5. Mark migration complete only after verification.
6. Do not delete legacy LocalStorage data during the initial release.
7. If migration fails, keep the legacy workflow operational and show a recoverable message.
8. Do not automatically import tool exports as project data without a verified mapping for that tool's schema.

## 8. Tool integration sequence

Integrate one tool at a time, starting with a low-risk tool that has a clear serializable state model. Before each integration:
- Identify the complete state required to restore the tool.
- Separate persistent domain data from transient UI state.
- Define load, save, reset, and project-switch behaviour.
- Preserve existing export/import compatibility.
- Add reload, project isolation, failure, and regression tests.

Test Charter migration is a dedicated step and must not be combined with the first tool integration.

## 9. Acceptance criteria

The design is ready for implementation when the following are agreed:
- Project envelope and stable tool namespace identifiers.
- Repository API and transaction semantics.
- Autosave and visible save-state behaviour.
- Multi-tab conflict policy.
- Backup format and safe import rules.
- Test Charter migration and rollback/recovery rules.
- First tool integration candidate and test coverage.

## 10. Explicit non-goals

- No cloud storage or synchronization.
- No account or authentication system.
- No merge with Test Management.
- No deletion of legacy data during initial migration.
- No mass conversion of every tool in one release.
