/* Packs the game into one self-contained HTML file: styles, scripts, fonts,
 * Newton's sprites and the music are all inlined. Output: index.html and dist/index.html.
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

const assets = {
  images: {
    newton_awake: dataUri("assets/newton-awake.png", "image/png"),
    newton_asleep: dataUri("assets/newton-asleep.png", "image/png"),
  },
  audio: {
    town: dataUri("assets/provided/music/01_hilbert_hollow_town.mp3", "audio/mpeg"),
    lab: dataUri("assets/provided/music/02_gym_duel_battle.mp3", "audio/mpeg"),
    badge: dataUri("assets/provided/music/03_badge_fanfare.mp3", "audio/mpeg"),
  },
};
const scripts = [
  "window.GameAssets = " + JSON.stringify(assets) + ";",
  ...["src/quantum.js", "src/art.js", "src/world.js", "src/labs.js", "src/game.js"].map(read),
].join("\n;\n");

const html = read("src/shell.html")
  .replace("/* STYLES */", () => css)
  .replace("/* SCRIPTS */", () => scripts.replace(/<\/script/gi, "<\\/script"));

fs.writeFileSync(path.join(root, "index.html"), html);
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/index.html"), html);
console.log(`Built index.html and dist/index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB, self-contained).`);
