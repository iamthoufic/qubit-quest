/* Qubit Quest — sound. Every effect and the composed soundtrack are synthesised
 * live with Web Audio, so they cost almost nothing to download.
 * GameAudio.sfx(name) plays an effect; GameAudio.play(song) / stop() run the music.
 */
(function (global) {
  "use strict";
  let ctx = null,
    master,
    musicBus,
    sfxBus,
    reverb,
    reverbSend,
    echo,
    noiseBuf;
  const vol = { music: 0.8, sfx: 0.9 };

  /* ---------- Context & shared effects ---------- */
  function ac() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    sfxBus = ctx.createGain();
    sfxBus.gain.value = vol.sfx;
    musicBus.connect(master);
    sfxBus.connect(master);
    /* A small generated room reverb, shared by music and effects. */
    reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.8);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    reverb.buffer = ir;
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.22;
    reverbSend.connect(reverb).connect(master);
    /* Ping-pong-ish echo for bells and sparkles. */
    echo = ctx.createDelay(1);
    echo.delayTime.value = 0.27;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    echo.connect(lp).connect(fb).connect(echo);
    const echoOut = ctx.createGain();
    echoOut.gain.value = 0.35;
    lp.connect(echoOut).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pulses = {};
  /* Narrow pulse waves give the bright handheld-console lead. */
  function pulse(duty) {
    if (pulses[duty]) return pulses[duty];
    const n = 32,
      re = new Float32Array(n),
      im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return (pulses[duty] = ctx.createPeriodicWave(re, im));
  }
  function env(g, t, a, peak, d, sus, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + d);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), end);
    g.gain.exponentialRampToValueAtTime(0.0001, end + rel);
  }
  function osc(type, f, t, stop, dest) {
    const o = ctx.createOscillator();
    if (typeof type === "number") o.setPeriodicWave(pulse(type));
    else o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.connect(dest);
    o.start(t);
    o.stop(stop);
    return o;
  }
  function noise(t, dur, dest) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.connect(dest);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur);
    return s;
  }
  function out(bus, wet = 0, dly = 0) {
    const g = ctx.createGain();
    g.connect(bus);
    if (wet) {
      const w = ctx.createGain();
      w.gain.value = wet;
      g.connect(w).connect(reverbSend);
    }
    if (dly) {
      const e = ctx.createGain();
      e.gain.value = dly;
      g.connect(e).connect(echo);
    }
    return g;
  }

  /* ---------- Instruments ---------- */
  const INST = {
    /* Bright pulse lead with a touch of delayed vibrato. */
    lead(m, t, dur, v, bus) {
      const g = out(bus, 0.35, 0.25);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 4200;
      lp.connect(g);
      const o = osc(0.25, hz(m), t, t + dur + 0.3, lp);
      const lfo = ctx.createOscillator(),
        lg = ctx.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(hz(m) * 0.006, t + Math.min(0.35, dur));
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.3);
      env(g, t, 0.01, 0.11 * v, 0.12, 0.65, 0.12, t + dur);
    },
    /* Soft, breathy flute: triangle plus a little filtered noise. */
    flute(m, t, dur, v, bus) {
      const g = out(bus, 0.45, 0.2);
      const o = osc("triangle", hz(m), t, t + dur + 0.3, g);
      const lfo = ctx.createOscillator(),
        lg = ctx.createGain();
      lfo.frequency.value = 4.8;
      lg.gain.value = hz(m) * 0.008;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.3);
      env(g, t, 0.05, 0.2 * v, 0.1, 0.8, 0.18, t + dur);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = hz(m) * 2;
      bp.Q.value = 3;
      const ng = ctx.createGain();
      env(ng, t, 0.03, 0.025 * v, 0.1, 0.4, 0.1, t + dur);
      noise(t, dur + 0.2, bp);
      bp.connect(ng).connect(bus);
    },
    /* Music-box / celesta: sine with an inharmonic shimmer and long ring. */
    bell(m, t, dur, v, bus) {
      const g = out(bus, 0.5, 0.35);
      osc("sine", hz(m), t, t + 1.6, g);
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      g2.connect(g);
      osc("sine", hz(m) * 3.01, t, t + 0.6, g2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    },
    /* Plucked arpeggio: filtered square with a snappy filter envelope. */
    pluck(m, t, dur, v, bus) {
      const g = out(bus, 0.3, 0.15);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 4;
      lp.frequency.setValueAtTime(3800, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.2);
      lp.connect(g);
      osc(0.5, hz(m), t, t + 0.4, lp);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    },
    /* Warm pad: two detuned saws through a slow low-pass. */
    pad(m, t, dur, v, bus) {
      const g = out(bus, 0.6);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      lp.connect(g);
      for (const d of [-7, 7]) osc("sawtooth", hz(m), t, t + dur + 0.8, lp).detune.value = d;
      env(g, t, Math.min(0.5, dur / 2), 0.022 * v, 0.2, 0.85, 0.6, t + dur);
    },
    bass(m, t, dur, v, bus) {
      const g = out(bus, 0.05);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 700;
      lp.connect(g);
      osc("triangle", hz(m), t, t + dur + 0.1, lp);
      osc(0.5, hz(m), t, t + dur + 0.1, lp).detune.value = 3;
      env(g, t, 0.008, 0.16 * v, 0.08, 0.6, 0.06, t + dur * 0.9);
    },
    kick(m, t, dur, v, bus) {
      const g = out(bus);
      const o = osc("sine", 120, t, t + 0.3, g);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.32 * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    },
    snare(m, t, dur, v, bus) {
      const g = out(bus, 0.25);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800;
      bp.Q.value = 0.8;
      bp.connect(g);
      noise(t, 0.2, bp);
      g.gain.setValueAtTime(0.13 * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      const tg = ctx.createGain();
      tg.connect(bus);
      osc("triangle", 190, t, t + 0.1, tg);
      tg.gain.setValueAtTime(0.06 * v, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    },
    hat(m, t, dur, v, bus) {
      const g = out(bus);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 7000;
      hp.connect(g);
      noise(t, 0.06, hp);
      g.gain.setValueAtTime(0.045 * v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    },
    shaker(m, t, dur, v, bus) {
      const g = out(bus);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 5200;
      bp.connect(g);
      noise(t, 0.09, bp);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03 * v, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    },
    /* Sleigh-bell jingle for the mountains. */
    jingle(m, t, dur, v, bus) {
      const g = out(bus, 0.3);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 6000;
      hp.connect(g);
      noise(t, 0.12, hp);
      for (const f of [5200, 6900]) osc("sine", f, t, t + 0.15, g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.018 * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    },
  };

  /* ---------- Songs ----------
   * Melodies are written one token per eighth note: a note name, "-" to hold, "." for a rest.
   * Chords are one per bar; bass and arpeggio patterns are generated from them.
   */
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(name) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  }
  function melody(str) {
    const toks = str.trim().split(/\s+/),
      notes = [];
    toks.forEach((tk, i) => {
      if (tk === "-" || tk === ".") return;
      let len = 1;
      while (toks[i + len] === "-") len++;
      notes.push([i * 2, midi(tk), len * 2]);
    });
    return { notes, steps: toks.length * 2 };
  }
  /* "Am" → root midi in octave 3, plus the triad. */
  function chord(name) {
    const m = /^([A-G])(#|b)?(m|dim)?(7)?$/.exec(name);
    const root = 48 + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    const third = m[3] === "m" || m[3] === "dim" ? 3 : 4,
      fifth = m[3] === "dim" ? 6 : 7;
    const tones = [root, root + third, root + fifth];
    if (m[4]) tones.push(root + 10);
    return { root, tones };
  }
  const BASS = {
    walk: [[0, 0, 3], [4, 7, 3], [8, 0, 3], [12, 12, 3]],
    pulse: [[0, 0, 2], [2, 0, 2], [4, 0, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 0, 2], [14, 0, 2]],
    sway: [[0, 0, 6], [6, 7, 2], [8, 0, 6], [14, 7, 2]],
    long: [[0, 0, 8], [8, 7, 8]],
    drone: [[0, 0, 16]],
  };
  const ARP = {
    up: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
    roll: [0, 2, 1, 3, 2, 1, 0, 2, 0, 2, 1, 3, 2, 1, 0, 2],
    sparse: [0, null, null, 2, null, null, 1, null, 3, null, null, 2, null, null, 1, null],
    eighth: [0, null, 1, null, 2, null, 1, null, 3, null, 2, null, 1, null, 2, null],
  };
  const SONGS = {
    /* Hilbert Hollow: sunny, bouncy, C major. */
    town: {
      bpm: 112,
      swing: 0.08,
      lead: "lead",
      chords: ["C", "Am", "F", "G", "C", "Am", "Dm", "G"],
      mel: "E5 - G5 - C6 - B5 A5  G5 - E5 - . C5 D5 E5  F5 - A5 - G5 F5 E5 D5  E5 - D5 - . . G4 .  E5 - G5 - C6 - D6 E6  D6 - C6 - A5 - G5 -  F5 E5 D5 - A5 - F5 -  G5 - - - D5 - B4 -",
      bass: "walk",
      arp: "eighth",
      arpInst: "bell",
      arpVol: 0.35,
      pad: true,
      drums: { kick: "x.......x.......", snare: "....x.......x...", hat: "..x...x...x...x." },
    },
    /* Cottage, café, retreat, lodge: the town tune, unhurried and unplugged. */
    home: {
      bpm: 84,
      lead: "bell",
      leadVol: 0.8,
      chords: ["C", "Am", "F", "G", "C", "Am", "Dm", "G"],
      mel: "E5 - G5 - C6 - B5 A5  G5 - E5 - . C5 D5 E5  F5 - A5 - G5 F5 E5 D5  E5 - D5 - . . G4 .  E5 - G5 - C6 - D6 E6  D6 - C6 - A5 - G5 -  F5 E5 D5 - A5 - F5 -  G5 - - - D5 - B4 -",
      bass: "long",
      arp: "sparse",
      arpInst: "pluck",
      arpVol: 0.5,
      pad: true,
    },
    /* Entanglement Bay: breezy flute over a lilting beat, F major. */
    bay: {
      bpm: 96,
      swing: 0.16,
      lead: "flute",
      chords: ["F", "Dm", "Bb", "C", "F", "Am", "Bb", "C"],
      mel: "C5 - F5 - A5 - G5 F5  A5 - - - F5 - D5 -  D5 F5 Bb5 - A5 - G5 -  G5 - - - . . C5 -  C5 - F5 - C6 - Bb5 A5  A5 - G5 - E5 - C5 -  D5 - F5 - G5 - A5 Bb5  G5 - - - - - . .",
      bass: "sway",
      arp: "roll",
      arpInst: "pluck",
      arpVol: 0.4,
      pad: true,
      drums: { kick: "x.........x.....", shaker: "x.xxx.xxx.xxx.xx" },
    },
    /* Amplitude Grove: hushed and curious, A minor with a Dorian lift. */
    grove: {
      bpm: 86,
      lead: "bell",
      chords: ["Am", "G", "F", "E", "Am", "C", "D", "E"],
      mel: "A4 - C5 - E5 - D5 C5  B4 - - - D5 - G5 -  A5 - G5 F5 E5 - C5 -  B4 - - - G#4 - - -  A4 C5 E5 A5 - - G5 E5  G5 - - - E5 - C5 -  F#5 - E5 - D5 - A4 -  G#5 - - - E5 - - -",
      bass: "long",
      arp: "up",
      arpInst: "pluck",
      arpVol: 0.32,
      pad: true,
    },
    /* Coherence Peaks: a music box in the snow, D minor, with sleigh bells. */
    peaks: {
      bpm: 84,
      lead: "bell",
      chords: ["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C"],
      mel: "A4 . D5 . F5 E5 D5 .  F5 . D5 . Bb4 . A4 .  C5 . F5 . A5 G5 F5 .  E5 . G5 . E5 D5 C5 .  D5 F5 A5 . G5 F5 E5 .  D5 . F5 . D5 . Bb4 .  A4 C5 F5 . E5 . C5 .  E5 - - - G4 - A4 -",
      bass: "long",
      arp: "sparse",
      arpInst: "pluck",
      arpVol: 0.4,
      pad: true,
      drums: { jingle: "x...x...x...x..x" },
    },
    /* Laboratories: steady and focused, so you can think. E minor. */
    lab: {
      bpm: 100,
      lead: "flute",
      leadVol: 0.7,
      chords: ["Em", "C", "G", "D", "Em", "C", "Am", "B"],
      mel: ". . B4 - - - . .  . . C5 - E5 - . .  . . D5 - - - B4 -  A4 - - - - - . .  . . G5 - F#5 - E5 -  . . E5 - G5 - . .  C6 - B5 - A5 - E5 -  D#5 - - - F#5 - - -",
      bass: "pulse",
      bassVol: 0.55,
      arp: "up",
      arpInst: "pluck",
      arpVol: 0.45,
      pad: true,
      drums: { kick: "x.......x.......", hat: "..x...x...x...x." },
    },
    /* The Secret Tower: tense and driving, C minor. */
    tower: {
      bpm: 124,
      lead: "lead",
      leadVol: 0.85,
      chords: ["Cm", "Ab", "Fm", "G", "Cm", "Ab", "Fm", "G"],
      mel: "C5 . C5 . Eb5 . G5 .  Ab5 - G5 - Eb5 - C5 .  F5 . F5 . Ab5 . C6 .  B5 - - - G5 - D5 -  C5 . C5 . Eb5 . G5 .  Ab5 - G5 - Eb5 - C5 .  F5 . Ab5 . G5 . F5 .  D5 - - - B4 - - -",
      bass: "pulse",
      arp: "roll",
      arpInst: "pluck",
      arpVol: 0.3,
      drums: { kick: "x...x...x...x...", snare: "....x.......x..x", hat: "xxxxxxxxxxxxxxxx" },
    },
  };
  for (const s of Object.values(SONGS)) {
    s.melody = melody(s.mel);
    s.chordList = s.chords.map(chord);
  }

  /* ---------- Sequencer ---------- */
  const seq = { song: null, name: null, timer: null, step: 0, next: 0, bus: null };
  function scheduleStep(s, i, t, bus) {
    const bars = s.chords.length,
      bar = Math.floor(i / 16) % bars,
      st = i % 16,
      sixteenth = 60 / s.bpm / 4;
    const ch = s.chordList[bar];
    const at = (k) => t + (k % 2 ? s.swing || 0 : 0) * sixteenth;
    const total = i % (bars * 16);
    for (const [start, m, len] of s.melody.notes) if (start === total) INST[s.lead](m, at(st), len * sixteenth * 0.92, s.leadVol || 1, bus);
    for (const [k, off, len] of BASS[s.bass]) if (k === st) INST.bass(ch.root - 12 + off, at(st), len * sixteenth, s.bassVol || 1, bus);
    const a = ARP[s.arp][st];
    if (a !== null && a !== undefined) {
      const tones = ch.tones.length > 3 ? ch.tones : [...ch.tones, ch.root + 12];
      INST[s.arpInst](tones[a] + 12, at(st), sixteenth * 1.5, s.arpVol || 0.4, bus);
    }
    if (s.pad && st === 0) for (const n of ch.tones) INST.pad(n + 12, t, sixteenth * 15.5, 1, bus);
    if (s.drums) for (const [d, pat] of Object.entries(s.drums)) if (pat[st] === "x") INST[d](0, at(st), sixteenth, 1, bus);
  }
  function tick() {
    const s = seq.song;
    if (!s) return;
    const sixteenth = 60 / s.bpm / 4;
    while (seq.next < ctx.currentTime + 0.3) {
      scheduleStep(s, seq.step, seq.next, seq.bus);
      seq.next += sixteenth;
      seq.step++;
    }
  }
  function play(name) {
    if (!ac()) return;
    if (seq.name === name && seq.timer) return;
    stop();
    const s = SONGS[name];
    if (!s) return;
    const bus = ctx.createGain();
    bus.connect(musicBus);
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2);
    musicBus.gain.setTargetAtTime(vol.music, ctx.currentTime, 0.1);
    Object.assign(seq, { song: s, name, bus, step: 0, next: ctx.currentTime + 0.12 });
    tick();
    seq.timer = setInterval(tick, 80);
  }
  function stop() {
    if (!seq.timer) return;
    clearInterval(seq.timer);
    seq.timer = null;
    const bus = seq.bus;
    seq.song = null;
    seq.name = null;
    try {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ctx.currentTime);
      bus.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
      setTimeout(() => bus.disconnect(), 3500);
    } catch {}
  }

  /* ---------- Sound effects ---------- */
  function tone(type, f0, f1, t, dur, v, bus, wet = 0.15, dly = 0) {
    /* Pulse waves come out quieter than plain oscillators: even them up. */
    if (typeof type === "number") v *= 2.5;
    const g = out(bus, wet, dly);
    const o = osc(type, f0, t, t + dur + 0.05, g);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function chime(notes, t, gap, v, bus, inst = "bell") {
    notes.forEach((m, i) => INST[inst](m, t + i * gap, gap * 1.5, v, bus));
  }
  const SFX = {
    select: (t, b) => tone(0.25, 1320, 1760, t, 0.05, 0.16, b, 0.05),
    menu: (t, b) => (tone(0.25, 880, 880, t, 0.04, 0.13, b, 0.1), tone(0.25, 1318, 1318, t + 0.045, 0.06, 0.13, b, 0.1)),
    text: (t, b) => tone("triangle", 600 + Math.random() * 80, 600, t, 0.025, 0.09, b, 0),
    bump: (t, b) => {
      tone("sine", 150, 55, t, 0.12, 0.55, b, 0);
      const g = out(b),
        lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 400;
      lp.connect(g);
      noise(t, 0.08, lp);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    },
    door: (t, b) => {
      const g = out(b, 0.3),
        bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(400, t);
      bp.frequency.exponentialRampToValueAtTime(2400, t + 0.25);
      bp.connect(g);
      noise(t, 0.3, bp);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      chime([72, 79], t + 0.08, 0.08, 0.6, b);
    },
    gate: (t, b) => (INST.pluck(76, t, 0.1, 3.5, b), tone(0.25, 988, 1480, t + 0.03, 0.07, 0.11, b, 0.2)),
    run: (t, b) => {
      chime([67, 71, 74, 79], t, 0.06, 3, b, "pluck");
      const g = out(b, 0.4),
        bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(800, t);
      bp.frequency.exponentialRampToValueAtTime(6000, t + 0.4);
      bp.connect(g);
      noise(t, 0.45, bp);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    },
    shot: (t, b) => (tone("square", 1600, 600, t, 0.06, 0.4, b, 0.1), INST.bell(84, t + 0.02, 0.2, 0.6, b)),
    collapse: (t, b) => tone("sine", 2400, 1200, t, 0.12, 0.32, b, 0.3, 0.3),
    lamp: (t, b) => chime([67, 79, 86], t, 0.07, 0.8, b),
    collect: (t, b) => chime([79, 83, 86, 91], t, 0.06, 0.9, b),
    notice: (t, b) => (tone(0.25, 1046, 1046, t, 0.035, 0.09, b, 0.1), tone(0.25, 1568, 1568, t + 0.04, 0.06, 0.09, b, 0.1)),
    win: (t, b) => {
      chime([72, 76, 79, 84], t, 0.07, 0.9, b);
      [60, 64, 67].forEach((m) => INST.pad(m + 12, t + 0.28, 0.6, 3, b));
    },
    badge: (t, b) => SFX.fanfare(t, b),
    fanfare: (t, b) => {
      const n = [[72, 0, 0.12], [72, 0.12, 0.08], [72, 0.2, 0.08], [76, 0.3, 0.3], [74, 0.62, 0.12], [76, 0.74, 0.12], [79, 0.86, 0.5]];
      for (const [m, d, l] of n) INST.lead(m, t + d, l, 1.4, b);
      for (const [m, d] of [[48, 0], [55, 0.3], [43, 0.62], [48, 0.86]]) INST.bass(m, t + d, 0.28, 1, b);
      chime([84, 88, 91, 96], t + 0.9, 0.06, 0.7, b);
      INST.snare(0, t + 0.86, 0.1, 1, b);
    },
    wrong: (t, b) => (tone(0.5, 330, 300, t, 0.1, 0.1, b, 0.1), tone(0.5, 262, 240, t + 0.1, 0.16, 0.1, b, 0.1)),
  };
  let lastText = 0;
  function sfx(name) {
    if (!ac()) return;
    const fn = SFX[name] || SFX.select;
    const t = ctx.currentTime + 0.005;
    if (name === "text") {
      if (t - lastText < 0.05) return;
      lastText = t;
    }
    try {
      fn(t, sfxBus);
    } catch {}
  }
  function setVolume(kind, v) {
    vol[kind] = v;
    if (!ctx) return;
    if (kind === "sfx") sfxBus.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    else if (seq.timer) musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  }

  global.GameAudio = { sfx, play, stop, setVolume, unlock: ac, songs: Object.keys(SONGS), get playing() { return seq.name; }, get ctx() { return ctx; } };
})(typeof window !== "undefined" ? window : globalThis);
