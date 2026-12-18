/* Qubit Quest — laboratories, the Playground and the qubit visualiser.
 * Every experiment runs on window.Quantum (an exact state-vector simulator with
 * real sampling). Nothing is scripted: the bars are computed from the player's gates.
 */
(function (global) {
  "use strict";
  const Q = () => global.Quantum;
  const Art = () => global.Art;

  /* ---------------- Gates ---------------- */
  const GATES = {
    X: { sym: "X", move: "Flip Paw", short: "Flip 0 ↔ 1", long: "Swaps |0⟩ and |1⟩. The arrow flips from top to bottom.", color: "#e0884a", lab: 0 },
    H: { sym: "H", move: "Fuzz", short: "Make a 50/50 blend", long: "Hadamard. Turns |0⟩ into the equal blend |+⟩ and |1⟩ into |−⟩. Do it twice and you’re back where you started.", color: "#4a9ad8", lab: 1 },
    CNOT: { sym: "CX", move: "Link", short: "If q0 is 1, flip q1", long: "Controlled-NOT. q0 is the control, q1 the target. After H on q0, it creates an entangled pair.", color: "#9a6ad8", lab: 2 },
    Z: { sym: "Z", move: "Twist", short: "Flip the sign of |1⟩", long: "Phase flip. Doesn’t change one measurement on its own, but turns |+⟩ into |−⟩, which H turns into a different answer.", color: "#d86aa0", lab: 3 },
    MARK: { sym: "◆", move: "Mark", short: "Flip the prize’s sign", long: "The oracle. It flips the phase of the hidden answer, without telling you which one it is.", color: "#d8b03a", lab: 4 },
    MIRROR: { sym: "◇", move: "Mirror", short: "Reflect about average", long: "Grover’s diffusion step. Reflects every amplitude about the mean, so the marked one grows and the rest shrink.", color: "#4ab89a", lab: 4 },
  };

  /* ---------------- Laboratory definitions ---------------- */
  const P = "{P}";
  const defs = {
    "-1": {
      title: "Orientation",
      mentor: "schrodinger",
      mentorName: "Prof. Schrödinger",
      color: "#3f7fc8",
      qubits: 1,
      concept: "Your first measurement",
      intro: [
        ["This is the Circuit Bar. Newton’s paws project one qubit: the Qubit Orb.", [], "viz"],
        ["The arrow points UP. That means |0⟩, said ‘ket zero’. Every qubit starts here.", [], "viz"],
        ["This is the wire. Gates go on it, left to right. Right now it’s empty: we do nothing.", [], "circuit"],
        ["This chart shows results. Dashed marks are the goal; solid bars are what you measure.", [], "results"],
        ["Press RUN to prepare and measure 1,024 fresh qubits. Let’s see what an untouched qubit does.", [], "moves"],
      ],
      steps: [{ goal: "Press RUN: measure the untouched qubit.", target: { 0: 1, 1: 0 }, palette: [], hint: "Just press RUN. No gates needed.", win: "100% zeros! A qubit you haven’t touched stays at its starting value, |0⟩." }],
      takeaway: "A qubit you haven’t changed stays |0⟩ and always reads 0.",
    },
    0: {
      title: "The Bit Lab",
      badge: "Bit",
      mentor: "planck",
      mentorName: "Max Planck",
      color: "#d9783a",
      qubits: 1,
      concept: "Measurement & the X gate",
      intro: [
        ["Welcome to the Bit Lab, " + P + "! I found that energy comes in tiny packets: quanta. Nothing in between.", []],
        ["Qubits are like that when you look at them. Measure one and you get 0 or 1. Never 0.5.", [], "results"],
        ["The arrow points up: |0⟩. It will read 0 every single time.", [], "viz"],
        ["Newton’s Flip Paw is the X gate. Watch: it flips the arrow down to |1⟩.", ["X"], "circuit"],
        ["Your turn. Make the qubit read 1, then test it one shot at a time.", []],
      ],
      steps: [
        { goal: "Make every measurement read 1.", target: { 0: 0, 1: 1 }, palette: ["X", "H"], hint: "Tap Flip Paw (X), then RUN. Fuzz (H) is a decoy here!", win: "Every shot reads 1! X flipped |0⟩ to |1⟩." },
        { goal: "Keep X. Press 1 SHOT three times. Does it ever change its mind?", target: { 0: 0, 1: 1 }, palette: ["X", "H"], keep: true, shots: 3, hint: "Use the 1 SHOT button. Each shot is a fresh qubit, measured once.", win: "1, 1, 1. When the arrow points straight down, the answer is certain." },
      ],
      question: "You apply X to a fresh qubit in |0⟩ and measure. What do you read?",
      answers: ["1, every time", "0, every time", "Half 0, half 1"],
      answer: 0,
      explain: "X turns |0⟩ into |1⟩. A qubit pointing straight at |1⟩ gives 1 on every measurement.",
      takeaway: "Measuring a qubit gives 0 or 1. The X gate flips |0⟩ ↔ |1⟩.",
    },
    1: {
      title: "The Wave Lab",
      badge: "Wave",
      mentor: "heisenberg",
      mentorName: "Werner Heisenberg",
      color: "#3a92c8",
      qubits: 1,
      concept: "Superposition & the H gate",
      intro: [
        ["Guten Tag! Before you measure, a qubit can be in a superposition: a blend of |0⟩ and |1⟩.", []],
        ["Newton’s Fuzz is the H gate. Watch the arrow tip over to the side.", ["H"], "viz"],
        ["Sideways means a 50% chance of 0 and 50% chance of 1. The bars show the same thing.", ["H"], "viz"],
        ["Is it just a hidden coin flip? Watch what a second H does…", ["H", "H"], "circuit"],
        ["Back to |0⟩! A coin flipped twice is still random. A qubit can un-blend. That’s quantum.", ["H", "H"]],
      ],
      steps: [
        { goal: "Make a perfect coin flip: 50% 0, 50% 1.", target: { 0: 0.5, 1: 0.5 }, palette: ["X", "H"], hint: "One Fuzz (H) on the fresh qubit, then RUN.", win: "A balanced blend! The counts wobble around 512: that’s real randomness." },
        { goal: "A Fuzz is already locked in. Make it read 0 every time.", target: { 0: 1, 1: 0 }, palette: ["X", "H"], preset: ["H"], min: 2, hint: "Add a second H. Two H gates undo each other.", win: "Back to 0! The blend was a real quantum state, not hidden randomness." },
      ],
      question: "You apply H to a fresh |0⟩ and measure 1,000 fresh qubits. About how many 1s?",
      answers: ["About 0", "About 500", "About 1,000"],
      answer: 1,
      explain: "H gives each outcome a 50% chance. Each batch of 1,000 lands near 500, but rarely exactly.",
      takeaway: "H creates a superposition. Measuring it gives a random 0 or 1 with set probabilities.",
    },
    2: {
      title: "The Link Lab",
      badge: "Link",
      mentor: "einstein",
      mentorName: "Albert Einstein",
      color: "#8a5ac8",
      qubits: 2,
      concept: "Entanglement & the CNOT gate",
      intro: [
        ["Two qubits now, " + P + ". Results read q1 q0, so the right-hand digit is q0.", []],
        ["Link is CNOT: if q0 is 1, it flips q1. Here X sets q0 to 1, so Link flips q1 too: 11.", [["X", 0], "CNOT"], "circuit"],
        ["Now blend q0 with H first, then Link. Each bar is one joint possibility.", [["H", 0], "CNOT"], "viz"],
        ["Only 00 and 11 remain. The pair shares one state: they’re entangled.", [["H", 0], "CNOT"], "viz"],
        ["I called it ‘spooky action at a distance’. Spooky, but it can never send a message faster than light.", [["H", 0], "CNOT"]],
      ],
      steps: [
        { goal: "Make the coins always agree: only 00 and 11, 50% each.", target: { "00": 0.5, "01": 0, 10: 0, 11: 0.5 }, palette: ["H", "X", "CNOT"], hint: "H on q0, then Link (CNOT).", win: "Only matching pairs! Each qubit alone is random, but they always agree." },
        { goal: "Bonus: your pair is still on the wires. Make them always DISAGREE: only 01 and 10.", target: { "00": 0, "01": 0.5, 10: 0.5, 11: 0 }, palette: ["H", "X", "CNOT"], keep: true, hint: "Pick wire q1, then add Flip Paw (X) at the end.", win: "Always opposite! Still entangled, just a different link." },
      ],
      question: "Your entangled pair is measured. q0 reads 1. What does q1 read?",
      answers: ["0", "1", "Either, independently"],
      answer: 1,
      explain: "This Bell state only gives 00 or 11, so the results always match. Neither side chose the random result.",
      takeaway: "Entangled qubits share one state: each looks random, but their results are linked.",
    },
    3: {
      title: "The Phase Lab",
      badge: "Phase",
      mentor: "feynman",
      mentorName: "Richard Feynman",
      color: "#c85a9a",
      qubits: 1,
      concept: "Phase & interference",
      intro: [
        ["Hey! Forget the jargon. Two waves meet. Crest + crest = bigger. Crest + trough = nothing.", []],
        ["Amplitudes are like waves: they can be positive or negative. That sign is called phase.", ["H"], "viz"],
        ["Newton’s Twist is Z. It flips the sign of the |1⟩ part. See the bar dip below the line?", ["H", "Z"], "viz"],
        ["One measurement can’t see phase. Still 50/50. But another H makes the waves interfere…", ["H", "Z", "H"], "circuit"],
        ["…and the answer flips to 1. H→H gives 0. H→Z→H gives 1. Same gates, one twist, opposite answer!", ["H", "Z", "H"]],
      ],
      steps: [
        { goal: "H → H always reads 0. Use H and Z to make it read 1 every time.", target: { 0: 0, 1: 1 }, palette: ["H", "Z", "X"], ban: ["X"], hint: "H, then Z, then H. (No Flip Paw allowed: that would be cheating!)", win: "Interference! The two paths to 0 cancelled; the paths to 1 added up." },
      ],
      question: "What does the Z gate change in this experiment?",
      answers: ["It directly flips the measured bit", "The phase (sign) of the state", "The number of qubits"],
      answer: 1,
      explain: "Z flips the sign of |1⟩. That’s invisible alone, but the final H turns the phase difference into a different answer.",
      takeaway: "Phase is invisible to one measurement, but interference turns it into a different answer.",
    },
    4: {
      title: "The Seeker Lab",
      badge: "Seeker",
      mentor: "grover",
      mentorName: "Lov Grover",
      color: "#c8a03a",
      qubits: 2,
      concept: "Grover search & amplification",
      intro: [
        ["Four chests. One prize. You could open them one by one. Let’s do better.", []],
        ["Step 1: H on both qubits. Every chest gets an equal amplitude.", [["H", 0], ["H", 1]], "viz"],
        ["Step 2: Mark. The oracle flips the sign of the prize chest. Its bar dips below zero.", [["H", 0], ["H", 1], "MARK"], "viz"],
        ["Step 3: Mirror. Reflect every bar about the average. The prize grows; the rest cancel!", [["H", 0], ["H", 1], "MARK", "MIRROR"], "viz"],
        ["Four chests need one round. A million would need about 800 rounds, not a million checks.", [["H", 0], ["H", 1], "MARK", "MIRROR"]],
      ],
      steps: [{ goal: "Find the prize: push chest {M} to 100%.", target: "marked", palette: ["H", "MARK", "MIRROR"], need: ["MARK", "MIRROR"], hint: "Select q0 → H. Select q1 → H. Then Mark, then Mirror.", win: "Prize found in one round! Interference made the wrong chests cancel." }],
      question: "Why does the Mirror step help find the prize?",
      answers: ["It adds another chest", "It boosts the marked chest by cancelling the others", "It measures every chest"],
      answer: 1,
      explain: "Mirror reflects amplitudes about their average. After Mark flips the prize negative, this makes it grow while the others shrink.",
      takeaway: "Grover’s search uses a phase mark plus interference to amplify the right answer.",
    },
    5: {
      title: "The Secret Tower",
      badge: "Guardian",
      mentor: "eve",
      mentorName: "Eve",
      color: "#9b3fae",
      qubits: 1,
      concept: "Quantum keys & eavesdropping",
      intro: [
        ["Eve", "Ha! Every message in town passes through my tower. I read each one, then send it on.", []],
        ["Prof. Schrödinger (radio)", P + ", two rules: you can’t copy an unknown qubit, and measuring the wrong way disturbs it.", ["H"], "viz"],
        ["Prof. Schrödinger (radio)", "Senders pick a Z-way (up/down) or X-way (sideways) qubit. Newton’s Lens picks how to measure.", ["H"], "viz"],
        ["Prof. Schrödinger (radio)", "Keep only signals where both chose the same way. If errors jump to about 25%, someone was listening!", []],
      ],
      bb84: true,
      question: "Errors in the kept bits jumped to about 25%. What does that tell you?",
      answers: ["The channel is safe to use", "Someone measured the qubits: throw the key away", "Entanglement sent a warning faster than light"],
      answer: 1,
      explain: "Eve had to measure to read the qubits, and guessing the wrong way disturbs them. That leaves a trail of errors.",
      takeaway: "Measuring disturbs qubits and unknown states can’t be copied, so eavesdroppers get caught.",
    },
    6: {
      title: "The Reverse Lab",
      badge: "Reverse",
      mentor: "landauer",
      mentorName: "Rolf Landauer",
      color: "#3a9aaa",
      qubits: 2,
      concept: "Reversibility & undoing entanglement",
      intro: [
        ["Welcome to the summit, " + P + ". My motto: information is physical. Erasing a bit even costs a whisker of energy.", []],
        ["Quantum gates never erase anything. Every gate can be run backwards. Watch: H then H is like doing nothing.", [["H", 0], ["H", 0]], "circuit"],
        ["Here’s a Bell pair: H on q0, then Link. Only 00 and 11 remain. Entangled.", [["H", 0], "CNOT"], "viz"],
        ["To untie a circuit, undo its gates in reverse order: the last gate first.", [["H", 0], "CNOT"], "circuit"],
        ["Let’s see if you can unmake entanglement itself. Newton is sceptical.", []],
      ],
      steps: [
        { goal: "A Bell pair is locked in. Untangle it so it reads 00 every time.", target: { "00": 1, "01": 0, 10: 0, 11: 0 }, palette: ["H", "X", "CNOT", "Z"], preset: [["H", 0], "CNOT"], min: 4, hint: "Reverse order: Link (CNOT) first, then pick wire q0 and add Fuzz (H).", win: "Untangled! Running the gates backwards took the pair straight back to |00⟩." },
        { goal: "A mystery pair is locked in. Undo it to reveal how it started: make it read 01 every time.", target: { "00": 0, "01": 1, 10: 0, 11: 0 }, palette: ["H", "X", "CNOT", "Z"], preset: [["X", 0], ["H", 0], "CNOT"], min: 5, hint: "Same trick: Link, then H on q0. Whatever is left is the secret first gate.", win: "01! Undoing the circuit revealed the X that started it all." },
      ],
      question: "You apply H, then X, to a fresh qubit. Which gates undo it?",
      answers: ["X, then H", "H, then X", "Measure it twice"],
      answer: 0,
      explain: "Undo gates in reverse order, last one first. X undoes X, then H undoes H. Measuring can’t undo anything: it collapses the state.",
      takeaway: "Quantum gates are reversible: run them backwards, last first, to undo a circuit, even entanglement.",
    },
    7: {
      title: "The Dense Code Lab",
      badge: "Dense",
      mentor: "bennett",
      mentorName: "Charles Bennett",
      color: "#c8583a",
      qubits: 2,
      concept: "Superdense coding",
      intro: [
        ["Hello, " + P + "! Alice wants to send Bob two bits, but she may send him only one qubit.", []],
        ["The trick: they share a Bell pair beforehand. Alice keeps q0; Bob keeps q1.", [["H", 0], "CNOT"], "viz"],
        ["Alice encodes on her qubit only. Nothing means 00. X means 10. Z means 01. X then Z means 11.", [["H", 0], "CNOT", ["X", 0]], "viz"],
        ["She sends q0 to Bob. He decodes with Link, then H on q0, and measures both…", [["H", 0], "CNOT", ["X", 0], "CNOT", ["H", 0]], "circuit"],
        ["…10, exactly the message! One qubit sent, two bits received. Stephen Wiesner and I called it superdense coding.", [["H", 0], "CNOT", ["X", 0], "CNOT", ["H", 0]], "results"],
      ],
      steps: [
        { goal: "Send the message 11. The shared pair is ready: encode on q0, then decode.", target: { "00": 0, "01": 0, 10: 0, 11: 1 }, palette: ["X", "Z", "CNOT", "H"], preset: [["H", 0], "CNOT"], min: 6, need: ["X", "Z"], hint: "Wire q0: Flip Paw (X), then Twist (Z). Then Link (CNOT), then H on q0.", win: "Bob reads 11! Two bits arrived in one qubit." },
        { goal: "A fresh pair. Now send 01.", target: { "00": 0, "01": 1, 10: 0, 11: 0 }, palette: ["X", "Z", "CNOT", "H"], preset: [["H", 0], "CNOT"], min: 5, need: ["Z"], hint: "Encode 01 with a single Twist (Z) on q0. Then Link, then H on q0.", win: "01 delivered. Bob owes Alice a cocoa." },
      ],
      question: "With an entangled pair shared in advance, how many classical bits can one sent qubit deliver?",
      answers: ["One", "Two", "As many as you like"],
      answer: 1,
      explain: "Superdense coding delivers two bits per qubit, but only thanks to the pair shared earlier. On its own, one qubit can carry at most one bit.",
      takeaway: "Superdense coding: a shared entangled pair lets one sent qubit carry two classical bits.",
    },
    sandbox: {
      title: "Quantum Playground",
      mentor: "aide",
      mentorName: "Lab Aide Mira",
      color: "#2bb7a6",
      qubits: 2,
      concept: "Free experiments",
      sandbox: true,
    },
  };

  /* ---------------- Maths helpers ---------------- */
  function normGate(g) {
    if (typeof g === "string") return g === "CNOT" ? { type: "CNOT", control: 0, target: 1 } : { type: g, target: 0 };
    return { type: g[0], target: g[1] };
  }
  function stateOf(gates, n, marked) {
    return Q().simulate({ qubits: n, gates: gates.map(({ locked, ...g }) => g), shots: 1, marked, rng: () => 0.5 }).state;
  }
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  /* Names the state in plain words. */
  function describe(amps) {
    const n = amps.length === 2 ? 1 : 2;
    const r = Math.SQRT1_2;
    if (n === 1) {
      const [a, b] = amps;
      const list = [
        [1, 0, "|0⟩", "Certain 0"],
        [0, 1, "|1⟩", "Certain 1"],
        [-1, 0, "−|0⟩", "Certain 0 (overall sign is invisible)"],
        [0, -1, "−|1⟩", "Certain 1 (overall sign is invisible)"],
        [r, r, "|+⟩", "50/50 blend, + phase"],
        [r, -r, "|−⟩", "50/50 blend, − phase"],
        [-r, r, "−|−⟩", "50/50 blend, − phase"],
        [-r, -r, "−|+⟩", "50/50 blend, + phase"],
      ];
      for (const [x, y, k, t] of list) if (near(a, x) && near(b, y)) return { ket: k, text: t };
      return { ket: "ψ", text: Math.round(b * b * 100) + "% chance of 1" };
    }
    const [a, b, c, d] = amps; /* indices: 00, 01, 10, 11 (q1 q0) */
    const entangled = !near(a * d, b * c);
    const named = [
      [[r, 0, 0, r], "Φ⁺", "Bell pair: always agree"],
      [[r, 0, 0, -r], "Φ⁻", "Bell pair: always agree, − phase"],
      [[0, r, r, 0], "Ψ⁺", "Bell pair: always disagree"],
      [[0, r, -r, 0], "Ψ⁻", "Bell pair: always disagree, − phase"],
      [[0.5, 0.5, 0.5, 0.5], "|++⟩", "Every outcome equally likely"],
    ];
    for (const [v, k, t] of named) if (v.every((x, i) => near(x, amps[i]))) return { ket: "|" + k + "⟩", text: t, entangled };
    const labels = ["00", "01", "10", "11"];
    const ones = amps.map((x, i) => (near(Math.abs(x), 1) ? i : -1)).filter((i) => i >= 0);
    if (ones.length === 1) return { ket: "|" + labels[ones[0]] + "⟩", text: "Certain " + labels[ones[0]], entangled: false };
    return { ket: "ψ", text: entangled ? "Entangled state" : "Two-qubit blend", entangled };
  }

  /* ---------------- Pixel visualiser ---------------- */
  /* Bloch circle (X–Z plane: every state in this game has real amplitudes). */
  /* `v` is either a Bloch angle or a projected vector {x, z} (length ≤ 1). */
  function drawBloch(canvas, v) {
    const vec = typeof v === "number" ? { x: Math.sin(v), z: Math.cos(v) } : v;
    const g = canvas.getContext("2d");
    const S = canvas.width;
    const cx = S / 2,
      cy = S / 2,
      R = Math.floor(S / 2) - 6;
    g.clearRect(0, 0, S, S);
    const px = (x, y, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    };
    /* Midpoint circle for crisp pixels. */
    const circle = (r, c, dashed) => {
      let x = r,
        y = 0,
        e = 1 - r,
        i = 0;
      while (x >= y) {
        if (!dashed || i++ % 3 !== 0)
          for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) px(cx + a, cy + b, c);
        y++;
        if (e < 0) e += 2 * y + 1;
        else x--, (e += 2 * (y - x) + 1);
      }
    };
    g.fillStyle = "rgba(126,243,255,0.06)";
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    circle(R, "#5a6a8a");
    /* Equator ellipse to suggest a sphere. */
    for (let t = 0; t < Math.PI * 2; t += 0.05) if (Math.floor(t * 10) % 2) px(cx + Math.cos(t) * R, cy + Math.sin(t) * R * 0.28, "#3a4a6a");
    for (let y = -R; y <= R; y += 2) px(cx, cy + y, "#3a4a6a");
    for (let x = -R; x <= R; x += 2) px(cx + x, cy, "#3a4a6a");
    /* Poles. */
    g.fillStyle = "#38a3e6";
    g.fillRect(cx - 2, cy - R - 2, 5, 5);
    g.fillStyle = "#f07a3a";
    g.fillRect(cx - 2, cy + R - 2, 5, 5);
    /* State arrow: up = |0⟩, down = |1⟩, right = |+⟩, left = |−⟩. */
    const tx = cx + vec.x * (R - 2),
      ty = cy - vec.z * (R - 2);
    const steps = Math.max(1, Math.ceil(R * Math.hypot(vec.x, vec.z)));
    for (let i = 0; i <= steps; i++) {
      const x = cx + ((tx - cx) * i) / steps,
        y = cy + ((ty - cy) * i) / steps;
      px(x, y, "#ffffff");
      px(x + 1, y, "#cfe8ff");
    }
    const p1 = Math.max(0, Math.min(1, (1 - vec.z) / 2));
    const mix = (a, b, t) => Math.round(a + (b - a) * t);
    const col = "rgb(" + mix(56, 240, p1) + "," + mix(163, 122, p1) + "," + mix(230, 58, p1) + ")";
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.fillRect(Math.round(tx) - 4, Math.round(ty) - 4, 9, 9);
    g.fillStyle = col;
    g.fillRect(Math.round(tx) - 3, Math.round(ty) - 3, 7, 7);
    g.fillStyle = "#ffffff";
    g.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 2, 2);
  }
  function amplitudeAngle(amps) {
    /* For a real state cos(θ/2)|0⟩ + sin(θ/2)|1⟩, the Bloch angle is θ. */
    let [a, b] = amps;
    if (a < 0 || (near(a, 0) && b < 0)) (a = -a), (b = -b);
    return 2 * Math.atan2(b, a);
  }
  /* Amplitude bars: height = amplitude, below the line = negative phase. */
  function ampBars(amps, labels) {
    const wrap = document.createElement("div");
    wrap.className = "amps";
    amps.forEach((a, i) => {
      const col = document.createElement("div");
      col.className = "amp";
      const h = Math.round(Math.abs(a) * 100);
      const p = Math.round(a * a * 100);
      col.innerHTML =
        '<div class="amp-track"><span class="amp-bar ' + (a < -1e-9 ? "neg" : "pos") + '" style="height:' + h / 2 + '%"></span><i></i></div><b>|' + labels[i] + "⟩</b><small>" + p + "%</small>";
      col.title = "|" + labels[i] + "⟩ amplitude " + a.toFixed(2) + " → probability " + p + "%";
      wrap.append(col);
    });
    return wrap;
  }

  function spriteCanvas(name, scale, head) {
    const art = Art();
    const src = name === "cat" ? art.cat().down[0] : art.person(name).down[0];
    const w = 16,
      h = head ? 15 : src.height;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(src, 0, 0);
    c.style.width = w * scale + "px";
    c.style.height = h * scale + "px";
    c.className = "px";
    return c;
  }

  /* ---------------- Session ---------------- */
  let S = null;
  let raf = 0;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const btn = (html, action, cls = "", data = {}) => {
    const b = el("button", "lb " + cls);
    b.type = "button";
    b.innerHTML = html;
    b.dataset.action = action;
    for (const k in data) b.dataset[k] = data[k];
    return b;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fill = (s) =>
    String(s)
      .replace(/\{P\}/g, esc(S.opts.player || "Alex"))
      .replace(/\{R\}/g, esc(S.opts.rival || "Nova"))
      .replace(/\{M\}/g, S.marked.toString(2).padStart(2, "0"));
  function sound(k) {
    if (S && S.opts.sound) S.opts.sound(k);
  }

  function open(kind, opts) {
    close();
    const def = defs[String(kind)];
    if (!def) throw new RangeError("Unknown laboratory " + kind);
    S = {
      kind,
      def,
      opts,
      page: def.sandbox ? "experiment" : opts.skipIntro ? "experiment" : "intro",
      intro: 0,
      step: 0,
      gates: [],
      wire: 0,
      result: null,
      solved: false,
      hint: false,
      quiz: null,
      shots: [],
      marked: Math.floor(Math.random() * 4),
      vec: { x: 0, z: 1 },
      collapse: null,
      justRan: false,
      msg: "",
      bb: { clear: null, eve: null, lens: newSignal(), log: [] },
    };
    if (kind === 5 && opts.skipIntro) S.page = "experiment";
    setupStep();
    render();
    loop();
    return api;
  }
  function newSignal() {
    return { bit: Math.random() < 0.5 ? 0 : 1, basis: Math.random() < 0.5 ? "Z" : "X", lens: null, read: null };
  }
  function close() {
    if (!S) return;
    cancelAnimationFrame(raf);
    S.opts.container.replaceChildren();
    S = null;
  }
  function step() {
    return S.def.steps ? S.def.steps[S.step] : null;
  }
  function setupStep() {
    const st = step();
    S.gates = st && st.preset ? st.preset.map((g) => ({ ...normGate(g), locked: true })) : st && st.keep ? S.gates : [];
    S.result = null;
    S.solved = false;
    S.hint = false;
    S.shots = [];
    S.msg = "";
  }
  function n() {
    return S.def.qubits;
  }
  function liveGates() {
    if (S.page === "intro") {
      const line = S.def.intro[S.intro];
      const demo = Array.isArray(line[1]) ? line[1] : line[2] || [];
      return demo.map(normGate).map((g) => (g.type === "MARK" ? { ...g, marked: S.marked } : g));
    }
    return S.gates;
  }
  function amps() {
    try {
      return stateOf(liveGates(), n(), S.marked);
    } catch {
      return n() === 1 ? [1, 0] : [1, 0, 0, 0];
    }
  }
  function target() {
    const st = step();
    if (!st) return null;
    if (st.target === "marked") {
      const t = { "00": 0, "01": 0, 10: 0, 11: 0 };
      t[S.marked.toString(2).padStart(2, "0")] = 1;
      return t;
    }
    return st.target;
  }
  function labels() {
    return n() === 1 ? ["0", "1"] : ["00", "01", "10", "11"];
  }

  /* ---------------- Rendering ---------------- */
  function render() {
    if (!S) return;
    const d = S.def;
    const root = el("section", "lab" + (S.page === "intro" ? " is-intro" : "") + (d.bb84 ? " is-bb84" : "") + (d.sandbox ? " is-sandbox" : ""));
    root.style.setProperty("--accent", d.color);
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", d.title);

    /* Header with progress. */
    const head = el("header", "lab-head");
    const title = el("div", "lab-title");
    title.innerHTML = "<b>" + d.title + "</b><span>" + d.concept + "</span>";
    head.append(title);
    if (!d.sandbox && S.kind !== -1) {
      const steps = el("ol", "lab-steps");
      const order = ["intro", "experiment", "quiz", "reward"];
      ["Learn", "Experiment", "Check"].forEach((t, i) => {
        const li = el("li", order.indexOf(S.page) > i ? "done" : order.indexOf(S.page) === i ? "on" : "", t);
        steps.append(li);
      });
      head.append(steps);
    }
    head.append(btn("✕", "close", "lab-x", {}));
    head.lastChild.setAttribute("aria-label", "Leave the lab");
    root.append(head);

    if (S.page === "reward") {
      root.append(renderReward());
    } else if (d.bb84 && S.page !== "intro" && S.page !== "quiz") {
      root.append(renderBB84());
    } else {
      /* Visual panels. */
      const panels = el("div", "lab-panels");
      panels.append(renderViz(), renderResults());
      root.append(panels);
      root.append(renderCircuit());
      root.append(renderBottom());
    }
    root.addEventListener("click", onClick);
    S.opts.container.replaceChildren(root);
    if (S.justRan) {
      S.justRan = false;
      const bars = root.querySelectorAll(".res-fill");
      bars.forEach((b) => {
        const w = b.dataset.w;
        b.style.width = "0%";
        requestAnimationFrame(() => requestAnimationFrame(() => (b.style.width = w + "%")));
      });
    }
    const focus = root.querySelector("[data-autofocus]") || root.querySelector(".lb.primary");
    if (focus && S.opts.keyboard) focus.focus({ preventScroll: true });
  }
  function coach(region) {
    if (S.page !== "intro") return "";
    const line = S.def.intro[S.intro];
    const hl = typeof line[0] === "string" && Array.isArray(line[1]) ? line[2] : line[3];
    return hl === region ? " coach" : "";
  }
  function renderViz() {
    const box = el("section", "panel viz" + coach("viz"));
    box.dataset.region = "viz";
    const a = amps();
    const info = describe(a);
    box.innerHTML = '<h3>Qubit view <span class="ket">' + info.ket + "</span></h3>";
    const body = el("div", "viz-body");
    if (n() === 1) {
      const wrap = el("div", "bloch");
      const c = el("canvas");
      c.width = 72;
      c.height = 72;
      c.id = "bloch";
      c.className = "px";
      wrap.append(c);
      wrap.insertAdjacentHTML("beforeend", '<i class="pole p0">|0⟩</i><i class="pole p1">|1⟩</i><i class="pole pp">+</i><i class="pole pm">−</i>');
      if (S.collapse) wrap.insertAdjacentHTML("beforeend", '<b class="collapse c' + S.collapse.v + '">' + S.collapse.v + "</b>");
      body.append(wrap);
      S.targetAngle = amplitudeAngle(a);
    }
    body.append(ampBars(a, labels()));
    box.append(body);
    const cap = el("p", "viz-cap", info.text + (info.entangled ? " · entangled" : ""));
    if (info.entangled) cap.classList.add("ent");
    box.append(cap);
    return box;
  }
  function renderResults() {
    const box = el("section", "panel results" + coach("results"));
    box.dataset.region = "results";
    const t = target();
    const total = S.result ? Object.values(S.result.counts).reduce((x, y) => x + y, 0) : 0;
    box.innerHTML = "<h3>" + (S.def.sandbox ? "Measured" : "Goal vs. measured") + " <span>" + (S.result ? total.toLocaleString() + " shots" : "press RUN to test") + "</span></h3>";
    const list = el("div", "res");
    labels().forEach((k) => {
      const c = S.result ? S.result.counts[k] || 0 : 0;
      const pct = total ? (c / total) * 100 : 0;
      const row = el("div", "res-row");
      const goal = t ? t[k] * 100 : null;
      if (S.kind === 4 && t && t[k] === 1) row.classList.add("prize");
      row.innerHTML =
        '<span class="res-k">|' +
        k +
        '⟩</span><span class="res-track"><span class="res-fill b' +
        (k.endsWith("1") && n() === 1 ? "1" : k === "0" ? "0" : "x") +
        '" data-w="' +
        pct.toFixed(1) +
        '" style="width:' +
        pct.toFixed(1) +
        '%"></span>' +
        (goal !== null ? '<span class="res-goal" style="left:' + goal + '%" title="Goal ' + goal + '%"></span>' : "") +
        '</span><span class="res-n">' +
        (S.result ? Math.round(pct) + "%" : goal !== null ? "goal " + goal + "%" : "—") +
        "</span>";
      list.append(row);
    });
    box.append(list);
    if (S.shots.length) {
      const sh = el("div", "shots");
      sh.innerHTML = "<span>Single shots:</span>" + S.shots.slice(-12).map((v) => '<b class="s' + (v.length === 1 ? v : "x") + '">' + v + "</b>").join("");
      box.append(sh);
    } else box.append(el("p", "res-note", t ? "Dashed line = goal. Bars = what you measure." : "Bars show what fraction of shots gave each answer."));
    return box;
  }
  function renderCircuit() {
    const box = el("section", "panel circuit" + coach("circuit"));
    box.dataset.region = "circuit";
    const gates = liveGates();
    const ghost = S.page === "intro";
    for (let q = 0; q < n(); q++) {
      const wire = el("div", "wire" + (n() === 2 && S.wire === q && !ghost ? " sel" : ""));
      const label = btn("q" + q + "<small>|0⟩</small>", "wire", "wire-k", { q });
      label.title = n() === 2 ? "Put single-qubit gates on q" + q : "Qubit 0 starts in |0⟩";
      wire.append(label);
      const line = el("div", "wire-line");
      gates.forEach((g, i) => {
        const multi = g.type === "CNOT" || g.type === "MARK" || g.type === "MIRROR";
        if (g.target === q || multi) {
          const info = GATES[g.type];
          let sym = info.sym;
          if (g.type === "CNOT") sym = q === 0 ? "●" : "⊕";
          const b = btn(sym, "remove", "gate g-" + g.type + (g.locked ? " locked" : "") + (ghost ? " ghost" : "") + (multi && n() === 2 ? " span" + q : ""), { i });
          b.style.setProperty("--g", info.color);
          b.title = g.locked ? "Placed by your mentor" : ghost ? info.move : "Remove " + info.move;
          b.disabled = ghost || g.locked;
          line.append(b);
        } else line.append(el("span", "gate-gap"));
      });
      if (!gates.length && q === (n() === 2 ? S.wire : 0) && !ghost) line.append(el("span", "wire-empty", n() === 2 ? "← pick a wire, then a gate" : "add gates here"));
      wire.append(line);
      const meter = el("span", "meter");
      meter.title = "Measure";
      meter.innerHTML = '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M2 10a6 6 0 0 1 12 0" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10l4-6" stroke="currentColor" stroke-width="1.6"/></svg>';
      wire.append(meter);
      box.append(wire);
    }
    if (n() === 2) box.append(el("p", "circuit-note", "Results are written q1 q0, so the right-hand digit is q0."));
    /* Newton works the Circuit Bar: awake while measuring, asleep once it's done. */
    const imgs = (global.GameAssets && global.GameAssets.images) || {};
    const pic = S.running || !S.result ? imgs.newton_awake : imgs.newton_asleep;
    if (pic) {
      const nw = el("img", "newton");
      nw.src = pic;
      nw.alt = "";
      box.append(nw);
    }
    return box;
  }
  function mentorFace() {
    const f = el("div", "face");
    let who = S.def.mentor,
      name = S.def.mentorName;
    if (S.page === "intro") {
      const line = S.def.intro[S.intro];
      if (typeof line[0] === "string" && typeof line[1] === "string") {
        name = line[0];
        if (/Schr/.test(name)) who = "schrodinger";
      }
    }
    f.append(spriteCanvas(who, 3, true));
    return [f, name];
  }
  function renderBottom() {
    const box = el("section", "lab-bottom");
    const talk = el("div", "talk");
    const [face, name] = mentorFace();
    talk.append(face);
    const copy = el("div", "talk-copy");
    copy.setAttribute("aria-live", "polite");
    const st = step();
    let text = "";
    if (S.page === "intro") {
      const line = S.def.intro[S.intro];
      text = typeof line[1] === "string" ? line[1] : line[0];
    } else if (S.page === "quiz") text = S.quiz === null ? S.def.question : (S.quiz === S.def.answer ? "Exactly right! " : "Not quite — and that’s useful. ") + S.def.explain;
    else if (S.def.sandbox) text = S.msg || "Build anything. Tap a wire to choose it, add gates, then RUN. Watch the arrow and bars change as you go.";
    else text = S.msg || (S.hint ? "Hint: " + st.hint : st.goal);
    copy.innerHTML = '<b class="talk-name">' + fill(name) + "</b><p>" + fill(text) + "</p>";
    if (S.page === "experiment" && !S.def.sandbox && S.def.steps.length > 1) copy.insertAdjacentHTML("afterbegin", '<span class="step-tag">Challenge ' + (S.step + 1) + "/" + S.def.steps.length + "</span>");
    if (S.page === "experiment" && !S.def.sandbox && (S.msg || S.hint)) copy.insertAdjacentHTML("beforeend", '<p class="goal-line">Goal: ' + fill(st.goal) + "</p>");
    talk.append(copy);
    if (S.def.sandbox && S.page === "experiment") copy.append(presets());
    if (S.solved && S.page === "experiment") {
      talk.classList.add("win");
      copy.append(btn(nextLabel(), "advance", "primary go", { autofocus: 1 }));
    }
    box.append(talk);
    box.append(renderMoves());
    return box;
  }
  function renderMoves() {
    const box = el("div", "moves" + coach("moves"));
    box.dataset.region = "moves";
    if (S.page === "intro") {
      const last = S.intro === S.def.intro.length - 1;
      box.classList.add("nav");
      box.append(btn("Skip intro", "skip", "quiet"), btn(last ? "Start experiment ▶" : "Next ▶", "next", "primary", { autofocus: 1 }));
      const dots = el("div", "dots");
      dots.innerHTML = S.def.intro.map((_, i) => "<i class=" + (i === S.intro ? "on" : "") + "></i>").join("");
      box.prepend(dots);
      return box;
    }
    if (S.page === "quiz") {
      box.classList.add("quiz");
      if (S.quiz === null)
        S.def.answers.forEach((a, i) => {
          const b = btn("<em>" + "ABC"[i] + "</em>" + a, "answer", "answer", { i });
          box.append(b);
        });
      else {
        S.def.answers.forEach((a, i) => {
          const b = btn("<em>" + "ABC"[i] + "</em>" + a, "noop", "answer" + (i === S.def.answer ? " right" : i === S.quiz ? " wrong" : ""), {});
          b.disabled = true;
          box.append(b);
        });
        box.append(btn("Continue ▶", "reward", "primary", { autofocus: 1 }));
      }
      return box;
    }
    const st = step();
    const palette = S.def.sandbox ? S.opts.unlocked || ["X", "H"] : st.palette;
    if (n() === 2) {
      const pick = el("div", "wire-pick");
      pick.append(el("span", "", "Wire:"));
      for (let q = 0; q < 2; q++) {
        const b = btn("q" + q, "wire", "chip" + (S.wire === q ? " on" : ""), { q });
        b.setAttribute("aria-pressed", String(S.wire === q));
        pick.append(b);
      }
      box.append(pick);
    }
    const grid = el("div", "gate-grid");
    for (const t of palette) {
      const g = GATES[t];
      const b = btn('<span class="sym">' + g.sym + '</span><span class="nm">' + g.move + "</span><small>" + g.short + "</small>", "gate", "move", { gate: t });
      b.style.setProperty("--g", g.color);
      b.title = g.long;
      b.disabled = S.running;
      grid.append(b);
    }
    if (!palette.length) grid.append(el("p", "no-gates", "No gates needed for this one."));
    box.append(grid);
    const row = el("div", "act-row");
    const run = btn(S.running ? "Measuring…" : "▶ RUN ×1024", "run", "primary run", { autofocus: 1 });
    run.disabled = S.running;
    row.append(run, btn("1 SHOT", "shot", "quiet"), btn("↶ Undo", "undo", "quiet"), btn(S.def.sandbox ? "Clear" : S.hint ? "Hide hint" : "Hint", S.def.sandbox ? "clear" : "hint", "quiet"));
    box.append(row);
    return box;
  }
  function presets() {
    {
      const pre = el("div", "presets");
      pre.append(el("span", "", "Try:"));
      [["Coin", [["H", 0]]], ["Bell pair", [["H", 0], "CNOT"]], ["Phase trick", [["H", 0], ["Z", 0], ["H", 0]]], ["Both blends", [["H", 0], ["H", 1]]]].forEach(([nm, gs]) => {
        if (gs.every((g) => (S.opts.unlocked || []).includes(typeof g === "string" ? g : g[0]))) pre.append(btn(nm, "preset", "chip", { gates: JSON.stringify(gs) }));
      });
      return pre;
    }
  }
  function nextLabel() {
    if (S.step < S.def.steps.length - 1) return "Next challenge ▶";
    if (S.kind === -1) return "Finish ▶";
    return "Field check ▶";
  }

  /* ---------------- Tower: BB84 ---------------- */
  function renderBB84() {
    const wrap = el("div", "bb");
    const lens = S.bb.lens;
    /* Panel 1: Newton's Lens, one signal at a time. */
    const p1 = el("section", "panel lens");
    p1.innerHTML =
      "<h3>Newton’s Lens <span>try one signal</span></h3><p>" +
      fill("{R}") +
      " sent a <b>" +
      (lens.basis === "Z" ? "Z-way (up/down)" : "X-way (sideways)") +
      "</b> qubit. Pick a lens to read it.</p>";
    const lr = el("div", "lens-row");
    lr.append(btn("Z lens ↕", "lens", "chip" + (lens.lens === "Z" ? " on" : ""), { b: "Z" }), btn("X lens ↔", "lens", "chip" + (lens.lens === "X" ? " on" : ""), { b: "X" }), btn("New signal", "signal", "quiet"));
    if (lens.lens) [...lr.children].slice(0, 2).forEach((b) => (b.disabled = true));
    p1.append(lr);
    if (lens.read !== null) {
      const ok = lens.lens === lens.basis;
      p1.append(el("p", "lens-out " + (ok ? "ok" : "bad"), "You read " + lens.read + ". " + (ok ? "Same way as the sender: this bit matches (" + lens.bit + "). Keep it!" : "Different way: the result was a coin flip. Throw this one away.")));
    }
    /* Panel 2: two channels. */
    const p2 = el("section", "panel channels");
    p2.innerHTML = "<h3>Compare channels <span>400 qubits each</span></h3>";
    const rows = el("div", "chan-rows");
    [["clear", "A · Clear line", false], ["eve", "B · Through Eve’s tower", true]].forEach(([k, t, eve]) => {
      const v = S.bb[k];
      const row = el("div", "chan" + (eve ? " eve" : ""));
      const rate = v ? v.errorRate * 100 : 0;
      row.innerHTML =
        '<div class="chan-top"><b>' +
        t +
        "</b><span>" +
        (v ? v.kept + " kept · " + v.errors + " errors" : "not sent") +
        '</span></div><div class="res-track"><span class="res-fill bx" style="width:' +
        (v ? Math.min(100, rate * 3) : 0) +
        '%"></span><span class="res-goal" style="left:75%" title="25% errors"></span></div><div class="chan-rate">' +
        (v ? rate.toFixed(1) + "% errors" : "—") +
        "</div>";
      const b = btn(v ? "Send again" : "Send ▶", eve ? "bb-eve" : "bb-clear", "primary small");
      b.disabled = !!S.running;
      row.append(b);
      rows.append(row);
    });
    p2.append(rows, el("p", "res-note", "Scale: the dashed line marks 25% errors. Ideal clear line: 0%."));
    /* Signal log. */
    const p3 = el("section", "panel log");
    const data = S.bb.eve || S.bb.clear;
    p3.innerHTML = "<h3>First 10 signals <span>" + (S.bb.eve ? "line B" : S.bb.clear ? "line A" : "send a line") + "</span></h3>";
    if (data) {
      const t = el("div", "sig");
      data.records.slice(0, 10).forEach((r) => {
        const c = el("div", "sig-c " + (!r.kept ? "drop" : r.error ? "err" : "ok"));
        c.innerHTML = "<i>" + (r.aliceBasis === "Z" ? "↕" : "↔") + r.aliceBit + "</i><i>" + (r.bobBasis === "Z" ? "↕" : "↔") + r.bobBit + "</i><small>" + (!r.kept ? "drop" : r.error ? "ERR" : "keep") + "</small>";
        t.append(c);
      });
      p3.append(t, el("p", "res-note", "Top: what was sent. Bottom: what Newton read. Different lens = dropped."));
    } else p3.append(el("p", "res-note", "Each signal: sender’s way + bit, then Newton’s lens + reading."));
    const panels = el("div", "lab-panels three");
    panels.append(p1, p2, p3);
    wrap.append(panels);
    /* Bottom talk. */
    const bottom = el("section", "lab-bottom");
    const talk = el("div", "talk");
    const face = el("div", "face");
    face.append(spriteCanvas("schrodinger", 3, true));
    talk.append(face);
    const both = S.bb.clear && S.bb.eve;
    const copy = el("div", "talk-copy");
    copy.innerHTML =
      '<b class="talk-name">Prof. Schrödinger (radio)</b><p>' +
      (both
        ? "Line A: " + (S.bb.clear.errorRate * 100).toFixed(1) + "% errors. Line B: " + (S.bb.eve.errorRate * 100).toFixed(1) + "%. That jump is Eve’s fingerprint!"
        : S.hint
          ? "Eve guesses the wrong way half the time. Then Newton gets a wrong bit half of those times: ½ × ½ = ¼ = 25%."
          : "Send both lines and compare the error rates among the kept bits.") +
      "</p>";
    talk.append(copy);
    if (both) {
      talk.classList.add("win");
      copy.append(btn("Expose Eve ▶", "to-quiz", "primary go", { autofocus: 1 }));
    }
    bottom.append(talk);
    const moves = el("div", "moves bb-moves");
    moves.append(btn(S.hint ? "Hide hint" : "Why 25%?", "hint", "quiet"));
    bottom.append(moves);
    wrap.append(bottom);
    return wrap;
  }

  function renderReward() {
    const box = el("section", "reward");
    const art = Art();
    const idx = typeof S.kind === "number" && S.kind >= 0 && S.kind !== 5 ? (S.kind > 5 ? S.kind - 1 : S.kind) : -1;
    const medal = el("div", "medal");
    if (idx >= 0) {
      const c = el("canvas");
      c.width = 16;
      c.height = 16;
      c.getContext("2d").drawImage(art.badgeIcon(idx, true), 0, 0);
      c.className = "px";
      medal.append(c);
    } else {
      const imgs = (global.GameAssets && global.GameAssets.images) || {};
      if (S.kind === -1 && imgs.newton_awake) {
        const nw = el("img", "medal-pic");
        nw.src = imgs.newton_awake;
        nw.alt = "Newton";
        medal.append(nw);
      } else {
        const c = spriteCanvas("rival", 3, false);
        c.className = "px medal-pic tall";
        medal.append(c);
      }
    }
    box.append(medal);
    const head = S.kind === -1 ? "Newton joined your team!" : S.kind === 5 ? "The channel is safe!" : S.def.badge + " Badge earned!";
    box.insertAdjacentHTML(
      "beforeend",
      "<h2>" +
        head +
        "</h2><p class=take>" +
        S.def.takeaway +
        "</p><p class=dexnote>" +
        (S.kind === -1 ? "You received the Quantum Dex and the Circuit Bar." : "Added to your Quantum Dex.") +
        (S.opts.practice ? " (Practice run: your first answer stays on record.)" : S.quiz !== null ? (S.quiz === S.def.answer ? " Field check: ✓ correct." : " Field check: reviewed.") : "") +
        "</p>",
    );
    box.append(btn(S.kind === 5 ? "Free " + fill("{R}") + " ▶" : "Back to the world ▶", "complete", "primary", { autofocus: 1 }));
    return box;
  }

  /* ---------------- Actions ---------------- */
  function addGate(type) {
    if (S.running) return;
    const st = step();
    if (S.gates.length >= 12) {
      S.msg = "The Circuit Bar holds 12 gates. Undo one or clear.";
      return render();
    }
    if (st && st.ban && st.ban.includes(type)) {
      S.msg = "Nice try! " + GATES[type].move + " is banned in this challenge. Use phase instead.";
      sound("bump");
      return render();
    }
    const g = type === "CNOT" ? { type, control: 0, target: 1 } : { type, target: n() === 2 ? S.wire : 0 };
    if (type === "MARK") g.marked = S.marked;
    S.gates.push(g);
    S.result = null;
    S.solved = false;
    S.collapse = null;
    S.msg = explainGate(type);
    sound("gate");
    render();
  }
  function explainGate(type) {
    const info = describe(amps());
    const g = GATES[type];
    return g.move + " (" + g.sym + ") added. Now: " + info.ket + " — " + info.text + ".";
  }
  function run() {
    if (S.running) return;
    S.running = true;
    S.collapse = null;
    render();
    sound("run");
    setTimeout(() => {
      if (!S) return;
      S.result = Q().simulate({ qubits: n(), gates: S.gates.map(({ locked, ...g }) => g), shots: 1024, marked: S.marked });
      S.running = false;
      S.justRan = true;
      check();
      render();
    }, 420);
  }
  function check() {
    if (S.def.sandbox) {
      S.msg = "Ran 1,024 shots. Each one: a fresh qubit, your gates, one measurement.";
      return;
    }
    const st = step();
    const t = target();
    let ok = S.result && Object.keys(t).every((k) => Math.abs((S.result.probabilities[k] || 0) - t[k]) < 1e-6);
    if (st.min) ok = ok && S.gates.length >= st.min;
    if (st.need) ok = ok && st.need.every((x) => S.gates.some((g) => g.type === x));
    if (st.shots) {
      const probs = S.result ? S.result.probabilities : stateProbs();
      const match = Object.keys(t).every((k) => Math.abs((probs[k] || 0) - t[k]) < 1e-6);
      ok = match && S.shots.length >= st.shots;
      if (match && S.shots.length < st.shots) {
        S.msg = "Shots so far: " + S.shots.join(", ") + ". Keep going: " + (st.shots - S.shots.length) + " more.";
        return;
      }
    }
    S.solved = !!ok;
    if (ok) {
      S.msg = st.win;
      sound("win");
    } else if (S.result || S.shots.length) S.msg = mismatchTip();
  }
  function stateProbs() {
    const a = amps();
    const out = {};
    labels().forEach((k, i) => (out[k] = a[i] * a[i]));
    return out;
  }
  function mismatchTip() {
    const t = target();
    const p = S.result ? S.result.probabilities : stateProbs();
    const worst = Object.keys(t).sort((a, b) => Math.abs(p[b] - t[b]) - Math.abs(p[a] - t[a]))[0];
    return "Not yet. |" + worst + "⟩ should be " + Math.round(t[worst] * 100) + "% but your circuit gives " + Math.round((p[worst] || 0) * 100) + "%. Adjust the gates or tap Hint.";
  }
  function shot() {
    if (S.running) return;
    const r = Q().simulate({ qubits: n(), gates: S.gates.map(({ locked, ...g }) => g), shots: 1, marked: S.marked });
    const v = Object.keys(r.counts).find((k) => r.counts[k]);
    S.shots.push(v);
    S.collapse = n() === 1 ? { v } : null;
    sound("shot");
    const st = step();
    if (st && st.shots) check();
    else S.msg = "One shot gave " + v + ". The orb snapped to |" + v + "⟩ when measured. The next shot starts fresh.";
    render();
  }
  function onClick(e) {
    const b = e.target.closest("[data-action]");
    if (!b || b.disabled || !S) return;
    act(b.dataset.action, b.dataset);
  }
  function act(a, data = {}) {
    const d = S.def;
    switch (a) {
      case "close": {
        const cb = S.opts.onClose;
        close();
        if (cb) cb();
        return;
      }
      case "next":
        sound("select");
        if (S.intro < d.intro.length - 1) S.intro++;
        else S.page = "experiment";
        break;
      case "skip":
        S.page = "experiment";
        break;
      case "wire":
        S.wire = Number(data.q);
        sound("select");
        break;
      case "gate":
        return addGate(data.gate);
      case "remove": {
        const i = Number(data.i);
        if (S.gates[i] && !S.gates[i].locked) S.gates.splice(i, 1);
        S.result = null;
        S.solved = false;
        S.msg = "";
        S.collapse = null;
        sound("select");
        break;
      }
      case "undo": {
        for (let i = S.gates.length - 1; i >= 0; i--)
          if (!S.gates[i].locked) {
            S.gates.splice(i, 1);
            break;
          }
        S.result = null;
        S.solved = false;
        S.msg = "";
        S.collapse = null;
        break;
      }
      case "clear":
        S.gates = [];
        S.result = null;
        S.shots = [];
        S.msg = "";
        S.collapse = null;
        break;
      case "preset":
        S.gates = JSON.parse(data.gates).map(normGate);
        S.result = null;
        S.collapse = null;
        S.msg = "Loaded. Now: " + describe(amps()).ket + " — " + describe(amps()).text + ". Press RUN.";
        break;
      case "hint":
        S.hint = !S.hint;
        S.msg = "";
        break;
      case "run":
        return run();
      case "shot":
        return shot();
      case "advance":
        if (!S.solved) return;
        sound("select");
        if (S.step < d.steps.length - 1) {
          S.step++;
          setupStep();
        } else if (S.kind === -1) S.page = "reward";
        else S.page = "quiz";
        break;
      case "answer":
        if (S.quiz !== null) return;
        S.quiz = Number(data.i);
        sound(S.quiz === d.answer ? "win" : "wrong");
        if (S.opts.onAnswer) S.opts.onAnswer(S.kind, S.quiz === d.answer);
        break;
      case "reward":
        S.page = "reward";
        sound("badge");
        break;
      case "complete": {
        const cb = S.opts.onComplete,
          k = S.kind,
          rec = { correct: S.quiz === d.answer };
        close();
        if (cb) cb(k, rec);
        return;
      }
      case "lens": {
        const L = S.bb.lens;
        if (L.lens) return;
        L.lens = data.b;
        const gates = [];
        if (L.bit) gates.push({ type: "X", target: 0 });
        if (L.basis === "X") gates.push({ type: "H", target: 0 });
        if (L.lens === "X") gates.push({ type: "H", target: 0 });
        const r = Q().simulate({ qubits: 1, gates, shots: 1 });
        L.read = r.counts["1"] ? 1 : 0;
        sound("shot");
        break;
      }
      case "signal":
        S.bb.lens = newSignal();
        break;
      case "bb-clear":
      case "bb-eve": {
        const eve = a === "bb-eve",
          key = eve ? "eve" : "clear";
        S.running = true;
        sound("run");
        render();
        setTimeout(() => {
          if (!S) return;
          S.bb[key] = Q().bb84({ n: 400, eve });
          S.running = false;
          if (S.bb.clear && S.bb.eve) sound("win");
          render();
        }, 420);
        return;
      }
      case "to-quiz":
        S.page = "quiz";
        break;
      default:
        return;
    }
    render();
  }
  /* Keyboard shortcuts while a lab is open. Returns true if handled. */
  function key(k) {
    if (!S) return false;
    if (k === "Escape") return act("close"), true;
    if (S.page === "intro" && (k === "Enter" || k === " " || k === "e")) return act("next"), true;
    if (S.page === "experiment" && !S.def.bb84) {
      if (k === "r") return act("run"), true;
      if (k === "Backspace" || k === "u") return act("undo"), true;
      const map = { x: "X", h: "H", z: "Z", c: "CNOT", m: "MARK", d: "MIRROR" };
      const st = step();
      const pal = S.def.sandbox ? S.opts.unlocked || [] : st.palette;
      if (map[k] && pal.includes(map[k])) return addGate(map[k]), true;
      if ((k === "1" || k === "0") && n() === 2) return act("wire", { q: k === "1" ? 1 : 0 }), true;
    }
    if (S.page === "quiz" && S.quiz === null && ["a", "b", "c"].includes(k)) return act("answer", { i: "abc".indexOf(k) }), true;
    return false;
  }
  /* Animate the arrow toward the current state. X, Z and H are half-turns about
   * axes in the drawn plane, so the tip's true projected path is a straight chord. */
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (!S) return;
      const c = document.getElementById("bloch");
      if (c) {
        let goal = S.targetAngle || 0;
        if (S.collapse) goal = S.collapse.v === "1" ? Math.PI : 0;
        const gx = Math.sin(goal),
          gz = Math.cos(goal);
        const k = S.opts.reducedMotion ? 1 : 0.16;
        S.vec = { x: S.vec.x + (gx - S.vec.x) * k, z: S.vec.z + (gz - S.vec.z) * k };
        drawBloch(c, S.vec);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  const api = { open, close, key, defs, GATES, describe, drawBloch, amplitudeAngle, ampBars, stateOf, spriteCanvas, isOpen: () => !!S };
  global.Labs = api;
})(typeof window !== "undefined" ? window : globalThis);
