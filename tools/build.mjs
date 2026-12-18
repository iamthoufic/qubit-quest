/* Packs the game. index.html is one self-contained file (styles, scripts, fonts,
 * sprites and the optional MP3 soundtrack inlined). dist/ is the same game for the
 * web, with the MP3s split out so the page loads fast.
 */
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const dataUri = (p, type) => `data:${type};base64,${fs.readFileSync(path.join(root, p)).toString("base64")}`;

const css = (read("src/style.css") + "\n" + read("src/labs.css"))
  .replaceAll("%%FONT_PIXELIFY%%", dataUri("assets/fonts/pixelify.woff2", "font/woff2"))
  .replaceAll("%%FONT_PRESSSTART%%", dataUri("assets/fonts/pressstart.woff2", "font/woff2"))
  .replaceAll("%%FONT_DIGITS%%", dataUri("assets/fonts/jersey10-digits.woff2", "font/woff2"));

import crypto from "node:crypto";
const MUSIC = { town: "assets/provided/music/01_hilbert_hollow_town.mp3", lab: "assets/provided/music/02_gym_duel_battle.mp3" };
const images = {
  newton_awake: dataUri("assets/newton-awake.png", "image/png"),
  newton_asleep: dataUri("assets/newton-asleep.png", "image/png"),
};
const code = ["src/quantum.js", "src/art.js", "src/audio.js", "src/world.js", "src/labs.js", "src/game.js"].map(read);
function page(audio) {
  const scripts = ["window.GameAssets = " + JSON.stringify({ images, audio }) + ";", ...code].join("\n;\n");
  return read("src/shell.html")
    .replace("/* STYLES */", () => css)
    .replace("/* SCRIPTS */", () => scripts.replace(/<\/script/gi, "<\\/script"));
}

/* index.html: the download edition. One file, works offline, original MP3s embedded. */
const single = page(Object.fromEntries(Object.entries(MUSIC).map(([k, p]) => [k, dataUri(p, "audio/mpeg")])));
fs.writeFileSync(path.join(root, "index.html"), single);

/* dist/: the web edition. The page stays small; the optional MP3s are separate,
 * content-hashed files fetched only if a player switches to the original soundtrack. */
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "audio"), { recursive: true });
const urls = {};
for (const [k, p] of Object.entries(MUSIC)) {
  const buf = fs.readFileSync(path.join(root, p));
  const name = k + "." + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10) + ".mp3";
  fs.writeFileSync(path.join(dist, "audio", name), buf);
  urls[k] = "audio/" + name;
}
const web = page(urls);
fs.writeFileSync(path.join(dist, "index.html"), web);
const mb = (s) => (Buffer.byteLength(s) / 1024 / 1024).toFixed(2) + " MB";
console.log("Built index.html (" + mb(single) + ", self-contained) and dist/index.html (" + mb(web) + ", music loaded on demand).");
