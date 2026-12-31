/* QUEST - TestPRO: one-file backup of every project, and a reminder when work is not backed up.
   Projects live only in this browser, so this file is the user's safety copy. */
(function () {
  'use strict';
  const FORMAT = 'QUEST-BACKUP-ALL', LAST = 'quest-last-backup', SNOOZE = 'quest-backup-snooze', DAY = 86400000;
  const read = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (e) {} };
  const repo = () => window.QUESTTestAnalysisProjectRepository;

  async function backupAll() {
    const projects = await repo().listProjects();
    if (!projects.length) throw new Error('There are no projects to back up yet.');
    const started = new Date().toISOString();
    const items = [];
    for (const project of projects) items.push(await repo().exportProject(project.id, 'QUEST - TestPRO v7.3.57'));
    const blob = new Blob([JSON.stringify({ format: FORMAT, formatVersion: 1, exportedAt: started, projects: items })], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'QUEST-backup-' + started.slice(0, 10) + '.quest';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    write(LAST, started);
    hide();
    return items.length;
  }

  // Restores the projects that are missing. A project that is already here is never overwritten.
  async function restoreAll(payload) {
    if (!payload || payload.format !== FORMAT || payload.formatVersion !== 1 || !Array.isArray(payload.projects)) throw new Error('This is not a QUEST full backup.');
    const result = { restored: 0, skipped: 0, failed: 0 };
    for (const item of payload.projects) {
      try {
        const id = item && item.project && item.project.id;
        if (id && await repo().getProject(id)) { result.skipped++; continue; }
        await repo().importProject(item, { preserveId: true });
        result.restored++;
      } catch (error) { result.failed++; }
    }
    return result;
  }

  function hide() { const box = document.getElementById('questBackupReminder'); if (box) box.remove(); }

  async function remind() {
    if (Date.now() < Number(read(SNOOZE))) return;
    const last = Date.parse(read(LAST)) || 0;
    if (Date.now() - last < 7 * DAY) return;
    const changed = (await repo().listProjects()).some(p => (Date.parse(p.updatedAt) || 0) > last);
    if (!changed) return;
    hide();
    const box = document.createElement('div');
    box.id = 'questBackupReminder';
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2000;max-width:min(380px,calc(100vw - 32px));box-sizing:border-box;background:#fff;color:#0b192c;border:2px solid #f97316;border-radius:12px;box-shadow:0 12px 32px #0b192c33;padding:14px;font:14px/1.45 system-ui,sans-serif';
    const text = document.createElement('p');
    text.style.margin = '0 0 10px';
    text.textContent = (last ? 'Your projects have changes since your last backup.' : 'Your projects are not backed up yet.') + ' They are stored only in this browser.';
    const button = (label, primary, run) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.style.cssText = 'margin-right:8px;padding:8px 12px;border-radius:8px;font:700 13px system-ui,sans-serif;cursor:pointer;border:1px solid ' + (primary ? '#f97316;background:#f97316;color:#fff' : '#cbd5e1;background:#fff;color:#17365d');
      b.addEventListener('click', run);
      return b;
    };
    box.append(text,
      button('Back up now', true, () => backupAll().catch(e => { text.textContent = 'Backup failed: ' + e.message; })),
      button('Remind me tomorrow', false, () => { write(SNOOZE, String(Date.now() + DAY)); hide(); }));
    document.body.appendChild(box);
  }

  window.QUESTBackup = Object.freeze({ backupAll, restoreAll, remind });
  const start = () => remind().catch(() => {});
  if (repo()) start();
  else {
    const script = document.createElement('script');
    script.src = new URL('project-repository.js', document.currentScript.src).href;
    script.onload = start;
    document.head.appendChild(script);
  }
})();
