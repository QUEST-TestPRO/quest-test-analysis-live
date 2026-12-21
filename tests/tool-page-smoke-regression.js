'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const cases = [
  {
    page: 'tools/base-choice.html',
    ids: ['btnLoadHotelPreset','btnClearAll','btnAddFactor','btnAddRule','btnCopyTsv','btnDownloadCsv','suiteTableBody'],
    functions: ['loadHotelPreset','clearAll','generateBaseChoiceSuite','renderAll','buildExportRows'],
    minListeners: 8
  },
  {
    page: 'tools/checklist-workbench.html',
    ids: ['tabCustom','tabLibrary','custom-items-list','library-grid','library-runner-panel','btnSaveOffline'],
    functions: ['activateTab','renderLibrary','renderActiveLibraryRunner','downloadExportFile'],
    minListeners: 5
  },
  {
    page: 'tools/decision-table.html',
    ids: ['btnSampleLoan','btnSampleDiscount','btnGenerateFullMatrix','btnAddCondition','btnAddAction','decisionTableGrid'],
    functions: ['loadLoanPreset','loadEcommercePreset','generateAllCombinations','analyzeDecisionTable','renderDecisionTable'],
    minListeners: 10
  },
  {
    page: 'tools/metamorphic-testing.html',
    ids: ['sourceInput','addRelation','generateFollowups','evaluateAll','exportProject','importProject','results'],
    functions: ['addRelation','generate','evaluate','renderResults','payload'],
    minListeners: 6
  },
  {
    page: 'tools/pairwise-all-pairs.html',
    ids: ['btnClearFactors','factorsGrid','btnAddFactor','btnAddConstraint','btnCopyTsv','btnDownloadCsv','pairwiseBody'],
    functions: ['generateOneWiseSuite','generateTwoWiseSuite','generateConstrainedSuite','computeSuiteData','renderAll'],
    minListeners: 8
  },
  {
    page: 'tools/random-test-data.html',
    ids: ['domainCanvas','btnRunAll','btnCompareBoth','btnResetViz','tabVisualizer','tabDataGen'],
    functions: ['executeSteps','drawMainCanvas','generateRandomSuite','evaluateOracle','renderSuiteTable'],
    minListeners: 10
  },
  {
    page: 'tools/rbt-register.html',
    ids: ['riskForm','inputRiskItem','selectProb','selectImpact','btnSubmitRisk','btnLoadSampleSet','kpiTotal'],
    functions: ['renderAll','renderAnalytics','renderTable','renderIsoGuideline'],
    minListeners: 8
  },
  {
    page: 'tools/state-transition.html',
    ids: ['loadSample','addState','addTransition','validateModel','generatePaths','invalidMatrix','diagram'],
    functions: ['sample','renderInvalidMatrix','validate','buildTestSuite','generate'],
    minListeners: 5
  }
];

function readPage(rel) {
  const file = path.join(root, rel);
  assert.ok(fs.existsSync(file), `Missing page: ${rel}`);
  return fs.readFileSync(file, 'utf8');
}

function idsOf(html) {
  return [...html.matchAll(/\bid=["']([^"']+)["']/g)]
    .map(m => m[1])
    // Ignore template placeholders; their runtime IDs are data-derived.
    .filter(id => !/[${}]/.test(id));
}

function hasFunction(html, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\bfunction\\s+${escaped}\\s*\\(`).test(html) ||
    new RegExp(`\\b(?:const|let|var)\\s+${escaped}\\s*=`).test(html);
}

for (const item of cases) {
  const html = readPage(item.page);
  const ids = new Set(idsOf(html));
  for (const id of item.ids) {
    assert.ok(ids.has(id), `${item.page}: required control/region #${id} missing`);
  }
  for (const fn of item.functions) {
    assert.ok(hasFunction(html, fn), `${item.page}: expected function ${fn} missing`);
  }
  if (item.page === 'tools/decision-table.html') {
    assert.ok(html.includes('background: #E9EDF3 !important;'),
      'Decision Table: collapsed rule header background token missing');
    assert.ok(html.includes('color: #334155 !important;'),
      'Decision Table: collapsed rule header text colour missing');
    assert.ok(html.includes('background: #D8E0EA;'),
      'Decision Table: collapsed rule badge/control treatment missing');
  }
  const listenerCount = (html.match(/addEventListener\s*\(/g) || []).length;
  assert.ok(listenerCount >= item.minListeners,
    `${item.page}: expected at least ${item.minListeners} event listeners; found ${listenerCount}`);
  console.log(`PASS ${item.page}: ${item.ids.length} required IDs, ${item.functions.length} functions, ${listenerCount} listeners`);
}

// Duplicate IDs can make DOM selection ambiguous. Check every HTML page in the package.
const htmlFiles = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full);
    else if (ent.isFile() && ent.name.toLowerCase().endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const counts = new Map();
  for (const id of idsOf(html)) counts.set(id, (counts.get(id) || 0) + 1);
  const duplicates = [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  assert.deepEqual(duplicates, [], `${path.relative(root, file)} has duplicate IDs: ${duplicates.join(', ')}`);
}
console.log(`PASS duplicate-ID audit: ${htmlFiles.length} HTML pages have unique IDs`);
