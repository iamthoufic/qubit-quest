/* Regenerates the README screenshots in docs/screenshots/.
 * Needs Chrome or Edge (set CHROME=path to override) and `npm run dev` running.
 * Uses the DevTools protocol directly, so there are no npm dependencies.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "docs/screenshots");
const url = process.env.URL || "http://localhost:4173/";
const port = 9333;
const candidates = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const chrome = candidates.find((p) => fs.existsSync(p));
if (!chrome) throw new Error("Chrome not found. Set CHROME=/path/to/chrome.");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "qq-shots-"));
const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (pending.has(msg.id)) pending.get(msg.id)(msg), pending.delete(msg.id);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, (m) => (m.error ? reject(new Error(method + ": " + m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const run = async (js) => {
  const r = await send("Runtime.evaluate", { expression: `(async () => { ${js} })()`, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "script error");
  return r.result.value;
};
async function size(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}
/* Loads the game with a prepared save, then continues it. */
async function load(save) {
  await send("Page.navigate", { url });
  await sleep(800);
  await run(`localStorage.clear(); ${save ? `localStorage.setItem("qubit-quest.v2", ${JSON.stringify(JSON.stringify(save))});` : ""}`);
  await send("Page.reload");
  await sleep(1200);
  if (save) {
    await run(`document.getElementById("btn-continue").click();`);
    await sleep(4200);
  }
}
async function shot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(data, "base64"));
  console.log("saved docs/screenshots/" + name + ".png");
}
const save = (extra) => ({
  v: 2,
  player: "Alex",
  rival: "Nova",
  intro: true,
  completed: [true, true, false, false, false, false],
  answers: [true, true, null, null, null, null],
  scene: { kind: "town", id: 0, town: 0 },
  x: 14,
  y: 12,
  dir: "up",
  quanta: [],
  fireflies: 3,
  lampTries: 0,
  lampMatch: 0,
  shots: 0,
  guardMoved: false,
  ended: false,
  sound: false,
  music: false,
  textSpeed: 3,
  largeText: false,
  reducedMotion: false,
  seenHowTo: true,
  ...extra,
});
const click = (sel) => `document.querySelector(${JSON.stringify(sel)}).click();`;
const wait = (ms) => `await new Promise((r) => setTimeout(r, ${ms}));`;

fs.mkdirSync(out, { recursive: true });
try {
  await size(1280, 720);
  await load(null);
  await sleep(1500);
  await shot("title");

  await load(save({ x: 14, y: 11, dir: "right" }));
  await run(`QQ.interact(); ${wait(600)}`);
  await shot("town");

  await load(save({ scene: { kind: "town", id: 1, town: 1 }, x: 18, y: 12, dir: "left", completed: [true, true, true, true, false, false] }));
  await shot("entanglement-bay");

  await load(save({ scene: { kind: "room", id: "professor", town: 0 }, x: 6, y: 5, dir: "up" }));
  await shot("lab-interior");

  await run(`QQ.openLab(1, { skipIntro: true }); ${wait(100)} ${click("[data-gate=H]")} ${click("[data-action=run]")} ${wait(1600)}`);
  await shot("lab-superposition");

  await run(`${click("[data-action=close]")} QQ.openLab(2, { skipIntro: true }); ${wait(100)} ${click("[data-gate=H]")} ${click("[data-gate=CNOT]")} ${click("[data-action=run]")} ${wait(1600)}`);
  await shot("lab-entanglement");

  await run(`${click("[data-action=close]")} QQ.openLab(5, { skipIntro: true }); ${wait(100)} ${click("[data-action=lens][data-b=X]")} ${click("[data-action=bb-clear]")} ${wait(700)} ${click("[data-action=bb-eve]")} ${wait(900)}`);
  await shot("tower-bb84");

  await run(`${click("[data-action=close]")} document.dispatchEvent(new KeyboardEvent("keydown", { key: "g" })); ${wait(100)} ${click("[data-g=H]")} ${wait(50)} document.querySelector(".gd-btns .lb").click(); ${wait(300)}`);
  await shot("gate-guide");

  await size(390, 844, true);
  await load(save({ x: 13, y: 12, dir: "down" }));
  await shot("mobile-world");
  await run(`QQ.openLab(3, { skipIntro: true }); ${wait(100)} ${click("[data-gate=H]")} ${click("[data-gate=Z]")} ${click("[data-gate=H]")} ${click("[data-action=run]")} ${wait(1600)}`);
  await shot("mobile-lab");
} finally {
  ws.close();
  proc.kill();
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
