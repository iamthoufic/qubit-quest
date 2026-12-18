/* Qubit Quest — maps, rooms, people and the quantum things that live in them.
 * Tokens: {P} = player's name, {R} = rival's name.
 */
(function (global) {
  "use strict";
  const Art = global.Art;
  Art.CAST.mum = { skin: "#f9cfa0", hair: "#7a4a2a", style: "bun", top: "#e98a8a", pants: "#7a4a5a", shoes: "#4a2a2a", dress: true, apron: "#f6f6f8" };
  Art.CAST.dirac = { skin: "#f9cfa0", hair: "#4a3020", style: "short", top: "#f3f3f3", coat: "#2f3448", pants: "#24242e", shoes: "#16161b", tie: "#2f3448" };
  Art.CAST.landauer = { skin: "#f9cfa0", hair: "#b8b8c0", style: "short", top: "#f3f3f3", coat: "#3a8a9a", pants: "#2a3440", shoes: "#16161b", glasses: true, tie: "#2a5a6a" };
  Art.CAST.bennett = { skin: "#f9cfa0", hair: "#8a8a90", style: "short", top: "#f3f3f3", coat: "#c8583a", pants: "#3a2a24", shoes: "#1f1f26", glasses: true, beard: true };
  Art.CAST.wiesner = { skin: "#e3a874", hair: "#2a1e18", style: "curly", top: "#5a7a3a", pants: "#4a3a2a", shoes: "#2a2420", beard: true, scarf: "#e0b84a" };
  Art.CAST.alice = { skin: "#b97a4a", hair: "#1f1f24", style: "pony", hat: "#e04a6a", top: "#e04a6a", pants: "#2a3a68", shoes: "#f4f4f4", scarf: "#f4f4f4" };
  Art.CAST.bob = { skin: "#f9cfa0", hair: "#d8a040", style: "beanie", hat: "#3a7ad8", top: "#3a7ad8", pants: "#2c2c38", shoes: "#18181e", scarf: "#f2c84a" };
  Art.CAST.skater = { skin: "#f9cfa0", hair: "#e06a9a", style: "pony", top: "#7ad8e8", pants: "#3a4a8a", shoes: "#f4f4f4", dress: true, scarf: "#f4f4f4" };
  Art.CAST.ranger = { skin: "#8a5634", hair: "#18181e", style: "beanie", hat: "#e0883a", top: "#e0883a", pants: "#3a4a3a", shoes: "#3a2a1a", stripes: "#f4f4f4" };
  Art.CAST.zeno = { skin: "#e3a874", hair: "#ececec", style: "bald", top: "#8a5ac8", pants: "#4a3a2a", shoes: "#3a2a1a", mustache: true, beard: true };
  Art.CAST.innkeeper = { skin: "#f9cfa0", hair: "#a3512a", style: "bun", top: "#c84a4a", pants: "#4a2a2a", shoes: "#2a1a1a", dress: true, apron: "#f6f6f8" };
  Art.CAST.socks = { skin: "#e3a874", hair: "#2a1e18", style: "curly", top: "#d84a4a", pants: "#2c4a5c", shoes: "#f4f4f4", mustache: true };

  const TOWN_W = 30,
    TOWN_H = 22;

  /* ---------- Helpers for building maps ---------- */
  function blank(w, h, fill) {
    return Array.from({ length: h }, () => Array(w).fill(fill));
  }
  function town(id, name, tagline) {
    return {
      id,
      kind: "town",
      name,
      tagline,
      w: TOWN_W,
      h: TOWN_H,
      ground: blank(TOWN_W, TOWN_H, "g"),
      trees: [],
      buildings: [],
      props: [],
      npcs: [],
      lamps: [],
      quanta: [],
      fireflies: [],
      ripples: [],
      exits: [],
      tint: null,
    };
  }
  function rect(m, x, y, w, h, t) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m.ground[j] && i >= 0 && i < m.w) m.ground[j][i] = t;
  }
  function borderTrees(m, gaps) {
    const open = (x, y) => gaps.some((g) => x + 1 >= g.x && x <= g.x + g.w - 1 && y + 1 >= g.y && y <= g.y + g.h - 1);
    for (let y = 0; y < m.h; y += 2)
      for (let x = 0; x < m.w; x += 2) {
        const edge = x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2;
        if (edge && !open(x, y)) m.trees.push({ x, y });
      }
  }
  function trees(m, list, kind = 0) {
    for (const [x, y] of list) m.trees.push({ x, y, kind });
  }
  function scatterFlowers(m, list) {
    for (const [x, y, w = 1, h = 1] of list) rect(m, x, y, w, h, "f");
  }

  const L = (name, lines) => ({ name, lines });

  /* =================== Hilbert Hollow =================== */
  function hilbert() {
    const m = town(0, "Hilbert Hollow", "Where every quest begins");
    borderTrees(m, [{ x: 28, y: 10, w: 2, h: 2 }]);
    /* Roads. */
    rect(m, 2, 10, 28, 2, "p");
    rect(m, 6, 8, 1, 2, "p");
    rect(m, 22, 8, 1, 2, "p");
    rect(m, 9, 12, 2, 6, "p");
    rect(m, 4, 17, 7, 1, "p");
    rect(m, 17, 12, 2, 7, "p");
    rect(m, 17, 19, 7, 1, "p");
    /* Quantum plaza with the Bloch-sphere fountain. */
    rect(m, 11, 8, 6, 5, "q");
    rect(m, 12, 14, 4, 5, "w");
    rect(m, 11, 15, 1, 3, "w");
    rect(m, 16, 15, 1, 3, "w");
    rect(m, 24, 12, 4, 2, "G");
    rect(m, 2, 14, 1, 3, "G");
    scatterFlowers(m, [[3, 18, 5, 1], [11, 3, 2, 1], [15, 3, 2, 1], [25, 15, 2, 1], [26, 9, 1, 1], [2, 8, 2, 1], [8, 13, 1, 1]]);
    trees(m, [[11, 4], [15, 4], [26, 16]]);
    m.buildings = [
      { id: "professor", type: "lab", name: "Schrödinger’s Lab", x: 3, y: 3, w: 7, h: 5, accent: "#3f7fc8", emblem: "psi", room: "professor" },
      { id: "planck", type: "lab", name: "Planck’s Bit Lab", x: 19, y: 3, w: 7, h: 5, accent: "#d9783a", emblem: "X", room: "planck" },
      { id: "home", type: "house", name: "Your Cottage", x: 3, y: 13, w: 5, h: 4, accent: "#d84a4a", room: "home" },
      { id: "heisenberg", type: "lab", name: "Heisenberg’s Wave Lab", x: 19, y: 14, w: 7, h: 5, accent: "#3a92c8", emblem: "H", room: "heisenberg" },
    ];
    m.props = [
      { kind: "statue", x: 13, y: 9, w: 2, h: 2, statue: true },
      { kind: "board", x: 12, y: 6, w: 2, h: 1, text: "The town noticeboard has been graffitied in purple paint: “WE HEARD EVERYTHING. — TEAM EVE”" },
      { kind: "sign", x: 8, y: 9, text: "HILBERT HOLLOW — where every quest begins.\nSchrödinger’s Lab ↖  Planck’s Bit Lab ↗  Wave Lab ↘" },
      { kind: "sign", x: 26, y: 8, text: "ROUTE 1 → ENTANGLEMENT BAY.\nThe road opens for researchers with the Bit and Wave badges." },
      { kind: "sign", x: 16, y: 13, text: "THE RIPPLE POND. Two fountains, one pond. Watch where the ripples meet: some places wave twice as hard, some stay still." },
      { kind: "sign", x: 18, y: 8, text: "FIREFLY MEADOW ahead. These fireflies glow in a blend of blue and orange… until someone takes a look." },
      { kind: "mailbox", x: 8, y: 15, text: "Your mailbox. A postcard from Mum’s old friend: “Science is just curiosity with a notebook.”" },
      { kind: "fence", x: 2, y: 19 },
      { kind: "bench", x: 13, y: 7, w: 2, h: 1 },
      { kind: "crystal", x: 27, y: 13 },
      { kind: "rock", x: 2, y: 12 },
    ];
    for (let x = 3; x < 8; x++) m.props.push({ kind: "fence", x, y: 19 });
    m.lamps = [{ id: "hh", a: { x: 8, y: 12 }, b: { x: 19, y: 12 }, kind: "lamp" }];
    m.npcs = [
      { id: "rival", sprite: "rival", x: 7, y: 9, dir: "down", name: "{R}", lines: "rival" },
      { id: "gardener", sprite: "gardener", x: 4, y: 9, dir: "down", wander: 1, name: "Gardener Iris", lines: ["Tap or click anywhere on the ground and you’ll walk there by yourself.", "Bump into me with E, Space or the A button to chat. Everyone in town has a quantum secret!"] },
      { id: "kid", sprite: "kid", x: 21, y: 11, dir: "left", wander: 2, name: "Coin kid Theo", lines: ["Heads or tails? My coin is random, but only because I don’t know how it spins.", "Prof. Schrödinger says a qubit’s randomness is different. It’s not hidden info. You’ll see it in the Wave Lab!"] },
      { id: "mail", sprite: "mail", x: 9, y: 16, dir: "left", name: "Postie Kofi", lines: ["I can photocopy any letter in the world.", "But a qubit? Nope. There’s a rule: you can’t copy an unknown quantum state. The No-Cloning Theorem!", "Which is great news for secrets. Team Eve hates it."] },
      { id: "bloch", sprite: "bloch", x: 15, y: 11, dir: "left", name: "Dr. Felix Bloch", lines: ["Admire my fountain! The arrow is a qubit drawn as a point on a sphere.", "Arrow up: it will always read 0. Arrow down: always 1. Arrow along the middle: a 50/50 blend.", "In the labs you’ll see this same arrow move as you add gates. Open the Gate Guide from the menu to play with it!"] },
      { id: "fisher", sprite: "fisher", x: 17, y: 15, dir: "left", name: "Fisher Ondine", lines: ["See those bright and dark stripes on the pond? Two ripples meet.", "Crest + crest = big wave. Crest + trough = flat water. That’s interference.", "Quantum computers use the same trick: wrong answers cancel, right answers grow."] },
      { id: "grandma", sprite: "grandma", x: 26, y: 9, dir: "down", wander: 1, name: "Granny Mae", lines: ["In my day, a bit was a bit. 0 or 1, on or off.", "Now my grandson says a qubit is a bit you can rotate. Still reads 0 or 1 when you look, mind you!"] },
      { id: "listener1", sprite: "listener", x: 14, y: 6, dir: "down", name: "Team Eve Listener", lines: ["Shh! I’m listening to the town’s secrets.", "Eve says if we copy every message, nobody will notice. That’s… true, right? RIGHT?"] },
    ];
    m.quanta = [
      { id: "q1", x: 25, y: 13 },
      { id: "q2", x: 2, y: 18 },
      { id: "q3", x: 17, y: 5 },
    ];
    m.fireflies = { count: 9, zones: [[20, 9, 8, 4], [23, 15, 5, 4], [11, 13, 6, 6]] };
    m.ripples = [{ x: 12.5, y: 15 }, { x: 15.5, y: 17.8 }];
    m.exits = [{ side: "east", y: [10, 11], to: 1, at: { x: 1, y: 10 }, need: 1 }];
    return m;
  }

  /* =================== Entanglement Bay =================== */
  function bay() {
    const m = town(1, "Entanglement Bay", "Two shores. One shared state.");
    m.tint = "rgba(255,186,120,0.07)";
    borderTrees(m, [{ x: 0, y: 10, w: 2, h: 2 }, { x: 28, y: 10, w: 2, h: 2 }]);
    rect(m, 0, 10, 30, 2, "p");
    rect(m, 6, 8, 1, 2, "p");
    rect(m, 22, 8, 1, 2, "p");
    rect(m, 6, 12, 1, 6, "p");
    /* Beach and bay. */
    rect(m, 12, 12, 16, 8, "S");
    rect(m, 14, 14, 14, 6, "w");
    rect(m, 20, 13, 1, 4, "d");
    rect(m, 9, 13, 2, 3, "G");
    scatterFlowers(m, [[10, 3, 3, 1], [15, 4, 2, 1], [3, 18, 4, 1], [25, 8, 2, 1]]);
    trees(m, [[11, 5], [15, 6], [2, 14]], 1);
    m.buildings = [
      { id: "einstein", type: "lab", name: "Einstein’s Link Lab", x: 3, y: 3, w: 7, h: 5, accent: "#8a5ac8", emblem: "link", room: "einstein" },
      { id: "feynman", type: "lab", name: "Feynman’s Phase Institute", x: 19, y: 3, w: 7, h: 5, accent: "#c85a9a", emblem: "Z", room: "feynman" },
      { id: "cafe", type: "cafe", name: "The Uncertain Teacup", x: 4, y: 14, w: 5, h: 4, accent: "#6a8a4a", room: "cafe" },
    ];
    m.props = [
      { kind: "sign", x: 2, y: 9, text: "ENTANGLEMENT BAY. Einstein’s Link Lab ↖  Feynman’s Phase Institute ↗\n← Hilbert Hollow   Amplitude Grove →" },
      { kind: "sign", x: 26, y: 9, text: "ROUTE 2 → AMPLITUDE GROVE.\nOpens for researchers with the Link and Phase badges." },
      { kind: "sign", x: 12, y: 13, text: "THE TWIN LIGHTHOUSES. Switch one on and the other matches it. Nobody chooses which colour. Try it!" },
      { kind: "boat", x: 21, y: 16, w: 2, h: 1 },
      { kind: "crystal", x: 27, y: 12 },
      { kind: "bench", x: 15, y: 8, w: 2, h: 1 },
      { kind: "rock", x: 13, y: 18 },
    ];
    m.lamps = [{ id: "bay", a: { x: 12, y: 15, w: 2, h: 1 }, b: { x: 26, y: 13, w: 2, h: 1 }, kind: "lighthouse" }];
    m.npcs = [
      { id: "rival", sprite: "rival", x: 16, y: 9, dir: "left", name: "{R}", lines: "rival" },
      { id: "bell", sprite: "bell", x: 11, y: 8, dir: "down", wander: 1, name: "Dr. John Bell", lines: ["Einstein hoped each coin secretly ‘knew’ its answer all along — hidden instructions.", "I found a test that can tell the difference. Real experiments side with quantum mechanics.", "Entangled results are more strongly linked than any hidden-instruction story allows. Spooky? Maybe. Useful? Very."] },
      { id: "sailor", sprite: "sailor", x: 20, y: 16, dir: "down", name: "Sailor Ren", lines: ["Ahoy! From this dock, I can see both lighthouses.", "When one glows blue, the other glows blue. Orange, orange. Every time!", "But I can’t use them to send a message. Nobody picks the colour. Nature does."] },
      { id: "listener2", sprite: "listener", x: 8, y: 12, dir: "right", wander: 1, name: "Team Eve Listener", lines: ["I measured a qubit to see what it said. Now it says something different?!", "Eve never told us that looking changes things…"] },
      { id: "researcher", sprite: "aide", x: 24, y: 8, dir: "left", wander: 1, name: "Researcher Ana", lines: ["Entangled pairs can’t send messages faster than light.", "Each side alone looks like a fair coin. The link only shows up when you compare notes afterwards."] },
    ];
    m.quanta = [
      { id: "q4", x: 9, y: 14 },
      { id: "q5", x: 23, y: 13 },
      { id: "q6", x: 13, y: 4 },
    ];
    m.fireflies = { count: 7, zones: [[9, 12, 3, 4], [12, 3, 6, 4], [23, 12, 4, 2]] };
    m.ripples = [];
    m.exits = [
      { side: "west", y: [10, 11], to: 0, at: { x: 28, y: 10 } },
      { side: "east", y: [10, 11], to: 2, at: { x: 1, y: 10 }, need: 3 },
    ];
    return m;
  }

  /* =================== Amplitude Grove =================== */
  function grove() {
    const m = town(2, "Amplitude Grove", "Where possibilities meet");
    m.tint = "rgba(84,52,160,0.16)";
    borderTrees(m, [{ x: 0, y: 10, w: 2, h: 2 }, { x: 28, y: 10, w: 2, h: 2 }]);
    rect(m, 0, 10, 30, 2, "p");
    rect(m, 6, 8, 1, 2, "p");
    rect(m, 23, 8, 1, 2, "p");
    rect(m, 6, 12, 1, 6, "p");
    rect(m, 12, 12, 6, 6, "q");
    rect(m, 20, 14, 6, 5, "w");
    rect(m, 9, 13, 2, 5, "G");
    rect(m, 26, 12, 2, 2, "G");
    scatterFlowers(m, [[11, 4, 2, 1], [16, 6, 2, 1], [3, 19, 3, 1]]);
    trees(m, [[11, 5], [15, 2], [17, 6], [26, 14], [26, 17]], 1);
    m.buildings = [
      { id: "grover", type: "lab", name: "Grover’s Observatory", x: 3, y: 3, w: 7, h: 5, accent: "#c8a03a", emblem: "chest", room: "grover" },
      { id: "eve", type: "tower", name: "The Secret Tower", x: 20, y: 2, w: 6, h: 6, room: "eve" },
      { id: "retreat", type: "house", name: "Dirac’s Retreat", x: 4, y: 14, w: 5, h: 4, accent: "#5a6ab8", room: "retreat" },
    ];
    m.props = [
      { kind: "sign", x: 2, y: 9, text: "AMPLITUDE GROVE. Grover’s Observatory ↖  The Secret Tower ↗  Crystal Garden ↘" },
      { kind: "sign", x: 26, y: 9, text: "ROUTE 3 → COHERENCE PEAKS.\nSnowed in until Team Eve’s relay goes quiet." },
      { kind: "sign", x: 18, y: 13, text: "THE CRYSTAL GARDEN. Quiet, please: amplitudes adding up." },
      { kind: "crystal", x: 12, y: 12 },
      { kind: "crystal", x: 17, y: 12 },
      { kind: "crystal", x: 12, y: 17 },
      { kind: "crystal", x: 17, y: 17 },
      { kind: "crystal", x: 2, y: 13 },
      { kind: "rock", x: 19, y: 19 },
    ];
    m.lamps = [{ id: "grove", a: { x: 11, y: 9 }, b: { x: 19, y: 9 }, kind: "lamp" }];
    m.npcs = [
      { id: "rival", sprite: "rival", x: 14, y: 9, dir: "down", name: "{R}", lines: "rival" },
      { id: "guard", sprite: "listener", x: 23, y: 8, dir: "down", name: "Tower Guard", lines: "guard" },
      { id: "shor", sprite: "shor", x: 9, y: 9, dir: "down", wander: 1, name: "Prof. Peter Shor", lines: ["Grover searches. My algorithm factors huge numbers, the maths that guards many internet locks.", "It would need a large, error-corrected quantum computer. Nobody has built one big enough yet.", "That’s partly why people invented quantum-safe keys, like the BB84 trick Eve fears."] },
      { id: "sage", sprite: "sage", x: 15, y: 15, dir: "down", name: "Sage Deco", lines: ["Superpositions are delicate. Bump them with heat, light, a stray vibration… and the blend leaks away.", "We call that decoherence. It’s the biggest enemy of real quantum computers.", "So we keep them very, very cold, and finish the calculation quickly."] },
      { id: "frost", sprite: "frost", x: 8, y: 13, dir: "right", wander: 1, name: "Chilly Pip", lines: ["Brrr! Real superconducting qubits live in a fridge colder than outer space.", "About 0.01 degrees above absolute zero! Schrödinger has a model of one in his lab."] },
      { id: "scientist", sprite: "aide", x: 24, y: 12, dir: "left", name: "Field Scientist", lines: ["Grover’s four chests are a toy demonstration.", "For a million items, a quantum search needs about a thousand oracle checks, not up to a million.", "Faster for searching, yes. Faster at everything? No. Quantum computers are special tools."] },
    ];
    m.quanta = [
      { id: "q7", x: 27, y: 10 },
      { id: "q8", x: 9, y: 16 },
      { id: "q9", x: 15, y: 13 },
    ];
    m.fireflies = { count: 14, zones: [[12, 12, 6, 6], [8, 12, 3, 6], [20, 12, 6, 2], [10, 2, 8, 6]] };
    m.ripples = [{ x: 21, y: 15 }, { x: 25, y: 15 }];
    m.exits = [
      { side: "west", y: [10, 11], to: 1, at: { x: 28, y: 10 } },
      { side: "east", y: [10, 11], to: 3, at: { x: 1, y: 10 }, need: 5 },
    ];
    return m;
  }

  /* =================== Coherence Peaks (bonus chapter) =================== */
  function peaks() {
    const m = town(3, "Coherence Peaks", "Cold enough for qubits");
    m.snow = true;
    m.treeKind = 2;
    m.weather = "snow";
    m.tint = "rgba(150,190,255,0.10)";
    m.ground = blank(TOWN_W, TOWN_H, "n");
    borderTrees(m, [{ x: 0, y: 10, w: 2, h: 2 }]);
    for (const t of m.trees) t.kind = 2;
    rect(m, 0, 10, 24, 2, "p");
    rect(m, 6, 8, 1, 2, "p");
    rect(m, 22, 8, 1, 2, "p");
    rect(m, 6, 12, 1, 6, "p");
    /* The frozen lake: walkable, slippery-looking, perfectly safe. */
    rect(m, 13, 14, 9, 5, "k");
    scatterFlowers(m, []);
    trees(m, [[11, 4], [15, 3], [26, 15], [23, 18], [10, 15]], 2);
    m.buildings = [
      { id: "landauer", type: "lab", name: "Landauer’s Reverse Lab", x: 3, y: 3, w: 7, h: 5, accent: "#3a9aaa", emblem: "rev", room: "landauer" },
      { id: "bennett", type: "lab", name: "Bennett’s Dense Code Lab", x: 19, y: 3, w: 7, h: 5, accent: "#c8583a", emblem: "dense", room: "bennett" },
      { id: "lodge", type: "cafe", name: "Summit Lodge", x: 4, y: 14, w: 5, h: 4, accent: "#8a4a2a", room: "lodge" },
    ];
    m.props = [
      { kind: "sign", x: 2, y: 9, text: "COHERENCE PEAKS. Landauer’s Reverse Lab ↖  Bennett’s Dense Code Lab ↗  Summit Lodge ↙\n← Amplitude Grove" },
      { kind: "sign", x: 12, y: 13, text: "MIRROR LAKE. Frozen solid. Skating encouraged; tunnelling through the ice is strictly for electrons." },
      { kind: "snowman", x: 24, y: 13, text: "A snowman with a carrot nose and a sign: “I am in a superposition of melted and not melted.” (He is not. He is just cold.)" },
      { kind: "snowman", x: 10, y: 19, variant: 1, text: "A tiny snow-cat. Someone has carefully given it Newton’s scowl." },
      { kind: "crystal", x: 26, y: 9 },
      { kind: "bench", x: 15, y: 8, w: 2, h: 1 },
      { kind: "rock", x: 9, y: 18 },
    ];
    m.lamps = [{ id: "peaks", a: { x: 9, y: 12 }, b: { x: 23, y: 12 }, kind: "lamp" }];
    m.npcs = [
      { id: "rival", sprite: "rival", x: 14, y: 9, dir: "down", name: "{R}", lines: "rival" },
      { id: "wiesner", sprite: "wiesner", x: 11, y: 8, dir: "down", wander: 1, name: "Stephen Wiesner", lines: ["Long ago I dreamed up quantum money: banknotes holding qubits that nobody could copy.", "Forgers would have to measure them, and measuring the wrong way scrambles them.", "My friends Bennett and Brassard turned that idea into BB84, the trick you used on Eve!"] },
      { id: "alice", sprite: "alice", x: 3, y: 12, dir: "right", name: "Alice", lines: ["Hi! I’m Alice. Every quantum story has an Alice and a Bob. We send each other messages.", "Bob and I share entangled pairs. Bennett taught us to pack two bits into one qubit!", "Bob’s across town. Tell him I said 11. …He’ll know what I mean."] },
      { id: "bob", sprite: "bob", x: 25, y: 12, dir: "left", name: "Bob", lines: ["I’m Bob! Alice’s qubit arrives, I do Link then H… and read two whole bits.", "Without our shared pair, one qubit could only carry one bit. Entanglement is the secret ingredient.", "Wait, she said 11? That’s our code for ‘bring cocoa’."] },
      { id: "skater", sprite: "skater", x: 17, y: 16, dir: "down", wander: 2, name: "Skater Lumi", lines: ["Wheee! Mirror Lake is my favourite place.", "A ball can’t roll over a hill without enough energy. But a quantum particle sometimes just appears on the other side!", "It’s called tunnelling. The Sun’s fusion and some computer chips rely on it."] },
      { id: "ranger", sprite: "ranger", x: 24, y: 9, dir: "left", wander: 1, name: "Ranger Kai", lines: ["Snow knocks things over up here. Qubits get knocked over too: we call it noise.", "With normal bits you’d copy each one three times and take a vote. Qubits can’t be copied!", "So quantum error correction spreads one qubit across many entangled ones, and checks for errors without looking at the data."] },
    ];
    m.quanta = [
      { id: "q10", x: 17, y: 18 },
      { id: "q11", x: 27, y: 19 },
      { id: "q12", x: 13, y: 5 },
    ];
    m.fireflies = { count: 6, zones: [[13, 14, 8, 4], [10, 2, 8, 5]] };
    m.ripples = [];
    m.exits = [{ side: "west", y: [10, 11], to: 2, at: { x: 28, y: 10 } }];
    return m;
  }

  /* =================== Interiors =================== */
  function room(id, name, floor, w, h, setup) {
    const r = {
      id,
      kind: "room",
      name,
      w,
      h,
      floor,
      wall: floor === "dark" ? "#2a1f3a" : floor === "wood" ? "#e8d6b0" : "#dfe8ee",
      ground: blank(w, h, "i"),
      trees: [],
      buildings: [],
      props: [],
      npcs: [],
      lamps: [],
      quanta: [],
      fireflies: null,
      ripples: [],
      exits: [],
      door: { x: Math.floor(w / 2), y: h - 1 },
    };
    setup(r);
    return r;
  }
  const rooms = {
    home: room("home", "Your Cottage", "wood", 11, 8, (r) => {
      r.props = [
        { kind: "window", x: 1, y: 0, w: 2, h: 1, decor: true },
        { kind: "window", x: 7, y: 0, w: 2, h: 1, decor: true },
        { kind: "bed", x: 1, y: 2, w: 1, h: 2, text: "Your bed. Still warm. Newton would approve." },
        { kind: "tv", x: 3, y: 2, text: "A quiz show is on: “What do you call a qubit that’s been measured? …A bit nervous!”" },
        { kind: "bookshelf", x: 8, y: 2, w: 2, h: 1, text: "“Quantum Computing for Curious Cats.” Chapter one: every measurement gives a 0 or a 1." },
        { kind: "table", x: 5, y: 4, w: 2, h: 1, text: "A note: “Prof. Schrödinger’s lab is just north. Don’t keep him waiting! — Mum”" },
        { kind: "rug", x: 4, y: 5, w: 3, h: 2, decor: true, under: true },
        { kind: "plant", x: 9, y: 5 },
      ];
      r.npcs = [{ id: "mum", sprite: "mum", x: 7, y: 4, dir: "left", name: "Mum", lines: "mum" }];
    }),
    professor: room("professor", "Schrödinger’s Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "chalkboard", x: 5, y: 0, w: 3, h: 1, decor: true, variant: 0 },
        { kind: "bookshelf", x: 1, y: 2, w: 2, h: 1, text: "Well-thumbed notebooks. One cover reads: “Cats: classical. Qubits: not.”" },
        { kind: "bookshelf", x: 3, y: 2, w: 2, h: 1, text: "A shelf of famous papers. Someone has doodled a cat in every margin." },
        { kind: "computer", x: 9, y: 2, w: 2, h: 1, playground: true, text: "THE QUANTUM PLAYGROUND terminal. Build any circuit you like." },
        { kind: "rack", x: 11, y: 2, text: "A rack of classical computers that simulate the qubits. Blinking lights mean it’s working hard." },
        { kind: "box", x: 5, y: 4, w: 2, h: 1, text: "THE BOX. A label reads: “Thought experiment only. No real cats were ever put in a box.”" },
        { kind: "fridge", x: 1, y: 5, w: 2, h: 1, text: "A model dilution refrigerator: the golden ‘chandelier’ that keeps real superconducting qubits colder than space." },
        { kind: "beakers", x: 9, y: 5, w: 2, h: 1, text: "Glowing liquids. Mostly tea." },
        { kind: "plant", x: 11, y: 6 },
        { kind: "plant", x: 1, y: 7 },
      ];
      r.npcs = [
        { id: "professor", sprite: "schrodinger", x: 6, y: 3, dir: "down", name: "Prof. Schrödinger", lines: "professor", mentor: true },
        { id: "aide", sprite: "aide", x: 8, y: 6, dir: "left", wander: 1, name: "Lab Aide Mira", lines: ["That computer runs the Quantum Playground: a free sandbox of gates.", "Nothing to win there. Just try things and watch the qubit arrow move!"] },
      ];
    }),
    planck: room("planck", "Planck’s Bit Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "stairs", x: 5, y: 0, w: 3, h: 1, decor: true },
        { kind: "scope", x: 1, y: 2, text: "An oscilloscope showing tidy, separate steps. No in-betweens!" },
        { kind: "beakers", x: 2, y: 2, w: 2, h: 1, text: "Sample tubes labelled ‘0’ and ‘1’. Nothing labelled ‘0.5’." },
        { kind: "laser", x: 9, y: 2, w: 3, h: 1, text: "A lamp that emits light in tiny packets: quanta." },
        { kind: "desk", x: 1, y: 5, w: 2, h: 1, text: "Planck’s notes: “E = h·f. Energy comes in chunks.”" },
        { kind: "plant", x: 11, y: 6 },
        { kind: "poster", x: 2, y: 0, decor: true, variant: 0 },
      ];
      r.npcs = [{ id: "planck", sprite: "planck", x: 6, y: 3, dir: "down", name: "Max Planck", lines: "mentor", lab: 0, mentor: true }];
    }),
    heisenberg: room("heisenberg", "Heisenberg’s Wave Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "chalkboard", x: 5, y: 0, w: 3, h: 1, decor: true, variant: 2 },
        { kind: "slits", x: 1, y: 2, w: 3, h: 1, text: "A double-slit experiment. Particles land one by one… yet build up stripes, like a wave." },
        { kind: "laser", x: 9, y: 2, w: 3, h: 1, text: "The laser for the double-slit. Turn it way down and you can count single photons." },
        { kind: "scope", x: 1, y: 6, text: "A wave trace, wobbling between two values." },
        { kind: "poster", x: 10, y: 0, decor: true, variant: 1 },
        { kind: "plant", x: 11, y: 6 },
      ];
      r.npcs = [{ id: "heisenberg", sprite: "heisenberg", x: 6, y: 3, dir: "down", name: "Werner Heisenberg", lines: "mentor", lab: 1, mentor: true }];
    }),
    einstein: room("einstein", "Einstein’s Link Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "clock", x: 6, y: 0, decor: true },
        { kind: "chalkboard", x: 1, y: 0, w: 3, h: 1, decor: true, variant: 1 },
        { kind: "detector", x: 2, y: 3, variant: 0, text: "Detector A. It just read blue: 0." },
        { kind: "detector", x: 10, y: 3, variant: 0, text: "Detector B, across the room. It also read blue: 0. Every time A says 0, so does B." },
        { kind: "laser", x: 5, y: 5, w: 3, h: 1, text: "A source of entangled photon pairs. One goes left, one goes right." },
        { kind: "bookshelf", x: 9, y: 2, w: 2, h: 1, text: "A dog-eared copy of the famous EPR paper from 1935." },
        { kind: "plant", x: 1, y: 6 },
      ];
      r.npcs = [{ id: "einstein", sprite: "einstein", x: 6, y: 3, dir: "down", name: "Albert Einstein", lines: "mentor", lab: 2, mentor: true }];
    }),
    feynman: room("feynman", "Feynman’s Phase Institute", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "chalkboard", x: 1, y: 0, w: 3, h: 1, decor: true, variant: 2 },
        { kind: "chalkboard", x: 9, y: 0, w: 3, h: 1, decor: true, variant: 4 },
        { kind: "bongos", x: 2, y: 4, text: "Feynman’s bongos. Two beats together can boom… or cancel to a hush." },
        { kind: "scope", x: 10, y: 3, text: "Two waves on screen. When they line up, they add. Offset by half, they cancel." },
        { kind: "desk", x: 9, y: 5, w: 2, h: 1, text: "A doodle: “Nature isn’t classical, dammit.” And a sketch of a cat." },
        { kind: "slits", x: 1, y: 6, w: 3, h: 1, text: "An interference screen: bright where waves agree, dark where they cancel." },
      ];
      r.npcs = [{ id: "feynman", sprite: "feynman", x: 6, y: 3, dir: "down", name: "Richard Feynman", lines: "mentor", lab: 3, mentor: true }];
    }),
    grover: room("grover", "Grover’s Observatory", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "telescope", x: 10, y: 2, w: 2, h: 1, text: "A telescope pointed at the stars. Searching the sky one star at a time would take forever." },
        { kind: "bookshelf", x: 1, y: 2, w: 2, h: 1, text: "A star catalogue with a million entries. Grover’s favourite unsorted list." },
        { kind: "chest", x: 3, y: 5, variant: 0, text: "Chest 00. Locked." },
        { kind: "chest", x: 5, y: 5, variant: 0, text: "Chest 01. Locked." },
        { kind: "chest", x: 7, y: 5, variant: 0, text: "Chest 10. Locked." },
        { kind: "chest", x: 9, y: 5, variant: 1, text: "Chest 11. Locked, and suspiciously shiny." },
        { kind: "poster", x: 5, y: 0, decor: true, variant: 0 },
      ];
      r.npcs = [{ id: "grover", sprite: "grover", x: 6, y: 3, dir: "down", name: "Lov Grover", lines: "mentor", lab: 4, mentor: true }];
    }),
    eve: room("eve", "The Secret Tower", "dark", 13, 9, (r) => {
      r.props = [
        { kind: "rack", x: 1, y: 2 },
        { kind: "rack", x: 11, y: 2 },
        { kind: "console", x: 3, y: 2, w: 3, h: 1, text: "Eve’s relay console. Every message in town passes through here." },
        { kind: "console", x: 7, y: 2, w: 3, h: 1, text: "Screens full of copied messages, many of them garbled." },
        { kind: "glass", x: 9, y: 5, w: 2, h: 1, text: "A glass wall. {R} is trapped behind it!" },
      ];
      r.npcs = [
        { id: "evil", sprite: "eve", x: 6, y: 4, dir: "down", name: "Eve", lines: "mentor", lab: 5, mentor: true },
        { id: "trapped", sprite: "rival", x: 10, y: 4, dir: "down", name: "{R}", lines: ["{P}! Eve’s copying every message in town!", "Remember what we learned: you can’t look at a qubit without disturbing it. Prove she’s listening!"] },
      ];
    }),
    cafe: room("cafe", "The Uncertain Teacup", "wood", 11, 8, (r) => {
      r.props = [
        { kind: "counter", x: 1, y: 3, w: 3, h: 1, text: "Today’s special: Superposition Latte. You won’t know if it’s hot or iced until you sip it. (It’s a classical latte.)" },
        { kind: "window", x: 6, y: 0, w: 2, h: 1, decor: true },
        { kind: "table", x: 6, y: 4, w: 2, h: 1, text: "A table with two identical cups. Correlated, not entangled." },
        { kind: "stool", x: 5, y: 4 },
        { kind: "stool", x: 8, y: 4 },
        { kind: "plant", x: 9, y: 2 },
      ];
      r.npcs = [
        { id: "barista", sprite: "barista", x: 2, y: 2, dir: "down", name: "Barista Jo", lines: ["Welcome to the Uncertain Teacup! Our menu is in superposition until you order.", "Joking. Quantum effects don’t really show up in coffee cups. Too big, too warm, too much jostling."] },
        { id: "socks", sprite: "socks", x: 8, y: 6, dir: "up", name: "Mr. Bertlmann", lines: ["I always wear mismatched socks. See one pink sock, and you know the other isn’t pink.", "That’s just classical correlation: the socks were decided when I got dressed.", "John Bell used my socks to explain why entangled qubits are different. They aren’t decided ahead of time!"] },
      ];
    }),
    retreat: room("retreat", "Dirac’s Retreat", "wood", 11, 8, (r) => {
      r.props = [
        { kind: "bookshelf", x: 1, y: 2, w: 2, h: 1, text: "The Principles of Quantum Mechanics. The spine is very, very worn." },
        { kind: "chalkboard", x: 4, y: 0, w: 3, h: 1, decor: true, variant: 0 },
        { kind: "desk", x: 7, y: 3, w: 2, h: 1, text: "A neat page of kets: |0⟩, |1⟩, |+⟩, |−⟩." },
        { kind: "bed", x: 9, y: 2 },
        { kind: "plant", x: 1, y: 6 },
      ];
      r.npcs = [{ id: "dirac", sprite: "dirac", x: 5, y: 4, dir: "down", name: "Paul Dirac", lines: ["Hello. I invented a short way to write quantum states. The bracket |0⟩ is called a ‘ket’.", "|0⟩ and |1⟩ are the two states that read 0 and 1. |+⟩ and |−⟩ are the two 50/50 blends.", "|+⟩ and |−⟩ look the same when measured. They differ only in phase. Feynman will show you why that matters."] }];
    }),
    landauer: room("landauer", "Landauer’s Reverse Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "chalkboard", x: 5, y: 0, w: 3, h: 1, decor: true, variant: 3 },
        { kind: "rack", x: 1, y: 2, text: "An old IBM mainframe. Landauer wondered how much energy a computer really needs." },
        { kind: "rack", x: 2, y: 2, text: "Blinking lights. Every erased bit warms the room, just a tiny bit." },
        { kind: "scope", x: 10, y: 2, text: "A trace that runs forwards… then backwards, landing exactly where it began." },
        { kind: "desk", x: 9, y: 5, w: 2, h: 1, text: "Landauer’s note: “Information is physical.” Underlined three times." },
        { kind: "fridge", x: 1, y: 5, w: 2, h: 1, text: "Another dilution fridge. Up here on the peaks, it hardly needs to try." },
        { kind: "plant", x: 11, y: 6 },
      ];
      r.npcs = [{ id: "landauer", sprite: "landauer", x: 6, y: 3, dir: "down", name: "Rolf Landauer", lines: "mentor", lab: 6, mentor: true }];
    }),
    bennett: room("bennett", "Bennett’s Dense Code Lab", "lab", 13, 9, (r) => {
      r.props = [
        { kind: "chalkboard", x: 1, y: 0, w: 3, h: 1, decor: true, variant: 1 },
        { kind: "poster", x: 9, y: 0, decor: true, variant: 1 },
        { kind: "detector", x: 2, y: 3, variant: 0, text: "Alice’s station. One qubit in, one qubit out." },
        { kind: "detector", x: 10, y: 3, variant: 0, text: "Bob’s station. Two bits of message pop out of one qubit." },
        { kind: "laser", x: 5, y: 5, w: 3, h: 1, text: "An entangled-pair source. The pair has to be shared before any message is sent." },
        { kind: "bookshelf", x: 9, y: 6, w: 2, h: 1, text: "Papers on BB84, teleportation and superdense coding. Bennett co-wrote all three." },
        { kind: "plant", x: 1, y: 6 },
      ];
      r.npcs = [{ id: "bennett", sprite: "bennett", x: 6, y: 3, dir: "down", name: "Charles Bennett", lines: "mentor", lab: 7, mentor: true }];
    }),
    lodge: room("lodge", "Summit Lodge", "wood", 11, 8, (r) => {
      r.props = [
        { kind: "window", x: 1, y: 0, w: 2, h: 1, decor: true },
        { kind: "window", x: 7, y: 0, w: 2, h: 1, decor: true },
        { kind: "counter", x: 1, y: 3, w: 3, h: 1, text: "Hot cocoa, 1 quanta. (Payment in actual quanta not accepted.)" },
        { kind: "table", x: 6, y: 4, w: 2, h: 1, text: "A board game called ‘Bra-Ket’. The instructions are mostly brackets." },
        { kind: "stool", x: 5, y: 4 },
        { kind: "stool", x: 8, y: 4 },
        { kind: "rug", x: 4, y: 5, w: 3, h: 2, decor: true, under: true },
        { kind: "plant", x: 9, y: 2 },
      ];
      r.npcs = [
        { id: "innkeeper", sprite: "innkeeper", x: 2, y: 2, dir: "down", name: "Innkeeper Hilde", lines: ["Welcome to the Summit Lodge! Warm up by the fire.", "The scientists up here say cold is a qubit’s best friend. Less jiggling, fewer errors.", "Me? I prefer cocoa."] },
        { id: "zeno", sprite: "zeno", x: 8, y: 6, dir: "up", name: "Hiker Zeno", lines: ["A watched pot never boils, they say. For qubits, it’s almost true!", "Measure a slowly changing quantum system often enough and you can freeze its change. It’s called the quantum Zeno effect.", "I’ve been watching this cocoa for an hour. Still hot. Coincidence? Yes, probably."] },
      ];
    }),
  };

  /* Facts collected from glowing quanta. */
  const facts = {
    q1: ["Qubit", "A qubit is the quantum version of a bit. When you measure it you always get 0 or 1."],
    q2: ["Shots", "One ‘shot’ = prepare a fresh qubit, run the circuit, measure once. Many shots reveal the probabilities."],
    q3: ["Bloch sphere", "A single qubit can be drawn as an arrow. Up = |0⟩, down = |1⟩, around the middle = 50/50 blends."],
    q4: ["Entanglement", "Entangled qubits share one joint state. Each looks random alone, but their results are linked."],
    q5: ["No signalling", "Entanglement can’t send messages faster than light: nobody controls which random result appears."],
    q6: ["Phase", "Phase is an invisible ‘sign’ on an amplitude. It doesn’t change one measurement, but it changes how waves combine."],
    q7: ["Decoherence", "Noise from the environment slowly destroys superpositions. Real quantum computers fight it constantly."],
    q8: ["Grover speed-up", "Searching N unsorted items takes about √N quantum steps instead of up to N classical checks."],
    q9: ["No-cloning", "Nobody can build a machine that perfectly copies an unknown quantum state. That’s what makes BB84 secure."],
    q10: ["Reversibility", "Every quantum gate can be undone. Run the gates backwards, last one first, and you get the starting state back."],
    q11: ["Superdense coding", "With an entangled pair shared in advance, sending one qubit can deliver two classical bits."],
    q12: ["Teleportation", "Quantum teleportation moves a qubit’s state using a shared entangled pair plus two ordinary bits. The original is destroyed, so nothing is cloned, and nothing goes faster than light."],
  };

  global.World = { towns: [hilbert(), bay(), grove(), peaks()], rooms, facts };
})(typeof window !== "undefined" ? window : globalThis);
