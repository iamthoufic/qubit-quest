/* Qubit Quest — original pixel art, drawn in code.
 * Every tile, building, prop and character here is procedural, so the game ships
 * no third-party sprites. Shapes are filled first, then given a 1px dark outline,
 * the way handheld-era sprites are built.
 */
(function (global) {
  "use strict";
  const cache = new Map();

  function make(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    return [c, g];
  }
  function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    const [r, g, b] = rgb(hex);
    const f = (v) =>
      Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return "#" + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Paints a 1px outline around every opaque pixel. */
  function outline(c, color) {
    const { width: w, height: h } = c;
    /* Read pixels from a throwaway canvas so the sprite itself stays GPU-friendly. */
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const g = tmp.getContext("2d", { willReadFrequently: true });
    g.drawImage(c, 0, 0);
    const src = g.getImageData(0, 0, w, h);
    const out = g.getImageData(0, 0, w, h);
    const [r, gg, b] = rgb(color);
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src.data[(y * w + x) * 4 + 3]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (A(x, y) > 0) continue;
        if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) {
          const i = (y * w + x) * 4;
          out.data[i] = r;
          out.data[i + 1] = gg;
          out.data[i + 2] = b;
          out.data[i + 3] = 255;
        }
      }
    g.putImageData(out, 0, 0);
    const cg = c.getContext("2d");
    cg.clearRect(0, 0, w, h);
    cg.drawImage(tmp, 0, 0);
    return c;
  }
  function mirror(c) {
    const [m, g] = make(c.width, c.height);
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return m;
  }
  function pen(g) {
    return {
      r(x, y, w, h, c) {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
      },
      p(x, y, c) {
        g.fillStyle = c;
        g.fillRect(x, y, 1, 1);
      },
    };
  }

  /* ---------------- Palette ---------------- */
  const C = {
    ink: "#2a2433",
    grass: "#8cd16b",
    grassD: "#64ad55",
    grassL: "#b6e98c",
    tall: "#5fb25a",
    tallD: "#3f8a45",
    path: "#ead79d",
    pathD: "#cdb478",
    pathL: "#f6e9bf",
    water: "#5ea9ee",
    waterD: "#3f86d1",
    waterL: "#bfe3ff",
    sand: "#f2e2ac",
    stone: "#d9d6cc",
    stoneD: "#b4afa3",
    leaf: "#3f9b4a",
    leafD: "#2a6f39",
    leafL: "#6cc461",
    trunk: "#8a5a32",
    snow: "#eaf3fb",
    snowD: "#c9dcef",
    snowL: "#ffffff",
    ice: "#a8d8f0",
    iceD: "#6fa8cc",
    iceL: "#bfe6f8",
    q0: "#38a3e6",
    q1: "#f07a3a",
    glow: "#7ef3ff",
    violet: "#9b6be0",
  };

  /* ---------------- Characters ---------------- */
  const SKIN = { light: "#f9cfa0", tan: "#e3a874", brown: "#b97a4a", deep: "#8a5634" };
  /* Hair, outfit and accessory choices compose into a full 3-direction walk cycle. */
  const CAST = {
    player: { skin: SKIN.light, hair: "#4a2f22", style: "cap", hat: "#2bb7a6", top: "#f2884a", pants: "#2c4a5c", shoes: "#f4f4f4" },
    rival: { skin: SKIN.light, hair: "#a3512a", style: "spiky", top: "#7451a8", pants: "#2e2c48", shoes: "#d93a3a", scarf: "#f7c83a" },
    schrodinger: { skin: SKIN.light, hair: "#e9e9ee", style: "bald", top: "#4a7fc0", coat: "#f6f6f8", pants: "#5a5a66", shoes: "#3a3a44", glasses: true, tie: "#3a64a8", mustache: true },
    planck: { skin: SKIN.light, hair: "#c9c9cf", style: "bald", top: "#f3f3f3", coat: "#33333f", pants: "#2a2a34", shoes: "#1f1f26", tie: "#a62e8f", mustache: true },
    heisenberg: { skin: SKIN.light, hair: "#ddb04a", style: "short", top: "#f3f3f3", coat: "#8b6a58", pants: "#4a3a30", shoes: "#2a2420", tie: "#f3f3f3" },
    einstein: { skin: SKIN.light, hair: "#f4f4f6", style: "wild", top: "#f3f3f3", coat: "#9393ab", pants: "#5a4030", shoes: "#4a3020", mustache: true },
    feynman: { skin: SKIN.light, hair: "#3d2b20", style: "curly", top: "#95c46b", pants: "#b89a72", shoes: "#4a3a2a" },
    grover: { skin: SKIN.brown, hair: "#1f1f24", style: "short", top: "#ecc35f", pants: "#2c2c38", shoes: "#18181e", glasses: true, tie: "#1f9a94" },
    eve: { skin: "#d9c6e6", hair: "#4a2470", style: "hood", top: "#4a2470", pants: "#4a2470", shoes: "#24122f", robe: true, eyes: "#ff4a6a" },
    listener: { skin: SKIN.light, hair: "#3b3b4a", style: "phones", phones: "#f2426a", top: "#6f7884", pants: "#25252c", shoes: "#16161b" },
    gardener: { skin: SKIN.tan, hair: "#7a3b22", style: "straw", hat: "#e7c46f", top: "#e05d77", pants: "#5a7a3a", shoes: "#5a3a22", dress: true },
    kid: { skin: SKIN.light, hair: "#5a3420", style: "short", top: "#f4d03f", pants: "#3a6ab8", shoes: "#e04a4a" },
    mail: { skin: SKIN.brown, hair: "#24242a", style: "cap", hat: "#3a64b8", top: "#5a88d8", pants: "#2a3a68", shoes: "#18181e", scarf: "#f2c84a" },
    bloch: { skin: SKIN.light, hair: "#8a6a4a", style: "short", top: "#d8e4f4", coat: "#f6f6f8", pants: "#4a4a5a", shoes: "#2a2a34", glasses: true, tie: "#c84a4a" },
    fisher: { skin: SKIN.tan, hair: "#6a6a6a", style: "sailor", hat: "#f4f4f4", top: "#3a6ab8", pants: "#e8dcb8", shoes: "#5a3a22", mustache: true },
    grandma: { skin: SKIN.light, hair: "#d8d8de", style: "bun", top: "#a86ab8", pants: "#7a4a8a", shoes: "#4a2a4a", dress: true, glasses: true },
    bell: { skin: SKIN.light, hair: "#c87a3a", style: "short", top: "#4aa86a", coat: "#2f5f4a", pants: "#3a3a3a", shoes: "#202020", glasses: true, mustache: true },
    sailor: { skin: SKIN.deep, hair: "#18181e", style: "beanie", hat: "#e04a4a", top: "#f4f4f4", pants: "#2a3a68", shoes: "#18181e", stripes: "#3a64b8" },
    barista: { skin: SKIN.tan, hair: "#2a1e18", style: "pony", top: "#f4f4f4", pants: "#3a2a22", shoes: "#18181e", apron: "#6a8a4a", dress: false },
    twin: { skin: SKIN.light, hair: "#e0a83a", style: "pony", top: "#f28aa8", pants: "#5a4a8a", shoes: "#f4f4f4", dress: true },
    shor: { skin: SKIN.tan, hair: "#3a3a40", style: "short", top: "#f3f3f3", coat: "#4a6a9a", pants: "#2a2a34", shoes: "#1f1f26", glasses: true, beard: true },
    sage: { skin: SKIN.deep, hair: "#ececec", style: "bald", top: "#c8a05a", pants: "#8a6a3a", shoes: "#4a3420", robe: true, beard: true },
    frost: { skin: SKIN.light, hair: "#3a2a20", style: "beanie", hat: "#5ac8e8", top: "#e8f4fa", pants: "#3a5a8a", shoes: "#2a2a34", scarf: "#5ac8e8" },
    aide: { skin: SKIN.brown, hair: "#24242a", style: "pony", top: "#f6f6f8", coat: "#f6f6f8", pants: "#4a4a5a", shoes: "#2a2a34", glasses: true },
    curie: { skin: SKIN.light, hair: "#6a4a3a", style: "bun", top: "#3a3a44", pants: "#2a2a34", shoes: "#18181e", dress: true },
  };

  function drawPerson(spec, dir, frame) {
    const [c, g] = make(16, 26);
    const { r, p } = pen(g);
    const skin = spec.skin,
      skinD = shade(skin, -0.16),
      hair = spec.hair,
      hairD = shade(hair, -0.28),
      hairL = shade(hair, 0.28),
      top = spec.top,
      topD = shade(top, -0.2),
      outer = spec.coat || top,
      outerD = shade(outer, -0.18),
      pants = spec.pants,
      pantsD = shade(pants, -0.25),
      eye = spec.eyes || "#272430";
    const step = frame === 1 ? 1 : frame === 3 ? 2 : 0;
    const side = dir === "left";
    const back = dir === "up";

    /* Long hair behind the body. */
    if (spec.style === "pony" && !side && back) r(6, 10, 4, 7, hair);
    if (spec.style === "pony" && side) r(11, 6, 3, 8, hairD);

    /* Legs and feet. */
    if (spec.robe) {
      r(4, 19, 8, 5, outer);
      r(3, 22, 10, 2, outerD);
      if (!side) {
        r(4 + (step === 1 ? 0 : 1), 24, 3, 2, spec.shoes);
        r(9 - (step === 2 ? 0 : 1), 24, 3, 2, spec.shoes);
      } else r(step ? 3 : 5, 24, 5, 2, spec.shoes);
    } else if (!side) {
      const lUp = step === 1 ? 1 : 0,
        rUp = step === 2 ? 1 : 0;
      r(5, 20, 3, 4 - lUp, pants);
      r(8, 20, 3, 4 - rUp, pantsD);
      r(4, 24 - lUp, 4, 2, spec.shoes);
      r(8, 24 - rUp, 4, 2, spec.shoes);
      if (spec.dress) r(4, 19, 8, 3, top), r(4, 21, 8, 1, topD);
    } else if (step === 0) {
      r(6, 20, 4, 4, pants);
      r(5, 24, 5, 2, spec.shoes);
      if (spec.dress) r(5, 19, 6, 3, top);
    } else {
      const f = step === 1;
      r(f ? 4 : 9, 20, 3, 4, pantsD);
      r(f ? 9 : 4, 20, 3, 4, pants);
      r(f ? 3 : 9, 24, 4, 2, spec.shoes);
      r(f ? 9 : 3, 24, 4, 2, shade(spec.shoes, -0.15));
      if (spec.dress) r(4, 19, 8, 3, top);
    }

    /* Torso. */
    if (!side) {
      r(4, 14, 8, 6, outer);
      r(11, 14, 1, 6, outerD);
      r(4, 19, 8, 1, outerD);
      if (spec.coat && !back) {
        r(7, 14, 2, 5, top);
        if (spec.tie) r(7, 14, 2, 4, spec.tie), p(7, 14, shade(spec.tie, 0.3));
        r(4, 19, 3, 2, outer);
        r(9, 19, 3, 2, outerD);
      } else if (spec.tie && !back) r(7, 14, 2, 4, spec.tie);
      if (spec.stripes) {
        r(4, 15, 8, 1, spec.stripes);
        r(4, 17, 8, 1, spec.stripes);
      }
      if (spec.apron && !back) r(5, 15, 6, 5, spec.apron);
      if (spec.robe) r(4, 14, 8, 6, outer), r(10, 14, 2, 6, outerD);
      /* Arms swing opposite to the legs. */
      const la = step === 2 ? 1 : 0,
        ra = step === 1 ? 1 : 0;
      r(3, 14 + la, 1, 5, outer);
      r(12, 14 + ra, 1, 5, outerD);
      r(3, 19 + la, 1, 1, skin);
      r(12, 19 + ra, 1, 1, skinD);
    } else {
      r(5, 14, 6, 6, outer);
      r(10, 14, 1, 6, outerD);
      if (spec.coat) r(5, 18, 6, 3, outer);
      if (spec.scarf) r(5, 14, 6, 2, spec.scarf);
      if (spec.stripes) r(5, 15, 6, 1, spec.stripes), r(5, 17, 6, 1, spec.stripes);
      if (spec.apron) r(5, 15, 2, 5, spec.apron);
      const ax = step === 1 ? 5 : step === 2 ? 9 : 7;
      r(ax, 15, 2, 4, outerD);
      r(ax, 19, 2, 1, skin);
    }
    if (spec.scarf && !side) {
      r(4, 14, 8, 2, spec.scarf);
      if (!back) r(9, 16, 2, 3, shade(spec.scarf, -0.15));
    }

    /* Head. */
    const head = side
      ? [[5, 2, 6], [4, 3, 8], [3, 4, 10], [3, 5, 10], [3, 6, 10], [3, 7, 10], [3, 8, 10], [3, 9, 10], [3, 10, 10], [3, 11, 10], [4, 12, 8], [5, 13, 6]]
      : [[4, 2, 8], [3, 3, 10], [2, 4, 12], [2, 5, 12], [2, 6, 12], [2, 7, 12], [2, 8, 12], [2, 9, 12], [2, 10, 12], [2, 11, 12], [3, 12, 10], [4, 13, 8]];
    for (const [x, y, w] of head) r(x, y, w, 1, skin);
    if (!side) r(13, 5, 1, 7, skinD), r(4, 13, 8, 1, skinD);
    else r(3, 12, 1, 0, skinD), p(2, 9, skin), r(4, 13, 6, 1, skinD);

    /* Face. */
    if (!back) {
      if (side) {
        r(4, 8, 1, 2, eye);
        p(5, 11, skinD);
      } else {
        r(5, 8, 1, 2, eye);
        r(10, 8, 1, 2, eye);
        p(4, 10, "#f2a2a2");
        p(11, 10, "#f2a2a2");
        p(7, 11, skinD);
        p(8, 11, skinD);
      }
    }

    /* Hair and hats. */
    const H = (x, y, w, h) => r(x, y, w, h, hair);
    const style = spec.style;
    if (style === "hood") {
      const hood = top,
        hoodD = shade(top, -0.3),
        hoodL = shade(top, 0.2);
      if (side) {
        r(2, 1, 12, 13, hood);
        r(11, 3, 3, 10, hoodD);
        r(3, 6, 5, 7, "#1d1026");
        p(4, 9, eye);
        r(5, 1, 6, 1, hoodL);
      } else {
        r(1, 1, 14, 14, hood);
        r(1, 1, 1, 14, hoodD);
        r(14, 1, 1, 14, hoodD);
        r(5, 1, 6, 1, hoodL);
        if (!back) {
          r(4, 6, 8, 7, "#1d1026");
          p(5, 9, eye);
          p(10, 9, eye);
          r(6, 11, 4, 1, "#3a2050");
        } else r(6, 4, 4, 9, hoodD);
      }
    } else if (back) {
      /* From behind, most of the head is hair. */
      if (style === "bald") {
        r(2, 6, 12, 7, hair);
        r(4, 12, 8, 1, hair);
        p(6, 3, shade(skin, 0.25));
      } else {
        for (const [x, y, w] of head) if (y < 13) r(x, y, w, 1, hair);
        r(2, 5, 12, 1, hairL);
        r(13, 4, 1, 8, hairD);
      }
    } else if (side) {
      if (style !== "bald") {
        H(4, 2, 8, 1);
        H(3, 3, 10, 3);
        H(7, 6, 6, 5);
        r(12, 4, 1, 7, hairD);
        r(5, 3, 3, 1, hairL);
        p(3, 6, hair);
      } else {
        r(8, 6, 5, 5, hair);
        p(6, 3, shade(skin, 0.25));
      }
    } else if (style !== "bald") {
      H(4, 2, 8, 1);
      H(3, 3, 10, 3);
      H(2, 4, 2, 5);
      H(12, 4, 2, 5);
      r(13, 5, 1, 4, hairD);
      r(5, 3, 3, 1, hairL);
      H(4, 6, 1, 1);
      H(11, 6, 1, 1);
    } else {
      H(2, 6, 2, 4);
      H(12, 6, 2, 4);
      p(6, 3, shade(skin, 0.3));
      p(7, 3, shade(skin, 0.3));
    }
    if (!back && style !== "hood") {
      if (style === "spiky") {
        if (side) r(5, 0, 2, 2, hair), r(8, 1, 2, 2, hair), r(11, 2, 2, 2, hair), r(2, 4, 2, 2, hair);
        else r(3, 1, 2, 2, hair), r(7, 0, 2, 2, hair), r(11, 1, 2, 2, hair), r(5, 6, 1, 1, hair), r(10, 6, 1, 1, hair);
      }
      if (style === "curly") {
        if (side) r(3, 1, 9, 2, hair), p(4, 0, hair), p(7, 0, hair), p(10, 0, hair);
        else r(2, 1, 12, 2, hair), p(3, 0, hair), p(6, 0, hair), p(9, 0, hair), p(12, 0, hair), r(1, 4, 1, 4, hair), r(14, 4, 1, 4, hair);
      }
      if (style === "wild") {
        if (side) r(5, 0, 9, 4, hair), r(9, 3, 6, 9, hair), p(14, 2, hair), p(15, 6, hair);
        else r(2, 0, 12, 4, hair), r(0, 3, 3, 8, hair), r(13, 3, 3, 8, hair), p(1, 1, hair), p(14, 1, hair), p(7, 0, shade(hair, -0.1));
      }
      if (style === "pony" && !side) r(12, 7, 2, 6, hair);
      if (style === "bun") {
        if (side) r(10, 0, 4, 3, hair), p(11, 0, hairL);
        else r(6, 0, 4, 2, hair), p(7, 0, hairL);
      }
    }
    if (style === "cap" || style === "beanie" || style === "sailor" || style === "straw") {
      const hat = spec.hat,
        hatD = shade(hat, -0.25),
        hatL = shade(hat, 0.3);
      if (style === "cap") {
        r(4, 1, 8, 1, hat);
        r(3, 2, 10, 3, hat);
        r(5, 2, 3, 1, hatL);
        if (!back) {
          if (side) r(1, 5, 7, 1, hatD), r(3, 4, 4, 1, hatD);
          else r(2, 5, 12, 1, hatD), r(7, 2, 2, 2, "#ffffff");
        } else r(3, 5, 10, 1, hatD);
      } else if (style === "beanie") {
        r(3, 1, 10, 4, hat);
        r(3, 5, 10, 1, hatD);
        r(7, 0, 2, 1, "#ffffff");
        r(4, 2, 1, 3, hatL);
        r(7, 2, 1, 3, hatL);
        r(10, 2, 1, 3, hatL);
      } else if (style === "sailor") {
        r(4, 1, 8, 4, hat);
        r(2, 4, 12, 2, shade(hat, -0.1));
        r(4, 3, 8, 1, "#3a64b8");
      } else {
        r(4, 1, 8, 3, hat);
        r(0, 4, 16, 2, hat);
        r(0, 5, 16, 1, hatD);
        r(4, 3, 8, 1, "#d84a4a");
      }
    }
    if (style === "phones") {
      const ph = spec.phones;
      if (side) r(4, 1, 7, 1, ph), r(7, 5, 3, 5, ph);
      else r(3, 1, 10, 1, ph), r(1, 6, 2, 5, ph), r(13, 6, 2, 5, ph);
    }
    if (!back && style !== "hood") {
      if (spec.glasses) {
        if (side) r(3, 8, 3, 1, "#2a2a34"), r(3, 7, 3, 1, "#9ad0f0");
        else {
          r(4, 7, 3, 3, "#2a2a34");
          r(9, 7, 3, 3, "#2a2a34");
          r(5, 8, 1, 1, "#c8e8f8");
          r(10, 8, 1, 1, "#c8e8f8");
          r(7, 8, 2, 1, "#2a2a34");
        }
      }
      const fh = shade(hair, -0.05);
      if (spec.mustache) side ? r(3, 11, 3, 1, fh) : r(5, 11, 6, 1, fh);
      if (spec.beard) side ? r(3, 11, 5, 2, fh) : (r(4, 11, 8, 2, fh), r(5, 13, 6, 1, fh));
    }
    return outline(c, C.ink);
  }

  /* Newton the classical cat: 16×16, three directions, two-step walk. */
  function drawCat(dir, frame) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    const o = "#f2a03c",
      d = "#d9762a",
      l = "#fde3c0",
      pink = "#f4a3b6";
    const s = frame ? 1 : 0;
    if (dir === "left") {
      r(2, 4, 6, 6, o);
      r(1, 2, 2, 3, o);
      r(6, 2, 2, 3, o);
      p(2, 3, pink);
      r(6, 9, 8, 4, o);
      r(8, 9, 1, 4, d);
      r(11, 9, 1, 4, d);
      r(3, 8, 3, 2, l);
      p(3, 6, "#2a2433");
      p(1, 8, pink);
      r(4, 4, 1, 1, d);
      r(13, 5 + s, 2, 5 - s, o);
      p(14, 5 + s, d);
      r(s ? 5 : 6, 13, 2, 2, o);
      r(s ? 12 : 11, 13, 2, 2, o);
      r(s ? 8 : 7, 13, 2, 2, d);
    } else {
      const up = dir === "up";
      r(4, 2, 2, 3, o);
      r(10, 2, 2, 3, o);
      r(4, 4, 8, 6, o);
      if (!up) {
        p(5, 3, pink);
        p(10, 3, pink);
        p(6, 6, "#2a2433");
        p(9, 6, "#2a2433");
        r(6, 8, 4, 2, l);
        p(7, 8, pink);
        p(8, 8, pink);
      } else r(7, 4, 2, 3, d);
      r(4, 4, 1, 2, d);
      r(11, 4, 1, 2, d);
      r(4, 10, 8, 4, o);
      if (!up) r(6, 10, 4, 4, l);
      else r(5, 11, 6, 1, d);
      r(12, 9 - s, 2, 4, o);
      p(13, 8 - s, d);
      r(4, 14 - s, 2, 1, o);
      r(10, 13 + s, 2, 1, o);
    }
    return outline(c, C.ink);
  }

  function person(name) {
    const key = "p:" + name;
    if (!cache.has(key)) {
      const spec = CAST[name] || CAST.kid;
      const set = {};
      for (const dir of ["down", "up", "left"]) {
        set[dir] = [0, 1, 2].map((f) => drawPerson(spec, dir, f));
      }
      set.right = set.left.map(mirror);
      cache.set(key, set);
    }
    return cache.get(key);
  }
  function cat() {
    if (!cache.has("cat")) {
      const set = {};
      for (const dir of ["down", "up", "left"]) set[dir] = [0, 1].map((f) => drawCat(dir, f));
      set.right = set.left.map(mirror);
      cache.set("cat", set);
    }
    return cache.get("cat");
  }

  /* ---------------- Terrain tiles ---------------- */
  function grassTile(seed, variant) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    const rand = rng(seed);
    r(0, 0, 16, 16, C.grass);
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(rand() * 13),
        y = Math.floor(rand() * 13);
      /* Tiny grass tufts. */
      p(x, y + 1, C.grassD);
      p(x + 2, y + 1, C.grassD);
      p(x + 1, y, C.grassD);
      if (rand() < 0.5) p(x + 1, y + 2, C.grassL);
    }
    if (variant === 1) {
      p(4, 4, C.grassL);
      p(11, 10, C.grassL);
    }
    return c;
  }
  function tallGrass(frame) {
    const [c, g] = make(16, 16);
    const { r } = pen(g);
    r(0, 0, 16, 16, C.grass);
    const sway = frame ? 1 : 0;
    for (const [x, y] of [[1, 2], [8, 2], [4, 9], [11, 9]]) {
      r(x, y + 2, 4, 5, C.tall);
      r(x + sway, y, 1, 3, C.tall);
      r(x + 2 + sway, y - 1, 1, 4, C.tall);
      r(x + 3, y + 1, 1, 2, C.tall);
      r(x, y + 5, 4, 2, C.tallD);
      r(x + 1, y + 3, 1, 1, C.grassL);
    }
    return c;
  }
  function flowerTile(seed, frame) {
    const c = grassTile(seed, 0);
    const g = c.getContext("2d");
    const { r, p } = pen(g);
    const rand = rng(seed * 7);
    const petals = ["#f05a6a", "#fff4f0", "#f7d23f", "#f38ac8"][Math.floor(rand() * 4)];
    for (const [x, y] of [[3, 3], [10, 9]]) {
      const dx = frame && x === 3 ? 1 : 0;
      r(x + dx, y - 1, 3, 1, petals);
      r(x - 1 + dx, y, 5, 1, petals);
      r(x + dx, y + 1, 3, 1, petals);
      p(x + 1 + dx, y, "#f7c23a");
      r(x + 1, y + 2, 1, 2, C.grassD);
    }
    return c;
  }
  /* Edge mask bits: n=1 e=2 s=4 w=8 (set when that neighbour is NOT the same terrain). */
  function pathTile(mask, seed, color = C.path, dark = C.pathD, light = C.pathL, edge = C.grass) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    r(0, 0, 16, 16, color);
    const rand = rng(seed);
    for (let i = 0; i < 4; i++) p(Math.floor(rand() * 15), Math.floor(rand() * 15), dark);
    p(Math.floor(rand() * 15), Math.floor(rand() * 15), light);
    const G = edge,
      E = shade(dark, -0.05);
    if (mask & 1) r(0, 0, 16, 2, G), r(0, 2, 16, 1, E);
    if (mask & 4) r(0, 14, 16, 2, G), r(0, 13, 16, 1, light);
    if (mask & 8) r(0, 0, 2, 16, G), r(2, 0, 1, 16, E);
    if (mask & 2) r(14, 0, 2, 16, G), r(13, 0, 1, 16, E);
    /* Round the corners where two edges meet. */
    if ((mask & 9) === 9) r(2, 2, 2, 1, G), r(2, 2, 1, 2, G);
    if ((mask & 3) === 3) r(12, 2, 2, 1, G), r(13, 2, 1, 2, G);
    if ((mask & 12) === 12) r(2, 13, 2, 1, G), r(2, 12, 1, 2, G);
    if ((mask & 6) === 6) r(12, 13, 2, 1, G), r(13, 12, 1, 2, G);
    return c;
  }
  /* Snowfield: soft blue-white with drifts and the odd sparkle. */
  function snowTile(seed, frame = 0) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    const rand = rng(seed + 11);
    r(0, 0, 16, 16, C.snow);
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(rand() * 12),
        y = Math.floor(rand() * 13);
      r(x, y + 1, 4, 1, C.snowD);
      r(x + 1, y, 2, 1, "#ffffff");
    }
    if (seed % 3 === 0) p(Math.floor(rand() * 15), Math.floor(rand() * 15), frame % 2 ? "#ffffff" : C.snowL);
    if (seed % 5 === 1) p(3 + (seed % 9), 11, "#a6c2dc");
    return c;
  }
  /* Frozen lake ice, with a crack or two and a moving glint. Edge mask: neighbours that are not ice. */
  function iceTile(mask, frame, seed) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    r(0, 0, 16, 16, C.ice);
    r(0, 0, 16, 8, C.iceL);
    const rand = rng(seed);
    if (rand() < 0.5) {
      let x = Math.floor(rand() * 10) + 3,
        y = Math.floor(rand() * 6) + 4;
      for (let i = 0; i < 6; i++) p(x, y, C.iceD), (x += rand() < 0.5 ? 1 : 0), (y += 1);
    }
    const gx = (frame * 4 + seed) % 20;
    if (gx < 14) r(gx, 3, 2, 1, "#ffffff"), p(gx + 1, 4, "#ffffff");
    const S = C.snow;
    if (mask & 1) r(0, 0, 16, 2, S), r(0, 2, 16, 1, C.snowD);
    if (mask & 4) r(0, 14, 16, 2, S), r(0, 13, 16, 1, "#ffffff");
    if (mask & 8) r(0, 0, 2, 16, S), r(2, 0, 1, 16, C.snowD);
    if (mask & 2) r(14, 0, 2, 16, S), r(13, 0, 1, 16, C.snowD);
    return c;
  }
  function waterTile(mask, frame) {
    const [c, g] = make(16, 16);
    const { r } = pen(g);
    r(0, 0, 16, 16, C.water);
    const o = frame % 4;
    r((2 + o * 2) % 16, 4, 4, 1, C.waterL);
    r((9 + o * 2) % 16, 11, 5, 1, C.waterL);
    r((12 + o) % 16, 7, 2, 1, shade(C.water, 0.2));
    r((5 + o) % 16, 13, 3, 1, C.waterD);
    /* Sandy shoreline on edges facing land. */
    const S = C.sand,
      SD = "#d9c27e";
    if (mask & 1) r(0, 0, 16, 3, S), r(0, 3, 16, 1, SD), r(0, 4, 16, 1, C.waterL);
    if (mask & 4) r(0, 13, 16, 3, S), r(0, 12, 16, 1, C.waterL);
    if (mask & 8) r(0, 0, 3, 16, S), r(3, 0, 1, 16, SD);
    if (mask & 2) r(13, 0, 3, 16, S), r(12, 0, 1, 16, SD);
    return c;
  }
  function bridgeTile() {
    const [c, g] = make(16, 16);
    const { r } = pen(g);
    r(0, 0, 16, 16, "#b07a44");
    for (let x = 0; x < 16; x += 4) r(x, 0, 1, 16, "#7d5228");
    r(0, 0, 16, 2, "#6a4220");
    r(0, 14, 16, 2, "#6a4220");
    r(0, 2, 16, 1, "#d09a5e");
    return c;
  }
  function plazaTile(x, y) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    r(0, 0, 16, 16, C.stone);
    r(0, 0, 16, 1, C.stoneD);
    r(0, 0, 1, 16, C.stoneD);
    r(8, 8, 8, 1, C.stoneD);
    r(8, 8, 1, 8, C.stoneD);
    p(3, 4, "#ece9e0");
    p(12, 3, "#ece9e0");
    return c;
  }
  /* Glowing circuit pavement: the quantum plaza. */
  function circuitTile(x, y, frame) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    r(0, 0, 16, 16, "#c9d3dd");
    r(0, 0, 16, 1, "#aab6c4");
    r(0, 0, 1, 16, "#aab6c4");
    const line = (x + y) % 2 ? "#6fd3e8" : "#a98be6";
    r(0, 8, 16, 1, line);
    if ((x + y * 3) % 3 === 0) r(8, 0, 1, 8, line), r(7, 7, 3, 3, line);
    const pulse = (frame + x + y) % 4 === 0;
    if (pulse) p(((frame * 3 + x * 5) % 14) + 1, 8, "#ffffff");
    return c;
  }
  function floorTile(kind, x, y) {
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    if (kind === "wood") {
      r(0, 0, 16, 16, "#d9a86b");
      for (let i = 0; i < 16; i += 4) r(0, i, 16, 1, "#b9864c");
      r(((x * 7 + y * 3) % 12) + 2, (y % 4) * 4 + 1, 1, 3, "#b9864c");
      p((x * 5) % 16, 2, "#ecc58e");
    } else if (kind === "dark") {
      r(0, 0, 16, 16, (x + y) % 2 ? "#3a2c52" : "#33274a");
      r(0, 0, 16, 1, "#2a1f3a");
      p(8, 8, "#5a4a7a");
    } else {
      r(0, 0, 16, 16, (x + y) % 2 ? "#eef2f4" : "#dfe6ea");
      r(0, 0, 16, 1, "#c8d2d8");
      r(0, 0, 1, 16, "#c8d2d8");
    }
    return c;
  }

  /* ---------------- Big objects ---------------- */
  /* A snow-laden pine for Coherence Peaks. */
  function pine() {
    const [c, g] = make(32, 40);
    const { r, p } = pen(g);
    r(14, 30, 4, 8, C.trunk);
    r(16, 30, 2, 8, "#5f3c1e");
    r(10, 37, 12, 2, "#c9dcef");
    const D = "#2f6a5a",
      M = "#3f8a6e",
      S = "#f4f9ff";
    /* Three stacked tiers, each dusted with snow on top. */
    const tier = (y, half, h) => {
      for (let j = 0; j < h; j++) {
        const w = Math.round(2 + ((half - 2) * j) / (h - 1));
        r(16 - w, y + j, w * 2, 1, j > h - 3 ? D : M);
      }
      for (let j = 0; j < 3; j++) {
        const w = Math.round(2 + ((half - 2) * j) / (h - 1));
        r(16 - w, y + j, w * 2, 1, S);
      }
      r(16 - half + 2, y + h - 3, 3, 1, S);
      r(16 + half - 6, y + h - 4, 3, 1, S);
    };
    tier(1, 7, 10);
    tier(8, 11, 12);
    tier(17, 15, 14);
    for (const [x, y] of [[12, 22], [19, 26], [15, 13], [21, 18]]) p(x, y, "#dfeefa");
    return outline(c, "#1f3a36");
  }
  function tree(kind = 0) {
    const key = "tree" + kind;
    if (cache.has(key)) return cache.get(key);
    if (kind === 2) {
      cache.set(key, pine());
      return cache.get(key);
    }
    const [c, g] = make(32, 40);
    const { r, p } = pen(g);
    const L = kind === 1 ? "#4a8a9a" : C.leaf,
      LD = kind === 1 ? "#2f6070" : C.leafD,
      LL = kind === 1 ? "#7cc4c8" : C.leafL;
    r(13, 28, 6, 10, C.trunk);
    r(17, 28, 2, 10, "#5f3c1e");
    r(10, 37, 12, 2, "#5f3c1e");
    /* Clustered canopy: overlapping rounded blobs. */
    const blob = (x, y, w, h, col) => {
      r(x + 2, y, w - 4, h, col);
      r(x + 1, y + 1, w - 2, h - 2, col);
      r(x, y + 2, w, h - 4, col);
    };
    blob(4, 1, 24, 14, L);
    blob(1, 9, 30, 14, L);
    blob(3, 18, 26, 12, L);
    blob(10, 22, 18, 9, LD);
    blob(2, 14, 10, 8, LD);
    blob(20, 12, 10, 8, LD);
    blob(7, 3, 10, 7, LL);
    blob(16, 9, 8, 6, LL);
    blob(5, 15, 6, 4, LL);
    for (const [x, y] of [[10, 6], [21, 13], [8, 20], [24, 22], [15, 16]]) p(x, y, LD);
    outline(c, "#1f3a26");
    cache.set(key, c);
    return c;
  }
  function building(type, w, h, accent, emblem) {
    const key = ["b", type, w, h, accent, emblem].join(":");
    if (cache.has(key)) return cache.get(key);
    const W = w * 16,
      Hh = h * 16;
    const [c, g] = make(W, Hh + 8);
    const { r, p } = pen(g);
    const oy = 8;
    const ink = C.ink;
    if (type === "house" || type === "cafe") {
      const roof = accent,
        roofD = shade(roof, -0.25),
        roofL = shade(roof, 0.25);
      const roofH = Math.round(Hh * 0.5);
      r(4, oy + roofH - 2, W - 8, Hh - roofH + 2, "#f3ead2");
      r(4, oy + roofH - 2, W - 8, 2, "#d8c9a4");
      r(W - 6, oy + roofH, 2, Hh - roofH, "#d8c9a4");
      /* Roof with overhang and shingle rows. */
      r(0, oy + 2, W, roofH, roof);
      r(2, oy, W - 4, 2, roofL);
      for (let y = oy + 6; y < oy + roofH; y += 5) r(0, y, W, 1, roofD);
      for (let y = oy + 3; y < oy + roofH; y += 10) for (let x = 6; x < W; x += 12) r(x, y, 1, 3, roofD);
      r(0, oy + roofH, W, 3, roofD);
      r(W - 22, 0, 8, oy + 6, "#b0705a");
      r(W - 23, 0, 10, 2, "#8a5040");
      const wy = oy + roofH + 6;
      const doorX = Math.floor(W / 2) - 6;
      for (const wx of [10, W - 26]) {
        r(wx, wy, 16, 12, "#ffffff");
        r(wx + 1, wy + 1, 14, 10, "#6fb8e8");
        r(wx + 2, wy + 2, 4, 3, "#c6ecff");
        r(wx + 8, wy + 1, 1, 10, "#ffffff");
        r(wx, wy + 12, 16, 2, "#b08a5a");
      }
      r(doorX, oy + Hh - 20, 12, 20, "#8a5530");
      r(doorX + 1, oy + Hh - 19, 10, 18, "#a86a3a");
      r(doorX + 8, oy + Hh - 10, 2, 2, "#f2d04a");
      r(doorX - 2, oy + Hh - 2, 16, 2, "#a8a090");
      if (type === "cafe") {
        for (let x = 4; x < W - 4; x += 8) {
          r(x, oy + roofH + 1, 4, 5, "#ffffff");
          r(x + 4, oy + roofH + 1, 4, 5, "#e04a4a");
        }
        r(4, oy + roofH + 6, W - 8, 1, "#a02a2a");
      }
    } else if (type === "lab") {
      const roof = accent,
        roofD = shade(roof, -0.3),
        roofL = shade(roof, 0.3);
      const roofH = 26;
      r(2, oy + roofH, W - 4, Hh - roofH, "#e9eef2");
      r(2, oy + roofH, W - 4, 3, "#c9d3dc");
      r(W - 6, oy + roofH, 4, Hh - roofH, "#c9d3dc");
      r(0, oy + 4, W, roofH - 2, roof);
      r(4, oy, W - 8, 4, roofL);
      r(0, oy + roofH - 2, W, 3, roofD);
      for (let x = 6; x < W - 6; x += 8) r(x, oy + 8, 4, 12, roofD);
      for (let x = 7; x < W - 6; x += 8) r(x, oy + 8, 1, 12, roofL);
      /* Satellite dish. */
      r(W - 24, 0, 12, 6, "#f4f4f4");
      r(W - 22, 1, 8, 3, "#c8d0d8");
      r(W - 19, 6, 2, 4, "#8a96a4");
      /* Window band. */
      const wy = oy + roofH + 6;
      for (let x = 8; x < W - 12; x += 18) {
        if (Math.abs(x + 7 - W / 2) < 14) continue;
        r(x, wy, 14, 14, "#4e6a84");
        r(x + 1, wy + 1, 12, 12, "#7ec6f0");
        r(x + 2, wy + 2, 4, 4, "#d2f0ff");
        r(x, wy + 6, 14, 1, "#4e6a84");
      }
      /* Glass sliding doors. */
      const dx = Math.floor(W / 2) - 10;
      r(dx, oy + Hh - 24, 20, 24, "#4e6a84");
      r(dx + 1, oy + Hh - 23, 8, 23, "#9ad6f4");
      r(dx + 11, oy + Hh - 23, 8, 23, "#9ad6f4");
      r(dx + 2, oy + Hh - 22, 3, 6, "#e0f6ff");
      r(dx - 3, oy + Hh - 2, 26, 2, "#9aa4ae");
      /* Emblem plaque above door. */
      r(dx - 2, oy + roofH + 2, 24, 0, ink);
      const ex = Math.floor(W / 2) - 7,
        ey = oy + 5;
      r(ex - 1, ey - 1, 16, 16, ink);
      r(ex, ey, 14, 14, "#fdfdf8");
      drawEmblem(g, emblem, ex, ey, roofD);
    } else if (type === "tower") {
      const wall = "#4a3466",
        wallD = "#33224a",
        wallL = "#6a4e8e";
      r(6, oy + 14, W - 12, Hh - 14, wall);
      for (let y = oy + 18; y < oy + Hh; y += 6)
        for (let x = 6 + ((y / 6) % 2) * 4; x < W - 6; x += 8) r(x, y, 1, 3, wallD);
      r(W - 12, oy + 14, 6, Hh - 14, wallD);
      r(6, oy + 14, 3, Hh - 14, wallL);
      r(2, oy + 8, W - 4, 8, "#2a1c3c");
      for (let x = 4; x < W - 4; x += 8) r(x, oy + 2, 5, 6, "#2a1c3c");
      r(W / 2 - 1, 0, 2, oy + 4, "#8a8a9a");
      for (const [x, y] of [[16, 32], [W - 26, 32], [16, 56], [W - 26, 56]]) {
        r(x, oy + y, 10, 12, "#1a1028");
        r(x + 1, oy + y + 1, 8, 10, "#e05fbf");
        r(x + 2, oy + y + 2, 2, 4, "#ffc2ee");
      }
      const dx = W / 2 - 8;
      r(dx, oy + Hh - 22, 16, 22, "#1a1028");
      r(dx + 2, oy + Hh - 20, 12, 20, "#5a2a6a");
      r(dx + 7, oy + Hh - 20, 2, 20, "#1a1028");
      r(dx + 3, oy + 34, 10, 10, "#1a1028");
      drawEmblem(g, "eye", dx + 2, oy + 32, "#ff4a6a");
    }
    outline(c, ink);
    cache.set(key, c);
    return c;
  }
  /* 14×14 emblems for laboratory plaques. */
  function drawEmblem(g, e, x, y, col) {
    const { r, p } = pen(g);
    if (e === "X") {
      for (let i = 0; i < 10; i++) r(x + 2 + i, y + 2 + i, 2, 1, col), r(x + 11 - i, y + 2 + i, 2, 1, col);
    } else if (e === "H") {
      r(x + 3, y + 3, 2, 8, col);
      r(x + 9, y + 3, 2, 8, col);
      r(x + 3, y + 6, 8, 2, col);
    } else if (e === "link") {
      r(x + 2, y + 4, 5, 6, col);
      r(x + 3, y + 5, 3, 4, "#fdfdf8");
      r(x + 7, y + 4, 5, 6, col);
      r(x + 8, y + 5, 3, 4, "#fdfdf8");
      r(x + 5, y + 6, 4, 2, col);
    } else if (e === "Z") {
      for (let i = 0; i < 12; i++) p(x + 1 + i, y + 7 + Math.round(Math.sin(i / 1.9) * 3), col), p(x + 1 + i, y + 8 + Math.round(Math.sin(i / 1.9) * 3), col);
    } else if (e === "chest") {
      r(x + 2, y + 4, 10, 8, col);
      r(x + 3, y + 5, 8, 2, "#f2c84a");
      r(x + 6, y + 7, 2, 3, "#f2c84a");
    } else if (e === "psi") {
      r(x + 6, y + 2, 2, 10, col);
      r(x + 2, y + 3, 2, 4, col);
      r(x + 10, y + 3, 2, 4, col);
      r(x + 3, y + 7, 8, 2, col);
    } else if (e === "rev") {
      /* Two arrows chasing each other: undo. */
      r(x + 3, y + 4, 8, 2, col);
      r(x + 9, y + 2, 2, 2, col), r(x + 10, y + 3, 2, 2, col);
      r(x + 3, y + 9, 8, 2, col);
      r(x + 3, y + 11, 2, 2, col), r(x + 2, y + 10, 2, 2, col);
    } else if (e === "dense") {
      /* One ket carrying two bits. */
      r(x + 2, y + 3, 2, 8, col);
      r(x + 10, y + 3, 1, 2, col), r(x + 11, y + 5, 1, 2, col), r(x + 10, y + 7, 1, 2, col), r(x + 11, y + 9, 1, 2, col);
      r(x + 5, y + 4, 1, 6, col);
      r(x + 7, y + 4, 2, 1, col), r(x + 8, y + 5, 1, 4, col), r(x + 7, y + 9, 2, 1, col);
    } else if (e === "eye") {
      r(x + 2, y + 5, 8, 2, col);
      r(x + 4, y + 4, 4, 4, col);
      p(x + 5, y + 5, "#1a1028");
      p(x + 6, y + 5, "#1a1028");
    }
  }

  /* Props: [canvas, footprint width in tiles, footprint height in tiles]. */
  function prop(kind, variant = 0) {
    const key = "prop:" + kind + ":" + variant;
    if (cache.has(key)) return cache.get(key);
    let out;
    const P = PROPS[kind];
    out = P ? P(variant) : PROPS.crate();
    cache.set(key, out);
    return out;
  }
  const wood = "#a8743e",
    woodD = "#7a5028",
    woodL = "#cf9a5c",
    metal = "#9aa6b4",
    metalD = "#6a7684",
    metalL = "#d4dce4";
  const PROPS = {
    sign() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(7, 9, 2, 7, woodD);
      r(1, 2, 14, 9, wood);
      r(1, 2, 14, 2, woodL);
      r(3, 5, 10, 1, woodD);
      r(3, 7, 7, 1, woodD);
      return outline(c, C.ink);
    },
    board() {
      const [c, g] = make(32, 24);
      const { r } = pen(g);
      r(3, 12, 2, 12, woodD);
      r(27, 12, 2, 12, woodD);
      r(0, 2, 32, 15, wood);
      r(2, 4, 28, 11, "#e8dcc0");
      r(4, 6, 10, 7, "#ffffff");
      r(17, 5, 11, 4, "#f4e4a0");
      r(5, 8, 8, 1, "#d33a6a");
      r(5, 10, 6, 1, "#d33a6a");
      r(18, 10, 9, 3, "#c8e0f4");
      return outline(c, C.ink);
    },
    fence() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(1, 4, 3, 12, "#f6f2ea");
      r(12, 4, 3, 12, "#f6f2ea");
      r(0, 6, 16, 2, "#e6ded0");
      r(0, 11, 16, 2, "#e6ded0");
      r(1, 3, 3, 1, "#ffffff");
      r(12, 3, 3, 1, "#ffffff");
      return outline(c, "#6a6458");
    },
    mailbox() {
      const [c, g] = make(16, 20);
      const { r } = pen(g);
      r(7, 9, 2, 11, woodD);
      r(3, 3, 10, 7, "#d84a4a");
      r(3, 3, 10, 2, "#f07070");
      r(12, 1, 1, 5, "#f2d04a");
      return outline(c, C.ink);
    },
    bench() {
      const [c, g] = make(32, 16);
      const { r } = pen(g);
      r(2, 3, 28, 3, wood);
      r(2, 8, 28, 3, woodL);
      r(4, 11, 2, 5, metalD);
      r(26, 11, 2, 5, metalD);
      return outline(c, C.ink);
    },
    rock() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(2, 6, 12, 9, "#a8a4a0");
      r(4, 4, 8, 3, "#a8a4a0");
      r(4, 5, 4, 3, "#d0ccc6");
      r(9, 10, 5, 5, "#86827e");
      return outline(c, C.ink);
    },
    /* A lamp that is half of an entangled pair. */
    lamp(v) {
      const [c, g] = make(16, 32);
      const { r } = pen(g);
      r(7, 10, 2, 22, "#4a4a5a");
      r(5, 29, 6, 3, "#4a4a5a");
      r(3, 2, 10, 9, "#2f2f3a");
      r(4, 3, 8, 7, v ? "#ffffff" : "#5a5a6a");
      r(5, 0, 6, 2, "#2f2f3a");
      return outline(c, C.ink);
    },
    crystal() {
      const [c, g] = make(16, 20);
      const { r, p } = pen(g);
      r(6, 2, 4, 14, "#8f6ee0");
      r(3, 8, 4, 8, "#6fd3e8");
      r(10, 6, 3, 10, "#b59af0");
      r(7, 3, 1, 8, "#e6dcff");
      p(4, 9, "#e0fbff");
      r(2, 16, 12, 3, "#8a8680");
      return outline(c, "#2a1f4a");
    },
    /* Bloch-sphere fountain; the arrow is animated by the engine. */
    statue() {
      const [c, g] = make(32, 40);
      const { r } = pen(g);
      r(2, 28, 28, 10, "#b4afa3");
      r(0, 30, 32, 6, "#9a9488");
      r(3, 31, 26, 4, C.water);
      r(5, 32, 6, 1, C.waterL);
      r(12, 22, 8, 8, "#d9d6cc");
      r(14, 22, 2, 8, "#ece9e0");
      return outline(c, C.ink);
    },
    lighthouse(v) {
      const [c, g] = make(32, 56);
      const { r } = pen(g);
      r(8, 18, 16, 36, "#f4f4f4");
      for (let y = 22; y < 54; y += 12) r(8, y, 16, 5, "#e04a4a");
      r(6, 52, 20, 4, "#8a8680");
      r(6, 14, 20, 4, "#3a3a44");
      r(9, 4, 14, 10, "#3a3a44");
      r(11, 6, 10, 7, v ? "#fff6c8" : "#7a7a8a");
      r(12, 0, 8, 4, "#e04a4a");
      r(20, 20, 2, 32, "#d4d4d8");
      return outline(c, C.ink);
    },
    boat() {
      const [c, g] = make(32, 20);
      const { r } = pen(g);
      r(2, 10, 28, 6, "#b0703a");
      r(5, 15, 22, 3, "#7a4a22");
      r(4, 10, 24, 2, "#d09a5e");
      r(15, 0, 2, 10, "#6a4a2a");
      r(17, 1, 8, 8, "#f4f4f4");
      return outline(c, C.ink);
    },
    dock() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(0, 0, 16, 16, "#b07a44");
      for (let y = 0; y < 16; y += 4) r(0, y, 16, 1, "#7d5228");
      r(1, 13, 2, 3, "#5a3a1a");
      r(13, 13, 2, 3, "#5a3a1a");
      return c;
    },
    /* -------- Interior furniture -------- */
    bookshelf() {
      const [c, g] = make(32, 32);
      const { r } = pen(g);
      r(0, 0, 32, 32, woodD);
      r(2, 2, 28, 28, "#5a3a1e");
      const cols = ["#d84a4a", "#3a7ad8", "#f2c84a", "#4aa86a", "#a86ad8", "#f08a3a"];
      for (let s = 0; s < 3; s++) {
        const y = 3 + s * 9;
        r(2, y + 7, 28, 2, woodL);
        for (let x = 3, i = s; x < 28; x += 3, i++) r(x, y + (i % 3 === 0 ? 1 : 0), 2, 7 - (i % 3 === 0 ? 1 : 0), cols[i % cols.length]);
      }
      return outline(c, C.ink);
    },
    chalkboard(v) {
      const [c, g] = make(48, 24);
      const { r, p } = pen(g);
      r(0, 0, 48, 22, woodD);
      r(2, 2, 44, 18, "#2f5a44");
      r(2, 20, 44, 2, woodL);
      const ink = "#e8f4ea";
      /* Scribbles: kets, waves and arrows. */
      r(5, 5, 1, 5, ink);
      r(9, 5, 1, 5, ink);
      p(10, 6, ink), p(11, 7, ink), p(10, 8, ink);
      r(7, 7, 1, 1, ink);
      for (let i = 0; i < 14; i++) p(16 + i, 8 + Math.round(Math.sin(i / 2 + v) * 3), "#f7d23f");
      r(34, 5, 8, 1, ink);
      r(34, 9, 6, 1, ink);
      r(34, 13, 9, 1, ink);
      r(5, 14, 12, 1, ink);
      r(13, 16, 3, 1, "#f2a0b0");
      return outline(c, C.ink);
    },
    desk() {
      const [c, g] = make(32, 24);
      const { r } = pen(g);
      r(0, 6, 32, 8, wood);
      r(0, 6, 32, 2, woodL);
      r(1, 14, 3, 10, woodD);
      r(28, 14, 3, 10, woodD);
      r(10, 14, 12, 7, woodD);
      r(15, 16, 2, 2, "#f2d04a");
      r(4, 0, 6, 6, "#f4f4f4");
      r(5, 1, 4, 1, "#9aa6b4");
      return outline(c, C.ink);
    },
    computer() {
      const [c, g] = make(32, 32);
      const { r, p } = pen(g);
      r(0, 14, 32, 6, "#c8ced6");
      r(0, 14, 32, 2, "#e4e8ec");
      r(2, 20, 3, 12, "#8a94a0");
      r(27, 20, 3, 12, "#8a94a0");
      r(6, 0, 20, 14, "#3a4250");
      r(8, 2, 16, 10, "#1a2a3a");
      r(9, 3, 8, 1, "#6fd3e8");
      r(9, 5, 12, 1, "#6fd3e8");
      r(9, 7, 6, 1, "#f7d23f");
      p(22, 9, "#7ef3a0");
      r(10, 16, 12, 2, "#5a6270");
      return outline(c, C.ink);
    },
    /* The famous box (closed). */
    box() {
      const [c, g] = make(32, 24);
      const { r } = pen(g);
      r(0, 8, 32, 6, wood);
      r(0, 8, 32, 2, woodL);
      r(2, 14, 3, 10, woodD);
      r(27, 14, 3, 10, woodD);
      r(7, 0, 18, 9, "#c89a5a");
      r(7, 0, 18, 2, "#e8bc7a");
      r(15, 0, 2, 9, "#8a5a2a");
      r(10, 4, 3, 2, "#2a2433");
      return outline(c, C.ink);
    },
    /* Dilution refrigerator: the gold "chandelier" of a superconducting quantum computer. */
    fridge() {
      const [c, g] = make(32, 48);
      const { r, p } = pen(g);
      r(2, 0, 28, 46, "#9ad6f4");
      r(3, 1, 26, 44, "#d8f0fc");
      r(4, 2, 2, 42, "#ffffff");
      const gold = "#f2c84a",
        goldD = "#c08a2a";
      r(8, 4, 16, 4, gold);
      r(10, 8, 12, 2, goldD);
      r(10, 14, 12, 3, gold);
      r(12, 17, 8, 2, goldD);
      r(12, 23, 8, 3, gold);
      r(13, 26, 6, 2, goldD);
      r(14, 31, 4, 3, gold);
      for (const x of [11, 15, 19]) r(x, 8, 1, 24, "#d89a3a");
      r(15, 34, 2, 4, "#c8a0f0");
      p(15, 38, "#ffffff");
      r(0, 44, 32, 4, "#5a6270");
      return outline(c, C.ink);
    },
    laser() {
      const [c, g] = make(48, 24);
      const { r } = pen(g);
      r(0, 8, 48, 6, "#4a5260");
      r(0, 8, 48, 1, "#6a7480");
      for (let x = 2; x < 48; x += 4) r(x, 10, 1, 1, "#2a3240");
      r(2, 14, 3, 10, "#3a4250");
      r(43, 14, 3, 10, "#3a4250");
      r(2, 2, 8, 6, "#d84a4a");
      r(3, 3, 3, 2, "#ff9a9a");
      r(20, 1, 3, 7, "#9ad6f4");
      r(36, 0, 8, 8, "#e8ecef");
      r(37, 1, 6, 6, "#1a2a3a");
      return outline(c, C.ink);
    },
    scope() {
      const [c, g] = make(16, 24);
      const { r, p } = pen(g);
      r(0, 8, 16, 4, wood);
      r(1, 12, 2, 12, woodD);
      r(13, 12, 2, 12, woodD);
      r(1, 0, 14, 9, "#5a6270");
      r(2, 1, 9, 7, "#123a2a");
      for (let i = 0; i < 9; i++) p(2 + i, 4 + Math.round(Math.sin(i * 1.3) * 2), "#7ef3a0");
      p(13, 3, "#f04a4a");
      p(13, 6, "#7ef3a0");
      return outline(c, C.ink);
    },
    rack() {
      const [c, g] = make(16, 32);
      const { r, p } = pen(g);
      r(0, 0, 16, 32, "#2f3540");
      for (let y = 2; y < 30; y += 5) {
        r(2, y, 12, 4, "#454d5a");
        p(4, y + 1, y % 3 ? "#7ef3a0" : "#6fd3e8");
        p(6, y + 1, "#f2c84a");
        r(9, y + 2, 4, 1, "#2a2f38");
      }
      return outline(c, C.ink);
    },
    plant() {
      const [c, g] = make(16, 24);
      const { r } = pen(g);
      r(4, 16, 8, 8, "#c86a3a");
      r(3, 16, 10, 2, "#e08a5a");
      r(3, 4, 4, 9, C.leaf);
      r(9, 2, 4, 11, C.leaf);
      r(6, 8, 4, 8, C.leafL);
      r(1, 9, 3, 4, C.leafD);
      r(12, 10, 3, 4, C.leafD);
      return outline(c, C.ink);
    },
    bed() {
      const [c, g] = make(16, 32);
      const { r } = pen(g);
      r(0, 0, 16, 32, woodD);
      r(1, 3, 14, 27, "#f4f4f4");
      r(2, 4, 12, 6, "#ffffff");
      r(1, 12, 14, 18, "#5a8ad8");
      r(1, 12, 14, 2, "#8ab0f0");
      return outline(c, C.ink);
    },
    tv() {
      const [c, g] = make(16, 24);
      const { r } = pen(g);
      r(0, 12, 16, 12, woodD);
      r(1, 13, 14, 3, woodL);
      r(1, 0, 14, 12, "#3a3a44");
      r(2, 1, 12, 9, "#6fb8e8");
      r(3, 2, 4, 2, "#d8f0ff");
      return outline(c, C.ink);
    },
    table() {
      const [c, g] = make(32, 24);
      const { r } = pen(g);
      r(0, 4, 32, 10, "#f4f4f4");
      r(0, 12, 32, 2, "#d8d8dc");
      r(3, 14, 2, 10, woodD);
      r(27, 14, 2, 10, woodD);
      r(12, 2, 6, 5, "#f4f4f4");
      r(13, 1, 4, 2, "#8a5a32");
      return outline(c, C.ink);
    },
    counter() {
      const [c, g] = make(48, 24);
      const { r } = pen(g);
      r(0, 6, 48, 18, "#8a5a32");
      r(0, 4, 48, 4, "#d9a86b");
      for (let x = 4; x < 46; x += 8) r(x, 10, 6, 12, "#a8743e");
      r(6, 0, 6, 5, "#f4f4f4");
      r(30, 0, 10, 5, "#4a4a5a");
      r(32, -1, 2, 2, "#e04a4a");
      return outline(c, C.ink);
    },
    rug() {
      const [c, g] = make(48, 32);
      const { r } = pen(g);
      r(0, 0, 48, 32, "#c84a4a");
      r(3, 3, 42, 26, "#e8c06a");
      r(6, 6, 36, 20, "#c84a4a");
      return c;
    },
    /* Step-shaped energy display for the Planck lab. */
    stairs() {
      const [c, g] = make(48, 32);
      const { r } = pen(g);
      r(0, 0, 48, 32, "#2a3240");
      for (let i = 0; i < 5; i++) {
        r(4 + i * 8, 26 - i * 5, 8, 2, "#f2c84a");
        r(4 + i * 8, 28 - i * 5, 8, 2 + i * 5, "#3a4a60");
      }
      r(2, 2, 44, 1, "#4a5a70");
      return outline(c, C.ink);
    },
    /* Double-slit apparatus with an interference pattern on its screen. */
    slits() {
      const [c, g] = make(48, 32);
      const { r } = pen(g);
      r(0, 20, 48, 6, "#4a5260");
      r(2, 26, 3, 6, "#3a4250");
      r(43, 26, 3, 6, "#3a4250");
      r(2, 14, 6, 6, "#d84a4a");
      r(20, 4, 3, 16, "#8a96a4");
      r(20, 9, 3, 2, "#2a3240");
      r(20, 13, 3, 2, "#2a3240");
      r(38, 0, 8, 20, "#1a2230");
      for (let y = 1; y < 20; y++) {
        const k = Math.cos((y - 10) / 1.6) ** 2 * Math.exp(-((y - 10) ** 2) / 60);
        r(39, y, 6, 1, "rgba(126,243,255," + k.toFixed(2) + ")");
      }
      return outline(c, C.ink);
    },
    chest(v) {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(1, 5, 14, 10, "#a8743e");
      r(1, 3, 14, 4, v ? "#f2c84a" : "#cf9a5c");
      r(1, 7, 14, 1, "#7a5028");
      r(7, 6, 2, 4, "#f2d04a");
      return outline(c, C.ink);
    },
    telescope() {
      const [c, g] = make(32, 32);
      const { r } = pen(g);
      for (let i = 0; i < 16; i++) r(6 + i, 16 - i, 6, 4, i < 3 ? "#3a4250" : "#e8ecef");
      r(20, 0, 8, 6, "#3a4250");
      r(13, 18, 2, 14, "#5a6270");
      r(8, 30, 12, 2, "#5a6270");
      return outline(c, C.ink);
    },
    bongos() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(1, 5, 6, 10, "#c86a3a");
      r(9, 7, 6, 8, "#c86a3a");
      r(1, 4, 6, 2, "#f4ecd8");
      r(9, 6, 6, 2, "#f4ecd8");
      r(7, 9, 2, 2, "#5a3a1a");
      return outline(c, C.ink);
    },
    detector(v) {
      const [c, g] = make(16, 24);
      const { r } = pen(g);
      r(2, 4, 12, 16, "#e8ecef");
      r(4, 6, 8, 6, "#1a2230");
      r(5, 7, 6, 4, v ? "#f07a3a" : "#38a3e6");
      r(3, 20, 10, 4, "#5a6270");
      return outline(c, C.ink);
    },
    console() {
      const [c, g] = make(48, 24);
      const { r, p } = pen(g);
      r(0, 8, 48, 16, "#2a1f3a");
      r(0, 8, 48, 3, "#4a3466");
      for (let x = 4; x < 44; x += 6) p(x, 14, x % 12 ? "#ff4a6a" : "#7ef3ff");
      r(4, 0, 18, 9, "#1a1028");
      r(5, 1, 16, 7, "#5a2a6a");
      r(26, 0, 18, 9, "#1a1028");
      r(27, 1, 16, 7, "#2a4a6a");
      return outline(c, C.ink);
    },
    glass() {
      const [c, g] = make(32, 16);
      const { r } = pen(g);
      r(0, 0, 32, 16, "rgba(154,214,244,0.55)");
      r(2, 2, 2, 12, "rgba(255,255,255,0.8)");
      r(0, 14, 32, 2, "#5a6270");
      return outline(c, C.ink);
    },
    beakers() {
      const [c, g] = make(32, 24);
      const { r } = pen(g);
      r(0, 10, 32, 6, "#c8ced6");
      r(0, 10, 32, 2, "#e4e8ec");
      r(2, 16, 3, 8, "#8a94a0");
      r(27, 16, 3, 8, "#8a94a0");
      r(4, 2, 5, 8, "#d8f0fc");
      r(4, 6, 5, 4, "#7ef3a0");
      r(12, 4, 4, 6, "#d8f0fc");
      r(12, 6, 4, 4, "#f38ac8");
      r(20, 0, 7, 10, "#d8f0fc");
      r(20, 5, 7, 5, "#6fd3e8");
      r(22, 0, 3, 2, "#d8f0fc");
      return outline(c, C.ink);
    },
    clock() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(2, 2, 12, 12, "#f4ecd8");
      r(7, 4, 2, 5, "#2a2433");
      r(7, 7, 4, 2, "#2a2433");
      return outline(c, C.ink);
    },
    poster(v) {
      const [c, g] = make(16, 16);
      const { r, p } = pen(g);
      const bg = ["#f4e4a0", "#c8e0f4", "#f4c8d8"][v % 3];
      r(1, 1, 14, 13, bg);
      if (v % 3 === 0) {
        /* Bloch sphere sketch. */
        r(4, 4, 8, 7, "#ffffff");
        r(7, 3, 2, 10, "#3a64b8");
        p(10, 5, "#d84a4a");
      } else if (v % 3 === 1) {
        for (let i = 0; i < 12; i++) p(2 + i, 7 + Math.round(Math.sin(i / 1.5) * 3), "#3a64b8");
      } else {
        r(3, 4, 4, 6, "#7451a8");
        r(9, 4, 4, 6, "#7451a8");
        r(6, 6, 4, 2, "#7451a8");
      }
      return outline(c, C.ink);
    },
    window() {
      const [c, g] = make(32, 16);
      const { r } = pen(g);
      r(0, 0, 32, 14, "#ffffff");
      r(2, 2, 28, 10, "#8ed0f4");
      r(4, 3, 6, 4, "#d8f4ff");
      r(15, 0, 2, 14, "#ffffff");
      return outline(c, C.ink);
    },
    stool() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(3, 4, 10, 4, "#d84a4a");
      r(7, 8, 2, 7, "#5a6270");
      r(4, 14, 8, 2, "#5a6270");
      return outline(c, C.ink);
    },
    snowman(v) {
      const small = v === 1;
      const [c, g] = make(16, small ? 14 : 24);
      const { r, p } = pen(g);
      const W = "#f6fbff",
        D = "#c9dcef";
      if (small) {
        r(3, 6, 10, 7, W), r(2, 8, 12, 4, W), r(3, 11, 10, 2, D);
        r(4, 2, 8, 6, W), r(3, 3, 10, 4, W);
        r(4, 0, 2, 3, W), r(10, 0, 2, 3, W);
        p(6, 4, "#2a2433"), p(9, 4, "#2a2433"), r(6, 3, 1, 1, "#2a2433"), r(9, 3, 1, 1, "#2a2433");
        p(7, 6, "#f07a3a"), p(8, 6, "#f07a3a");
        return outline(c, C.ink);
      }
      r(2, 14, 12, 9, W), r(1, 16, 14, 5, W), r(2, 20, 12, 3, D);
      r(4, 7, 8, 8, W), r(3, 9, 10, 4, W);
      r(5, 0, 6, 2, "#2a2433"), r(4, 2, 8, 1, "#2a2433");
      r(5, 3, 6, 5, W);
      p(6, 4, "#2a2433"), p(9, 4, "#2a2433");
      r(8, 6, 3, 1, "#f07a3a");
      r(4, 8, 8, 2, "#d84a4a"), r(10, 10, 2, 3, "#d84a4a");
      p(8, 11, "#2a2433"), p(8, 13, "#2a2433"), p(8, 17, "#2a2433");
      r(0, 10, 3, 1, "#8a5a32"), r(13, 9, 3, 1, "#8a5a32");
      return outline(c, C.ink);
    },
    crate() {
      const [c, g] = make(16, 16);
      const { r } = pen(g);
      r(1, 2, 14, 13, wood);
      r(1, 2, 14, 2, woodL);
      r(1, 8, 14, 1, woodD);
      return outline(c, C.ink);
    },
  };

  /* Large qubit-orb and badge icons for the UI. */
  function badgeIcon(i, earned) {
    const key = "badge" + i + earned;
    if (cache.has(key)) return cache.get(key);
    const [c, g] = make(16, 16);
    const { r, p } = pen(g);
    const cols = ["#e0884a", "#4a9ad8", "#9a6ad8", "#d86aa0", "#d8b03a", "#3abac8", "#e0603a"];
    const col = earned ? cols[i] : "#b8b8c0",
      d = shade(col, -0.3),
      l = shade(col, 0.4);
    const shapes = [
      () => (r(4, 2, 8, 12, col), r(2, 4, 12, 8, col)),
      () => (r(3, 3, 10, 10, col), r(1, 6, 14, 4, col), r(6, 1, 4, 14, col)),
      () => (r(1, 4, 8, 8, col), r(7, 4, 8, 8, col)),
      () => (r(2, 2, 12, 12, col), r(4, 0, 8, 16, col), r(0, 4, 16, 8, col)),
      () => {
        for (let y = 0; y < 14; y++) {
          const w = y < 7 ? 2 + y * 2 : 2 + (13 - y) * 2;
          r(8 - w / 2, y + 1, w, 1, col);
        }
      },
      /* Reverse: a snowflake-ish round-trip ring. */
      () => (r(3, 1, 10, 14, col), r(1, 3, 14, 10, col), r(6, 5, 4, 6, d)),
      /* Dense: a stacked pair of bars, two bits in one. */
      () => (r(2, 2, 12, 5, col), r(2, 9, 12, 5, col), r(1, 3, 14, 3, col), r(1, 10, 14, 3, col)),
    ];
    shapes[i]();
    r(5, 4, 3, 2, l);
    p(10, 11, d);
    if (!earned) r(6, 6, 4, 4, "#9a9aa4");
    outline(c, C.ink);
    cache.set(key, c);
    return c;
  }

  global.Art = {
    C,
    CAST,
    make,
    shade,
    rng,
    outline,
    person,
    cat,
    grassTile,
    tallGrass,
    flowerTile,
    pathTile,
    snowTile,
    iceTile,
    waterTile,
    bridgeTile,
    plazaTile,
    circuitTile,
    floorTile,
    tree,
    building,
    prop,
    badgeIcon,
  };
})(typeof window !== "undefined" ? window : globalThis);
