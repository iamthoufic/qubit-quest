/* Every lab's intended solution must reach its goal in the real simulator,
 * and the state describer must name the textbook states correctly. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Quantum = require("../src/quantum.js");

const sandbox = { Quantum, Math, JSON, Object, Array, String, Number };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/labs.js"), "utf8"), sandbox);
const Labs = sandbox.Labs;

const g = (type, target = 0) => ({ type, target });
const CX = { type: "CNOT", control: 0, target: 1 };
function probs(gates, qubits, marked) {
  return Quantum.simulate({ qubits, gates, shots: 16, marked }).probabilities;
}
function matches(p, target) {
  return Object.keys(target).every((k) => Math.abs((p[k] || 0) - target[k]) < 1e-9);
}

test("Each challenge has a working solution built only from its palette", () => {
  const solutions = {
    "-1": [[]],
    0: [[g("X")], [g("X")]],
    1: [[g("H")], [g("H"), g("H")]],
    2: [[g("H"), CX], [g("H"), CX, g("X", 1)]],
    3: [[g("H"), g("Z"), g("H")]],
  };
  for (const [kind, list] of Object.entries(solutions)) {
    const def = Labs.defs[kind];
    def.steps.forEach((step, i) => {
      const gates = list[i];
      for (const x of gates) assert.ok(step.palette.includes(x.type) || x.type === "CNOT", kind + " step " + i + " uses " + x.type);
      if (step.ban) for (const x of gates) assert.ok(!step.ban.includes(x.type));
      assert.ok(matches(probs(gates, def.qubits), step.target), "lab " + kind + " step " + i);
    });
  }
});

test("Grover finds every one of the four hidden chests in one round", () => {
  for (let marked = 0; marked < 4; marked++) {
    const p = probs([g("H", 0), g("H", 1), { type: "MARK", marked }, { type: "MIRROR" }], 2, marked);
    const key = marked.toString(2).padStart(2, "0");
    assert.ok(Math.abs(p[key] - 1) < 1e-9, "chest " + key);
  }
});

test("Decoys do not solve the challenges", () => {
  assert.ok(!matches(probs([g("H")], 1), Labs.defs[0].steps[0].target), "H is not X");
  assert.ok(!matches(probs([g("X")], 1), Labs.defs[1].steps[0].target), "X is not a blend");
  assert.ok(!matches(probs([g("H"), g("H")], 1), Labs.defs[3].steps[0].target), "H H gives 0, not 1");
  assert.ok(!matches(probs([g("H", 0), g("H", 1)], 2), Labs.defs[2].steps[0].target), "independent blends are not a Bell pair");
});

test("The describer names textbook states and detects entanglement", () => {
  const r = Math.SQRT1_2;
  assert.equal(Labs.describe([1, 0]).ket, "|0⟩");
  assert.equal(Labs.describe([0, 1]).ket, "|1⟩");
  assert.equal(Labs.describe([r, r]).ket, "|+⟩");
  assert.equal(Labs.describe([r, -r]).ket, "|−⟩");
  const bell = Labs.describe([r, 0, 0, r]);
  assert.equal(bell.ket, "|Φ⁺⟩");
  assert.equal(bell.entangled, true);
  assert.equal(Labs.describe([0.5, 0.5, 0.5, 0.5]).entangled, false);
});

test("Bloch angles: up is |0⟩, down is |1⟩, sideways is a blend, global sign ignored", () => {
  const r = Math.SQRT1_2;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(Labs.amplitudeAngle([1, 0]), 0));
  assert.ok(near(Labs.amplitudeAngle([0, 1]), Math.PI));
  assert.ok(near(Labs.amplitudeAngle([r, r]), Math.PI / 2));
  assert.ok(near(Labs.amplitudeAngle([r, -r]), -Math.PI / 2));
  assert.ok(near(Labs.amplitudeAngle([-r, -r]), Math.PI / 2));
});

test("Quiz answers point at a real option and every lab teaches a takeaway", () => {
  for (const k of [0, 1, 2, 3, 4, 5]) {
    const d = Labs.defs[k];
    assert.ok(d.answers[d.answer], "lab " + k);
    assert.ok(d.takeaway.length > 20);
    assert.ok(d.intro.length >= 4);
  }
});
