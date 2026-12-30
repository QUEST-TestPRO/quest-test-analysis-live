// Gives every form field without a label an accessible name taken from the text around it.
(function () {
  'use strict';
  const FIELDS = 'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]), select, textarea';
  const clean = t => String(t || '').replace(/\s+/g, ' ').replace(/[\s:*]+$/, '').trim().slice(0, 80);
  function nameFor(el) {
    // Table cell: column heading plus row number.
    const cell = el.closest('td');
    if (cell) {
      const table = cell.closest('table'), row = cell.parentElement;
      const head = table && table.tHead && table.tHead.rows[table.tHead.rows.length - 1].cells[cell.cellIndex];
      if (head && clean(head.textContent)) return `${clean(head.textContent)}, row ${row.sectionRowIndex + 1}`;
    }
    if (el.placeholder && !/^[-+∞\d.\s]+$/.test(el.placeholder)) return clean(el.placeholder);
    // Nearest visible text before the field, looking up to three levels.
    let node = el;
    for (let level = 0; level < 3 && node; level++, node = node.parentElement) {
      for (let prev = node.previousElementSibling; prev; prev = prev.previousElementSibling) {
        if (prev.matches(FIELDS) || prev.querySelector(FIELDS)) continue;
        const text = clean(prev.textContent);
        if (text) {
          const kind = el.type === 'range' ? ' slider' : '';
          const bound = /∞/.test(el.placeholder) ? (el.placeholder.startsWith('-') ? ' minimum' : ' maximum') : '';
          return text + bound + kind;
        }
      }
    }
    return clean((el.id || String(el.className).split(' ')[0] || 'field').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' '));
  }
  function label(root) {
    root.querySelectorAll(FIELDS).forEach(el => {
      if ((el.labels && el.labels.length) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title) return;
      el.setAttribute('aria-label', nameFor(el));
    });
  }
  label(document);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; label(document); });
  }).observe(document.body, { childList: true, subtree: true });
})();
