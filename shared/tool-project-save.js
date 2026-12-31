/* Project autosave, Save Now and Saved Designs for a tool page.
   QUESTProjectSave({ toolKey, snapshot, valid, restore }) sets window.QUESTToolPersistence, which global-header.js uses. */
(function () {
  'use strict';
  window.QUESTProjectSave = function ({ toolKey, snapshot, valid, restore }) {
    let project = null, revision = null, ready = false, dirty = false, timer = null, generation = 0, designId = null, last = '', queue = Promise.resolve();
    const repo = () => window.QUESTTestAnalysisProjectRepository;
    const copy = () => JSON.parse(JSON.stringify(snapshot()));
    const status = message => window.dispatchEvent(new CustomEvent('quest:project-save-status', { detail: { message } }));
    const load = data => { restore(JSON.parse(JSON.stringify(data))); last = JSON.stringify(copy()); };

    async function refreshRevision() {
      const current = await repo().getProject(project);
      if (current) revision = current.revision;
      return revision;
    }

    function saveNow() {
      if (!ready || !project) return Promise.reject(new Error('Open a project before saving this design.'));
      clearTimeout(timer);
      const mine = ++generation, data = copy(), openDesign = designId;
      dirty = true;
      // A failed write must not block the next attempt.
      queue = queue.catch(() => {}).then(async () => {
        status('Saving…');
        try {
          revision = (await repo().saveToolData(project, toolKey, data, { expectedRevision: revision })).revision;
          const design = openDesign && await repo().getDesign(project, openDesign);
          if (design) {
            await repo().saveDesign(project, { id: openDesign, toolKey, name: design.name, data }, { updateOnly: true });
            await refreshRevision();
          }
          last = JSON.stringify(data);
          if (mine === generation) dirty = false;
          status(dirty ? 'Unsaved changes' : 'Saved');
        } catch (error) {
          status(error && error.code === 'QUEST_PROJECT_CONFLICT' ? 'Save conflict — reload project' : 'Save failed: ' + error.message);
          throw error;
        }
      });
      return queue.then(() => true);
    }

    // Unchanged data is not written again, so searching or switching tabs does not save.
    function schedule() {
      if (!ready || !project) return;
      if (!dirty && JSON.stringify(copy()) === last) return;
      clearTimeout(timer);
      generation++;
      dirty = true;
      status('Unsaved changes');
      timer = setTimeout(() => saveNow().catch(() => {}), 500);
    }

    window.QUESTToolPersistence = {
      toolKey,
      initialize: async store => {
        project = await store.getActiveProjectId();
        const current = project && await store.getProject(project);
        if (!current) { project = null; return; }
        revision = Number.isInteger(current.revision) ? current.revision : 0;
        const before = JSON.stringify(copy());
        const saved = await store.getToolData(project, toolKey);
        // Work typed while the project was loading is kept.
        if (valid(saved) && JSON.stringify(copy()) === before) load(saved);
        else last = before;
        ready = true;
        schedule();
      },
      snapshot: copy,
      listDesigns: async () => repo().listDesigns(project, toolKey),
      currentDesignId: () => designId,
      refreshRevision,
      saveNow,
      saveDesign: async (name, existingId) => {
        await saveNow();
        const saved = await repo().saveDesign(project, { id: existingId || undefined, toolKey, name, data: copy() }, existingId ? { updateOnly: true } : undefined);
        await refreshRevision();
        designId = saved.id;
        return saved;
      },
      loadDesign: async design => {
        if (!design || design.toolKey !== toolKey || !valid(design.data)) throw new Error('This is not a valid design for this tool.');
        if (dirty) await saveNow();
        await refreshRevision();
        load(design.data);
        designId = design.id;
        await saveNow();
      }
    };

    // The page header has its own buttons for samples and reset, so the whole document is watched.
    ['input', 'change', 'click'].forEach(type => document.addEventListener(type, () => setTimeout(schedule, 0), true));
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    // Replacing the whole workspace (sample, reset, clone) must not overwrite the open design.
    return { detach: () => { designId = null; } };
  };
})();
