const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '..', 'tools', 'crud-testing.html'), 'utf8');
const start = html.indexOf('      function toTitleCase(word) {');
const end = html.indexOf('      function renderExtractorTags() {', start);
assert.ok(start >= 0 && end > start, 'Parser block must be present in CRUD tool source.');
const parserBlock = html.slice(start, end);

function runParser(stories) {
  const storyInput = { value: stories.map(s => s.id + ': ' + s.story).join('\n') };
  const sandbox = {
    document: { getElementById: () => storyInput },
    showToast: () => {},
    renderExtractorTags: () => {}
  };
  vm.createContext(sandbox);
  const prelude = [
    'let extractedEntities = [];',
    'let extractedFunctions = [];',
    'let extractedSuggestions = {};',
    'let extractedSuggestionMeta = {};',
    'let extractedStoryMap = {};',
    'function showToast() {}',
    'function renderExtractorTags() {}'
  ].join('\n');
  vm.runInContext(prelude + '\n' + parserBlock, sandbox, { timeout: 2000 });
  vm.runInContext('extractFromStories()', sandbox, { timeout: 2000 });
  return vm.runInContext('JSON.parse(JSON.stringify({entities:extractedEntities,functions:extractedFunctions,suggestions:extractedSuggestions,meta:extractedSuggestionMeta,storyMap:extractedStoryMap}))', sandbox);
}

const golden = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'crud-parser-instapay-golden.json'), 'utf8'));
const result = runParser(golden.stories);
assert.deepEqual(result.entities, golden.expected_unique_entities, 'InstaPay entity candidates must match the approved semantic baseline.');
assert.deepEqual(result.functions, golden.expected_unique_functions, 'InstaPay business functions must match the approved labels and decomposition.');
for (const fn of golden.expected_unique_functions) {
  assert.ok(result.storyMap[fn]?.length, 'Function must retain source story: ' + fn);
  assert.ok(result.meta[fn] && Object.keys(result.meta[fn]).length, 'Function must expose CRUD evidence: ' + fn);
}
assert.ok(result.suggestions['Link Bank Account']['Bank Account Link'].includes('C'));
assert.ok(result.suggestions['Transfer to Bank Account'].Transaction.includes('C'));
assert.ok(result.suggestions['Confirm Transaction'].Transaction.includes('U'));
assert.ok(!result.entities.includes('Money'));
assert.ok(!result.entities.includes('Transfer'));
assert.ok(!result.entities.includes('Review'));
assert.ok(!result.entities.includes('Bank Account Balance'));

const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'crud-parser-100-stories.json'), 'utf8'));
const broad = runParser(corpus.stories);
const linkedStoryIds = new Set(Object.values(broad.storyMap).flat().map(x => x.id));
const missing = corpus.stories.filter(story => !linkedStoryIds.has(story.id)).map(story => story.id);
assert.equal(missing.length, 0, 'Every broad-regression story must link to at least one function. Missing: ' + missing.join(', '));
for (const [fn, linked] of Object.entries(broad.storyMap)) {
  assert.ok(linked.length > 0, 'No orphan function labels: ' + fn);
  assert.ok(!/US-\d+|As a |As an /i.test(fn), 'Function label contains story boilerplate: ' + fn);
}
console.log(JSON.stringify({
  golden: { stories: golden.stories.length, entities: result.entities.length, functions: result.functions.length, linkedFunctions: Object.keys(result.storyMap).length },
  broad: { stories: corpus.stories.length, linkedStories: linkedStoryIds.size, entities: broad.entities.length, functions: broad.functions.length, missingStoryLinks: missing.length }
}, null, 2));
