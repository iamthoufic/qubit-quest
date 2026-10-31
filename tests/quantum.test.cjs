const test = require("node:test");
const assert = require("node:assert/strict");
const Quantum = require("../src/quantum.js");

function seeded(seed = 123456789) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gate = (type, target = 0) => ({ type, target });
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
function run(gates, extra = {}) {
  return Quantum.simulate({ qubits: 1, gates, rng: seeded(), ...extra });
}

test("Untouched qubit and X give deterministic outcomes across every shot", () => {
  assert.deepEqual(run([]).counts, { 0: 1024, 1: 0 });
  assert.deepEqual(run([gate("X")]).counts, { 0: 0, 1: 1024 });
  assert.deepEqual(run([gate("X"), gate("X")]).counts, { 0: 1024, 1: 0 });
});

test("H creates equal Born probabilities and shot counts are sampled, not fixed", () => {
  const result = run([gate("H")]);
  close(result.probabilities["0"], 0.5);
  close(result.probabilities["1"], 0.5);
  assert.equal(result.counts["0"] + result.counts["1"], 1024);
  assert.ok(result.counts["1"] > 440 && result.counts["1"] < 584);
  assert.notDeepEqual(
    result.counts,
    run([gate("H")], { rng: seeded(99) }).counts,
  );
});

test("H twice preserves coherence and restores zero; HZH flips to one", () => {
  assert.deepEqual(run([gate("H"), gate("H")]).counts, { 0: 1024, 1: 0 });
  assert.deepEqual(run([gate("H"), gate("Z"), gate("H")]).counts, {
    0: 0,
    1: 1024,
  });
  close(run([gate("H"), gate("Z")]).state[1], -Math.SQRT1_2);
});

test("Bell circuit has only matching bitstrings, while each bit remains random", () => {
  const result = run([gate("H"), { type: "CNOT", control: 0, target: 1 }], {
    qubits: 2,
  });
  assert.equal(result.counts["01"], 0);
  assert.equal(result.counts["10"], 0);
  close(result.probabilities["00"], 0.5);
  close(result.probabilities["11"], 0.5);
  assert.ok(result.counts["00"] > 440 && result.counts["11"] > 440);
});

test("q0 is the rightmost bit; CNOT supports either control direction", () => {
  assert.equal(run([gate("X", 0)], { qubits: 2 }).counts["01"], 1024);
  assert.equal(run([gate("X", 1)], { qubits: 2 }).counts["10"], 1024);
  assert.equal(
    run([gate("X", 1), { type: "CNOT", control: 1, target: 0 }], { qubits: 2 })
      .counts["11"],
    1024,
  );
});

for (let marked = 0; marked < 4; marked++) {
  test(`Grover's oracle and one diffusion step find chest ${marked.toString(2).padStart(2, "0")}`, () => {
    const result = run(
      [gate("H", 0), gate("H", 1), { type: "MARK" }, { type: "MIRROR" }],
      { qubits: 2, marked },
    );
    const key = marked.toString(2).padStart(2, "0");
    close(result.probabilities[key], 1);
    assert.equal(result.counts[key], 1024);
    assert.equal(
      Object.values(result.counts).reduce((a, b) => a + b, 0),
      1024,
    );
  });
}

test("Invalid circuits fail clearly rather than silently returning plausible data", () => {
  for (const options of [
    { qubits: 3 },
    { qubits: 0 },
    { shots: 0 },
    { shots: 1.2 },
    { gates: [{ type: "T" }] },
    { gates: [{ type: "X", target: 1 }] },
    { qubits: 2, gates: [{ type: "CNOT", target: 0, control: 0 }] },
    { gates: [{ type: "MARK" }] },
    { qubits: 2, marked: 4 },
    { gates: Array(129).fill({ type: "X" }) },
    { rng: () => 1 },
  ])
    assert.throws(() => Quantum.simulate(options));
});

test("BB84 matching bases agree without Eve for both random and fixed receiver lenses", () => {
  for (const bobBasis of ["random", "Z", "X"]) {
    const result = Quantum.bb84({
      n: 10000,
      eve: false,
      bobBasis,
      rng: seeded(1122),
    });
    assert.equal(result.errors, 0);
    assert.equal(result.errorRate, 0);
    assert.ok(result.kept > 4700 && result.kept < 5300);
    assert.equal(result.records.length, result.sent);
    assert.ok(
      result.records.every((r) => r.kept === (r.aliceBasis === r.bobBasis)),
    );
  }
});

test("BB84 intercept-resend produces roughly 25% errors in sifted bits", () => {
  let totalKept = 0,
    totalErrors = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const result = Quantum.bb84({ n: 200, eve: true, rng: seeded(seed) });
    totalKept += result.kept;
    totalErrors += result.errors;
    assert.equal(
      result.errors,
      result.records.filter((record) => record.error).length,
    );
  }
  const rate = totalErrors / totalKept;
  assert.ok(
    rate > 0.21 && rate < 0.29,
    `Expected near 25%, got ${rate * 100}%`,
  );
});

test("BB84 validates settings and handles a sample with no matching bases", () => {
  assert.throws(() => Quantum.bb84({ n: -1 }));
  assert.throws(() => Quantum.bb84({ eve: "yes" }));
  assert.throws(() => Quantum.bb84({ bobBasis: "Y" }));
  const result = Quantum.bb84({ n: 1, bobBasis: "X", rng: () => 0.25 });
  assert.equal(result.kept, 0);
  assert.equal(result.errorRate, 0);
});
