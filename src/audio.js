import { TUNES } from './const.js';
// All sound is synthesised with Web Audio. createKit works on any context, so the viewer can render it offline and measure it.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const jitter = a => 1 + (Math.random() * 2 - 1) * a;

/* ---------- instruments and effects ---------- */

export function createKit(ctx) {
  const node = (type, props = {}, to) => { const n = ctx['create' + type](); for (const k in props) { if (n[k] instanceof AudioParam) n[k].value = props[k]; else n[k] = props[k]; } if (to) n.connect(to); return n; };

  // voices > buses > mix > limiter > soft ceiling. The ceiling is a last guard: it is a straight line up to 0.8.
  const ceiling = node('WaveShaper', {}, ctx.destination), curve = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.16 * Math.tanh((a - 0.8) / 0.16)); }
  ceiling.curve = curve;
  const trim = node('Gain', { gain: 0.72 }, ceiling); // undoes the make-up gain the compressor adds by itself
  const limiter = node('DynamicsCompressor', { threshold: -8, knee: 4, ratio: 20, attack: 0.002, release: 0.12 }, trim);
  const mix = node('Gain', { gain: 1 }, limiter), fx = node('Gain', { gain: 0.9 }, mix), band = node('Gain', { gain: 0 }, mix);
  const echo = node('Delay', { delayTime: 0.17 }), wet = node('Gain', { gain: 0.34 }), damp = node('BiquadFilter', { type: 'lowpass', frequency: 3200 });
  echo.connect(damp); damp.connect(wet); wet.connect(echo); wet.connect(mix);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), white = noise.getChannelData(0);
  for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
  const applause = ctx.createBuffer(2, ctx.sampleRate * 1.7, ctx.sampleRate); // about 150 single claps
  for (let ch = 0; ch < 2; ch++) { const d = applause.getChannelData(ch); for (let n = 0; n < 150; n++) { const u = Math.random(), at = Math.floor(u * 1.55 * ctx.sampleRate), amp = (0.18 + 0.4 * Math.random()) * Math.min(1, u * 9) * (1 - u) ** 0.6; let y = 0; for (let i = 0; i < 700; i++) { y += (white[(at + i) % white.length] - y) * 0.45; d[at + i] += y * amp * Math.exp(-i / 130); } } }

  // One enveloped oscillator: f glides to 'to', g is the peak, a the attack, d the whole length
  function tone(out, t, { type = 'sine', f, to, g, a = 0.002, d, glide = d, detune = 0 }) {
    const o = node('Oscillator', { type, detune }), v = node('Gain', { gain: 0 }, out);
    o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); o.start(t); o.stop(t + d + 0.02);
  }
  // Filtered noise with the same envelope
  function hiss(out, t, { type = 'bandpass', f, to, q = 0.8, g, a = 0.001, d }) {
    const s = node('BufferSource', { buffer: noise, loop: true }), v = node('Gain', { gain: 0 }, out), b = node('BiquadFilter', { type, frequency: f, Q: q }, v);
    if (to) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); }
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b); s.start(t, Math.random()); s.stop(t + d + 0.02);
  }
  // A crowd vowel: saw voices through two formants. bend = pitch over time as [share of length, factor]
  function voices(out, t, { notes, formants, bend, g, a, d }) {
    const v = node('Gain', { gain: 0 }, out);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setValueAtTime(g, t + d * 0.45); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const mouths = formants.map(([f, q, gain]) => { const m = node('Gain', { gain }, v); return node('BiquadFilter', { type: 'bandpass', frequency: f, Q: q }, m); });
    for (const f of notes) {
      const o = node('Oscillator', { type: 'sawtooth' }), late = Math.random() * 0.07, base = f * jitter(0.03);
      o.frequency.setValueAtTime(base * bend[0][1], t); for (const [at, k] of bend) o.frequency.linearRampToValueAtTime(base * k * jitter(0.02), t + late + at * d);
      for (const m of mouths) o.connect(m);
      o.start(t + late); o.stop(t + d + 0.02);
    }
  }
  const bell = (out, t, f, g, d) => { tone(out, t, { f, g, d }); tone(out, t, { f: f * 2.76, g: g * 0.35, d: d * 0.4 }); };
  // A bright brass-like note for jingles
  const horn = (out, t, m, g, d) => { const lp = node('BiquadFilter', { type: 'lowpass', frequency: 2600, Q: 0.7 }, out); lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(3400, t + 0.05); lp.frequency.exponentialRampToValueAtTime(1100, t + d); for (const detune of [-7, 7]) tone(lp, t, { type: 'sawtooth', f: hz(m), g, a: 0.012, d, detune }); };
  const strike = (o, t, r, f, g) => { // racket hit: string noise, frame tone, body
    hiss(o, t, { f: f * 3.6 * r, g: g * 0.95, d: 0.03 + g * 0.018 });
    tone(o, t, { type: 'triangle', f: f * r, to: f * 0.3 * r, g: g * 0.95, d: 0.09 });
    tone(o, t, { f: 195 * r, to: 72 * r, g: g * 0.85, d: 0.07 + g * 0.07 });
  };

  const SFX = {
    hit1: (o, t, r) => strike(o, t, r, 620, 0.42), hit2: (o, t, r) => strike(o, t, r, 780, 0.62), hit3: (o, t, r) => strike(o, t, r, 940, 0.88),
    perfect(o, t, r) { // the hard hit plus a dry crack, a second slap 14 ms later and a short high ring
      strike(o, t, r, 1000, 0.8); hiss(o, t, { type: 'highpass', f: 4200, g: 0.85, d: 0.045 }); hiss(o, t + 0.014, { f: 2400, q: 1.2, g: 0.85, d: 0.07 });
      bell(o, t + 0.01, 2637 * r, 0.13, 0.26); bell(o, t + 0.01, 3951 * r, 0.06, 0.18); hiss(echo, t, { f: 1700, g: 0.3, d: 0.05 });
    },
    wall(o, t, r) { tone(o, t, { f: 215 * r, to: 72 * r, g: 0.72, d: 0.13 }); tone(o, t, { type: 'triangle', f: 520 * r, to: 210 * r, g: 0.42, d: 0.08 }); hiss(o, t, { f: 1100, q: 0.6, g: 0.5, d: 0.045 }); },
    bounce(o, t, r) { tone(o, t, { f: 165 * r, to: 78 * r, g: 0.55, d: 0.09 }); tone(o, t, { type: 'triangle', f: 380 * r, to: 190 * r, g: 0.24, d: 0.06 }); hiss(o, t, { f: 1500, q: 0.6, g: 0.22, d: 0.03 }); },
    glass(o, t, r) { [[1870, 0.17, 0.34], [2790, 0.12, 0.26], [4210, 0.08, 0.18], [5630, 0.05, 0.12]].forEach(([f, g, d]) => tone(o, t, { f: f * r, g, d })); tone(o, t, { f: 260 * r, to: 120 * r, g: 0.4, d: 0.07 }); hiss(o, t, { type: 'highpass', f: 5000, g: 0.12, d: 0.02 }); },
    tin(o, t, r) { for (const [at, k] of [[0, 1], [0.085, 0.4]]) { [[286, 0.5], [431, 0.44], [677, 0.38], [1043, 0.3], [1517, 0.22], [2310, 0.16]].forEach(([f, d], i) => tone(o, t + at, { type: i < 2 ? 'square' : 'triangle', f: f * r, g: 0.13 * k, d })); hiss(o, t + at, { f: 2600, g: 0.5 * k, d: 0.08 }); } },
    nick(o, t, r) { tone(o, t, { f: 180, to: 60, g: 0.5, d: 0.12 }); [88, 92, 95, 100, 104].forEach((m, i) => { bell(o, t + 0.03 + i * 0.05, hz(m) * r, 0.2, 0.42); bell(echo, t + 0.03 + i * 0.05, hz(m) * r, 0.09, 0.2); }); hiss(o, t + 0.03, { type: 'highpass', f: 6500, g: 0.09, a: 0.12, d: 0.5 }); },
    squeak(o, t, r) { const k = r * jitter(0.14), b = node('BiquadFilter', { type: 'bandpass', frequency: 2300 * k, Q: 5 }, o); tone(b, t, { type: 'sawtooth', f: 980 * k, to: 1650 * k, g: 0.85, a: 0.008, d: 0.06 }); tone(b, t + 0.05, { type: 'sawtooth', f: 1600 * k, to: 1150 * k, g: 0.7, a: 0.006, d: 0.06 }); },
    ooh(o, t) { voices(o, t, { notes: [147, 175, 196, 220, 262, 294, 330], formants: [[340, 4, 1], [820, 6, 0.55]], bend: [[0, 0.94], [0.3, 1.1], [1, 0.8]], g: 0.34, a: 0.12, d: 1.15 }); hiss(o, t, { f: 700, q: 0.7, g: 0.07, a: 0.15, d: 1 }); },
    cheer(o, t) { voices(o, t, { notes: [220, 247, 294, 330, 370, 440, 494, 587], formants: [[760, 3, 1], [1250, 4, 0.8], [2600, 5, 0.35]], bend: [[0, 0.86], [0.25, 1.14], [0.7, 1.1], [1, 0.92]], g: 0.2, a: 0.14, d: 1.9 }); hiss(o, t, { f: 1500, q: 0.5, g: 0.14, a: 0.25, d: 1.9 }); SFX.clap(o, t + 0.1); },
    clap(o, t, r = 1) { const s = node('BufferSource', { buffer: applause, playbackRate: r * jitter(0.06) }, o); s.start(t); },
    move(o, t, r) { tone(o, t, { type: 'square', f: 740 * r, to: 880 * r, g: 0.2, d: 0.05 }); hiss(o, t, { type: 'highpass', f: 4000, g: 0.08, d: 0.012 }); },
    confirm(o, t, r) { hiss(o, t, { f: 1800, g: 0.4, d: 0.05 }); tone(o, t, { type: 'square', f: 659 * r, g: 0.12, d: 0.07 }); tone(o, t + 0.06, { type: 'square', f: 988 * r, g: 0.14, d: 0.16 }); tone(o, t, { f: 160, to: 70, g: 0.45, d: 0.1 }); },
    charge(o, t, r) { const lp = node('BiquadFilter', { type: 'lowpass', frequency: 300, Q: 5 }, o); lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(5200, t + 0.75); for (const detune of [-9, 9]) tone(lp, t, { type: 'sawtooth', f: 98 * r, to: 392 * r, g: 0.26, a: 0.3, d: 0.95, glide: 0.75, detune }); [76, 80, 83, 88, 92, 95].forEach((m, i) => bell(o, t + 0.75 * (1 - (1 - i / 6) ** 1.5), hz(m), 0.1, 0.2)); bell(o, t + 0.76, hz(100), 0.22, 0.5); },
    super(o, t, r) { SFX.perfect(o, t, 0.8 * r); tone(o, t, { f: 230, to: 34, g: 0.75, d: 0.75, glide: 0.5 }); hiss(o, t, { f: 500, to: 6500, q: 1.1, g: 0.85, a: 0.05, d: 0.55 }); for (const m of [45, 52, 57, 64]) horn(o, t + 0.02, m, 0.09, 0.8); },
    pointWon(o, t) { [72, 76, 79].forEach((m, i) => horn(o, t + i * 0.075, m, 0.12, i === 2 ? 0.45 : 0.12)); horn(o, t + 0.15, 64, 0.08, 0.45); bell(o, t + 0.15, hz(91), 0.1, 0.4); },
    pointLost(o, t) { [[67, 0], [63, 0.13], [58, 0.27]].forEach(([m, at], i) => horn(o, t + at, m, 0.11, i === 2 ? 0.45 : 0.16)); tone(o, t + 0.27, { f: 117, to: 80, g: 0.3, d: 0.4 }); },
    matchWon(o, t) {
      [[67, 0, 0.1], [67, 0.12, 0.1], [67, 0.24, 0.1], [72, 0.36, 0.34], [69, 0.72, 0.2], [74, 0.9, 0.2], [76, 1.08, 1.1]].forEach(([m, at, d]) => { horn(o, t + at, m, 0.12, d + 0.08); horn(o, t + at, m - 12, 0.06, d + 0.08); });
      for (const m of [60, 64]) horn(o, t + 0.36, m, 0.07, 0.4); for (const m of [57, 65]) horn(o, t + 0.72, m, 0.07, 0.35); for (const m of [48, 60, 67, 72]) horn(o, t + 1.08, m, 0.07, 1.2);
      for (const at of [0.36, 0.72, 1.08]) { tone(o, t + at, { f: 150, to: 45, g: 0.5, d: 0.2 }); hiss(o, t + at, { type: 'highpass', f: 5000, g: 0.18, d: at > 1 ? 0.9 : 0.2 }); }
      [96, 100, 103, 108].forEach((m, i) => bell(o, t + 1.12 + i * 0.07, hz(m), 0.09, 0.5));
    },
    matchLost(o, t) { [[64, 0], [62, 0.28], [60, 0.56], [57, 0.9]].forEach(([m, at], i) => { horn(o, t + at, m, 0.12, i === 3 ? 1 : 0.32); horn(o, t + at, m - (i === 3 ? 12 : 5), 0.07, i === 3 ? 1 : 0.32); }); tone(o, t + 0.9, { f: 110, to: 104, g: 0.3, a: 0.02, d: 1 }); },
    tick(o, t, r) { tone(o, t, { type: 'triangle', f: 1320 * r, to: 1180 * r, g: 0.42, d: 0.06 }); hiss(o, t, { f: 3000, g: 0.2, d: 0.012 }); },
  };

  const last = {};
  function sfx(name, t, { gain = 1, pan = 0, rate = 1 } = {}) {
    if (!SFX[name] || t - (last[name] ?? -1) < 0.03) return; // two of the same within 30 ms would only add up in volume
    last[name] = t;
    const p = node('StereoPanner', { pan }, fx), o = node('Gain', { gain }, p);
    SFX[name](o, t, rate * jitter(0.025));
  }
  // The band steps back for a moment under the big hits
  function duck(t) { band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(0.45, t, 0.02); band.gain.setTargetAtTime(1, t + 0.4, 0.15); }
  return { names: Object.keys(SFX), sfx, duck, mix, limiter, band, level(v, t, time = 0.08) { band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(v, t, time); } };
}

/* ---------- the live player ---------- */

const LOUD = -27;                      // the music against the effects, in LUFS
const AHEAD = 0.25;                    // seconds planned in advance, so a slow frame does not leave a hole

export function createAudio() {
  let ctx = null, kit = null, muted = false, wish = null;       // wish: the song asked for, also before unlock
  let tune = TUNES[0], band = null, heat = 0.2; const bands = {};    // the soundtrack chosen, the one that plays, how full it plays (0..1), all that were loaded
  let lost = null, tries = 0;                                        // the soundtrack that could not be loaded, and how often that happened
  let song = null, last = null, bar = 0, i = 0, time = 0, timer = 0; // sequencer position
  const running = () => ctx && ctx.state === 'running';

  function pump() {
    if (!running() || !song) return;
    const now = ctx.currentTime;
    if (time < now) time = now + 0.03; // the page stalled: carry on from here instead of catching up in a burst
    while (time < now + AHEAD) {
      if (i === 0 && wish && wish !== song) { song = wish; bar = 0; loud(time); } // versions change on the bar line
      band.play.step(song, bar, i, time, heat); time += 15 / band.info[song].bpm;
      if (++i === 16) { i = 0; bar++; }
    }
  }
  const loud = t => band.out.gain.setTargetAtTime(10 ** ((LOUD - band.tune.loud[song]) / 20), t, 0.01);
  function hush() { const t = ctx.currentTime; kit.level(0, t, muted || document.hidden ? 0.001 : 0.04); band.play.stop(t + 0.02); last = song; song = null; clearInterval(timer); timer = 0; }
  function sync() { // start or stop the band to match the wish
    if (!band) return;
    if (!wish) { if (song) hush(); return; }
    if (song) return; // already playing: pump() switches at the next bar
    if (band.tune !== tune && lost !== tune) return; // the chosen one is on its way: do not start the old one for a moment
    if (wish !== last) bar = 0; // after a pause the same song goes on from the bar it was in
    song = wish; i = 0; time = ctx.currentTime + 0.12; loud(ctx.currentTime); kit.level(1, ctx.currentTime + 0.08, 0.02);
    if (!timer) timer = setInterval(pump, 50);
  }
  async function load() { // fetch and build the chosen soundtrack, then hand over to it
    const want = tune; if (!ctx || muted) return; if (band?.tune === want) return sync();
    try {
      const next = await (bands[want.id] ??= import(`./tune-${want.id}.js${tries ? '?' + tries : ''}`).then(async m => { const out = new GainNode(ctx, { gain: 0 }); return { tune: want, info: m.INFO, out, play: await m.createBand(ctx, out) }; }));
      if (tune !== want || band === next) return; // chosen again meanwhile
      if (song) hush(); if (band) { const old = band; old.off = setTimeout(() => old.out.disconnect(), 2000); } // once its echo is over: cut off now, the rest would sound the next time
      band = next; clearTimeout(band.off); band.out.connect(kit.band); last = lost = null; sync();
    } catch (e) { delete bands[want.id]; tries++; lost = want; console.warn('music', e); sync(); } // the game goes on without music
  }
  const wake = () => { if (ctx && ctx.state !== 'running' && !document.hidden && !muted) ctx.resume().catch(() => {}); };

  function unlock() { // call from a user gesture; safe to call again
    if (ctx) return wake();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' }); kit = createKit(ctx);
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(); // iOS opens the output only when something plays
    if (muted) ctx.suspend(); else wake();
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else wake(); });
    addEventListener('pointerup', wake); // iOS can leave the context interrupted after a call
    load();
  }
  return {
    unlock,
    sfx(name, o) { if (!running() || muted) return; kit.sfx(name, ctx.currentTime, o); if (song && (name === 'super' || name === 'nick')) kit.duck(ctx.currentTime); },
    music(name) { wish = name || null; if (lost === tune) load(); sync(); }, // a new address after a failure: browsers remember that the old one failed
    rally(n) { heat = Math.min(1, (4 + n) / 20); }, // the band fills up with the hits of a rally
    set tune(id) { tune = TUNES.find(x => x.id === id) || TUNES[0]; if (muted && song && band.tune !== tune) hush(); load(); },
    get muted() { return muted; },
    set muted(m) { muted = !!m; if (ctx) { if (muted) ctx.suspend(); else { wake(); load(); } } },
  };
}
