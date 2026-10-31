/* Qubit Quest — a tiny, exact state-vector simulator for real-amplitude gates.
 * This is a classical browser simulation, not Qiskit or quantum hardware.
 * Bitstrings use Qiskit's convention: q0 is the rightmost bit.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Quantum = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function integer(value, name, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(
        name + " must be an integer from " + min + " to " + max + ".",
      );
    }
    return value;
  }

  function randomSource(rng) {
    if (rng !== undefined && typeof rng !== "function")
      throw new TypeError("rng must be a function.");
    const source = rng || Math.random;
    return function () {
      const number = source();
      if (!Number.isFinite(number) || number < 0 || number >= 1) {
        throw new RangeError("rng must return a number in [0, 1).");
      }
      return number;
    };
  }

  function applySingle(state, target, type) {
    const mask = 1 << target;
    for (let i = 0; i < state.length; i++) {
      if (i & mask) continue;
      const j = i | mask;
      const a = state[i];
      const b = state[j];
      if (type === "H") {
        state[i] = (a + b) * Math.SQRT1_2;
        state[j] = (a - b) * Math.SQRT1_2;
      } else if (type === "X") {
        state[i] = b;
        state[j] = a;
      } else state[j] = -b;
    }
  }

  function simulate(options) {
    options = options || {};
    const qubits = integer(
      options.qubits === undefined ? 1 : options.qubits,
      "qubits",
      1,
      2,
    );
    const shots = integer(
      options.shots === undefined ? 1024 : options.shots,
      "shots",
      1,
      65536,
    );
    const marked = integer(
      options.marked === undefined ? 3 : options.marked,
      "marked",
      0,
      3,
    );
    const gates = options.gates === undefined ? [] : options.gates;
    if (!Array.isArray(gates) || gates.length > 128)
      throw new TypeError("gates must be an array of at most 128 gates.");
    const random = randomSource(options.rng);
    const state = Array(1 << qubits).fill(0);
    state[0] = 1;

    gates.forEach(function (gate) {
      if (!gate || typeof gate !== "object" || Array.isArray(gate))
        throw new TypeError("Each gate must be an object.");
      const type = String(gate.type || "").toUpperCase();
      if (["H", "X", "Z"].includes(type)) {
        const target = integer(
          gate.target === undefined ? 0 : gate.target,
          "target",
          0,
          qubits - 1,
        );
        applySingle(state, target, type);
      } else if (type === "CNOT" || type === "CX") {
        const control = integer(
          gate.control === undefined ? 0 : gate.control,
          "control",
          0,
          qubits - 1,
        );
        const target = integer(
          gate.target === undefined ? 1 : gate.target,
          "target",
          0,
          qubits - 1,
        );
        if (control === target)
          throw new RangeError(
            "CNOT needs different control and target qubits.",
          );
        const controlMask = 1 << control;
        const targetMask = 1 << target;
        for (let i = 0; i < state.length; i++) {
          if (i & controlMask && !(i & targetMask)) {
            const j = i | targetMask;
            const a = state[i];
            state[i] = state[j];
            state[j] = a;
          }
        }
      } else if (type === "MARK") {
        if (qubits !== 2) throw new RangeError("MARK requires two qubits.");
        const index = integer(
          gate.marked === undefined ? marked : gate.marked,
          "marked",
          0,
          3,
        );
        state[index] *= -1;
      } else if (type === "MIRROR") {
        if (qubits !== 2) throw new RangeError("MIRROR requires two qubits.");
        // Grover diffusion: 2|s><s| - I, reflection about the mean amplitude.
        const mean =
          state.reduce((sum, amplitude) => sum + amplitude, 0) / state.length;
        for (let i = 0; i < state.length; i++) state[i] = 2 * mean - state[i];
      } else throw new RangeError("Unsupported gate: " + type);
    });

    // Remove floating-point residue, then normalize Born probabilities.
    const raw = state.map((amplitude) =>
      Math.abs(amplitude) < 1e-12 ? 0 : amplitude * amplitude,
    );
    const norm = raw.reduce((sum, probability) => sum + probability, 0);
    const probabilities = {};
    const counts = {};
    const labels = raw.map((_, index) =>
      index.toString(2).padStart(qubits, "0"),
    );
    labels.forEach((label, index) => {
      probabilities[label] = raw[index] / norm;
      counts[label] = 0;
    });
    for (let shot = 0; shot < shots; shot++) {
      const sample = random();
      let cumulative = 0;
      let outcome = labels.length - 1;
      for (let index = 0; index < labels.length; index++) {
        cumulative += probabilities[labels[index]];
        if (sample < cumulative) {
          outcome = index;
          break;
        }
      }
      counts[labels[outcome]]++;
    }
    return {
      counts,
      probabilities,
      state: state.map((amplitude) =>
        Math.abs(amplitude) < 1e-12 ? 0 : amplitude / Math.sqrt(norm),
      ),
    };
  }

  function bb84(options) {
    options = options || {};
    const sent = integer(
      options.n === undefined ? 200 : options.n,
      "n",
      1,
      10000,
    );
    if (options.eve !== undefined && typeof options.eve !== "boolean")
      throw new TypeError("eve must be a boolean.");
    const eve = options.eve === true;
    const lens = options.bobBasis === undefined ? "random" : options.bobBasis;
    if (!["random", "Z", "X"].includes(lens))
      throw new RangeError("bobBasis must be random, Z, or X.");
    const random = randomSource(options.rng);
    const randomBit = () => (random() < 0.5 ? 0 : 1);
    const randomBasis = () => (randomBit() ? "X" : "Z");
    const records = [];
    let kept = 0;
    let errors = 0;

    function measure(state, basis) {
      if (basis === "X") applySingle(state, 0, "H");
      const p0 = Math.min(1, Math.max(0, state[0] * state[0]));
      const bit = random() < p0 ? 0 : 1;
      // Project into the measured eigenstate, then return to the Z coordinates.
      state[0] = bit === 0 ? 1 : 0;
      state[1] = bit === 1 ? 1 : 0;
      if (basis === "X") applySingle(state, 0, "H");
      return bit;
    }

    for (let i = 0; i < sent; i++) {
      const aliceBit = randomBit();
      const aliceBasis = randomBasis();
      const bobBasis = lens === "random" ? randomBasis() : lens;
      const state = aliceBit ? [0, 1] : [1, 0];
      if (aliceBasis === "X") applySingle(state, 0, "H");
      const eveBasis = eve ? randomBasis() : null;
      const eveBit = eve ? measure(state, eveBasis) : null;
      const bobBit = measure(state, bobBasis);
      const keep = aliceBasis === bobBasis;
      const error = keep && aliceBit !== bobBit;
      if (keep) kept++;
      if (error) errors++;
      records.push({
        aliceBit,
        aliceBasis,
        bobBasis,
        bobBit,
        eveBasis,
        eveBit,
        kept: keep,
        error,
      });
    }
    return { sent, kept, errors, errorRate: kept ? errors / kept : 0, records };
  }

  return Object.freeze({
    simulate,
    bb84,
    version: "1.0.0",
    engine: "Browser state-vector simulator",
  });
});
