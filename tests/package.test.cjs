"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("The single file embeds everything and needs no network", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/\/\* (?:STYLES|SCRIPTS) \*\//.test(html));
  assert.ok(!/%%FONT_/.test(html), "fonts were inlined");
  assert.ok(!/<script[^>]*\ssrc=|<link[^>]*\srel="stylesheet"/i.test(html));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)[^"')\s]+\.(?:js|css|png|mp3|woff2?)/i.test(html), "no remote assets");
  for (const type of ["font/woff2", "image/png", "audio/mpeg"]) assert.ok(html.includes("data:" + type + ";base64,"), type);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0][1]));
});

test("No third-party game sprites ship in the build", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/firered|pokefirered|prof_oak|red_normal/i.test(html));
});

test("Vercel publishes the static distribution", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.equal(config.outputDirectory, "dist");
  assert.equal(config.buildCommand, "npm run build");
});

test("The web build is small and loads the optional MP3s from cacheable files", () => {
  const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
  assert.ok(Buffer.byteLength(html) < 600 * 1024, "dist/index.html stays light");
  assert.ok(!html.includes("data:audio/mpeg"), "no inlined music on the web");
  const files = fs.readdirSync(path.join(root, "dist/audio"));
  for (const k of ["town", "lab"]) {
    const f = files.find((x) => x.startsWith(k + "."));
    assert.ok(f && html.includes("audio/" + f), k + " track is referenced");
  }
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.doesNotThrow(() => new vm.Script(scripts[0][1]));
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.ok(config.headers.some((h) => h.source.startsWith("/audio/")), "audio is cached long-term");
});

test("Every song in the score is eight full bars", () => {
  const src = fs.readFileSync(path.join(root, "src/audio.js"), "utf8");
  const songs = [...src.matchAll(/^    (\w+): \{[\s\S]*?mel: "([^"]+)"/gm)];
  assert.ok(songs.length >= 7);
  for (const [, name, mel] of songs) assert.equal(mel.trim().split(/\s+/).length, 64, name);
});
