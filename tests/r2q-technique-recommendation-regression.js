 'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'shared/r2q-engine.js'), 'utf8');
const context = {};
vm.createContext(context); vm.runInContext(source, context);
const story = `User Story: As a student, I want to retake failed examinations so I can improve my academic results.
Acceptance Criteria:
1. Students scoring below 50% qualify for a retake.
2. Each student can attempt one retake per examination.
3. Retakes must be completed within 30 days of the original result.
4. Students who passed the original examination cannot request a retake.
5. The system records the original and retake scores separately.`;
const result = context.QUEST_R2Q_ENGINE.analyze(story);
const techniques = result.stories[0].techniques.map(x => x.techniqueId);
assert.ok(techniques.includes('usecase'), 'Use Case Testing should remain recommended');
assert.ok(techniques.includes('ep'), 'EP should be recommended for passed/failed and eligible/ineligible classes');
assert.ok(techniques.includes('bva'), 'BVA should be recommended for 50%, one attempt and 30 days');
console.log('PASS: R2Q recommends Use Case, EP and BVA for the retake story.');
