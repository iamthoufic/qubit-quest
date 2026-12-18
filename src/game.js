/* Qubit Quest — the overworld engine, story and interface. No dependencies. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const Art = window.Art,
    World = window.World,
    Labs = window.Labs;
  const T = 16,
    SAVE_KEY = "qubit-quest.v2";
  const canvas = $("world"),
    ctx = canvas.getContext("2d");
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const BADGES = ["Bit", "Wave", "Link", "Phase", "Seeker"];
  /* Bonus chapter badges, earned in Coherence Peaks after Team Eve is stopped. */
  const BONUS = { 6: "Reverse", 7: "Dense" };
  const LABS_TOTAL = 8;
  const LAB_HOME = [
    { map: 0, building: "planck", mentor: "planck" },
    { map: 0, building: "heisenberg", mentor: "heisenberg" },
    { map: 1, building: "einstein", mentor: "einstein" },
    { map: 1, building: "feynman", mentor: "feynman" },
    { map: 2, building: "grover", mentor: "grover" },
    { map: 2, building: "eve", mentor: "evil" },
    { map: 3, building: "landauer", mentor: "landauer" },
    { map: 3, building: "bennett", mentor: "bennett" },
  ];
  const UNLOCK_GATE = { 0: "X", 1: "H", 2: "CNOT", 3: "Z", 4: "MARK" };

  /* ================= State & saving ================= */
  function defaults() {
    return {
      v: 2,
      player: "Alex",
      rival: "Nova",
      intro: false,
      completed: Array(LABS_TOTAL).fill(false),
      answers: Array(LABS_TOTAL).fill(null),
      scene: { kind: "room", id: "home", town: 0 },
      x: 5,
      y: 4,
      dir: "down",
      quanta: [],
      fireflies: 0,
      lampTries: 0,
      lampMatch: 0,
      shots: 0,
      guardMoved: false,
      ended: false,
      sound: true,
      music: true,
      textSpeed: 1,
      largeText: false,
      reducedMotion: false,
      seenHowTo: false,
      soundtrack: 0,
      musicVol: 1,
      sfxVol: 1,
    };
  }
  let state = defaults();
  function validSave(s) {
    return !!s && typeof s === "object" && s.v === 2 && Array.isArray(s.completed) && (s.completed.length === 6 || s.completed.length === LABS_TOTAL) && validScene(s.scene, s.x, s.y);
  }
  /* Saves from before the Coherence Peaks chapter have six labs: pad them out. */
  function migrate(s) {
    const d = defaults();
    const out = { ...d, ...s };
    /* Saves can come from a file, so repair anything of the wrong type instead of crashing on it. */
    for (const k in d) if (typeof out[k] !== typeof d[k] || Array.isArray(out[k]) !== Array.isArray(d[k])) out[k] = d[k];
    const name = (v, dflt) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 12) : dflt);
    out.player = name(out.player, d.player);
    out.rival = name(out.rival, d.rival);
    out.completed = [...s.completed, ...Array(LABS_TOTAL).fill(false)].slice(0, LABS_TOTAL).map(Boolean);
    out.answers = [...(Array.isArray(s.answers) ? s.answers : []), ...Array(LABS_TOTAL).fill(null)].slice(0, LABS_TOTAL).map((a) => (typeof a === "boolean" ? a : null));
    out.quanta = out.quanta.filter((q) => typeof q === "string");
    return out;
  }
  /* A save must point at a real place, or the game would load into nothing. */
  function validScene(sc, x, y) {
    if (!sc || typeof sc !== "object" || !Number.isInteger(x) || !Number.isInteger(y)) return false;
    const map = sc.kind === "town" ? World.towns[sc.id] : sc.kind === "room" && Object.hasOwn(World.rooms, sc.id) ? World.rooms[sc.id] : null;
    return !!map && (sc.kind === "town" || World.towns[sc.town || 0] !== undefined) && x >= 0 && y >= 0 && x < map.w && y < map.h;
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return validSave(s) ? migrate(s) : null;
    } catch {
      return null;
    }
  }
  function save(silent) {
    if (!started) return;
    const pos = player;
    state.scene = { kind: scene.kind, id: scene.map.id, town: scene.town };
    state.x = pos.x;
    state.y = pos.y;
    state.dir = player.dir;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      if (!silent) toast("Game saved.");
    } catch {
      if (!silent) toast("Couldn’t save: storage is blocked. Use Options → Export save.");
    }
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fill = (s) => String(s).replace(/\{P\}/g, state.player).replace(/\{R\}/g, state.rival);
  const badgeCount = () => state.completed.slice(0, 5).filter(Boolean).length;
  const unlockedGates = () => ["X", "H", "CNOT", "Z", "MARK"].filter((g, i) => state.completed[i]).flatMap((g) => (g === "MARK" ? ["MARK", "MIRROR"] : [g]));

  /* ================= Audio =================
   * Music and effects are synthesised by src/audio.js. The original MP3 soundtrack
   * is still available from Options; it loads only if someone picks it. */
  const GA = window.GameAudio;
  const MUSIC_VOL = [0.45, 0.8, 1.1],
    SFX_VOL = [0.45, 0.9, 1.2];
  const ORIGINAL = { town: "town", home: "town", bay: "town", grove: "town", peaks: "town", lab: "lab", tower: "lab" };
  const originals = {};
  function initAudio() {
    GA.setVolume("music", MUSIC_VOL[state.musicVol]);
    GA.setVolume("sfx", SFX_VOL[state.sfxVol]);
  }
  function originalTrack(k) {
    if (!originals[k]) {
      const src = ((window.GameAssets && window.GameAssets.audio) || {})[k];
      if (!src) return null;
      const a = new Audio();
      a.preload = "auto";
      a.src = src;
      a.loop = true;
      a.volume = 0;
      originals[k] = a;
    }
    return originals[k];
  }
  /* Smooth volume ramps so the original tracks crossfade instead of cutting. */
  function fadeVol(a, to, ms, done) {
    clearInterval(a._fade);
    const from = a.volume,
      t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) {
        clearInterval(a._fade);
        if (done) done();
      }
    }, 30);
  }
  let musicTrack = null,
    playing = null;
  function startKey(key) {
    if (!key) return;
    if (key.startsWith("orig:")) {
      const a = originalTrack(key.slice(5));
      if (!a) return;
      a.play().catch(() => {});
      fadeVol(a, Math.min(1, 0.3 * MUSIC_VOL[state.musicVol]), 700);
    } else GA.play(key);
  }
  function stopKey(key) {
    if (!key) return;
    if (key.startsWith("orig:")) {
      const a = originals[key.slice(5)];
      if (a) fadeVol(a, 0, 450, () => a.pause());
    } else GA.stop();
  }
  let appPaused = false;
  function music(track) {
    if (track !== undefined) musicTrack = track;
    const want = state.music && started && !document.hidden && !appPaused ? musicTrack : null;
    const key = want && (state.soundtrack === 1 ? "orig:" + ORIGINAL[want] : want);
    if (key !== playing) {
      stopKey(playing);
      startKey(key);
      playing = key;
    } else if (key && key.startsWith("orig:") && originals[key.slice(5)] && originals[key.slice(5)].paused) startKey(key);
    updateSoundButton();
  }
  function sfx(kind) {
    if (state.sound) GA.sfx(kind);
  }
  function updateSoundButton() {
    const b = $("sound-btn");
    if (!b) return;
    const on = state.music || state.sound;
    b.innerHTML = pixelIcon(on ? ICONS.sound : ICONS.mute, "currentColor");
    b.classList.toggle("off", !on);
    b.setAttribute("aria-label", on ? "Mute sound" : "Turn sound on");
  }

  /* ================= Maps ================= */
  const towns = World.towns;
  const rooms = World.rooms;
  const prepared = new Map();
  function getMap(kind, id) {
    return kind === "town" ? towns[id] : rooms[id];
  }
  /* Static solid grid plus pre-rendered ground frames for animation. */
  function prepare(m) {
    if (prepared.has(m)) return prepared.get(m);
    const solid = Array.from({ length: m.h }, () => Array(m.w).fill(false));
    const occ = Array.from({ length: m.h }, () => Array(m.w).fill(null));
    const mark = (x, y, w, h, what) => {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++)
          if (solid[j] && i >= 0 && i < m.w) {
            solid[j][i] = true;
            if (what) occ[j][i] = what;
          }
    };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y][x] === "w") solid[y][x] = true;
    for (const t of m.trees) mark(t.x, t.y, 2, 2);
    for (const b of m.buildings) {
      mark(b.x, b.y, b.w, b.h, { building: b });
      b.door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.h - 1 };
      solid[b.door.y][b.door.x] = false;
    }
    for (const p of m.props) {
      p.w ||= 1;
      p.h ||= 1;
      if (!p.decor) mark(p.x, p.y, p.w, p.h, { prop: p });
    }
    for (const l of m.lamps)
      for (const side of ["a", "b"]) {
        const s = l[side];
        mark(s.x, s.y, s.w || 1, s.h || 1, { lamp: l, side });
      }
    if (m.kind === "room") {
      for (let x = 0; x < m.w; x++) (solid[0][x] = true), (solid[1][x] = true), (solid[m.h - 1][x] = x !== m.door.x);
    }
    const frames = [0, 1, 2, 3].map((f) => renderGround(m, f));
    const info = { solid, occ, frames };
    prepared.set(m, info);
    return info;
  }
  function gAt(m, x, y) {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return m.kind === "town" ? "p" : "#";
    return m.ground[y][x];
  }
  function hash(x, y, s = 0) {
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) >>> 0;
  }
  /* Dirt roads in the green towns; trodden snow tracks in the mountains. */
  const roadCache = new Map();
  function roadTile(m, mask, seed) {
    const key = (m.snow ? "s" : "g") + mask + ":" + seed;
    if (!roadCache.has(key)) roadCache.set(key, m.snow ? Art.pathTile(mask, seed, "#d9cdbd", "#b8a68c", "#efe6da", Art.C.snow) : Art.pathTile(mask, seed));
    return roadCache.get(key);
  }
  function renderGround(m, f) {
    const [c, g] = Art.make(m.w * T, m.h * T);
    const tileCache = {};
    const cached = (key, fn) => tileCache[key] || (tileCache[key] = fn());
    const grassy = (t) => t === "g" || t === "G" || t === "f" || t === "n";
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const t = m.ground[y][x];
        const mask = (test) => (test(gAt(m, x, y - 1)) ? 1 : 0) | (test(gAt(m, x + 1, y)) ? 2 : 0) | (test(gAt(m, x, y + 1)) ? 4 : 0) | (test(gAt(m, x - 1, y)) ? 8 : 0);
        let tile;
        if (t === "g") tile = cached("g" + (hash(x, y) % 6), () => Art.grassTile(hash(x, y) % 6, hash(x, y) % 6 === 2 ? 1 : 0));
        else if (t === "G") tile = cached("G" + (f % 2), () => Art.tallGrass(f % 2));
        else if (t === "f") tile = cached("f" + (hash(x, y) % 4) + (f % 2), () => Art.flowerTile((hash(x, y) % 4) + 1, f % 2));
        else if (t === "n") tile = cached("n" + (hash(x, y) % 9) + (f % 2), () => Art.snowTile(hash(x, y) % 9, f % 2));
        else if (t === "k") {
          const k = mask((n) => n !== "k");
          tile = cached("k" + k + f + (hash(x, y) % 4), () => Art.iceTile(k, f, hash(x, y) % 4));
        } else if (t === "p") {
          const k = mask(grassy);
          tile = cached("p" + k + (hash(x, y) % 3), () => roadTile(m, k, hash(x, y) % 3));
        } else if (t === "S") {
          const k = mask(grassy);
          tile = cached("S" + k, () => Art.pathTile(k, 7, Art.C.sand, "#d9c27e", "#fff4cf"));
        } else if (t === "w" || t === "d") {
          const k = mask((n) => n !== "w" && n !== "d" && n !== "#");
          tile = cached("w" + k + f, () => Art.waterTile(k, f));
        } else if (t === "q") tile = Art.circuitTile(x, y, f);
        else if (t === "s") tile = cached("s", () => Art.plazaTile());
        else if (t === "i") tile = cached("i" + x + "," + y, () => Art.floorTile(m.floor, x, y));
        if (tile) g.drawImage(tile, x * T, y * T);
        if (t === "d") g.drawImage(Art.prop("dock"), x * T, y * T);
      }
    if (m.kind === "room") {
      /* Back wall with skirting, then the exit mat. */
      const wall = m.wall,
        dark = Art.shade(wall, -0.25);
      g.fillStyle = wall;
      g.fillRect(0, 0, m.w * T, 2 * T);
      g.fillStyle = Art.shade(wall, 0.15);
      for (let x = 0; x < m.w * T; x += 16) g.fillRect(x, 4, 1, 22);
      g.fillStyle = dark;
      g.fillRect(0, 2 * T - 5, m.w * T, 5);
      g.fillStyle = Art.shade(wall, -0.45);
      g.fillRect(0, 0, m.w * T, 2);
      g.fillStyle = "#c84a4a";
      g.fillRect(m.door.x * T + 1, (m.h - 1) * T + 3, T - 2, T - 6);
      g.fillStyle = "#e86a6a";
      g.fillRect(m.door.x * T + 3, (m.h - 1) * T + 5, T - 6, 2);
      for (const p of m.props) {
        if (!p.decor) continue;
        const img = Art.prop(p.kind, p.variant || 0);
        if (p.under) g.drawImage(img, p.x * T, p.y * T);
        else g.drawImage(img, p.x * T + Math.floor(((p.w || 1) * T - img.width) / 2), 30 - img.height + 1);
      }
    }
    return c;
  }

  /* ================= Runtime world ================= */
  const scene = { kind: "town", map: towns[0], town: 0 };
  const player = { x: 5, y: 5, px: 0, py: 0, dir: "down", moving: null, frame: 0, step: 0 };
  const cat = { x: 4, y: 5, px: 0, py: 0, dir: "down", moving: null, frame: 0, show: false };
  let npcs = [],
    flies = [],
    lampState = {},
    route = [],
    routeAct = null,
    clickMark = null;
  let mode = "title",
    started = false,
    clock = 0,
    last = 0,
    view = { w: 320, h: 180, scale: 4 },
    cam = { x: 0, y: 0 },
    stillTime = 0,
    autosave = 0,
    hintFade = 0;

  function visibleNpc(n) {
    const c = state.completed;
    if (n.id === "rival") {
      if (scene.kind !== "town") return true;
      if (scene.map.id === 0) return !c[1] || c[5];
      if (scene.map.id === 1) return c[1] && !c[3];
      if (scene.map.id === 2) return c[3] && !c[4];
      if (scene.map.id === 3) return c[5];
    }
    if (n.id === "trapped") return !c[5];
    if (n.id === "listener1" || n.id === "listener2") return !c[5];
    return true;
  }
  function spawn() {
    const m = scene.map;
    npcs = m.npcs.filter(visibleNpc).map((n) => {
      const r = { ...n, home: { x: n.x, y: n.y }, px: n.x * T, py: n.y * T, moving: null, frame: 0, step: 0, wait: 1 + Math.random() * 3 };
      if (n.id === "guard" && state.guardMoved) (r.x = 24), (r.y = 9), (r.px = r.x * T), (r.py = r.y * T), (r.dir = "left");
      return r;
    });
    resetFx(m);
    flies = [];
    if (m.fireflies) {
      for (let i = 0; i < m.fireflies.count; i++) {
        const z = m.fireflies.zones[i % m.fireflies.zones.length];
        const ax = (z[0] + Math.random() * z[2]) * T,
          ay = (z[1] + Math.random() * z[3]) * T;
        flies.push({ ax, ay, x: ax, y: ay, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 0.6, v: null, until: 0, pop: 0 });
      }
    }
  }
  function info() {
    return prepare(scene.map);
  }
  function npcAt(x, y) {
    return npcs.find((n) => (n.x === x && n.y === y) || (n.moving && n.moving.tx === x && n.moving.ty === y));
  }
  function blocked(x, y, who) {
    const m = scene.map;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) {
      return !(m.kind === "town" && exitAt(x, y));
    }
    if (info().solid[y][x]) return true;
    const n = npcAt(x, y);
    if (n && n !== who) return true;
    if (who && who !== player && player.x === x && player.y === y) return true;
    return false;
  }
  function exitAt(x, y) {
    const m = scene.map;
    if (m.kind !== "town") return null;
    return m.exits.find((e) => e.y.includes(y) && ((e.side === "east" && x >= m.w) || (e.side === "west" && x < 0)));
  }

  /* ================= Scene changes ================= */
  let fading = false;
  async function fade(fn) {
    if (fading) return;
    fading = true;
    const f = $("fade");
    f.classList.add("on");
    await wait(state.reducedMotion ? 60 : 220);
    try {
      await fn();
    } finally {
      await wait(40);
      f.classList.remove("on");
      await wait(state.reducedMotion ? 30 : 180);
      fading = false;
    }
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function place(kind, id, x, y, dir) {
    scene.kind = kind;
    scene.map = getMap(kind, id);
    if (kind === "town") scene.town = id;
    player.x = x;
    player.y = y;
    player.dir = dir || player.dir;
    player.moving = null;
    player.px = x * T;
    player.py = y * T;
    const [dx, dy] = DIRS[player.dir];
    cat.x = x - dx;
    cat.y = y - dy;
    if (blocked(cat.x, cat.y, cat)) (cat.x = x), (cat.y = y);
    cat.px = cat.x * T;
    cat.py = cat.y * T;
    cat.dir = player.dir;
    cat.moving = null;
    cat.show = state.intro;
    route = [];
    routeAct = null;
    clickMark = null;
    spawn();
    music(trackFor());
    updateHUD();
    showLocation();
  }
  function trackFor() {
    if (scene.kind === "room") return ["home", "cafe", "retreat", "lodge"].includes(scene.map.id) ? "home" : scene.map.id === "eve" ? "tower" : "lab";
    return ["town", "bay", "grove", "peaks"][scene.town] || "town";
  }
  function enterBuilding(b) {
    sfx("door");
    fade(() => {
      const r = rooms[b.room];
      scene.returnAt = { town: scene.town, x: b.door.x, y: b.door.y + 1 };
      place("room", b.room, r.door.x, r.door.y - 1, "up");
      save(true);
    });
  }
  function leaveRoom() {
    sfx("door");
    const town = scene.town;
    const b = towns[town].buildings.find((x) => x.room === scene.map.id);
    fade(() => {
      prepare(towns[town]);
      place("town", town, b.door.x, b.door.y + 1, "down");
      save(true);
    });
  }
  function travel(exit) {
    fade(() => {
      place("town", exit.to, exit.at.x, exit.at.y, exit.side === "east" ? "right" : "left");
      save(true);
    });
  }
  let locTimer;
  function showLocation() {
    const el = $("loc-pop");
    $("loc-name").textContent = scene.map.name;
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(locTimer);
    locTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ================= Input ================= */
  const held = new Set();
  const keyDir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
  let running = false,
    padDir = null,
    lastInput = "keyboard";
  function heldDir() {
    if (padDir) return padDir;
    const order = [...held].reverse();
    for (const k of order) if (keyDir[k]) return keyDir[k];
    return null;
  }
  document.addEventListener("keydown", (e) => {
    lastInput = "keyboard";
    document.body.classList.remove("touching");
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
      if (e.key === "Enter" && mode === "names") $("names-go").click();
      return;
    }
    const k = e.key;
    if (k === "Shift") running = true;
    if (mode === "lab") {
      if (Labs.key(k.length === 1 ? k.toLowerCase() : k)) e.preventDefault();
      return;
    }
    if (mode === "title") {
      if (k === "Enter" || k === " ") (e.preventDefault(), titleStart());
      return;
    }
    if (mode === "dialogue") {
      if (dlg.choices) {
        if (k === "ArrowUp" || k === "w") moveChoice(-1);
        else if (k === "ArrowDown" || k === "s") moveChoice(1);
        else if (isA(k)) pickChoice(dlg.sel);
        else if (isB(k)) pickChoice(dlg.choices.length - 1);
      } else if (isA(k) || isB(k)) advance();
      e.preventDefault();
      return;
    }
    if (mode === "menu") {
      if (k === "ArrowUp" || k === "w") menuMove(-1);
      else if (k === "ArrowDown" || k === "s") menuMove(1);
      else if (isA(k)) menuPick();
      else if (isB(k) || k === "Escape" || k === "Tab") closeMenu();
      e.preventDefault();
      return;
    }
    if (mode === "panel") {
      if (k === "Escape" || k === "Backspace" || k === "x") closePanel();
      else if (panelKeys && panelKeys(k)) e.preventDefault();
      return;
    }
    if (mode !== "world") return;
    if (keyDir[k]) {
      held.add(k);
      route = [];
      routeAct = null;
      clickMark = null;
      e.preventDefault();
    } else if (isA(k)) {
      e.preventDefault();
      interact();
    } else if (k === "Escape" || k === "Tab") {
      e.preventDefault();
      openMenu();
    } else if (k === "q") openDex();
    else if (k === "g") openGates();
    else if (k === "h" || k === "?") openHowTo();
    else if (k === "m") openMap();
    else if (k === "p" && state.intro) openPlayground();
  });
  document.addEventListener("keyup", (e) => {
    held.delete(e.key);
    if (e.key.length === 1) {
      held.delete(e.key.toLowerCase());
      held.delete(e.key.toUpperCase());
    }
    if (e.key === "Shift") running = false;
  });
  window.addEventListener("blur", () => {
    held.clear();
    padDir = null;
    running = false;
  });
  const isA = (k) => k === "e" || k === "E" || k === " " || k === "Enter" || k === "z";
  const isB = (k) => k === "x" || k === "Backspace" || k === "Escape";

  /* Touch pad: hold to walk, slide between arrows, hold B to run. */
  function setupPad() {
    const pad = $("dpad");
    const dirFrom = (e) => {
      const r = pad.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * 0.12) return null;
      return Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up";
    };
    const set = (d) => {
      padDir = d;
      pad.dataset.dir = d || "";
    };
    pad.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      lastInput = "touch";
      if (mode === "dialogue" || mode === "menu") {
        const d = dirFrom(e);
        if (mode === "menu" && (d === "up" || d === "down")) menuMove(d === "up" ? -1 : 1);
        if (mode === "dialogue" && dlg.choices && (d === "up" || d === "down")) moveChoice(d === "up" ? -1 : 1);
        return;
      }
      route = [];
      set(dirFrom(e));
    });
    pad.addEventListener("pointermove", (e) => {
      if (padDir !== null || e.buttons) if (mode === "world") set(dirFrom(e));
    });
    const end = () => set(null);
    pad.addEventListener("pointerup", end);
    pad.addEventListener("pointercancel", end);
    $("btn-a").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      pressA();
    });
    const b = $("btn-b");
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      running = true;
      pressB();
    });
    b.addEventListener("pointerup", () => (running = false));
    b.addEventListener("pointercancel", () => (running = false));
    $("btn-start").addEventListener("click", () => (mode === "menu" ? closeMenu() : mode === "world" ? openMenu() : null));
  }
  function pressA() {
    if (mode === "world") interact();
    else if (mode === "dialogue") dlg.choices ? pickChoice(dlg.sel) : advance();
    else if (mode === "menu") menuPick();
    else if (mode === "title") titleStart();
  }
  function pressB() {
    if (mode === "dialogue") dlg.choices ? pickChoice(dlg.choices.length - 1) : advance();
    else if (mode === "menu") closeMenu();
    else if (mode === "panel") closePanel();
  }
  /* Click or tap the world to walk there. */
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") {
      lastInput = "touch";
      document.body.classList.add("touching");
    }
    if (mode === "dialogue") return advance();
    if (mode !== "world") return;
    const r = canvas.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width) * view.w + cam.x,
      wy = ((e.clientY - r.top) / r.height) * view.h + cam.y;
    const tx = Math.floor(wx / T),
      ty = Math.floor(wy / T);
    walkTo(tx, ty);
  });

  /* ================= Movement & pathfinding ================= */
  function findPath(tx, ty, adjacentOk) {
    const m = scene.map;
    const key = (x, y) => y * 1000 + x;
    const start = [player.x, player.y];
    const goalTest = adjacentOk ? (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1 : (x, y) => x === tx && y === ty;
    const prev = new Map([[key(...start), null]]);
    const q = [start];
    while (q.length) {
      const [x, y] = q.shift();
      if (goalTest(x, y)) {
        const out = [];
        let k = key(x, y);
        while (k !== key(...start)) {
          out.unshift([k % 1000, Math.floor(k / 1000)]);
          k = prev.get(k);
        }
        return out;
      }
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        const isDoor = m.kind === "room" && nx === m.door.x && ny === m.door.y;
        if (blocked(nx, ny, player) && !(nx === tx && ny === ty && isDoor)) continue;
        prev.set(k, key(x, y));
        if (prev.size > 4000) return null;
        q.push([nx, ny]);
      }
    }
    return null;
  }
  function walkTo(tx, ty) {
    const m = scene.map;
    const occ = tx >= 0 && ty >= 0 && tx < m.w && ty < m.h ? info().occ[ty][tx] : null;
    const npc = npcAt(tx, ty);
    let path,
      act = null;
    if (occ && occ.building) {
      const d = occ.building.door;
      path = findPath(d.x, d.y, false);
    } else if (npc || occ || (tx === cat.x && ty === cat.y && cat.show)) {
      path = findPath(tx, ty, true);
      act = { x: tx, y: ty };
    } else if (!blocked(tx, ty, player) || (m.kind === "room" && tx === m.door.x && ty === m.door.y)) path = findPath(tx, ty, false);
    if (path && (path.length || act)) {
      route = path;
      routeAct = act;
      clickMark = { x: tx, y: ty, t: 0.6 };
      if (!path.length && act) faceAndAct(act);
    } else sfx("bump");
  }
  function faceAndAct(a) {
    const dx = a.x - player.x,
      dy = a.y - player.y;
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    interact();
  }
  let turnDelay = 0;
  function tryStep(dir, auto) {
    const [dx, dy] = DIRS[dir];
    if (player.dir !== dir && !auto) {
      player.dir = dir;
      turnDelay = 0.07;
      return;
    }
    player.dir = dir;
    const nx = player.x + dx,
      ny = player.y + dy;
    const m = scene.map;
    if (m.kind === "town") {
      const ex = exitAt(nx, ny);
      if (ex) {
        if (ex.need !== undefined && !state.completed[ex.need]) {
          blockedExit(ex);
          return;
        }
        travel(ex);
        return;
      }
    }
    if (m.kind === "room" && nx === m.door.x && ny === m.door.y && dir === "down") {
      leaveRoom();
      return;
    }
    if (blocked(nx, ny, player)) {
      const occ = info().occ[ny] && info().occ[ny][nx];
      if (occ && occ.building && occ.building.door.x === nx && occ.building.door.y === ny) return;
      if (!route.length) bump();
      route = [];
      return;
    }
    if (m.kind === "town") {
      const b = m.buildings.find((b) => b.door.x === nx && b.door.y === ny);
      if (b) {
        if (dir !== "up") return;
        player.moving = { fx: player.x, fy: player.y, tx: nx, ty: ny, t: 0, dur: 0.12, door: b };
        return;
      }
    }
    const dur = running ? 0.085 : 0.15;
    player.moving = { fx: player.x, fy: player.y, tx: nx, ty: ny, t: 0, dur };
    if (cat.show) {
      cat.moving = { fx: cat.x, fy: cat.y, tx: player.x, ty: player.y, t: 0, dur };
      cat.dir = player.x > cat.x ? "right" : player.x < cat.x ? "left" : player.y > cat.y ? "down" : "up";
    }
  }
  let bumpCool = 0;
  function bump() {
    if (bumpCool > 0) return;
    bumpCool = 0.3;
    sfx("bump");
  }
  async function blockedExit(ex) {
    held.clear();
    padDir = null;
    route = [];
    const need = ex.need === 5 ? "once Team Eve’s relay is shut down. The snow up there is Eve’s doing, apparently." : "once you earn the " + BADGES[ex.need] + " Badge.";
    await say([{ name: "Newton", sprite: "cat", text: "Newton sits down in the road and refuses to budge." }, { name: "", text: "The road ahead opens " + need }]);
  }
  function stepDone() {
    const m = scene.map;
    stillTime = 0;
    hintFade = Math.max(hintFade, 1);
    const q = m.quanta.find((q) => q.x === player.x && q.y === player.y && !state.quanta.includes(q.id));
    if (q) collect(q);
    if (player.moving && player.moving.door) {
      const b = player.moving.door;
      player.moving = null;
      enterBuilding(b);
      return true;
    }
    return false;
  }
  function updateMovers(dt) {
    if (player.moving) {
      const mv = player.moving;
      mv.t += dt;
      const k = Math.min(1, mv.t / mv.dur);
      player.px = (mv.fx + (mv.tx - mv.fx) * k) * T;
      player.py = (mv.fy + (mv.ty - mv.fy) * k) * T;
      if (cat.moving) {
        const c = cat.moving;
        c.t = mv.t;
        cat.px = (c.fx + (c.tx - c.fx) * k) * T;
        cat.py = (c.fy + (c.ty - c.fy) * k) * T;
      }
      if (k >= 1) {
        stepFx(player, mv.fx, mv.fy, player.dir);
        player.x = mv.tx;
        player.y = mv.ty;
        player.step ^= 1;
        if (cat.moving) {
          cat.x = cat.moving.tx;
          cat.y = cat.moving.ty;
          cat.moving = null;
          cat.frame ^= 1;
        }
        if (stepDone()) return;
        player.moving = null;
      }
    }
    if (!player.moving && mode === "world" && !fading) {
      if (turnDelay > 0) turnDelay -= dt;
      else if (route.length) {
        const [nx, ny] = route[0];
        const dir = nx > player.x ? "right" : nx < player.x ? "left" : ny > player.y ? "down" : "up";
        const isDoor = scene.map.kind === "room" && nx === scene.map.door.x && ny === scene.map.door.y;
        if (blocked(nx, ny, player) && !isDoor && !(scene.map.kind === "town" && scene.map.buildings.some((b) => b.door.x === nx && b.door.y === ny))) {
          route = [];
        } else {
          route.shift();
          tryStep(dir, true);
          if (!route.length && routeAct && !player.moving) {
            faceAndAct(routeAct);
            routeAct = null;
          }
        }
      } else if (routeAct) {
        faceAndAct(routeAct);
        routeAct = null;
      } else {
        const d = heldDir();
        if (d) tryStep(d);
      }
    }
    if (!player.moving) {
      player.px = player.x * T;
      player.py = player.y * T;
    }
    if (!cat.moving) {
      cat.px = cat.x * T;
      cat.py = cat.y * T;
    }
    /* Wandering townsfolk. */
    for (const n of npcs) {
      if (n.moving) {
        n.moving.t += dt;
        const k = Math.min(1, n.moving.t / 0.26);
        n.px = (n.moving.fx + (n.moving.tx - n.moving.fx) * k) * T;
        n.py = (n.moving.fy + (n.moving.ty - n.moving.fy) * k) * T;
        if (k >= 1) {
          stepFx(n, n.moving.fx, n.moving.fy, n.dir);
          n.x = n.moving.tx;
          n.y = n.moving.ty;
          n.moving = null;
          n.step ^= 1;
        }
        continue;
      }
      n.px = n.x * T;
      n.py = n.y * T;
      if (!n.wander || mode !== "world" || n.talking) continue;
      n.wait -= dt;
      if (n.wait > 0) continue;
      n.wait = 1.5 + Math.random() * 3;
      const dirs = Object.keys(DIRS);
      const dir = dirs[Math.floor(Math.random() * 4)];
      const [dx, dy] = DIRS[dir];
      const nx = n.x + dx,
        ny = n.y + dy;
      n.dir = dir;
      if (Math.abs(nx - n.home.x) > n.wander || Math.abs(ny - n.home.y) > n.wander) continue;
      if (blocked(nx, ny, n) || (cat.x === nx && cat.y === ny) || (player.moving && player.moving.tx === nx && player.moving.ty === ny)) continue;
      if (scene.map.kind === "town" && scene.map.buildings.some((b) => b.door.x === nx && b.door.y === ny)) continue;
      n.moving = { fx: n.x, fy: n.y, tx: nx, ty: ny, t: 0 };
    }
  }

  /* ================= Interaction ================= */
  function facing() {
    const [dx, dy] = DIRS[player.dir];
    return { x: player.x + dx, y: player.y + dy };
  }
  function target() {
    const f = facing();
    const m = scene.map;
    const n = npcAt(f.x, f.y);
    if (n) return { npc: n, label: "Talk" };
    if (cat.show && cat.x === f.x && cat.y === f.y) return { cat: true, label: "Pet Newton" };
    if (f.x < 0 || f.y < 0 || f.x >= m.w || f.y >= m.h) return null;
    const o = info().occ[f.y][f.x];
    if (!o) return null;
    if (o.lamp) return { lamp: o.lamp, label: o.lamp.kind === "lighthouse" ? "Switch on" : "Switch on" };
    if (o.prop && (o.prop.text || o.prop.statue || o.prop.playground)) return { prop: o.prop, label: o.prop.kind === "sign" || o.prop.kind === "board" ? "Read" : o.prop.playground ? "Use" : "Look" };
    return null;
  }
  async function interact() {
    if (mode !== "world" || player.moving || fading) return;
    const t = target();
    if (!t) return;
    held.clear();
    padDir = null;
    if (t.npc) return talkTo(t.npc);
    if (t.cat) return petCat();
    if (t.lamp) return lampTest(t.lamp);
    if (t.prop) {
      const p = t.prop;
      if (p.statue) return blochStatue();
      if (p.playground) {
        if (!state.intro) return say([{ name: "", text: "The screen says: “Please see Prof. Schrödinger first.”" }]);
        const yes = await choose([{ name: "", text: fill(p.text) + " Open it?" }], ["Open Playground", "Not now"]);
        if (yes === 0) openPlayground();
        return;
      }
      return say(fill(p.text).split("\n").map((text) => ({ name: p.kind === "sign" ? "Sign" : "", sprite: p.kind === "sign" ? "sign" : null, text })));
    }
  }
  function face(n) {
    const dx = player.x - n.x,
      dy = player.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
  }
  async function talkTo(n) {
    face(n);
    n.talking = true;
    try {
      if (n.lines === "rival") await rivalTalk(n);
      else if (n.lines === "mum") await mumTalk(n);
      else if (n.lines === "professor") await professorTalk(n);
      else if (n.lines === "guard") await guardTalk(n);
      else if (n.lines === "mentor") await mentorTalk(n);
      else await say(n.lines.map((text) => ({ name: n.name, sprite: n.sprite, text })));
    } finally {
      n.talking = false;
    }
  }
  const catLines = [
    "Newton yawns. He is a classical cat: exactly one place at a time, thank you.",
    "Newton purrs. Somewhere, a qubit is in superposition. Newton does not care.",
    "Newton bats at an invisible Qubit Orb, then falls asleep mid-swipe.",
    "Newton stares at you. You are definitely being observed.",
  ];
  function petCat() {
    return say([{ name: "Newton", sprite: "cat", text: catLines[Math.floor(Math.random() * catLines.length)] }]);
  }
  async function rivalTalk(n) {
    const c = state.completed;
    const sp = (text) => ({ name: state.rival, sprite: "rival", text });
    let lines;
    if (!state.intro) lines = ["{P}! The Professor’s handing out partners today. His lab’s right behind me. Don’t be slow!"];
    else if (c[5] && scene.map.id === 3) lines = c[7] ? ["Two bits in one qubit. I tried it with three. Didn’t work.", "Race you down the mountain? …Newton says no."] : ["Brr! Coherence Peaks. Two more labs up here, and Bennett says nobody’s beaten both.", "I’m going to build snow-qubits. They’re very coherent. Very cold."];
    else if (c[5]) lines = ["Thanks for getting me out of that tower. I owe you one.", "I heard the snow’s melted on the road east of Amplitude Grove. New labs up in the mountains!"];
    else if (scene.map.id === 0) lines = ["An orange cat? Ha! Mine’s an X gate. Faster, too.", "Tip: in the labs, watch the arrow before you RUN. It tells you what you’ll measure."];
    else if (scene.map.id === 1) lines = ["Einstein made me build an entangled pair. Took me three tries.", "Try the twin lighthouses by the beach. Same idea, bigger lights!"];
    else lines = ["Something’s weird about that tower. I’m going to sneak in and look.", "What could possibly go wrong?"];
    await say(lines.map((t) => sp(fill(t))));
  }
  async function mumTalk(n) {
    const sp = (text) => ({ name: "Mum", sprite: "mum", text });
    if (!state.intro)
      return say([
        sp(fill("Morning, {P}! Prof. Schrödinger called. He has something for you at his lab, just north of here.")),
        sp("If you ever get lost, open the MENU and read How to Play. And watch the quest arrow at the top of the screen!"),
      ]);
    const tips = [
      "You’ve got a cat now! Newton is welcome here any time. He mostly sleeps.",
      "Feeling stuck in a lab? The Hint button is free. Nobody’s counting.",
      "Those glowing orbs around town are called quanta. Collect them for new Dex facts!",
      "Rest up, love. Your progress saves automatically.",
    ];
    await say([sp(tips[badgeCount() % tips.length])]);
  }
  async function professorTalk(n) {
    const sp = (text) => ({ name: "Prof. Schrödinger", sprite: "schrodinger", text: fill(text) });
    if (!state.intro) {
      await say([
        sp("Ah, {P}! Come in, come in. Mind the box."),
        sp("Please don’t open it. My famous cat is both awake and asleep until someone looks. …It’s a thought experiment, you see. A story."),
        { name: "", text: "The Professor opens the box anyway." },
        { name: "Newton", sprite: "cat", text: "An orange tabby yawns, stretches… and falls asleep on the table." },
        sp("Ah. This one is a perfectly ordinary cat. Meet Newton, named after the father of classical physics."),
        sp("If Newton is on the sofa, he is on the sofa. But underneath, the world is quantum."),
        sp("This is the Circuit Bar. It projects a qubit, a quantum bit. Newton’s paws will be your gates. Let’s try it!"),
      ]);
      openLab(-1);
      return;
    }
    if (state.completed[5] && !state.completed[7]) {
      await say([sp("Splendid work with Eve, {P}. But the road east of Amplitude Grove is clear now."), sp("Landauer and Bennett run labs up in Coherence Peaks. Reversibility and superdense coding. Go on, it’s cold enough for qubits!")]);
      return;
    }
    if (state.completed[5]) {
      await say([sp("Six ideas, {P}: measurement, superposition, entanglement, phase, search and secret keys."), sp("Real researchers use those every day. The Playground terminal is always open for you.")]);
      const r = await choose([sp("Would you like to see your recap again?")], ["Show recap", "Not now"]);
      if (r === 0) openRecap();
      return;
    }
    const i = state.completed.indexOf(false);
    const where = ["Max Planck’s Bit Lab, east across the plaza", "Heisenberg’s Wave Lab, south-east of the plaza", "Einstein’s Link Lab in Entanglement Bay", "Feynman’s Phase Institute in Entanglement Bay", "Grover’s Observatory in Amplitude Grove", "the Secret Tower in Amplitude Grove"][i];
    await say([sp("Your next stop: " + where + "."), sp("And try my Playground computer whenever you like. It’s a sandbox for every gate you’ve learned.")]);
  }
  async function guardTalk(n) {
    const sp = (text) => ({ name: "Tower Guard", sprite: "listener", text });
    if (state.guardMoved) return say([sp("Go on, go on. Eve’s expecting you. Probably.")]);
    if (badgeCount() < 5) return say([sp("Halt! Only researchers with five badges may enter the Secret Tower."), sp("You’ve got " + badgeCount() + ". Eve’s orders. Also mine.")]);
    await say([sp("F-five badges?! And a cat?!"), sp("Fine. Go on in. I didn’t see anything. I never see anything. I only listen.")]);
    state.guardMoved = true;
    n.moving = { fx: n.x, fy: n.y, tx: n.x + 1, ty: n.y, t: 0 };
    n.dir = "right";
    setTimeout(() => {
      n.moving = { fx: n.x, fy: n.y, tx: n.x, ty: n.y + 1, t: 0 };
      n.dir = "down";
    }, 320);
    n.home = { x: 24, y: 9 };
    save(true);
  }
  const mentorLines = {
    0: ["Ah, {P} and Newton! Welcome to the Bit Lab.", "Let’s begin with the smallest thing in physics: a single bit. To the Circuit Bar!"],
    1: ["Guten Tag, {P}! Tell me: where is a qubit before you look?", "Neither of us knows! Let me show you something strange."],
    2: ["So, you’re the one with the classical cat. Good. I like classical things.", "But two qubits gave me a puzzle that still bothers me. Shall we?"],
    3: ["Hey, {P}! Wanna see a magic trick that’s actually physics?", "It’s all about waves. Grab Newton, let’s go."],
    4: ["Welcome to my observatory. I search for things.", "One of these four chests holds a prize. Let’s find it without opening every one."],
    5: ["Well, well. A researcher and an orange cat.", "Your friend {R} is my guest. Prove I’m listening, and maybe I’ll let them go."],
    6: ["Ah, the one who unplugged Eve! Come in from the cold, {P}.", "Up here we study a simple question: can a computation be run backwards? Let’s find out."],
    7: ["Welcome, {P}! I helped invent BB84, and a few other tricks with entangled pairs.", "Here’s my favourite: sending two bits with one qubit. Alice and Bob do it daily."],
  };
  async function mentorTalk(n) {
    const i = n.lab;
    const sp = (text) => ({ name: n.name, sprite: n.sprite, text: fill(text) });
    if (!state.intro) return say([sp("Oh! You’ll need a partner first. Prof. Schrödinger is waiting for you.")]);
    if (i > 0 && !state.completed[i - 1]) {
      const need = BONUS[i - 1] || BADGES[i - 1];
      return say([sp("Not so fast! Come back once you’ve earned the " + need + " Badge.")]);
    }
    if (state.completed[i]) {
      const r = await choose([sp(i === 5 ? "Hmph. Want to rub it in? Run the channels again?" : "Back for more? Run the experiment again for practice?")], ["Practice", "No thanks"]);
      if (r === 0) openLab(i, { practice: true });
      return;
    }
    await say(mentorLines[i].map(sp));
    openLab(i);
  }
  async function blochStatue() {
    const r = await choose(
      [
        { name: "", text: "The Bloch Fountain. A golden arrow swings around a glass sphere." },
        { name: "", text: "A plaque reads: “UP = |0⟩. DOWN = |1⟩. AROUND THE MIDDLE = 50/50 BLENDS.”" },
      ],
      ["Open Gate Guide", "Leave it"],
    );
    if (r === 0) openGates();
  }
  async function lampTest(l) {
    const v = Math.random() < 0.5 ? 0 : 1;
    lampState[l.id] = { v, t: 4.5 };
    sfx("lamp");
    state.lampTries++;
    state.lampMatch++;
    const big = l.kind === "lighthouse";
    const col = v ? "ORANGE (1)" : "BLUE (0)";
    const first = state.lampTries === 1;
    const lines = [{ name: "", text: (big ? "Both lighthouses" : "Both lamps") + " flash " + col + " at the same instant!" }];
    if (first)
      lines.push(
        { name: "Newton", sprite: "cat", text: "Newton’s ears twitch. Neither lamp chose the colour in advance, but they always agree." },
        { name: "", text: "That’s the idea behind entanglement: random results, perfectly linked. Try again: you can’t pick the colour, so you can’t send a message." },
      );
    else lines.push({ name: "", text: "Matches so far: " + state.lampMatch + " / " + state.lampTries + ". Blue or orange, you never get to choose." });
    await say(lines);
  }
  function collect(q) {
    state.quanta.push(q.id);
    const [t, text] = World.facts[q.id];
    sfx("collect");
    toast("✦ Quantum fact: " + t);
    burst(q.x * T + 8, q.y * T + 6, ["#b59af0", "#e6fbff", "#7ef3ff"], 18);
    say([{ name: "Quanta found!", sprite: "orb", text: t + ". " + text }, { name: "", text: "Saved to your Quantum Dex (" + state.quanta.length + "/" + FACTS + " facts)." }]);
    save(true);
  }

  const FACTS = Object.keys(World.facts).length;

  /* ================= Labs ================= */
  function openLab(kind, opt = {}) {
    if (mode === "lab") return;
    mode = "lab";
    held.clear();
    padDir = null;
    const box = $("lab");
    box.hidden = false;
    document.body.classList.add("in-lab");
    music(kind === 5 ? "tower" : "lab");
    const first = typeof kind === "number" && kind >= 0 ? state.answers[kind] : null;
    Labs.open(kind, {
      container: box,
      player: state.player,
      rival: state.rival,
      practice: !!opt.practice || first !== null,
      skipIntro: !!opt.skipIntro,
      unlocked: unlockedGates(),
      reducedMotion: state.reducedMotion,
      keyboard: lastInput === "keyboard",
      sound: sfx,
      onAnswer(k, correct) {
        if (typeof k === "number" && k >= 0 && state.answers[k] === null) {
          state.answers[k] = correct;
          save(true);
        }
      },
      onClose: () => closeLab(),
      onComplete: (k) => {
        closeLab();
        labDone(k);
      },
    });
  }
  function closeLab() {
    $("lab").hidden = true;
    document.body.classList.remove("in-lab");
    mode = "world";
    music(trackFor());
    canvas.focus({ preventScroll: true });
  }
  function openPlayground() {
    closeMenu(true);
    closePanel(true);
    openLab("sandbox");
  }
  async function labDone(k) {
    if (k === "sandbox") return;
    if (k === -1) {
      state.intro = true;
      cat.show = true;
      const px = player.x,
        py = player.y + 1;
      cat.x = blocked(px, py, cat) ? player.x : px;
      cat.y = blocked(px, py, cat) ? player.y : py;
      save(true);
      updateHUD();
      toast("Newton joined you!");
      const sp = (text) => ({ name: "Prof. Schrödinger", sprite: "schrodinger", text: fill(text) });
      await say([
        sp("Splendid! An untouched qubit stays |0⟩. That’s your first discovery."),
        sp("Take Newton, and this Quantum Dex. It records everything you learn."),
        sp("Five scientists run labs around here. Earn their badges. Team Eve has been listening in on our secrets, and only someone who understands quantum rules can stop them."),
        sp("Start with Max Planck’s Bit Lab, east across the plaza. Follow the arrow at the top of the screen!"),
      ]);
      return;
    }
    const firstTime = !state.completed[k];
    state.completed[k] = true;
    save(true);
    updateHUD();
    if (!firstTime) return;
    celebrate();
    if (k > 5) {
      toast("★ " + BONUS[k] + " Badge! (Bonus)");
      const lines = [{ name: "", text: "You received the " + BONUS[k] + " Badge! It shines like fresh snow." }];
      if (k === 6) lines.push({ name: "", text: "One more lab up here: Bennett’s Dense Code Lab, across the road." });
      else lines.push({ name: "", text: "Every lab in the land is complete. Newton is extremely impressed, and asleep." }, { name: "", text: "Prof. Schrödinger would love to show you your recap. Or keep exploring: there are " + FACTS + " quantum facts to find." });
      await say(lines);
      return;
    }
    if (k < 5) {
      const g = UNLOCK_GATE[k];
      toast("★ " + BADGES[k] + " Badge! New move: " + Labs.GATES[g].move + (k === 4 ? " & Mirror" : ""));
      const extra = {
        1: "The road east to Entanglement Bay is open now!",
        3: "The road east to Amplitude Grove is open now!",
        4: "With five badges, the Secret Tower guard has to let you through.",
      }[k];
      const lines = [{ name: "", text: "You received the " + BADGES[k] + " Badge! Newton learned " + Labs.GATES[g].move + "." }];
      if (extra) lines.push({ name: "", text: extra });
      if (k === 0) lines.push({ name: "", text: "Tip: the Playground computer in Schrödinger’s Lab now has the X gate. Experiment freely!" });
      await say(lines);
    } else await ending();
  }
  async function ending() {
    state.ended = true;
    await say([
      { name: "Eve", sprite: "eve", text: "My copies are wrong? I read every qubit perfectly!" },
      { name: state.player, sprite: "player", text: "Reading changes it. That’s the point. And you can’t copy what you haven’t read." },
      { name: "", text: "The glass wall slides open. Team Eve’s relay goes silent." },
      { name: state.rival, sprite: "rival", text: "…Took you long enough. Thanks, " + state.player + "." },
    ]);
    await fade(() => place("town", 0, 6, 9, "up"));
    await say([
      { name: "Prof. Schrödinger", sprite: "schrodinger", text: fill("{P}, you arrived not knowing what a qubit was. Now you’ve used six ideas real researchers use every day.") },
      { name: state.rival, sprite: "rival", text: "Fine. You were better. Slightly." },
      { name: "Richard Feynman", sprite: "feynman", text: "And you had fun. That’s more than half of it!" },
      { name: "Newton", sprite: "cat", text: "Newton climbs onto your shoulder, yawns… and falls asleep. Very classically." },
      { name: "", text: "With Eve’s relay switched off, the snow on Route 3 has cleared. A road now leads east from Amplitude Grove to Coherence Peaks!" },
    ]);
    save(true);
    openRecap();
  }

  /* ================= Dialogue ================= */
  const dlg = { queue: [], resolve: null, full: "", shown: 0, typing: false, choices: null, sel: 0 };
  function say(lines) {
    return new Promise((resolve) => {
      dlg.queue = lines.slice();
      dlg.resolve = resolve;
      dlg.choices = null;
      mode = "dialogue";
      $("dialogue").hidden = false;
      $("prompt").hidden = true;
      nextLine();
    });
  }
  function choose(lines, options) {
    return new Promise((resolve) => {
      dlg.pendingChoices = { options, resolve };
      say(lines);
    });
  }
  function nextLine() {
    const line = dlg.queue.shift();
    if (!line) return endDialogue();
    const d = $("dialogue");
    $("dlg-name").textContent = line.name || "";
    $("dlg-name").hidden = !line.name;
    const face = $("dlg-face");
    face.replaceChildren();
    if (line.sprite === "orb" || line.sprite === "sign") face.append(iconCanvas(line.sprite));
    else if (line.sprite) face.append(Labs.spriteCanvas(line.sprite, 4, true));
    face.hidden = !line.sprite;
    dlg.full = line.text;
    dlg.shown = 0;
    dlg.typing = true;
    d.classList.remove("done");
    $("dlg-text").textContent = "";
    if (state.textSpeed === 3) finishTyping();
  }
  function finishTyping() {
    dlg.shown = dlg.full.length;
    $("dlg-text").textContent = dlg.full;
    dlg.typing = false;
    $("dialogue").classList.add("done");
    if (!dlg.queue.length && dlg.pendingChoices && !dlg.choices) showChoices();
  }
  function typeTick(dt) {
    if (mode !== "dialogue" || !dlg.typing) return;
    const speed = [28, 55, 110, 9999][state.textSpeed] || 55;
    const before = Math.floor(dlg.shown);
    dlg.shown = Math.min(dlg.full.length, dlg.shown + speed * dt);
    const now = Math.floor(dlg.shown);
    if (now !== before) {
      $("dlg-text").textContent = dlg.full.slice(0, now);
      if (now % 3 === 0) sfx("text");
    }
    if (dlg.shown >= dlg.full.length) finishTyping();
  }
  function advance() {
    if (mode !== "dialogue") return;
    if (dlg.typing) return finishTyping();
    if (dlg.choices) return;
    sfx("select");
    nextLine();
  }
  function showChoices() {
    const pc = dlg.pendingChoices;
    dlg.choices = pc.options;
    dlg.sel = 0;
    const box = $("dlg-choices");
    box.replaceChildren(
      ...pc.options.map((o, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = o;
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          pickChoice(i);
        });
        return b;
      }),
    );
    box.hidden = false;
    renderChoice();
  }
  function moveChoice(d) {
    dlg.sel = (dlg.sel + d + dlg.choices.length) % dlg.choices.length;
    sfx("select");
    renderChoice();
  }
  function renderChoice() {
    [...$("dlg-choices").children].forEach((b, i) => b.classList.toggle("sel", i === dlg.sel));
  }
  function pickChoice(i) {
    const pc = dlg.pendingChoices;
    dlg.pendingChoices = null;
    dlg.choices = null;
    $("dlg-choices").hidden = true;
    sfx("select");
    endDialogue();
    pc.resolve(i);
  }
  function endDialogue() {
    if (dlg.pendingChoices && !dlg.choices) return showChoices();
    $("dialogue").hidden = true;
    if (mode === "dialogue") mode = "world";
    const r = dlg.resolve;
    dlg.resolve = null;
    if (r) r();
  }
  $("dialogue").addEventListener("click", (e) => {
    if (e.target.closest("#dlg-choices")) return;
    advance();
  });
  function iconCanvas(kind) {
    const [c, g] = Art.make(16, 16);
    if (kind === "sign") g.drawImage(Art.prop("sign"), 0, 0);
    else {
      g.fillStyle = "#7ef3ff";
      g.fillRect(5, 2, 6, 12);
      g.fillRect(2, 5, 12, 6);
      g.fillStyle = "#ffffff";
      g.fillRect(6, 5, 2, 2);
    }
    c.style.width = c.style.height = "60px";
    c.className = "px";
    return c;
  }

  /* ================= Quests & HUD ================= */
  function quest() {
    if (!state.intro) return { title: "Meet the Professor", text: "Visit Schrödinger’s Lab, north of your cottage.", map: 0, building: "professor", npc: "professor" };
    const i = state.completed.indexOf(false);
    if (i < 0) return { title: "Free play", text: "Collect every quantum fact and try the Playground.", map: null };
    const titles = ["Visit Planck’s Bit Lab", "Visit Heisenberg’s Wave Lab", "Go to Einstein’s Link Lab", "Visit Feynman’s Phase Institute", "Find Grover’s Observatory", "Get into the Secret Tower", "Visit Landauer’s Reverse Lab", "Visit Bennett’s Dense Code Lab"];
    const texts = [
      "North-east of the plaza. Learn what measuring a qubit does.",
      "South-east of the plaza. Put a qubit in a 50/50 blend.",
      "Take the east road to Entanglement Bay. Link two qubits.",
      "North-east in Entanglement Bay. Make waves cancel out.",
      "Take the east road to Amplitude Grove. Find a hidden prize fast.",
      "Show your five badges to the guard, then prove Eve is listening.",
      "Bonus: in Coherence Peaks, east of Amplitude Grove. Learn to undo a circuit.",
      "North-east in Coherence Peaks. Send two bits with one qubit.",
    ];
    const h = LAB_HOME[i];
    return { title: titles[i], text: texts[i], map: h.map, building: h.building, npc: h.mentor };
  }
  function questPoint() {
    const q = quest();
    if (q.map === null) return null;
    const m = scene.map;
    if (m.kind === "room") {
      const b = towns[scene.town].buildings.find((b) => b.room === m.id);
      if (b && b.id === q.building) {
        const n = npcs.find((n) => n.id === q.npc);
        return n ? { x: n.x, y: n.y } : null;
      }
      return { x: m.door.x, y: m.door.y + 1 };
    }
    if (m.id === q.map) {
      const b = m.buildings.find((b) => b.id === q.building);
      return b ? { x: b.door.x, y: b.door.y } : null;
    }
    const ex = m.exits.find((e) => (q.map > m.id ? e.side === "east" : e.side === "west"));
    return ex ? { x: ex.side === "east" ? m.w : -1, y: ex.y[0] } : null;
  }
  function updateHUD() {
    const q = quest();
    $("quest-title").textContent = q.title;
    $("quest-text").textContent = q.text;
    const box = $("badges");
    const list = BADGES.map((b, i) => [b, i, i]);
    if (state.completed[5]) list.push([BONUS[6], 5, 6], [BONUS[7], 6, 7]);
    box.replaceChildren(
      ...list.map(([b, icon, k]) => {
        const c = document.createElement("canvas");
        c.width = c.height = 16;
        c.className = "px" + (k > 5 ? " bonus" : "") + (k === 6 ? " first" : "") + (state.completed[k] ? " got" : "");
        c.getContext("2d").drawImage(Art.badgeIcon(icon, state.completed[k]), 0, 0);
        c.title = b + " Badge" + (k > 5 ? " (bonus)" : "") + (state.completed[k] ? "" : " (not yet earned)");
        return c;
      }),
    );
    const bonus = (state.completed[6] ? 1 : 0) + (state.completed[7] ? 1 : 0);
    $("badge-n").textContent = badgeCount() + "/5" + (state.completed[5] ? "  ★" + bonus + "/2" : "");
    $("badge-n").title = state.completed[5] ? "Main badges " + badgeCount() + " of 5 · bonus badges " + bonus + " of 2" : "Badges " + badgeCount() + " of 5";
  }
  function updateArrow() {
    const p = questPoint();
    const a = $("quest-arrow");
    if (!p) {
      a.style.visibility = "hidden";
      a.parentElement.classList.remove("here");
      return;
    }
    const dx = p.x * T + 8 - (player.px + 8),
      dy = p.y * T + 8 - (player.py + 8);
    /* Standing at the target: swap the arrow for a "you're here" marker instead of an empty circle. */
    const here = Math.hypot(dx, dy) < 20;
    a.style.visibility = "visible";
    a.parentElement.classList.toggle("here", here);
    if (here) return;
    /* Snap to 8 directions; only quarter-turns are applied so the pixels stay crisp. */
    const k = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
    a.dataset.diag = k % 2 ? "1" : "";
    a.style.transform = "rotate(" + Math.floor(k / 2) * 90 + "deg)";
  }
  /* Tiny pixel-art SVG icons for the HUD. */
  function pixelIcon(rows, color) {
    let rects = "";
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === "#") rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    });
    return '<svg viewBox="0 0 ' + rows[0].length + " " + rows.length + '" fill="' + color + '" shape-rendering="crispEdges" aria-hidden="true">' + rects + "</svg>";
  }
  const ICONS = {
    arrow: ["...#...", "...##..", "######.", "#######", "######.", "...##..", "...#..."],
    arrowDiag: ["##.....", "###....", ".###..#", "..###.#", "...####", "....###", "..#####"],
    sound: ["...#.....", "..##..#..", "####...#.", "####.#.#.", "####.#.#.", "####...#.", "..##..#..", "...#....."],
    mute: ["...#.....", "..##.....", "####.#..#", "####..##.", "####..##.", "####.#..#", "..##.....", "...#....."],
  };
  function updatePrompt() {
    const el = $("prompt");
    if (mode !== "world" || player.moving || fading) return (el.hidden = true);
    const t = target();
    if (!t) return (el.hidden = true);
    el.hidden = false;
    const touch = lastInput === "touch" || document.body.classList.contains("touching");
    $("prompt-key").textContent = touch ? "A" : "E";
    $("prompt-label").textContent = t.label + (t.npc ? " · " + fill(t.npc.name) : "");
  }
  let toastTimer;
  function toast(text) {
    const t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  /* ================= Menu (start menu) ================= */
  const MENU = [
    ["dex", "Quantum Dex", "Your discoveries, facts and field notes.", () => openDex()],
    ["gates", "Gate Guide", "Every gate explained, with a qubit to play with.", () => openGates()],
    ["play", "Playground", "Free circuit sandbox with the gates you’ve learned.", () => openPlayground()],
    ["howto", "How to Play", "Controls, goals and how to read the lab screen.", () => openHowTo()],
    ["map", "Town Map", "See where you are. Fly to towns you’ve unlocked.", () => openMap()],
    ["options", "Options", "Sound, text speed, accessibility and saves.", () => openOptions()],
    ["save", "Save", "Save your adventure on this device.", () => (save(), closeMenu())],
  ];
  let menuSel = 0;
  function menuItems() {
    return MENU.filter((m) => m[0] !== "play" || state.intro);
  }
  function openMenu() {
    if (mode !== "world") return;
    mode = "menu";
    held.clear();
    padDir = null;
    sfx("menu");
    const list = $("menu-list");
    list.replaceChildren(
      ...menuItems().map((m, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = '<span class="mi mi-' + m[0] + '"></span>' + m[1];
        b.addEventListener("click", () => {
          menuSel = i;
          menuPick();
        });
        b.addEventListener("pointerenter", () => {
          menuSel = i;
          renderMenu();
        });
        return b;
      }),
    );
    $("menu").hidden = false;
    $("menu-who").textContent = state.player + " · " + badgeCount() + "/5 badges";
    renderMenu();
  }
  function renderMenu() {
    const items = menuItems();
    menuSel = Math.max(0, Math.min(items.length - 1, menuSel));
    [...$("menu-list").children].forEach((b, i) => b.classList.toggle("sel", i === menuSel));
    $("menu-desc").textContent = items[menuSel][2];
  }
  function menuMove(d) {
    menuSel = (menuSel + d + menuItems().length) % menuItems().length;
    sfx("select");
    renderMenu();
  }
  function menuPick() {
    const item = menuItems()[menuSel];
    sfx("select");
    $("menu").hidden = true;
    mode = "world";
    item[3]();
  }
  function closeMenu(silent) {
    $("menu").hidden = true;
    if (mode === "menu") mode = "world";
    if (!silent) sfx("select");
  }

  /* ================= Panels ================= */
  let panelKeys = null,
    panelReturn = "world";
  function openPanel(title, build, opt = {}) {
    const p = $("panel");
    const body = document.createElement("div");
    body.className = "panel-body";
    $("panel-title").textContent = title;
    $("panel-content").replaceChildren(body);
    p.className = "overlay " + (opt.cls || "");
    p.hidden = false;
    panelReturn = mode === "title" ? "title" : "world";
    mode = "panel";
    panelKeys = null;
    held.clear();
    padDir = null;
    build(body);
    $("panel-close").focus({ preventScroll: true });
  }
  function closePanel(silent) {
    if ($("panel").hidden) return;
    $("panel").hidden = true;
    $("panel-content").replaceChildren();
    panelKeys = null;
    if (mode === "panel") mode = panelReturn;
    if (!silent) sfx("select");
    if (mode === "world") canvas.focus({ preventScroll: true });
  }
  $("panel-close").addEventListener("click", () => closePanel());
  function h(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function tabs(body, names, render, start = 0) {
    const bar = h("div", "tabs");
    const view = h("div", "tab-view");
    let cur = start;
    const show = (i) => {
      cur = i;
      [...bar.children].forEach((b, j) => {
        b.classList.toggle("on", j === i);
        b.setAttribute("aria-selected", String(j === i));
      });
      view.replaceChildren();
      render(i, view);
    };
    names.forEach((n, i) => {
      const b = h("button", "tab", n);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => (sfx("select"), show(i)));
      bar.append(b);
    });
    bar.setAttribute("role", "tablist");
    body.append(bar, view);
    show(start);
    panelKeys = (k) => {
      if (k === "ArrowRight" || k === "d") return show((cur + 1) % names.length), true;
      if (k === "ArrowLeft" || k === "a") return show((cur - 1 + names.length) % names.length), true;
      return false;
    };
    return show;
  }

  /* ---- Quantum Dex ---- */
  function openDex() {
    openPanel("Quantum Dex", (body) => {
      tabs(body, ["Discoveries", "Facts " + state.quanta.length + "/" + FACTS, "Field notes"], (i, v) => {
        if (i === 0) {
          const grid = h("div", "dex-grid");
          const list = [-1, 0, 1, 2, 3, 4, 5, 6, 7];
          for (const k of list) {
            const d = Labs.defs[k];
            const done = k === -1 ? state.intro : state.completed[k];
            const card = h("article", "dex-card" + (done ? "" : " locked"));
            card.style.setProperty("--accent", d.color);
            const num = k === -1 ? "00" : String(k + 1).padStart(2, "0");
            const check = k >= 0 && state.answers[k] !== null ? (state.answers[k] ? '<span class="ok">✓ check</span>' : '<span class="meh">reviewed</span>') : "";
            card.innerHTML = done
              ? "<header><b>#" + num + " " + d.concept + "</b>" + check + "</header><p>" + d.takeaway + "</p><footer>" + d.title + " · " + d.mentorName + "</footer>"
              : "<header><b>#" + num + " ???</b></header><p>Undiscovered. " + (k > 5 && !state.completed[5] ? "A bonus chapter, hidden beyond Amplitude Grove." : k >= 0 ? "Earn it at " + d.title + "." : "") + "</p>";
            grid.append(card);
          }
          v.append(grid);
        } else if (i === 1) {
          const grid = h("div", "dex-grid facts");
          const where = { q1: 0, q2: 0, q3: 0, q4: 1, q5: 1, q6: 1, q7: 2, q8: 2, q9: 2, q10: 3, q11: 3, q12: 3 };
          for (const id of Object.keys(World.facts)) {
            const got = state.quanta.includes(id);
            const [t, text] = World.facts[id];
            grid.append(h("article", "dex-card fact" + (got ? "" : " locked"), got ? "<header><b>✦ " + t + "</b></header><p>" + text + "</p>" : "<header><b>✦ ???</b></header><p>A glowing quanta hides somewhere in " + towns[where[id]].name + ".</p>"));
          }
          v.append(grid);
        } else {
          const right = state.answers.filter((a) => a === true).length,
            asked = state.answers.filter((a) => a !== null).length;
          v.append(
            h(
              "div",
              "notes",
              stat("Badges", badgeCount() + " / 5" + (state.completed[6] || state.completed[7] ? " <small>+ " + (state.completed[6] + state.completed[7]) + " bonus</small>" : "")) +
                stat("Field checks right (first try)", right + " / " + asked) +
                stat("Fireflies observed", state.fireflies + " <small>each one collapsed to 0 or 1 when you looked</small>") +
                stat("Twin-light tests", state.lampMatch + " / " + state.lampTries + " matched <small>entangled-style correlation, no message sent</small>") +
                stat("Quantum facts", state.quanta.length + " / " + FACTS) +
                stat("Gates learned", (unlockedGates().map((g) => Labs.GATES[g].sym).join(" ") || "none yet")),
            ),
          );
        }
      });
    });
  }
  const stat = (k, v) => '<div class="stat"><span>' + k + "</span><b>" + v + "</b></div>";

  /* ---- Gate Guide: every gate, with a qubit to poke ---- */
  function openGates(startGate) {
    openPanel("Gate Guide", (body) => {
      const order = ["X", "H", "Z", "CNOT", "MARK", "MIRROR"];
      const learned = unlockedGates();
      const wrap = h("div", "gates-wrap");
      const list = h("div", "gate-list");
      const detail = h("div", "gate-detail");
      let cur = startGate || "X";
      const show = (g) => {
        cur = g;
        [...list.children].forEach((b) => b.classList.toggle("on", b.dataset.g === g));
        renderGateDetail(detail, g, learned.includes(g));
      };
      for (const g of order) {
        const info = Labs.GATES[g];
        const b = h("button", "gate-pick", '<span class="sym" style="--g:' + info.color + '">' + info.sym + "</span><b>" + info.move + "</b>" + (learned.includes(g) ? '<i class="got">✓</i>' : ""));
        b.type = "button";
        b.dataset.g = g;
        b.addEventListener("click", () => (sfx("select"), show(g)));
        list.append(b);
      }
      wrap.append(list, detail);
      body.append(wrap);
      show(cur);
      panelKeys = (k) => {
        const i = order.indexOf(cur);
        if (k === "ArrowDown" || k === "ArrowRight") return show(order[(i + 1) % order.length]), true;
        if (k === "ArrowUp" || k === "ArrowLeft") return show(order[(i + order.length - 1) % order.length]), true;
        return false;
      };
    });
  }
  function renderGateDetail(box, g, learned) {
    const info = Labs.GATES[g];
    box.replaceChildren();
    box.style.setProperty("--g", info.color);
    box.append(
      h(
        "div",
        "gd-head",
        '<span class="sym big">' +
          info.sym +
          "</span><div><b>" +
          info.move +
          " <small>(" +
          (g === "CNOT" ? "CNOT" : g === "MARK" ? "Oracle" : g === "MIRROR" ? "Diffusion" : g + " gate") +
          ")</small></b><p>" +
          info.long +
          "</p>" +
          (learned ? '<span class="tag ok">Learned</span>' : '<span class="tag">Learn it in ' + Labs.defs[info.lab].title + "</span>") +
          "</div>",
      ),
    );
    const play = h("div", "gd-play");
    box.append(play);
    if (g === "X" || g === "H" || g === "Z") {
      let gates = [];
      let shot = null;
      const c = document.createElement("canvas");
      c.width = c.height = 72;
      c.className = "px gd-bloch";
      const right = h("div", "gd-right");
      const draw = () => {
        const a = Labs.stateOf(gates, 1);
        const d = Labs.describe(a);
        let ang = Labs.amplitudeAngle(a);
        if (shot !== null) ang = shot ? Math.PI : 0;
        Labs.drawBloch(c, ang);
        right.replaceChildren(
          h("div", "gd-ket", "<b>" + d.ket + "</b> " + d.text),
          Labs.ampBars(a, ["0", "1"]),
          h("div", "gd-hist", "|0⟩ " + (gates.length ? gates.map((x) => "→" + x.type).join(" ") : "") + (shot !== null ? " → measured " + shot : "")),
        );
      };
      const btns = h("div", "gd-btns");
      const mk = (t, fn, cls = "") => {
        const b = h("button", "lb " + cls, t);
        b.type = "button";
        b.addEventListener("click", fn);
        btns.append(b);
      };
      mk("Apply " + g, () => {
        gates.push({ type: g, target: 0 });
        shot = null;
        sfx("gate");
        draw();
      }, "primary");
      if (g === "Z") mk("Apply H", () => (gates.push({ type: "H", target: 0 }), (shot = null), sfx("gate"), draw()));
      if (g !== "X") mk("Apply X", () => (gates.push({ type: "X", target: 0 }), (shot = null), sfx("gate"), draw()));
      mk("Measure once", () => {
        const r = window.Quantum.simulate({ qubits: 1, gates, shots: 1 });
        shot = r.counts["1"] ? 1 : 0;
        sfx("shot");
        draw();
      });
      mk("Reset", () => ((gates = []), (shot = null), draw()), "quiet");
      const viz = h("div", "gd-viz");
      viz.append(c, right);
      play.append(viz, btns);
      const tips = { X: "Try: Apply X twice. You’re back at |0⟩.", H: "Try: H, then Measure a few times. Then H, H: always 0!", Z: "Try: Z on |0⟩ does nothing visible. Now H, Z, H: you get |1⟩!" };
      play.append(h("p", "gd-tip", tips[g]));
      draw();
    } else if (g === "CNOT") {
      let q0 = 0,
        q1 = 0;
      const out = h("div", "truth");
      const draw = () => {
        const r1 = q0 ? q1 ^ 1 : q1;
        out.innerHTML =
          '<div class="tt"><span>Input</span><button type=button data-q=0 class="bit b' + q0 + '">q0 = ' + q0 + '</button><button type=button data-q=1 class="bit b' + q1 + '">q1 = ' + q1 + "</button></div>" +
          '<div class="tt arrow">CNOT ▶</div>' +
          '<div class="tt"><span>Output</span><b class="bit b' + q0 + '">q0 = ' + q0 + '</b><b class="bit b' + r1 + '">q1 = ' + r1 + "</b></div>" +
          '<p class="gd-tip">' + (q0 ? "q0 is 1, so q1 got flipped." : "q0 is 0, so q1 is left alone.") + " Tap the inputs to change them. With H on q0 first, q0 is a blend, and the pair becomes entangled: only 00 or 11.</p>";
        out.querySelectorAll("button[data-q]").forEach((b) =>
          b.addEventListener("click", () => {
            if (b.dataset.q === "0") q0 ^= 1;
            else q1 ^= 1;
            sfx("select");
            draw();
          }),
        );
      };
      play.append(out);
      draw();
    } else {
      const seq = [[["H", 0], ["H", 1]], [["H", 0], ["H", 1], "MARK"], [["H", 0], ["H", 1], "MARK", "MIRROR"]];
      const names = ["1 · H on both", "2 · Mark (prize = 11)", "3 · Mirror"];
      let i = g === "MARK" ? 1 : 2;
      const area = h("div", "grover-steps");
      const draw = () => {
        const gates = seq[i].map((x) => (typeof x === "string" ? { type: x } : { type: x[0], target: x[1] }));
        const a = Labs.stateOf(gates, 2, 3);
        area.replaceChildren(Labs.ampBars(a, ["00", "01", "10", "11"]));
        const row = h("div", "gd-btns");
        names.forEach((n, j) => {
          const b = h("button", "lb " + (j === i ? "primary" : "quiet"), n);
          b.type = "button";
          b.addEventListener("click", () => ((i = j), sfx("select"), draw()));
          row.append(b);
        });
        area.append(row, h("p", "gd-tip", ["Every chest equal: 25% each.", "The prize (11) is flipped below the line. Probabilities are still 25% each! Phase is invisible…", "…until Mirror reflects everything about the average. The prize jumps to 100%."][i]));
      };
      play.append(area);
      draw();
    }
  }

  /* ---- How to Play manual ---- */
  function openHowTo(page = 0) {
    state.seenHowTo = true;
    openPanel(
      "How to Play",
      (body) => {
        const pages = howToPages();
        tabs(body, pages.map((p) => p[0]), (i, v) => {
          v.append(h("div", "howto", pages[i][1]));
          drawMiniBlochs(v);
        }, page);
      },
      { cls: "wide" },
    );
  }
  function drawMiniBlochs(v) {
    v.querySelectorAll("canvas.mini-bloch").forEach((c) => {
      c.width = c.height = 72;
      Labs.drawBloch(c, Number(c.dataset.a));
    });
  }
  function howToPages() {
    const touch = document.body.classList.contains("touching") || matchMedia("(pointer: coarse)").matches;
    return [
      [
        "Goal",
        '<div class="ht-cols"><div><h4>Your quest</h4><p>Team Eve is secretly listening to every message in town. Learn how qubits really behave, earn <b>five badges</b> from five physicists, then catch Eve in the <b>Secret Tower</b>.</p><p>After that, a <b>bonus chapter</b> opens in the snowy <b>Coherence Peaks</b>, with two more labs.</p><h4>The loop</h4><ol class="loop"><li><b>Explore</b> Walk around, talk to people, collect glowing orbs.</li><li><b>Learn</b> A scientist shows you one idea.</li><li><b>Experiment</b> Add gates to the circuit, then press RUN.</li><li><b>Check</b> Answer one quick question.</li><li><b>Badge</b> Earn a new gate and open the next road.</li></ol></div><div><h4>No maths needed</h4><p>Everything is shown with pictures: an arrow for the qubit and bars for the results. Mistakes are fine, hints are free, and nothing is timed.</p><h4>Follow the arrow</h4><p>The <b>quest box</b> in the top-left corner always says where to go next, and its arrow points the way. A yellow <b>!</b> floats over the building you need.</p><h4>Saving</h4><p>Your game saves by itself whenever you enter a building, change town or finish a lab.</p></div></div>',
      ],
      [
        "Controls",
        '<div class="ht-cols"><div><h4>Keyboard</h4><table class="keys"><tr><td><kbd>←↑↓→</kbd> <kbd>WASD</kbd></td><td>Walk</td></tr><tr><td><kbd>Shift</kbd> (hold)</td><td>Run</td></tr><tr><td><kbd>E</kbd> <kbd>Space</kbd> <kbd>Enter</kbd></td><td>Talk · read · confirm</td></tr><tr><td><kbd>Esc</kbd></td><td>Menu · back</td></tr><tr><td><kbd>Q</kbd> <kbd>G</kbd> <kbd>M</kbd> <kbd>H</kbd></td><td>Dex · Gates · Map · Help</td></tr><tr><td colspan=2 class=sub>In a lab: <kbd>X</kbd> <kbd>H</kbd> <kbd>Z</kbd> <kbd>C</kbd> add gates, <kbd>R</kbd> run, <kbd>U</kbd> undo</td></tr></table></div><div><h4>' +
          (touch ? "Touch (you’re on touch)" : "Mouse & touch") +
          '</h4><table class="keys"><tr><td>Tap the ground</td><td>Walk there</td></tr><tr><td>Tap a person / sign</td><td>Walk over and talk</td></tr><tr><td>Tap a building</td><td>Walk to its door</td></tr><tr><td><span class="pad-i">✚</span> D-pad</td><td>Walk (hold)</td></tr><tr><td><span class="pad-i">A</span></td><td>Talk · confirm</td></tr><tr><td><span class="pad-i">B</span> (hold)</td><td>Back · run</td></tr><tr><td><span class="pad-i">☰</span></td><td>Menu</td></tr></table></div></div>',
      ],
      [
        "The lab",
        '<div class="ht-lab"><div class="mock"><div class="m-viz"><b>Qubit view</b><canvas class="mini-bloch px" data-a="1.5708"></canvas><span>What the qubit is <i>now</i></span></div><div class="m-res"><b>Goal vs. measured</b><span class="m-bar"><i style="width:50%"></i><em></em></span><span class="m-bar"><i style="width:50%"></i><em></em></span><span>Dashed = goal</span></div><div class="m-circ"><b>Circuit</b> q0 ─[H]─────◔</div><div class="m-moves"><b>Moves</b><span>X</span><span>H</span><span class="run">▶ RUN</span></div></div><ol class="ht-steps"><li><b>Read the goal</b> in the scientist’s speech box.</li><li><b>Tap a gate</b> to add it to the wire. Tap a gate on the wire to remove it.</li><li><b>Watch the arrow.</b> It changes as soon as you add a gate, before you measure anything.</li><li><b>RUN</b> tests 1,024 fresh qubits at once. <b>1 SHOT</b> tests just one.</li><li>Make the bars reach the <b>dashed goal lines</b> to win. Stuck? Press <b>Hint</b>.</li><li>With two qubits, choose a <b>wire</b> (q0 or q1) first, then add H or X to it.</li></ol></div>',
      ],
      [
        "Reading qubits",
        '<div class="ht-cols"><div><h4>The arrow (Bloch view)</h4><div class="blochs"><figure><canvas class="mini-bloch px" data-a="0"></canvas><figcaption><b>Up = |0⟩</b><br>always reads 0</figcaption></figure><figure><canvas class="mini-bloch px" data-a="3.1416"></canvas><figcaption><b>Down = |1⟩</b><br>always reads 1</figcaption></figure><figure><canvas class="mini-bloch px" data-a="1.5708"></canvas><figcaption><b>Sideways = blend</b><br>50% 0, 50% 1</figcaption></figure></div><p>Pointing right (+) or left (−) both give 50/50. The difference between them is called <b>phase</b>, and it only matters once you add more gates.</p></div><div><h4>Amplitude bars</h4><p>Each bar is one possible answer. The taller the bar, the more likely that answer. (Exactly: height squared = chance, so a bar about 70% of the way up means 50%.)</p><p>A bar <b class="neg">below the line</b> has a minus sign, its phase. Measuring can’t see the sign, but interference can.</p><h4>Results chart</h4><p>After RUN, the solid bars show how often each answer came up in 1,024 tries. If the numbers wobble a little, that’s real randomness, not a mistake.</p></div></div>',
      ],
      [
        "Quantum world",
        '<div class="ht-cols"><div><h4>Things to find outside</h4><ul class="finds"><li><i class="f-fly"></i><span><b>Fireflies</b> flicker between blue and orange. Walk up to one and it settles on a single colour. That’s what measuring a qubit does.</span></li><li><i class="f-lamp"></i><span><b>Twin lamps and lighthouses</b> always light up the same colour, but which colour is random. That’s like entanglement.</span></li><li><i class="f-pond"></i><span><b>Ripple ponds</b> show bright stripes where waves add up and flat stripes where they cancel. That’s interference.</span></li></ul></div><div><h4>Things to collect &amp; try</h4><ul class="finds"><li><i class="f-orb"></i><span><b>Quanta</b> are glowing purple orbs. Step on one to add a new fact to your Dex. There are twelve to find.</span></li><li><i class="f-statue"></i><span><b>The Bloch Fountain</b> in Hilbert Hollow opens the Gate Guide.</span></li><li><i class="f-npc"></i><span><b>Everyone</b> has a quantum tip. Look out for Dirac, Bell, Bloch, Shor, and Alice and Bob in the mountains.</span></li></ul><p class="sub">Newton is an ordinary (classical) cat. No animals are used in any experiment.</p></div></div>',
      ],
      [
        "Gates",
        '<div class="ht-gates">' +
          ["X", "H", "Z", "CNOT", "MARK", "MIRROR"]
            .map((g) => {
              const i = Labs.GATES[g];
              return '<div class="htg" style="--g:' + i.color + '"><span class="sym">' + i.sym + "</span><div><b>" + i.move + "</b><p>" + i.short + "</p></div></div>";
            })
            .join("") +
          '</div><p class="sub">Open the <b>Gate Guide</b> from the menu to try each gate on a live qubit.</p>',
      ],
    ];
  }

  /* ---- Town map ---- */
  function openMap() {
    openPanel("Town Map", (body) => {
      const names = towns.map((t) => t.name);
      const unlocked = [true, state.completed[1], state.completed[3], state.completed[5]];
      const map = h("div", "townmap");
      map.innerHTML = [1, 2, 3].map((i) => '<div class="route r' + i + (unlocked[i] ? " open" : "") + '"></div>').join("");
      names.forEach((n, i) => {
        const b = h("button", "town t" + i + (scene.town === i ? " here" : "") + (unlocked[i] ? "" : " locked"), '<span class="dot"></span><b>' + n + "</b><small>" + (unlocked[i] ? towns[i].tagline : i === 3 ? "Locked: stop Team Eve" : "Locked: earn the " + BADGES[i === 1 ? 1 : 3] + " Badge") + "</small>");
        b.type = "button";
        b.disabled = !unlocked[i];
        b.addEventListener("click", async () => {
          if (scene.town === i && scene.kind === "town") return toast("You’re already here!");
          closePanel(true);
          const r = await choose([{ name: "Newton", sprite: "cat", text: "Fly to " + n + "? (Newton will be carried. He approves.)" }], ["Fly", "Stay"]);
          if (r === 0) fade(() => place("town", i, i === 0 ? 6 : 2, i === 0 ? 9 : 10, "down"));
        });
        map.append(b);
      });
      body.append(map, h("p", "sub center", "You are in <b>" + esc(scene.map.name) + "</b>. Tap an unlocked town to fly there."));
    });
  }

  /* ---- Options ---- */
  function openOptions() {
    openPanel("Options", (body) => {
      const opts = h("div", "opts");
      const row = (label, html) => {
        const r = h("div", "opt", "<span>" + label + "</span><div>" + html + "</div>");
        opts.append(r);
        return r;
      };
      const seg = (key, values) => values.map((v, i) => '<button type=button data-k="' + key + '" data-v="' + i + '" class="chip' + ((typeof state[key] === "boolean" ? Number(state[key]) : state[key]) === i ? " on" : "") + '">' + v + "</button>").join("");
      row("Music", seg("music", ["Off", "On"]));
      row("Music volume", seg("musicVol", ["Quiet", "Medium", "Loud"]));
      row("Soundtrack", seg("soundtrack", ["New score", "Original MP3s"]));
      row("Sound effects", seg("sound", ["Off", "On"]));
      row("Effects volume", seg("sfxVol", ["Quiet", "Medium", "Loud"]));
      row("Text speed", seg("textSpeed", ["Slow", "Normal", "Fast", "Instant"]));
      row("Large text", seg("largeText", ["Off", "On"]));
      row("Reduce motion", seg("reducedMotion", ["Off", "On"]));
      opts.addEventListener("click", (e) => {
        const b = e.target.closest("[data-k]");
        if (!b) return;
        const k = b.dataset.k,
          v = Number(b.dataset.v);
        state[k] = typeof state[k] === "boolean" ? v === 1 : v;
        applySettings();
        sfx("select");
        [...opts.querySelectorAll('[data-k="' + k + '"]')].forEach((x) => x.classList.toggle("on", x === b));
        save(true);
      });
      const saves = h("div", "opt-saves");
      const mk = (t, fn, cls = "quiet") => {
        const b = h("button", "lb " + cls, t);
        b.type = "button";
        b.addEventListener("click", fn);
        saves.append(b);
      };
      mk("Export save", () => {
        save(true);
        /* In the Android app there is no download folder: hand the save to the share sheet instead. */
        if (window.QQAndroid && QQAndroid.shareSave) return QQAndroid.shareSave(JSON.stringify(state));
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "qubit-quest-save.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      mk("Import save", () => {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = "application/json,.json";
        inp.onchange = async () => {
          try {
            const s = JSON.parse(await inp.files[0].text());
            if (!validSave(s)) throw Error();
            closePanel(true);
            resume(migrate(s));
            save(true);
            toast("Save imported.");
          } catch {
            toast("That file isn’t a Qubit Quest save.");
          }
        };
        inp.click();
      });
      mk("Credits", () => openCredits());
      mk("Restart game", async () => {
        closePanel(true);
        const r = await choose([{ name: "", text: "Erase this adventure and start over? This can’t be undone." }], ["Keep playing", "Erase & restart"]);
        if (r === 1) {
          try {
            localStorage.removeItem(SAVE_KEY);
          } catch {}
          location.reload();
        }
      }, "danger");
      body.append(opts, saves);
    });
  }
  function applySettings() {
    document.body.classList.toggle("large-text", state.largeText);
    document.body.classList.toggle("reduce-motion", state.reducedMotion);
    initAudio();
    const key = playing;
    if (key && !key.startsWith("orig:") === (state.soundtrack === 1)) {
      stopKey(key);
      playing = null;
    } else if (key && key.startsWith("orig:") && originals[key.slice(5)]) originals[key.slice(5)].volume = Math.min(1, 0.3 * MUSIC_VOL[state.musicVol]);
    music();
  }
  function openCredits() {
    openPanel("About & credits", (body) => {
      body.append(
        h(
          "div",
          "credits",
          "<p><b>Qubit Quest — The Newton Chronicles.</b> A quantum-learning adventure in the spirit of classic handheld RPGs. Built for curious people with no maths required.</p><p><b>Team:</b> UI design &amp; game inspiration by Ramakrishna. Quantum concepts &amp; backend by Thoufic &amp; Claude.</p><p><b>Science:</b> every result is computed in your browser by an exact state-vector simulator with real random sampling (1,024 shots). Nothing is pre-scripted. Qubit 0 is the right-hand digit, as in Qiskit. An optional Qiskit/Aer backend is included in the source.</p><p><b>Art:</b> all world, character and lab pixel art is original and drawn in code. The default score and sound effects are composed in code. Newton’s large sprite and the original soundtrack come from the project’s own supplied assets. Fonts: Pixelify Sans, Press Start 2P and Jersey 10 (SIL Open Font License).</p><p><b>Story:</b> physicists appear as friendly, fictionalised mentors; their lines are not real quotes. Newton is a classical cat: no animals are harmed in any thought experiment.</p>",
        ),
      );
    });
  }

  /* ---- Recap (ending) ---- */
  function openRecap() {
    openPanel(
      "Your discoveries",
      (body) => {
        const right = state.answers.filter((a) => a === true).length;
        const shown = [0, 1, 2, 3, 4, 5].concat(state.completed[6] ? [6] : [], state.completed[7] ? [7] : []);
        const top = h("div", "recap-top", "<b>" + esc(state.player) + " & Newton</b><span>Field checks right on the first try: <strong>" + right + " / " + shown.length + "</strong></span><span>Facts found: <strong>" + state.quanta.length + " / " + FACTS + "</strong></span>");
        const grid = h("div", "dex-grid recap");
        for (const k of shown) {
          const d = Labs.defs[k];
          grid.append(h("article", "dex-card", "<header><b>" + d.concept + "</b>" + (state.answers[k] ? '<span class="ok">✓</span>' : "") + "</header><p>" + d.takeaway + "</p>"));
        }
        const row = h("div", "gd-btns center");
        const mk = (t, fn, cls = "quiet") => {
          const b = h("button", "lb " + cls, t);
          b.type = "button";
          b.addEventListener("click", fn);
          row.append(b);
        };
        mk("Replay Grover with a new hidden chest", () => (closePanel(true), openLab(4, { practice: true, skipIntro: true })), "primary");
        mk("Quantum Playground", () => openPlayground());
        mk("Keep exploring", () => closePanel());
        body.append(top, grid, row);
      },
      { cls: "wide" },
    );
  }

  /* ================= Rendering ================= */
  function computeCamera() {
    const m = scene.map;
    const W = m.w * T,
      H = m.h * T;
    const px = player.px + 8,
      py = player.py + 8;
    cam.x = W <= view.w ? (W - view.w) / 2 : Math.max(0, Math.min(W - view.w, px - view.w / 2));
    cam.y = H <= view.h ? (H - view.h) / 2 : Math.max(0, Math.min(H - view.h, py - view.h / 2));
    cam.x = Math.round(cam.x);
    cam.y = Math.round(cam.y);
  }
  function draw() {
    const m = scene.map;
    const inf = info();
    const f = Math.floor(clock * 2.2) % 4;
    ctx.imageSmoothingEnabled = false;
    if (m.kind === "town") {
      ctx.fillStyle = m.snow ? Art.C.snow : Art.C.grass;
      ctx.fillRect(0, 0, view.w, view.h);
    } else {
      ctx.fillStyle = "#14101c";
      ctx.fillRect(0, 0, view.w, view.h);
    }
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(inf.frames[f], 0, 0);
    /* Forest beyond the town edges. */
    const objs = [];
    if (m.kind === "town") {
      const x0 = Math.floor(cam.x / T / 2) * 2 - 2,
        y0 = Math.floor(cam.y / T / 2) * 2 - 2;
      for (let y = y0; y < cam.y / T + view.h / T + 2; y += 2)
        for (let x = x0; x < cam.x / T + view.w / T + 2; x += 2) {
          if (x >= 0 && y >= 0 && x < m.w && y < m.h) continue;
          if (m.exits.some((e) => e.y.includes(y) && ((e.side === "east" && x >= m.w) || (e.side === "west" && x < 0)))) {
            ctx.drawImage(roadTile(m, 1, 1), x * T, y * T);
            ctx.drawImage(roadTile(m, 1, 2), (x + 1) * T, y * T);
            ctx.drawImage(roadTile(m, 4, 1), x * T, (y + 1) * T);
            ctx.drawImage(roadTile(m, 4, 2), (x + 1) * T, (y + 1) * T);
            continue;
          }
          objs.push({ y: y * T + 32, draw: () => ctx.drawImage(Art.tree(m.treeKind ?? (m.id === 0 ? 0 : 1)), x * T, y * T - 8) });
        }
    }
    drawRipples(m);
    drawPrints();
    for (const t of m.trees) objs.push({ y: t.y * T + 32, draw: () => ctx.drawImage(Art.tree(t.kind || (m.id === 2 ? 1 : 0)), t.x * T, t.y * T - 8) });
    for (const b of m.buildings) {
      const img = Art.building(b.type, b.w, b.h, b.accent, b.emblem);
      objs.push({ y: (b.y + b.h) * T, draw: () => drawBuilding(b, img) });
    }
    for (const p of m.props) {
      if (p.decor) continue;
      const img = Art.prop(p.kind, p.variant || 0);
      const x = p.x * T + Math.floor((p.w * T - img.width) / 2),
        y = (p.y + p.h) * T - img.height;
      objs.push({ y: (p.y + p.h) * T - 1, draw: () => (ctx.drawImage(img, x, y), p.statue && drawStatue(p)) });
    }
    for (const l of m.lamps) for (const side of ["a", "b"]) objs.push({ y: (l[side].y + (l[side].h || 1)) * T - 1, draw: () => drawLamp(l, side) });
    for (const q of m.quanta) if (!state.quanta.includes(q.id)) objs.push({ y: q.y * T + 15, draw: () => drawQuanta(q) });
    for (const n of npcs) objs.push({ y: n.py + 16, draw: () => drawPerson(n.sprite, n) });
    if (cat.show) objs.push({ y: cat.py + 15.5, draw: () => drawCatSprite() });
    if (started) objs.push({ y: player.py + 16, draw: () => drawPerson("player", player, true) });
    objs.sort((a, b) => a.y - b.y);
    for (const o of objs) o.draw();
    if (started) tallGrassOver(player);
    for (const n of npcs) tallGrassOver(n);
    drawFlies();
    drawParts();
    drawNotices();
    if (clickMark && clickMark.t > 0) {
      ctx.strokeStyle = "rgba(255,255,255," + Math.min(1, clickMark.t * 2) + ")";
      ctx.strokeRect(clickMark.x * T + 2.5, clickMark.y * T + 2.5, 11, 11);
    }
    if (mode === "world" && started) drawBubble();
    ctx.restore();
    if (m.tint) {
      ctx.fillStyle = m.tint;
      ctx.fillRect(0, 0, view.w, view.h);
    }
    if (m.kind === "room" && m.floor === "dark") {
      ctx.fillStyle = "rgba(40,10,60,0.18)";
      ctx.fillRect(0, 0, view.w, view.h);
    }
    drawGlows();
    drawClouds(m);
    drawWeather(m);
  }

  /* ================= Effects: weather, clouds, footprints, particles, reactions ================= */
  const fx = { parts: [], prints: [], weather: [], clouds: [], notice: new Map(), seen: new Set() };
  const WEATHER = { 0: "petals", 1: "glints", 2: "spores", 3: "snow" };
  function resetFx(m) {
    fx.parts = [];
    fx.prints = [];
    fx.notice.clear();
    fx.seen.clear();
    fx.weather = [];
    fx.clouds = [];
    if (m.kind !== "town") {
      /* Dust motes drifting through the light from the windows. */
      if (m.floor !== "dark") for (let i = 0; i < 10; i++) fx.weather.push({ x: Math.random() * view.w, y: Math.random() * view.h, ph: Math.random() * 6.28, kind: "mote" });
      return;
    }
    const kind = m.weather || WEATHER[m.id];
    const count = { petals: 18, glints: 14, spores: 22, snow: 70 }[kind] || 0;
    for (let i = 0; i < count; i++) fx.weather.push({ x: Math.random() * view.w, y: Math.random() * view.h, ph: Math.random() * 6.28, z: 0.5 + Math.random(), kind });
    if (!m.snow) for (let i = 0; i < 3; i++) fx.clouds.push({ x: Math.random() * m.w * T, y: Math.random() * m.h * T, r: 50 + Math.random() * 40, sp: 4 + Math.random() * 4 });
  }
  function burst(x, y, colors, n = 24, power = 1) {
    if (state.reducedMotion) n = Math.min(n, 6);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        v = (20 + Math.random() * 50) * power;
      fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * power, g: 120, life: 0.8 + Math.random() * 0.7, t: 0, c: colors[i % colors.length], sz: Math.random() < 0.3 ? 2 : 1, spin: Math.random() < 0.5 });
    }
  }
  function celebrate() {
    sfx("collect");
    burst(player.px + 8, player.py - 4, ["#f7d23f", "#f07a3a", "#38a3e6", "#9b6be0", "#5ad88a", "#ffffff"], 60, 1.4);
  }
  /* Called when someone finishes a step: snow keeps footprints, roads and sand kick up dust. */
  function stepFx(ent, fx0, fy0, dir) {
    const t = gAt(scene.map, fx0, fy0);
    if (t === "n" || t === "S") {
      fx.prints.push({ x: fx0 * T, y: fy0 * T, dir, t: t === "n" ? 9 : 4, side: (ent.step || 0) & 1, snow: t === "n" });
      if (fx.prints.length > 60) fx.prints.shift();
    }
    if (state.reducedMotion) return;
    const dust = t === "p" ? (scene.map.snow ? "#f4f9ff" : "#d9b98a") : t === "S" ? "#f2e2ac" : t === "n" ? "#ffffff" : t === "k" ? "#e6fbff" : null;
    if (!dust) return;
    for (let i = 0; i < (t === "n" ? 3 : 2); i++)
      fx.parts.push({ x: ent.px + 4 + Math.random() * 8, y: ent.py + 14, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 8, g: 10, life: 0.45, t: 0, c: dust, sz: 1 });
  }
  function updateFx(dt) {
    for (const p of fx.parts) {
      p.t += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    fx.parts = fx.parts.filter((p) => p.t < p.life);
    for (const pr of fx.prints) pr.t -= dt;
    fx.prints = fx.prints.filter((pr) => pr.t > 0);
    for (const [id, t] of fx.notice) fx.notice.set(id, t - dt);
    /* Townsfolk turn and react the first time you come close. */
    if (mode === "world" && started)
      for (const n of npcs) {
        if (fx.seen.has(n.id) || n.moving) continue;
        if (Math.abs(n.x - player.x) + Math.abs(n.y - player.y) <= 2) {
          fx.seen.add(n.id);
          fx.notice.set(n.id, 0.9);
          const dx = player.x - n.x,
            dy = player.y - n.y;
          n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
          if (n.wander) n.wait = Math.max(n.wait, 2.5);
          sfx("notice");
        }
      }
    const m = scene.map;
    for (const c of fx.clouds) {
      c.x += c.sp * dt;
      if (c.x - c.r > m.w * T) (c.x = -c.r), (c.y = Math.random() * m.h * T);
    }
    for (const w of fx.weather) {
      w.ph += dt;
      if (w.kind === "snow") (w.y += (14 + 16 * w.z) * dt), (w.x += Math.sin(w.ph * 1.3) * 10 * dt - 4 * dt);
      else if (w.kind === "petals") (w.y += 9 * w.z * dt), (w.x += (12 + Math.sin(w.ph) * 10) * dt);
      else if (w.kind === "spores") (w.y -= 5 * w.z * dt), (w.x += Math.sin(w.ph * 0.8) * 6 * dt);
      else if (w.kind === "glints") w.x += 3 * dt;
      else if (w.kind === "mote") (w.y += Math.sin(w.ph * 0.5) * 2 * dt), (w.x += Math.cos(w.ph * 0.3) * 2 * dt);
      if (w.y > view.h + 4) (w.y = -4), (w.x = Math.random() * view.w);
      if (w.y < -4) (w.y = view.h + 4), (w.x = Math.random() * view.w);
      if (w.x > view.w + 4) w.x = -4;
      if (w.x < -4) w.x = view.w + 4;
    }
  }
  function drawPrints() {
    for (const pr of fx.prints) {
      const a = Math.min(1, pr.t / 2) * (pr.snow ? 0.55 : 0.35);
      ctx.fillStyle = pr.snow ? "rgba(140,170,205," + a.toFixed(2) + ")" : "rgba(170,140,80," + a.toFixed(2) + ")";
      const vert = pr.dir === "up" || pr.dir === "down";
      const o = pr.side ? 2 : -2;
      if (vert) ctx.fillRect(pr.x + 7 + o, pr.y + 6, 2, 3), ctx.fillRect(pr.x + 7 - o, pr.y + 11, 2, 3);
      else ctx.fillRect(pr.x + 5, pr.y + 10 + (o > 0 ? 1 : 0), 3, 2), ctx.fillRect(pr.x + 10, pr.y + 12 - (o > 0 ? 1 : 0), 3, 2);
    }
  }
  function drawParts() {
    for (const p of fx.parts) {
      const k = 1 - p.t / p.life;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      ctx.fillStyle = p.c;
      const w = p.spin && Math.floor(p.t * 12) % 2 ? 1 : p.sz;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), w + (p.sz > 1 ? 1 : 0), p.sz);
    }
    ctx.globalAlpha = 1;
  }
  function drawNotices() {
    for (const n of npcs) {
      const t = fx.notice.get(n.id);
      if (!(t > 0)) continue;
      const k = 0.9 - t;
      const pop = k < 0.12 ? Math.round(k * 40) - 4 : 0;
      const x = Math.round(n.px) + 5,
        y = Math.round(n.py) - 22 + pop;
      ctx.fillStyle = "#2a2433";
      ctx.fillRect(x - 1, y - 1, 8, 11);
      ctx.fillStyle = "#f7d23f";
      ctx.fillRect(x, y, 6, 9);
      ctx.fillStyle = "#2a2433";
      ctx.fillRect(x + 2, y + 1, 2, 4);
      ctx.fillRect(x + 2, y + 6, 2, 2);
    }
  }
  function drawClouds(m) {
    if (!fx.clouds.length) return;
    for (const c of fx.clouds) {
      const x = c.x - cam.x,
        y = c.y - cam.y;
      if (x < -c.r * 2 || x > view.w + c.r * 2 || y < -c.r || y > view.h + c.r) continue;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, c.r);
      gr.addColorStop(0, "rgba(20,30,60,0.11)");
      gr.addColorStop(0.7, "rgba(20,30,60,0.06)");
      gr.addColorStop(1, "rgba(20,30,60,0)");
      ctx.fillStyle = gr;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.6, 0.8);
      ctx.translate(-x, -y);
      ctx.fillRect(x - c.r, y - c.r, c.r * 2, c.r * 2);
      ctx.restore();
    }
  }
  function drawWeather(m) {
    if (!fx.weather.length || (state.reducedMotion && m.weather !== "snow")) return;
    for (const w of fx.weather) {
      const x = Math.round(w.x),
        y = Math.round(w.y);
      if (w.kind === "snow") {
        ctx.fillStyle = w.z > 1.1 ? "#ffffff" : "rgba(255,255,255,0.75)";
        ctx.fillRect(x, y, w.z > 1.2 ? 2 : 1, w.z > 1.2 ? 2 : 1);
      } else if (w.kind === "petals") {
        ctx.fillStyle = Math.sin(w.ph * 3) > 0 ? "#f7a8c4" : "#fcd3e1";
        ctx.fillRect(x, y, Math.sin(w.ph * 3) > 0 ? 2 : 1, 1);
      } else if (w.kind === "spores") {
        const a = 0.35 + 0.35 * Math.sin(w.ph * 2);
        ctx.fillStyle = "rgba(196,170,255," + a.toFixed(2) + ")";
        ctx.fillRect(x, y, 1, 1);
      } else if (w.kind === "glints") {
        const a = Math.max(0, Math.sin(w.ph * 1.7));
        if (a > 0.6) {
          ctx.fillStyle = "rgba(255,250,220," + ((a - 0.6) * 2).toFixed(2) + ")";
          ctx.fillRect(x, y, 1, 1);
          if (a > 0.9) ctx.fillRect(x - 1, y, 3, 1), ctx.fillRect(x, y - 1, 1, 3);
        }
      } else if (w.kind === "mote") {
        ctx.fillStyle = "rgba(255,246,214," + (0.25 + 0.25 * Math.sin(w.ph)).toFixed(2) + ")";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  function drawBuilding(b, img) {
    ctx.drawImage(img, b.x * T, b.y * T - 8);
    if (b.type === "tower" && Math.floor(clock * 2) % 2) {
      ctx.fillStyle = "#ff4a6a";
      ctx.fillRect(b.x * T + (b.w * T) / 2 - 1, b.y * T - 9, 2, 2);
    }
    if (scene.map.kind === "town") {
      const q = quest();
      if (q.map === scene.map.id && q.building === b.id) {
        const y = b.y * T - 18 + Math.round(Math.sin(clock * 4) * 2);
        const x = b.door.x * T + 4;
        ctx.fillStyle = "#2a2433";
        ctx.fillRect(x - 1, y - 1, 10, 10);
        ctx.fillStyle = "#f7d23f";
        ctx.fillRect(x, y, 8, 8);
        ctx.fillStyle = "#2a2433";
        ctx.fillRect(x + 3, y + 1, 2, 4);
        ctx.fillRect(x + 3, y + 6, 2, 1);
      }
    }
  }
  function drawPerson(name, ent, isPlayer) {
    const set = Art.person(name);
    const mv = ent.moving;
    let frame = 0;
    if (mv) {
      const k = mv.t / (mv.dur || 0.26);
      frame = k > 0.25 && k < 0.85 ? (ent.step ? 2 : 1) : 0;
    }
    const img = set[ent.dir][frame];
    const x = Math.round(ent.px),
      y = Math.round(ent.py) + 16 - 26;
    ctx.fillStyle = "rgba(20,30,20,0.25)";
    ctx.fillRect(x + 3, y + 24, 10, 2);
    ctx.fillRect(x + 4, y + 23, 8, 4);
    /* Idle: the upper body dips a pixel now and then, staggered per person, so crowds don’t breathe in unison. */
    const seed = ((ent.id || "player").length * 7 + (ent.home ? ent.home.x * 3 + ent.home.y : 0)) % 10;
    const breathe = !mv && !state.reducedMotion && (clock * 1.3 + seed / 10) % 2 > 1.4;
    if (breathe) {
      ctx.drawImage(img, 0, 0, 16, 14, x, y + 1, 16, 14);
      ctx.drawImage(img, 0, 14, 16, 12, x, y + 14, 16, 12);
    } else ctx.drawImage(img, x, y - (mv && frame ? 1 : 0));
  }
  function drawCatSprite() {
    const set = Art.cat();
    const moving = !!cat.moving || !!player.moving;
    const img = set[cat.dir][moving && Math.floor(clock * 8) % 2 ? 1 : 0];
    const x = Math.round(cat.px),
      y = Math.round(cat.py);
    ctx.fillStyle = "rgba(20,30,20,0.22)";
    ctx.fillRect(x + 4, y + 14, 8, 2);
    ctx.drawImage(img, x, y - 1);
  }
  function tallGrassOver(e) {
    const m = scene.map;
    const tx = Math.round(e.px / T),
      ty = Math.round(e.py / T);
    if (gAt(m, tx, ty) !== "G") return;
    const tile = Art.tallGrass(Math.floor(clock * 3) % 2);
    ctx.drawImage(tile, 0, 9, 16, 7, tx * T, ty * T + 9, 16, 7);
  }
  function drawStatue(p) {
    /* A Bloch sphere: ring, equator and a swinging state arrow. */
    const cx = p.x * T + 16,
      cy = (p.y + p.h) * T - 40 + 11;
    const R = 9;
    ctx.fillStyle = "rgba(126,243,255,0.25)";
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#3a4a6a";
    for (let a = 0; a < 6.28; a += 0.2) ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1);
    for (let a = 0; a < 6.28; a += 0.4) ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.3), 1, 1);
    const th = state.reducedMotion ? 0.8 : clock * 0.9;
    const tx = cx + Math.sin(th) * (R - 1),
      ty = cy - Math.cos(th) * (R - 1);
    ctx.fillStyle = "#f2c84a";
    for (let i = 0; i <= 8; i++) ctx.fillRect(Math.round(cx + ((tx - cx) * i) / 8), Math.round(cy + ((ty - cy) * i) / 8), 1, 1);
    ctx.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3);
    ctx.fillStyle = "#38a3e6";
    ctx.fillRect(cx - 1, cy - R - 1, 2, 2);
    ctx.fillStyle = "#f07a3a";
    ctx.fillRect(cx - 1, cy + R - 1, 2, 2);
  }
  function drawLamp(l, side) {
    const s = l[side];
    const st = lampState[l.id];
    const big = l.kind === "lighthouse";
    const img = Art.prop(big ? "lighthouse" : "lamp", st ? 1 : 0);
    const w = (s.w || 1) * T;
    const x = s.x * T + Math.floor((w - img.width) / 2),
      y = (s.y + (s.h || 1)) * T - img.height;
    ctx.drawImage(img, x, y);
    if (st) {
      const col = st.v ? "#f07a3a" : "#38a3e6";
      ctx.fillStyle = col;
      if (big) ctx.fillRect(x + 11, y + 6, 10, 7);
      else ctx.fillRect(x + 4, y + 3, 8, 7);
      glows.push({ x: x + img.width / 2, y: y + (big ? 9 : 6), r: big ? 26 : 16, c: col });
    } else if (!big) {
      const p = (Math.sin(clock * 3 + s.x) + 1) / 2;
      ctx.fillStyle = "rgba(255,255,255," + (0.15 + p * 0.2) + ")";
      ctx.fillRect(x + 4, y + 3, 8, 7);
    }
  }
  function drawQuanta(q) {
    const bob = state.reducedMotion ? 0 : Math.round(Math.sin(clock * 3 + q.x) * 2);
    const x = q.x * T + 8,
      y = q.y * T + 6 + bob;
    ctx.fillStyle = "rgba(20,30,20,0.2)";
    ctx.fillRect(x - 3, q.y * T + 13, 6, 2);
    ctx.fillStyle = "#2a1f4a";
    ctx.fillRect(x - 3, y - 4, 6, 8);
    ctx.fillRect(x - 4, y - 3, 8, 6);
    ctx.fillStyle = "#b59af0";
    ctx.fillRect(x - 2, y - 3, 4, 6);
    ctx.fillRect(x - 3, y - 2, 6, 4);
    ctx.fillStyle = "#e6fbff";
    ctx.fillRect(x - 1, y - 2, 2, 2);
    glows.push({ x, y, r: 12, c: "#9b6be0" });
  }
  const DIGITS = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7] };
  function digit(d, x, y, col) {
    ctx.fillStyle = col;
    DIGITS[d].forEach((row, j) => {
      for (let i = 0; i < 3; i++) if (row & (4 >> i)) ctx.fillRect(x + i, y + j, 1, 1);
    });
  }
  function drawFlies() {
    for (const fl of flies) {
      const t = clock * fl.sp + fl.ph;
      fl.x = fl.ax + Math.sin(t) * 10 + Math.sin(t * 2.3) * 4;
      fl.y = fl.ay + Math.cos(t * 1.3) * 7;
      let col;
      if (fl.v === null) {
        const k = (Math.sin(clock * 3 + fl.ph * 2) + 1) / 2;
        const r = Math.round(56 + (240 - 56) * k),
          g = Math.round(163 + (122 - 163) * k),
          b = Math.round(230 + (58 - 230) * k);
        col = "rgb(" + r + "," + g + "," + b + ")";
      } else col = fl.v ? "#f07a3a" : "#38a3e6";
      const x = Math.round(fl.x),
        y = Math.round(fl.y);
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, 1, 1);
      glows.push({ x: x + 1, y: y + 1, r: fl.v === null ? 6 : 9, c: col });
      if (fl.v !== null && fl.pop > 0) digit(fl.v, x - 1, y - 8, "#ffffff");
    }
  }
  function updateFlies(dt) {
    const px = player.px + 8,
      py = player.py + 4;
    for (const fl of flies) {
      const d = Math.hypot(fl.x - px, fl.y - py);
      if (fl.pop > 0) fl.pop -= dt;
      if (fl.v === null && d < 22 && started && mode === "world") {
        fl.v = Math.random() < 0.5 ? 0 : 1;
        fl.pop = 1.2;
        fl.until = 5 + Math.random() * 3;
        state.fireflies++;
        sfx("collapse");
        if (state.fireflies === 1) setTimeout(() => toast("You looked, and a firefly picked 0 or 1. That’s measurement!"), 300);
      } else if (fl.v !== null && d > 40) {
        fl.until -= dt;
        if (fl.until <= 0) fl.v = null;
      }
    }
  }
  function drawRipples(m) {
    if (!m.ripples || m.ripples.length < 2 || state.reducedMotion) return;
    const [a, b] = m.ripples;
    const t = clock * 3.2;
    const x0 = Math.max(0, Math.floor(cam.x / T)),
      y0 = Math.max(0, Math.floor(cam.y / T));
    const x1 = Math.min(m.w - 1, Math.ceil((cam.x + view.w) / T)),
      y1 = Math.min(m.h - 1, Math.ceil((cam.y + view.h) / T));
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        if (m.ground[ty][tx] !== "w") continue;
        for (let sy = 0; sy < 16; sy += 2)
          for (let sx = 0; sx < 16; sx += 2) {
            const x = tx + sx / 16,
              y = ty + sy / 16;
            const d1 = Math.hypot(x - a.x, y - a.y),
              d2 = Math.hypot(x - b.x, y - b.y);
            const v = Math.cos(d1 * 4 - t) + Math.cos(d2 * 4 - t);
            if (v > 1.25) {
              ctx.fillStyle = "rgba(230,248,255," + ((v - 1.25) * 0.55).toFixed(2) + ")";
              ctx.fillRect(tx * T + sx, ty * T + sy, 2, 2);
            } else if (v < -1.4) {
              ctx.fillStyle = "rgba(20,60,140,0.18)";
              ctx.fillRect(tx * T + sx, ty * T + sy, 2, 2);
            }
          }
      }
    for (const s of [a, b]) {
      const r = (clock * 6) % 8;
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillRect(s.x * T - 1, s.y * T - 1, 2, 2);
      ctx.strokeStyle = "rgba(255,255,255," + (0.5 - r / 16).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(s.x * T, s.y * T, r + 1, 0, 7);
      ctx.stroke();
    }
  }
  let glows = [];
  function drawGlows() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const m = scene.map;
    for (const p of m.props)
      if (p.kind === "crystal") glows.push({ x: p.x * T + 8, y: p.y * T + 4, r: 14 + Math.sin(clock * 2 + p.x) * 2, c: "#7e5fe0" });
    for (const g of glows) {
      const x = g.x - cam.x,
        y = g.y - cam.y;
      if (x < -40 || y < -40 || x > view.w + 40 || y > view.h + 40) continue;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, g.r);
      gr.addColorStop(0, hexA(g.c, 0.45));
      gr.addColorStop(1, hexA(g.c, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(x - g.r, y - g.r, g.r * 2, g.r * 2);
    }
    ctx.restore();
    glows = [];
  }
  function hexA(c, a) {
    if (c.startsWith("rgb(")) return c.replace("rgb(", "rgba(").replace(")", "," + a + ")");
    const n = parseInt(c.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function drawBubble() {
    if (player.moving) return;
    const t = target();
    if (!t) return;
    const f = facing();
    let x = f.x * T + 4,
      y = f.y * T - 18;
    if (t.npc) (x = t.npc.px + 4), (y = t.npc.py - 20);
    y += Math.round(Math.sin(clock * 6));
    ctx.fillStyle = "#2a2433";
    ctx.fillRect(x - 1, y - 1, 10, 11);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, 8, 9);
    ctx.fillStyle = "#2a2433";
    if (t.npc || t.cat) {
      /* Speech dots. */
      ctx.fillRect(x + 1, y + 4, 2, 2);
      ctx.fillRect(x + 5, y + 4, 2, 2);
    } else {
      /* Exclamation mark. */
      ctx.fillRect(x + 3, y + 1, 2, 4);
      ctx.fillRect(x + 3, y + 6, 2, 2);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 3, y + 9, 2, 2);
  }

  /* ================= Layout ================= */
  function resize() {
    const stage = $("stage");
    const w = stage.clientWidth,
      hgt = stage.clientHeight;
    /* Each game pixel must cover a whole number of *device* pixels, or a 125%/150%
     * Windows display scale smears the pixel art. */
    const dpr = window.devicePixelRatio || 1;
    const dev = Math.max(2, Math.round(Math.min((w * dpr) / 300, (hgt * dpr) / 190)));
    const scale = dev / dpr;
    view.scale = scale;
    view.w = Math.ceil((w * dpr) / dev);
    view.h = Math.ceil((hgt * dpr) / dev);
    canvas.width = view.w;
    canvas.height = view.h;
    canvas.style.width = view.w * scale + "px";
    canvas.style.height = view.h * scale + "px";
    ctx.imageSmoothingEnabled = false;
    document.documentElement.style.setProperty("--px", scale + "px");
  }
  window.addEventListener("resize", resize);
  /* Re-fit when the page is dragged to a screen with a different pixel density. */
  (function watchDpr() {
    const mq = matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    mq.addEventListener("change", () => (resize(), watchDpr()), { once: true });
  })();
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => music());

  /* ================= Android app hooks ================= */
  /* Back button: close whatever is open, the same as Escape. At the title screen, leave the app. */
  window.__qqBack = () => {
    if (mode === "title") return false;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return true;
  };
  /* App sent to the background: save, silence, and stop the audio clock so it costs no battery. */
  window.__qqPause = () => {
    appPaused = true;
    held.clear();
    padDir = null;
    if (started) save(true);
    music();
    const c = GA.unlock && GA.ctx;
    if (c && c.state === "running") c.suspend();
  };
  window.__qqResume = () => {
    appPaused = false;
    last = performance.now();
    music();
  };

  /* ================= Main loop ================= */
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    tick(dt);
    requestAnimationFrame(frame);
  }
  function tick(dt) {
    clock += dt;
    if (bumpCool > 0) bumpCool -= dt;
    if (clickMark) clickMark.t -= dt;
    for (const id in lampState) {
      lampState[id].t -= dt;
      if (lampState[id].t <= 0) delete lampState[id];
    }
    if (mode === "title") {
      /* A still backdrop centred on the plaza: panning in whole game pixels judders at high zoom. */
      player.px = 14 * T - 8;
      player.py = 11 * T;
      updateFx(dt);
    } else if (mode !== "lab") {
      updateMovers(dt);
      updateFlies(dt);
      updateFx(dt);
      typeTick(dt);
      stillTime += dt;
      autosave += dt;
      if (autosave > 30 && mode === "world") (autosave = 0), save(true);
    }
    if (mode !== "lab") {
      computeCamera();
      draw();
      updateArrow();
      updatePrompt();
    }
  }

  /* ================= Title & start ================= */
  function titleStart() {
    if (mode !== "title") return;
    const saveData = loadSave();
    if (saveData) $("btn-continue").focus();
    else $("btn-new").focus();
  }
  function showNames() {
    mode = "names";
    $("title").hidden = true;
    $("names").hidden = false;
    $("in-player").focus();
  }
  const NAME_IDEAS = ["Alex", "Sam", "Rio", "Ada", "Kai", "Noor", "Jun", "Mila", "Theo", "Zara", "Ravi", "Lena"];
  function dice(input) {
    input.value = NAME_IDEAS[Math.floor(Math.random() * NAME_IDEAS.length)];
    sfx("select");
  }
  function startNew() {
    const p = $("in-player").value.trim().slice(0, 12) || "Alex";
    const r = $("in-rival").value.trim().slice(0, 12) || "Nova";
    state = defaults();
    state.player = p;
    state.rival = r;
    $("names").hidden = true;
    started = true;
    document.body.classList.add("playing");
    mode = "world";
    applySettings();
    fade(async () => {
      place("room", "home", 5, 4, "down");
    }).then(async () => {
      await say([
        { name: "", text: "Hilbert Hollow. A quiet town where the world is quantum underneath." },
        { name: "Mum", sprite: "mum", text: fill("Morning, {P}! Prof. Schrödinger called. He has something for you at his lab, just north of here.") },
        { name: "Mum", sprite: "mum", text: "New here? Open the MENU and read How to Play. Or just follow the arrow at the top of the screen!" },
      ]);
      save(true);
    });
  }
  function resume(imported) {
    const s = imported || loadSave() || state;
    state = s;
    $("title").hidden = true;
    started = true;
    document.body.classList.add("playing");
    mode = "world";
    applySettings();
    const sc = state.scene;
    if (sc.kind === "room") {
      const town = sc.town || 0;
      prepare(towns[town]);
      scene.town = town;
    }
    fade(() => place(sc.kind, sc.id, state.x, state.y, state.dir || "down"));
    setTimeout(() => toast("Welcome back, " + state.player + "!"), 500);
  }

  /* ================= Boot ================= */
  function init() {
    initAudio();
    $("quest-arrow").innerHTML = '<i class="ar-s">' + pixelIcon(ICONS.arrow, "#f7d23f") + '</i><i class="ar-d">' + pixelIcon(ICONS.arrowDiag, "#f7d23f") + "</i>";
    const hero = window.GameAssets && window.GameAssets.images && window.GameAssets.images.newton_awake;
    if (hero) document.querySelector(".hero-cat").style.backgroundImage = "url(" + hero + ")";
    resize();
    setupPad();
    const saved = loadSave();
    if (saved) {
      $("btn-continue").hidden = false;
      $("continue-info").textContent = saved.player + " · " + saved.completed.slice(0, 5).filter(Boolean).length + "/5 badges";
      state.music = saved.music;
      state.sound = saved.sound;
    }
    $("btn-new").addEventListener("click", () => (sfx("select"), showNames()));
    $("btn-continue").addEventListener("click", () => (sfx("select"), resume()));
    $("btn-howto").addEventListener("click", () => openHowTo());
    $("dice-p").addEventListener("click", () => dice($("in-player")));
    $("dice-r").addEventListener("click", () => dice($("in-rival")));
    $("names-go").addEventListener("click", startNew);
    $("names-back").addEventListener("click", () => {
      $("names").hidden = true;
      $("title").hidden = false;
      mode = "title";
    });
    $("menu-btn").addEventListener("click", () => (mode === "menu" ? closeMenu() : openMenu()));
    $("sound-btn").addEventListener("click", () => {
      const on = !(state.music || state.sound);
      state.music = on;
      state.sound = on;
      applySettings();
      if (started) save(true);
    });
    $("quest").addEventListener("click", () => $("quest").classList.toggle("open"));
    $("help-btn").addEventListener("click", () => (mode === "world" || mode === "title" ? openHowTo() : null));
    /* Title backdrop: drift across Hilbert Hollow. */
    scene.kind = "town";
    scene.map = towns[0];
    scene.town = 0;
    spawn();
    prepare(towns[0]);
    updateHUD();
    updateSoundButton();
    requestAnimationFrame(frame);
    document.body.classList.add("ready");
  }
  init();
  /* Read-only handle for automated tests and the browser console. */
  window.QQ = { get state() { return state; }, get mode() { return mode; }, get scene() { return scene; }, get player() { return player; }, blocked: (x, y) => blocked(x, y, player), walkTo, interact, openLab, advance: (s) => { for (let i = 0; i < s * 60; i++) tick(1 / 60); } };
})();
