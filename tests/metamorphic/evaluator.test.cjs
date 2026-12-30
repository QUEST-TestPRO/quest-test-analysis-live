const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("tools/metamorphic-testing.html", "utf8");
const start = html.indexOf("function evaluateOne");
const end = html.indexOf("function evaluate()", start);
assert.ok(start >= 0 && end > start, "evaluator functions must exist");
const source = html.slice(start, end) + "\nthis.evaluateOne=evaluateOne; this.relationDiagnostic=relationDiagnostic;";
const context = { num: (value, label) => { const n=Number(value); if(!Number.isFinite(n)) throw Error(label+" must be finite"); return n; } };
vm.createContext(context);
vm.runInContext(source, context);

const relation = (name, param="2", tolerance=0) => ({relation:name,param,tolerance});
const output = value => ({ok:true,value});

test("scaling relation passes for numeric arrays", () => {
  assert.equal(context.evaluateOne(relation("scaled"), output([40,80,120]), output([80,160,240])), "Pass");
  assert.equal(context.relationDiagnostic(relation("scaled"), output([40,80,120]), output([80,160,240])), "All 3 array elements satisfy the relationship.");
});

test("scaling relation fails when an array element is wrong and identifies its index", () => {
  assert.equal(context.evaluateOne(relation("scaled"), output([40,80,120]), output([80,161,240])), "Fail");
  assert.match(context.relationDiagnostic(relation("scaled"), output([40,80,120]), output([80,161,240])), /index 1: expected 160, observed 161/);
});

test("array length mismatch is inconclusive with a clear diagnostic", () => {
  assert.equal(context.evaluateOne(relation("scaled"), output([40,80]), output([80])), "Inconclusive");
  assert.match(context.relationDiagnostic(relation("scaled"), output([40,80]), output([80])), /Array length mismatch/);
});

test("scalar scaling remains supported", () => {
  assert.equal(context.evaluateOne(relation("scaled"), output(40), output(80)), "Pass");
});

test("numeric tolerance applies independently to each array element", () => {
  assert.equal(context.evaluateOne(relation("scaled", "2", 0.5), output([40,80]), output([80.4,160.5])), "Pass");
  assert.equal(context.evaluateOne(relation("scaled", "2", 0.5), output([40,80]), output([80.4,160.6])), "Fail");
});

test("array equality and offset relations compare element by element", () => {
  assert.equal(context.evaluateOne(relation("equal"), output([1,2]), output([1,2])), "Pass");
  assert.equal(context.evaluateOne(relation("offset", "3"), output([1,2]), output([4,5])), "Pass");
});

test("non-numeric arrays and scalar/array shape mismatch are inconclusive", () => {
  assert.equal(context.evaluateOne(relation("scaled"), output([1,"2"]), output([2,4])), "Inconclusive");
  assert.equal(context.evaluateOne(relation("scaled"), output(2), output([4])), "Inconclusive");
});
