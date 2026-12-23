(function (root) {
  "use strict";

  const DB_NAME = "quest-test-analysis";
  const DB_VERSION = 1;
  const PROJECTS = "projects";
  const META = "metadata";
  const ACTIVE_KEY = "activeProjectId";
  const FORMAT = "QUEST-TEST-ANALYSIS-PROJECT";
  const FORMAT_VERSION = 1;
  const MAX_IMPORT_BYTES = 25 * 1024 * 1024;

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
    });
  }

  function transactionDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed."));
    });
  }

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function makeId() {
    if (root.crypto && typeof root.crypto.randomUUID === "function") return root.crypto.randomUUID();
    return "quest-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function validateProject(project) {
    if (!project || typeof project !== "object" || Array.isArray(project)) throw new TypeError("A project object is required.");
    if (typeof project.id !== "string" || !project.id.trim()) throw new TypeError("Project ID is required.");
    if (typeof project.name !== "string" || !project.name.trim()) throw new TypeError("Project name is required.");
    if (!project.data || typeof project.data !== "object" || Array.isArray(project.data)) throw new TypeError("Project data must be an object.");
    if (project.data.tools !== undefined && (!project.data.tools || typeof project.data.tools !== "object" || Array.isArray(project.data.tools))) {
      throw new TypeError("Project tool data must be an object.");
    }
    return project;
  }

  function validateToolKey(key) {
    if (typeof key !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) {
      throw new TypeError("A valid stable tool key is required.");
    }
  }

  function openDatabase() {
    if (!root.indexedDB) return Promise.reject(new Error("IndexedDB is not available in this browser."));
    return new Promise((resolve, reject) => {
      const request = root.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PROJECTS)) {
          const store = db.createObjectStore(PROJECTS, { keyPath: "id" });
          store.createIndex("updatedAt", "updatedAt", { unique: false });
          store.createIndex("name", "name", { unique: false });
        }
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "key" });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error("Unable to open QUEST Test Analysis storage."));
      request.onblocked = () => reject(new Error("Storage upgrade is blocked by another QUEST tab. Close other tabs and retry."));
    });
  }

  async function withStore(names, mode, operation) {
    const db = await openDatabase();
    let tx;
    try {
      tx = db.transaction(names, mode);
      const result = await operation(tx);
      await transactionDone(tx);
      return result;
    } catch (error) {
      if (tx && tx.readyState !== "done") {
        try { tx.abort(); } catch (_) {}
      }
      throw error;
    } finally {
      db.close();
    }
  }

  function mergeToolData(project, toolKey, data) {
    validateToolKey(toolKey);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new TypeError("Tool data must be an object.");
    const next = clone(project);
    next.data = next.data && typeof next.data === "object" ? next.data : {};
    next.data.tools = next.data.tools && typeof next.data.tools === "object" ? next.data.tools : {};
    next.data.tools[toolKey] = clone(data);
    return next;
  }

  const repository = {
    databaseName: DB_NAME,
    schemaVersion: DB_VERSION,

    async listProjects() {
      return withStore(PROJECTS, "readonly", async tx => {
        const rows = await requestResult(tx.objectStore(PROJECTS).getAll());
        return rows.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
      });
    },

    async getProject(id) {
      if (typeof id !== "string" || !id.trim()) throw new TypeError("Project ID is required.");
      return withStore(PROJECTS, "readonly", tx => requestResult(tx.objectStore(PROJECTS).get(id)));
    },

    async createProject(input) {
      if (!input || typeof input.name !== "string" || !input.name.trim()) throw new TypeError("Project name is required.");
      const now = new Date().toISOString();
      const project = validateProject({
        id: input.id || makeId(),
        schemaVersion: 1,
        name: input.name.trim(),
        code: typeof input.code === "string" ? input.code.trim() : "",
        description: typeof input.description === "string" ? input.description : "",
        status: input.status || "Active",
        createdAt: now,
        updatedAt: now,
        revision: 1,
        data: input.data ? clone(input.data) : { tools: {} }
      });
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        if (await requestResult(store.get(project.id))) throw new Error("A project with this ID already exists.");
        await requestResult(store.add(project));
      });
      return clone(project);
    },

    async saveProject(project, options) {
      const candidate = validateProject(clone(project));
      const expectedRevision = options && Number.isInteger(options.expectedRevision) ? options.expectedRevision : candidate.revision;
      const now = new Date().toISOString();
      let saved;
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        const existing = await requestResult(store.get(candidate.id));
        if (!existing) throw new Error("Project not found. Use createProject for new projects.");
        if (Number.isInteger(expectedRevision) && existing.revision !== expectedRevision) {
          const error = new Error("This project was changed in another tab. Reload the latest version before saving.");
          error.code = "QUEST_PROJECT_CONFLICT";
          throw error;
        }
        saved = Object.assign({}, candidate, {
          schemaVersion: 1,
          createdAt: existing.createdAt || candidate.createdAt || now,
          updatedAt: now,
          revision: (existing.revision || 0) + 1
        });
        await requestResult(store.put(saved));
      });
      return clone(saved);
    },

    async getToolData(projectId, toolKey) {
      validateToolKey(toolKey);
      const project = await this.getProject(projectId);
      if (!project) throw new Error("Project not found.");
      const tools = project.data && project.data.tools || {};
      return tools[toolKey] === undefined ? null : clone(tools[toolKey]);
    },

    async saveToolData(projectId, toolKey, data, options) {
      validateToolKey(toolKey);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new TypeError("Tool data must be an object.");
      const expectedRevision = options && Number.isInteger(options.expectedRevision) ? options.expectedRevision : null;
      let saved;
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        const project = await requestResult(store.get(projectId));
        if (!project) throw new Error("Project not found.");
        if (expectedRevision !== null && (project.revision || 0) !== expectedRevision) {
          const error = new Error("This project was changed in another tab. Reload the latest version before saving.");
          error.code = "QUEST_PROJECT_CONFLICT";
          throw error;
        }
        saved = mergeToolData(project, toolKey, data);
        saved.updatedAt = new Date().toISOString();
        saved.revision = (project.revision || 0) + 1;
        await requestResult(store.put(saved));
      });
      return clone(saved);
    },

    async listDesigns(projectId, toolKey) {
      if (toolKey) validateToolKey(toolKey);
      const project = await this.getProject(projectId);
      if (!project) throw new Error("Project not found.");
      const designs = project.data && project.data.designs || {};
      return Object.values(designs).filter(item => !toolKey || item.toolKey === toolKey)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(clone);
    },

    async getDesign(projectId, designId) {
      if (typeof designId !== "string" || !designId.trim()) throw new TypeError("Design ID is required.");
      const project = await this.getProject(projectId);
      if (!project) throw new Error("Project not found.");
      const design = project.data && project.data.designs && project.data.designs[designId];
      return design ? clone(design) : null;
    },

    async saveDesign(projectId, input, options) {
      if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("A design object is required.");
      validateToolKey(input.toolKey);
      if (typeof input.name !== "string" || !input.name.trim()) throw new TypeError("A design name is required.");
      if (!input.data || typeof input.data !== "object" || Array.isArray(input.data)) throw new TypeError("Design data must be an object.");
      const now = new Date().toISOString();
      let saved;
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        const project = await requestResult(store.get(projectId));
        if (!project) throw new Error("Project not found.");
        const designs = project.data && project.data.designs || {};
        const id = input.id || makeId();
        const existing = designs[id];
        if (input.id && !existing && options && options.updateOnly) throw new Error("Design not found.");
        if (existing && existing.toolKey !== input.toolKey) throw new Error("A design cannot be moved between tools.");
        const expectedRevision = options && Number.isInteger(options.expectedRevision) ? options.expectedRevision : null;
        if (existing && expectedRevision !== null && existing.revision !== expectedRevision) {
          const error = new Error("This design changed elsewhere. Reload before saving.");
          error.code = "QUEST_DESIGN_CONFLICT";
          throw error;
        }
        saved = { id, toolKey: input.toolKey, name: input.name.trim(), data: clone(input.data),
          createdAt: existing ? existing.createdAt : now, updatedAt: now,
          revision: existing ? existing.revision + 1 : 1 };
        const next = clone(project);
        next.data = next.data || {};
        next.data.designs = Object.assign({}, designs, { [id]: saved });
        next.updatedAt = now;
        next.revision = (project.revision || 0) + 1;
        await requestResult(store.put(next));
      });
      return clone(saved);
    },

    async renameDesign(projectId, designId, name) {
      if (typeof name !== "string" || !name.trim()) throw new TypeError("A design name is required.");
      const existing = await this.getDesign(projectId, designId);
      if (!existing) throw new Error("Design not found.");
      return this.saveDesign(projectId, Object.assign({}, existing, { name: name.trim() }), { updateOnly: true, expectedRevision: existing.revision });
    },

    async duplicateDesign(projectId, designId, name) {
      const existing = await this.getDesign(projectId, designId);
      if (!existing) throw new Error("Design not found.");
      return this.saveDesign(projectId, { toolKey: existing.toolKey, name: (name || (existing.name + " Copy")).trim(), data: existing.data });
    },

    async deleteDesign(projectId, designId) {
      let deleted = false;
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        const project = await requestResult(store.get(projectId));
        if (!project) throw new Error("Project not found.");
        const designs = Object.assign({}, project.data && project.data.designs || {});
        if (!designs[designId]) return;
        delete designs[designId];
        const next = clone(project);
        next.data = next.data || {};
        next.data.designs = designs;
        next.updatedAt = new Date().toISOString();
        next.revision = (project.revision || 0) + 1;
        await requestResult(store.put(next));
        deleted = true;
      });
      return deleted;
    },

    async deleteProject(id) {
      if (typeof id !== "string" || !id.trim()) throw new TypeError("Project ID is required.");
      await withStore([PROJECTS, META], "readwrite", async tx => {
        await requestResult(tx.objectStore(PROJECTS).delete(id));
        const meta = tx.objectStore(META);
        const active = await requestResult(meta.get(ACTIVE_KEY));
        if (active && active.value === id) await requestResult(meta.put({ key: ACTIVE_KEY, value: null }));
      });
      return true;
    },

    async getActiveProjectId() {
      return withStore(META, "readonly", async tx => {
        const row = await requestResult(tx.objectStore(META).get(ACTIVE_KEY));
        return row ? row.value : null;
      });
    },

    async setActiveProjectId(id) {
      if (id) {
        const project = await this.getProject(id);
        if (!project) throw new Error("Cannot select an unknown project.");
      }
      await withStore(META, "readwrite", tx =>
        requestResult(tx.objectStore(META).put({ key: ACTIVE_KEY, value: id || null }))
      );
      return id || null;
    },

    async exportProject(id, appVersion) {
      const project = await this.getProject(id);
      if (!project) throw new Error("Project not found.");
      const payload = {
        format: FORMAT,
        formatVersion: FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        appVersion: appVersion || "QUEST - TestPRO v7.3.xx",
        project: clone(project)
      };
      return payload;
    },

    async importProject(payload, options) {
      if (!payload || typeof payload !== "object" || payload.format !== FORMAT) throw new Error("This is not a QUEST Test Analysis project backup.");
      if (payload.formatVersion !== FORMAT_VERSION) throw new Error("Unsupported QUEST project backup format version.");
      const bytes = new TextEncoder().encode(JSON.stringify(payload)).length;
      if (bytes > MAX_IMPORT_BYTES) throw new Error("Project backup exceeds the 25 MB import limit.");
      const source = validateProject(clone(payload.project));
      const now = new Date().toISOString();
      const preserveId = !!(options && options.preserveId);
      const imported = Object.assign({}, source, {
        id: preserveId ? source.id : makeId(),
        createdAt: now,
        updatedAt: now,
        revision: 1
      });
      await withStore(PROJECTS, "readwrite", async tx => {
        const store = tx.objectStore(PROJECTS);
        if (await requestResult(store.get(imported.id))) throw new Error("A project with this ID already exists; import did not overwrite it.");
        await requestResult(store.add(imported));
      });
      return clone(imported);
    }
  };

  root.QUESTTestAnalysisProjectRepository = Object.freeze(repository);
  if (typeof module !== "undefined" && module.exports) module.exports = repository;
})(typeof window !== "undefined" ? window : globalThis);
