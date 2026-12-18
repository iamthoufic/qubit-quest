/* Map sanity: everything sits on the map, nothing overlaps, and every door,
 * mentor, quanta and exit can be reached on foot. Mirrors the engine's solid rules. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sandbox = { Art: { CAST: {} }, Math, JSON, Object, Array };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/world.js"), "utf8"), sandbox);
const { towns, rooms, facts } = sandbox.World;

function solidGrid(m) {
  const s = Array.from({ length: m.h }, () => Array(m.w).fill(false));
  const owner = Array.from({ length: m.h }, () => Array(m.w).fill(null));
  const mark = (x, y, w, h, who) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        assert.ok(i >= 0 && j >= 0 && i < m.w && j < m.h, m.name + ": " + who + " off the map at " + i + "," + j);
        if (who !== "tree" && owner[j][i] && owner[j][i] !== "tree") assert.fail(m.name + ": " + who + " overlaps " + owner[j][i] + " at " + i + "," + j);
        s[j][i] = true;
        owner[j][i] = owner[j][i] || who;
      }
  };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y][x] === "w") s[y][x] = true;
  for (const t of m.trees) mark(t.x, t.y, 2, 2, "tree");
  for (const b of m.buildings) {
    mark(b.x, b.y, b.w, b.h, b.id);
    b.door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.h - 1 };
    s[b.door.y][b.door.x] = false;
  }
  for (const p of m.props) if (!p.decor) mark(p.x, p.y, p.w || 1, p.h || 1, p.kind + "@" + p.x + "," + p.y);
  for (const l of m.lamps) for (const k of ["a", "b"]) mark(l[k].x, l[k].y, l[k].w || 1, l[k].h || 1, "lamp");
  if (m.kind === "room") {
    m.door = { x: Math.floor(m.w / 2), y: m.h - 1 };
    for (let x = 0; x < m.w; x++) (s[0][x] = true), (s[1][x] = true), (s[m.h - 1][x] = x !== m.door.x);
  }
  for (const n of m.npcs) {
    assert.ok(!s[n.y][n.x], m.name + ": " + n.id + " stands inside something at " + n.x + "," + n.y);
    /* The tower guard steps aside once the player has five badges. */
    if (n.id !== "guard") s[n.y][n.x] = true;
  }
  return s;
}
function reach(m, s, start) {
  const seen = new Set([start.join()]);
  const q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || s[ny][nx] || seen.has(nx + "," + ny)) continue;
      seen.add(nx + "," + ny);
      q.push([nx, ny]);
    }
  }
  return seen;
}
const adjacent = (seen, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(x + dx + "," + (y + dy)));

test("Towns: every door, person, sign, lamp, quanta and exit is reachable", () => {
  for (const m of towns) {
    const s = solidGrid(m);
    const start = m.exits[0].side === "west" ? [m.exits[0].at.x, m.exits[0].at.y] : [m.buildings[0].x + 3, m.buildings[0].y + m.buildings[0].h];
    const seen = reach(m, s, start);
    for (const b of m.buildings) assert.ok(seen.has(b.door.x + "," + (b.door.y + 1)), m.name + ": door of " + b.id);
    for (const n of m.npcs) assert.ok(adjacent(seen, n.x, n.y), m.name + ": can talk to " + n.id);
    for (const p of m.props) if (p.text || p.statue) assert.ok([...Array(p.w || 1).keys()].some((i) => adjacent(seen, p.x + i, p.y) || adjacent(seen, p.x + i, p.y + (p.h || 1) - 1)), m.name + ": can read " + p.kind + "@" + p.x + "," + p.y);
    for (const l of m.lamps) for (const k of ["a", "b"]) assert.ok(adjacent(seen, l[k].x, l[k].y + (l[k].h || 1) - 1) || adjacent(seen, l[k].x + 1, l[k].y), m.name + ": lamp " + l.id + k);
    for (const q of m.quanta) assert.ok(seen.has(q.x + "," + q.y), m.name + ": quanta " + q.id);
    for (const e of m.exits) assert.ok(e.y.some((y) => seen.has((e.side === "east" ? m.w - 1 : 0) + "," + y)), m.name + ": exit " + e.side);
    for (const b of m.buildings) assert.ok(rooms[b.room], m.name + ": room for " + b.id);
  }
});

test("Rooms: every mentor and object can be reached from the door", () => {
  for (const r of Object.values(rooms)) {
    const s = solidGrid(r);
    const seen = reach(r, s, [r.door.x, r.door.y - 1]);
    for (const n of r.npcs) assert.ok(adjacent(seen, n.x, n.y), r.name + ": can talk to " + n.id);
    for (const p of r.props) if (p.text && !p.decor) assert.ok([...Array(p.w || 1).keys()].some((i) => adjacent(seen, p.x + i, p.y)), r.name + ": can inspect " + p.kind);
  }
});

test("Each lab has exactly one mentor, and there are twelve quantum facts", () => {
  const labs = Object.values(rooms).flatMap((r) => r.npcs.filter((n) => n.lab !== undefined).map((n) => n.lab));
  assert.deepEqual(labs.sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  const ids = towns.flatMap((t) => t.quanta.map((q) => q.id));
  assert.equal(new Set(ids).size, 12);
  assert.equal(Object.keys(facts).length, 12);
  for (const id of ids) assert.ok(facts[id], id);
});

test("Roads connect the four towns both ways", () => {
  assert.equal(towns.length, 4);
  for (const m of towns)
    for (const e of m.exits) {
      const back = towns[e.to].exits.find((x) => x.to === m.id);
      assert.ok(back, m.name + " → " + towns[e.to].name + " has a road back");
      assert.notEqual(back.side, e.side);
    }
  const peaks = towns[3];
  assert.ok(peaks.snow && peaks.ground.flat().every((t) => "npk".includes(t)), "Coherence Peaks is all snow, road and ice");
});
