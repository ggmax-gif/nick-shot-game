// "Neon Tideline": fast electronic music for a rooftop court in Hong Kong. Everything is synthesised here; nothing is loaded.
// Score (plain strings) > step() > one-shot samples and a few live voices > buses > duck, echo, room > glue > out.
export const TITLE = 'Neon Tideline';
export const INFO = { menu: { bpm: 87, bars: 16 }, match: { bpm: 174, bars: 40 }, tense: { bpm: 174, bars: 24 } };

/* ---------- the score ---------- */

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => PC[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (+s.at(-1) + 1);
const hz = m => 440 * 2 ** ((m - 69) / 12);
// name: [bass note, voicing]. The voicings are written for small steps from one chord to the next.
const CHORD = {
  Bm9: [35, [57, 61, 62, 66]], Gmaj9: [31, [59, 62, 66, 69]], 'D/F#': [30, [57, 62, 64, 69]], Dadd9: [38, [57, 62, 64, 66]], E9sus: [28, [59, 62, 66, 69]], E9: [28, [59, 62, 66, 68]],
  Em9: [28, [55, 59, 62, 66]], A13sus: [33, [55, 59, 62, 66]], 'F#m11': [30, [57, 59, 61, 64]], 'Cmaj9#11': [36, [55, 59, 62, 66]],
  'F#7sus': [30, [59, 61, 64, 66]], 'F#7b9': [30, [58, 61, 64, 67]], 'F#7/A#': [34, [58, 61, 64, 66]], 'Bm/A': [33, [59, 62, 64, 66]], 'E/G#': [32, [59, 62, 64, 68]],
  'C#m7b5': [37, [59, 62, 64, 67]], 'A/G': [31, [57, 61, 64, 69]],
};
// Melody rows: note.length in 16ths, '-' rests. Before a note: ^ pressed up from below, ' grace note, ~ vibrato, % plucked roll. .2+3 rings 3 steps into the next bar.
const SONG = {
  match: {
    chords: `Bm9|Gmaj9|Dadd9|E9sus E9|Bm9|Gmaj9|Em9|A13sus
             Bm9|Gmaj9|D/F#|E9sus E9|Gmaj9|A13sus|F#m11|Bm9
             Gmaj9|A13sus|F#m11|Bm9|Gmaj9|A13sus|Cmaj9#11|F#7sus F#7b9
             Gmaj9|Gmaj9|F#m11|Bm9|Em9|A13sus|Cmaj9#11|F#7sus
             Gmaj9|A13sus|F#m11|Bm9|Em9|F#m11|Gmaj9|A13sus F#7b9`,
    zither: `F#5.3 E5.3 ~B5.6 -.2 A5.2|F#5.3 E5.3 ~A5.6 -.4|E5.3 D5.3 ~F#5.6 -.4|'E5.2 F#5.2 E5.2 D5.2 ~B4.6 -.2|F#5.3 E5.3 ~B5.6 -.2 B5.2|^D6.3 B5.3 ~A5.6 -.2 A5.2|B5.3 A5.3 F#5.2 E5.4 D5.2 E5.2|~E5.8 -.8
             F#5.3 E5.3 ~B5.5 A5.1 B5.2 A5.2|F#5.3 E5.3 ^A5.6 F#5.2 A5.2|E5.3 D5.3 ^F#5.4 -.2 A5.1 F#5.1 E5.1 D5.1|'B4.3 D5.3 ~E5.6 -.2 D5.2|F#5.3 A5.3 ^B5.6 -.2 D6.2+3|-.3 B5.3 ^E6.6 -.2 D6.2|B5.3 A5.3 F#5.2 ~E5.4 -.4|F#5.2 E5.2 ~B4.8 -.4
             -.10 D5.2 E5.2 F#5.2|-.16|-.6 B4.2 C#5.2 E5.2 -.4|-.4 F#5.1 A5.1 B5.1 D6.1 ^F#6.3 E6.3 D6.2|-.10 D5.2 F#5.2 -.2|-.4 E5.2 F#5.2 -.8|-.8 -.2 A5.2 B5.2 D6.2|-.8 C#6.2 A#5.2 G5.2 E5.2
             ^B5.6 A5.2 ~F#5.8|-.4 D5.2 E5.2 ~F#5.6 E5.2|^A5.6 F#5.2 ~E5.8|-.4 B4.2 D5.2 ~F#5.8|F#5.3 E5.3 ~B5.10|F#5.3 E5.3 ~D6.10|F#5.3 E5.3 B5.2 F#5.3 E5.3 B5.2|B5.3 C#6.3 E6.2 %F#6.8
             F#5.3 E5.3 ~B5.6 -.2 A5.2|F#5.3 E5.3 ~A5.6 -.2 F#5.2|E5.3 F#5.3 ~A5.6 -.2 B5.2|^D6.4 B5.2 A5.2 ~F#5.4 -.2 F#5.2+3|-.3 E5.3 ~B5.6 -.2 B5.2|A5.3 B5.3 ^E6.6 -.2 ^F#6.2+6|-.6 E6.2 D6.2 B5.2 A5.2 B5.2|~A5.6 F#5.2 %E5.4 -.4`,
    flute: `-.8 F#5.4 D5.4|~D5.10 -.6|-.8 A5.3 B5.3 A5.2|~F#5.8 ~G#5.8|~D5.6 ~F#5.10|~B4.8 ~D5.8|~D5.6 ~B4.10|-.8 A5.2 B5.2 ~D6.4
            -.8 ~D6.8|~D5.8 ~B4.8|-.6 ~A5.6 -.4|~F#5.8 ~G#5.8|~D5.8 ~F#5.8|~E5.8 ~A5.8|~A4.8 ~C#5.8|~D5.8 -.8
            D5.6 F#5.2 ~A5.6 ~B5.2+9|-.9 A5.1 F#5.2 ~E5.4|~A5.10 F#5.2 E5.2 ~F#5.2+10|-.16|D5.6 F#5.2 ~A5.6 ~D6.2+9|-.9 B5.1 A5.2 ~B5.4|~B5.6 A5.2 ~F#5.6 E5.2|~E5.8 -.2 F#5.2 ~C#5.4
            -.8 ~D6.8|~A5.12 -.4|-.8 ~C#6.8|~A5.14 -.2|~B4.8 ~D5.8|~A5.8 ~F#5.8|~B4.8 ~D5.8|~E5.8 ~F#5.8
            D5.3 B4.3 ~F#5.6 -.2 E5.2|D5.3 B4.3 ~E5.6 -.2 D5.2|B4.3 C#5.3 ~E5.6 -.2 F#5.2|A5.4 F#5.2 E5.2 ~D5.4 -.2 D5.2+3|-.3 B4.3 ~G5.6 -.2 F#5.2|E5.3 F#5.3 ~A5.6 -.2 ~B5.2+8|-.8 ~F#5.8|~D5.8 C#5.4 A#4.4`,
    // section by section: who has the tune, drums, bass rows, loudness of the pad, pad filter, kind of arpeggio
    parts: [
      { len: 8, tune: 'zither', drum: 'two', vol: 0.86, bass: ['r.6 -.1 r.1 o.2 r.3 7.1 5.2', 'r.3 -.1 r.2 o.2 -.2 r.3 -.1 a.2', 'r.6 -.1 5.1 o.2 r.3 5.1 7.2', 'r.3 -.1 r.1 5.1 o.2 -.2 r.2 7.1 o.1 a.2'], pad: 0.8, open: 1500, arp: '0.2.1.3.0.2.4.3.', e: 0 },
      { len: 8, tune: 'zither', drum: 'two2', vol: 0.95, bass: ['r.6 -.1 r.1 o.2 r.3 7.1 5.2', 'r.3 o.1 r.2 5.2 -.2 r.2 o.1 -.1 a.2', 'r.3 -.1 r.2 o.2 5.2 r.3 7.1 a.2', 'r.4 -.2 5.1 o.1 r.2 r.1 7.1 o.2 a.2'], pad: 0.85, open: 1900, arp: '0.21.3.20.2.413.', e: 0.1, sweep: 1 },
      { len: 8, tune: 'flute', drum: 'roll', vol: 1, bass: ['r.10 5.2 o.4', 'r.6 o.2 -.2 r.3 -.1 a.2', 'r.10 7.2 5.4', 'r.6 5.2 -.2 r.2 o.1 7.1 a.2'], pad: 1, open: 2600, arp: '0124312401243524', e: 0.2, gate: 'x.xx.xx.x.xx.xx.', chop: 1 },
      { len: 8, tune: 'zither', drum: 'half', vol: 0.62, bass: ['r.14 -.2', 'r.12 -.2 a.2'], pad: 1.35, open: 1100, arp: '0...2...4...3...', e: -0.2, sweep: 1, stop: 1 },
      { len: 8, tune: 'zither', drum: 'peak', vol: 1.12, bass: ['r.3 r.1 -.1 r.1 o.2 5.2 r.3 7.1 a.2', 'r.3 o.1 r.2 5.2 -.2 r.2 o.1 r.1 a.2', 'r.3 r.1 -.1 r.1 o.2 7.2 r.3 5.1 a.2', 'r.2 o.1 r.1 5.2 o.2 r.2 5.1 7.1 o.2 r.2'], pad: 1, open: 3200, arp: '0213243102134253', e: 0.3, gate: 'x..x..x.x..x..x.', chop: 1 },
    ],
  },
  tense: {
    chords: `Bm9|F#7/A#|Bm/A|E/G#|Gmaj9|Em9|Cmaj9#11|F#7b9
             Em9|F#m11|Gmaj9|A13sus|Bm9|Cmaj9#11|C#m7b5|F#7b9
             Gmaj9|A/G|F#m11|Bm9|Em9|Cmaj9#11|F#7sus|F#7b9`,
    zither: `F#5.3 E5.3 B5.2 F#5.3 E5.3 B5.2|F#5.3 E5.3 C#6.2 -.2 ~A#5.6|F#5.3 E5.3 B5.2 F#5.3 E5.3 D6.2|B5.3 G#5.3 ~E5.6 -.4|F#5.3 E5.3 B5.2 F#5.3 E5.3 B5.2|G5.3 F#5.3 D6.2 ~B5.8|F#5.3 E5.3 B5.2 F#5.3 E5.3 D6.2|C#6.3 A#5.3 ~G5.6 -.4
             B4.3 E5.3 ~G5.8 -.2|C#5.3 F#5.3 ~A5.8 -.2|D5.3 F#5.3 ~B5.6 A5.2 B5.2|E5.3 A5.3 ~D6.8 -.2|F#5.3 B5.3 ~D6.6 B5.2 D6.2|F#5.3 B5.3 ^E6.8 -.2|G5.3 B5.3 ~E6.6 D6.2 C#6.2|%F#6.8 -.2 E6.2 C#6.2 A#5.2
             B5.3 A5.3 ^F#5.8 -.2|A5.3 E5.3 ~C#5.8 -.2|A5.3 F#5.3 ^E5.8 -.2|F#5.3 E5.3 D5.2 ~B4.6 -.2|F#5.3 E5.3 ~B5.6 -.2 B5.2|^D6.3 B5.3 ~F#5.6 -.2 F#5.2|^E6.3 C#6.3 ~B5.6 -.4|%A#5.8 ~C#6.8`,
    flute: `~D5.8 ~F#5.8|~C#5.8 ~E5.8|~D5.8 ~F#5.8|~D5.8 ~G#5.8|~D5.8 ~F#5.8|~E5.8 ~G5.8|~D5.8 ~F#5.8|~E5.8 ~C#5.8
            ~G5.8 ~B5.8|~A5.8 ~C#6.8|~B5.8 ~D6.8|~A5.8 ~B5.8|~B5.8 ~F#5.8|~D6.8 ~B5.8|~E5.8 ~G5.8|~C#6.8 ~A#5.8
            -.8 D5.3 A5.5|-.8 E5.3 A5.5|-.8 C#5.3 A5.5|-.8 F#5.3 A5.5|~B4.8 ~G5.8|~F#5.8 ~D5.8|~E5.8 ~F#5.8|~E5.8 ~G5.8`,
    parts: [
      { len: 8, tune: 'zither', drum: 'chase', bass: ['r.2 r.2 o.1 r.1 r.2 r.2 5.2 r.2 a.2', 'r.2 r.2 o.1 r.1 r.2 o.2 r.2 5.2 a.2'], vol: 0.86, pad: 0.8, open: 1600, arp: '0123012301230123', e: 0, tick: 1 },
      { len: 8, tune: 'zither', drum: 'chase2', bass: ['r.2 r.2 o.1 r.1 r.2 r.2 5.2 r.2 a.2', 'r.3 r.3 o.2 r.3 r.3 a.2'], vol: 1, pad: 1, open: 2600, arp: '0123123423453456', e: 0.2, gate: 'x.xxx.xxx.xxx.xx', tick: 1, stop: 1 },
      { len: 8, tune: 'zither', drum: 'stomp', bass: ['r.6 -.2 r.3 o.3 5.2', 'r.6 -.2 r.3 o.3 a.2'], vol: 1.3, pad: 1.1, open: 2600, arp: '0.2.4.3.0.2.4.5.', e: 0.35, tick: 2, chop: 1 },
    ],
  },
  menu: {
    chords: `Gmaj9|F#m11|Em9|A13sus|Gmaj9|F#m11 Bm9|Em9 Cmaj9#11|A13sus
             Bm9|E9sus E9|Gmaj9|D/F#|Em9|F#7sus F#7b9|Gmaj9 A13sus|Bm9 A13sus`,
    zither: `F#5.3 E5.3 ~B5.6 -.4|-.2 A5.2 F#5.2 A5.2 ~E5.6 -.2|E5.3 D5.3 ~F#5.6 -.4|-.2 E5.2 D5.2 B4.2 ^D5.4 E5.4|F#5.3 E5.3 ~B5.6 -.2 A5.2|A5.3 F#5.3 E5.2 ^F#5.6 -.2|B4.2 E5.2 A5.2 B5.2 ^D6.4 B5.4|~A5.8 -.8
             -.10 A5.2 F#5.2 D5.2|-.16|-.10 E5.2 F#5.2 A5.2|-.16|-.10 E5.2 F#5.2 B4.2|-.8 E5.2 C#5.2 A#4.4|-.16|-.8 -.2 A4.2 B4.2 D5.2`,
    flute: `-.16|-.16|-.12 A4.2 B4.2|~D5.6 -.10|-.16|-.16|-.16|-.8 E5.2 F#5.2 A5.4
            ~F#5.6 E5.2 ~D5.6 -.2|~E5.6 F#5.2 ~G#5.6 -.2|~A5.6 F#5.2 ~D5.6 -.2|E5.3 D5.3 ~A5.8 -.2|~B5.6 A5.2 ~F#5.6 -.2|~E5.8 ~C#5.8|B4.3 D5.3 F#5.2 ~E5.8|~B4.8 -.8`,
    parts: [
      { len: 8, tune: 'zither', drum: 'lounge', bass: ['r.3 -.3 r.1 o.1 r.2 -.2 5.2 a.2', 'r.3 -.4 r.1 5.2 r.2 -.2 a.2'], vol: 0.9, pad: 0.8, open: 1300, arp: '', e: 0 },
      { len: 8, tune: 'flute', drum: 'lounge2', bass: ['r.3 -.3 r.1 o.1 r.2 -.1 r.1 5.2 a.2', 'r.3 -.2 o.1 -.1 r.1 5.2 r.2 -.2 a.2'], vol: 1, pad: 1, open: 1900, arp: '0..2..1.3..2..4.', e: 0.1 },
    ],
  },
};
const row = s => { let i = 0; const out = []; for (const w of s.trim().split(/\s+/)) { const [, orn, n, len, tie] = w.match(/^([\^'~%]*)([A-G]#?\d|[-ro357a])\.(\d+)(?:\+(\d+))?$/); if (n !== '-') out.push({ i, len: +len + (+tie || 0), n, orn }); i += +len; } if (i !== 16) throw Error('bar of ' + i + ' steps: ' + s); return out; };
const bars = s => s.trim().split(/\||\n/).map(b => b.trim());
for (const [name, s] of Object.entries(SONG)) {
  s.chords = bars(s.chords).map(b => b.split(' ')); for (const k of ['zither', 'flute']) s[k] = bars(s[k]).map(b => row(b).map(n => ({ ...n, midi: midi(n.n) })));
  s.at = []; s.parts.forEach(p => { p.rows = p.bass.map(row); for (let k = 0; k < p.len; k++) s.at.push([p, k]); });
  for (const k of ['chords', 'zither', 'flute', 'at']) if (s[k].length !== INFO[name].bars) throw Error(`${name} ${k}: ${s[k].length} bars`);
  // the bass rows name chord degrees; a = a step towards the next root
  s.low = s.chords.map((c, b) => { const [p, k] = s.at[b], next = CHORD[s.chords[(b + 1) % s.chords.length][0]][0]; return p.rows[k % p.rows.length].map(n => {
    const [root, v] = CHORD[c[n.i > 7 ? c.length - 1 : 0]], has = (...d) => d.find(x => v.some(m => (m - root + 120) % 12 === x)) ?? 7; let m = root;
    if (n.n === 'o') m += 12; else if (n.n === '5') m += has(7, 8, 6, 5); else if (n.n === '7') m += has(10, 11, 9, 7); else if (n.n === '3') m += has(3, 4, 5);
    else if (n.n === 'a') { const S = [11, 1, 2, 4, 6, 7, 9]; m = next >= root ? next - 1 : next + 1; while (!S.includes(m % 12)) m += next >= root ? -1 : 1; if (m === root) m = root + has(7, 8, 6, 5); }
    return { ...n, midi: m }; }); });
}
export function notes(name, bar) {
  const s = SONG[name], b = bar % s.chords.length, tune = s.at[b][0].tune, out = [];
  s.chords[b].forEach((c, k, all) => { out.push({ part: 'harmony', i: k * 8, name: c }); for (const m of CHORD[c][1]) out.push({ part: 'chord', i: k * 8, midi: m, len: 16 / all.length }); });
  for (const k of ['zither', 'flute']) for (const n of s[k][b]) out.push({ part: k === tune ? 'lead' : 'counter', i: n.i, midi: n.midi, len: min(n.len, 16 - n.i) });
  for (const n of s.low[b]) out.push({ part: 'bass', i: n.i, midi: n.midi, len: n.len });
  return out;
}

/* ---------- drums: x hit, X accent, g ghost, o open hat ---------- */

// k kick, s snare, g ghost snares, h hats, b slices of the break (0-v, a 2-bar loop cut in 32; '.' lets the slice run on)
const DRUM = {
  two: { k: ['x.........x.....', 'x.........x..x..'], s: ['....x.......x...'], h: ['x.X.x.X.x.X.x.X.', 'x.X.x.X.x.X.x.o.'], b: ['0.2.4..7.9a.c..f', 'g.i.k..n.pq.s.uv'] },
  two2: { k: ['x.........x.....', 'x.....x...x.....'], s: ['....x.......x...'], h: ['xgXgxgXgxgXgxgXg', 'xgXgxgXgxgXgxgo.'], b: ['0.2.4..7.9a.c..f', 'g.i.k.7n.pa.c.7f'] },
  roll: { k: ['x.........x.....', 'x..x......x.....'], s: ['....x.......x...'], h: ['X.xgX.xgX.xgX.xg', 'X.xgX.xgX.xgX.o.'], b: ['0.234.67.9ab4.67', 'g.ijk.mn.pqrc.ef'] },
  half: { k: ['x...............', 'x.........g.....'], s: ['........x.......'], h: ['..x...x...x...x.', '..x...x...x...o.'], b: ['0.2.6.7.4.6.7.f.', 'g.i.6.7.k.m.n.v.'] },
  peak: { k: ['x.....x...x.....', 'x..x......x..x..'], s: ['....x.......x...'], h: ['X.xgX.xgX.xgX.o.', 'xgXgxgo.xgXgxgo.'], b: ['0.234.679.abc.ef', 'g.4ik.7n.pa4c.7f'] },
  chase: { k: ['x..x......x.....', 'x.....x...x..x..'], s: ['....x.......x...'], h: ['xgxgXgxgxgxgXgxg', 'xgxgXgxgxgxgXgo.'], b: ['0.234.679.abc.ef', 'g.ijk.7n.pqrs.uv'] },
  chase2: { k: ['x..x..x...x.....', 'x..x..x...x..x..'], s: ['....x.......x...'], h: ['XgxgXgxgXgxgXgxg', 'XgxgXgo.XgxgXgo.'], b: ['0.2.4.7f0.a.c.7f', 'g.4ik.7n4.pqc.uv'] },
  stomp: { k: ['x.....x.........', 'x.....x...x.....'], s: ['........x.......'], h: ['x.x.X.x.x.x.X.x.', 'x.x.X.x.x.x.X.o.'], b: ['0.2.67.fc.ef67.f', 'g.i.67.fk.mn67.v'] },
  lounge: { k: ['x......x..x.....', 'x.....x...x.....'], s: ['....x.......x...'], h: ['x.xgx.x.x.xgx.o.', 'x.xgx.x.xgx.x.xg'], b: ['................'] },
  lounge2: { k: ['x......x..x.....', 'x......x..x....g'], s: ['....x.......x...'], h: ['xgxgx.xgxgx.x.o.', 'xgx.xgxgx.xgxgxg'], b: ['................'] },
};
const LEVEL = { menu: 0.77, match: 0.82, tense: 0.635 }; // to one loudness
const FILL = { small: 'c.f7c.ff', big: 'c4c7ccff' }; // slices for the last half bar of a 4 and of an 8 bar phrase

/* ---------- sample making (plain arithmetic, seeded) ---------- */

const rand = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const TAU = 2 * Math.PI, { sin, exp, tanh, max, min, round, floor } = Math;

async function makeSamples(ctx) {
  const rest = () => new Promise(r => setTimeout(r)), sr = ctx.sampleRate, n = d => round(d * sr), arr = d => new Float32Array(n(d));
  const fill = (d, f) => { const a = arr(d); for (let i = 0; i < a.length; i++) a[i] = f(i / sr, i); return a; };
  const noise = (d, seed) => { const r = rand(seed); return fill(d, () => r() * 2 - 1); };
  function eq(a, type, f, q = 0.707, db = 0) { // biquad in place
    const w = TAU * f / sr, c = Math.cos(w), al = sin(w) / 2 / q, A = 10 ** (db / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < a.length; i++) { const x = a[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y; } return a;
  }
  const norm = (chs, peak = 0.9) => { let p = 0; for (const a of chs) for (const x of a) p = max(p, Math.abs(x)); for (const a of chs) for (let i = 0; i < a.length; i++) a[i] *= peak / p; return chs; };
  const tail = (chs, d = 0.02) => { for (const a of chs) for (let i = 0, m = min(n(d), a.length); i < m; i++) a[a.length - 1 - i] *= i / m; return chs; };
  const pack = chs => { const b = ctx.createBuffer(chs.length, chs[0].length, sr); chs.forEach((a, c) => b.getChannelData(c).set(a)); return b; };
  const swept = (f, k = []) => { let ph = 0; return t => { let v = f; for (const [a, d] of k) v += a * exp(-t / d); return sin(ph += TAU * v / sr); }; };

  /* drums */
  function kick(low, len, drive, click, seed) { const o = swept(low, [[120, 0.03], [420, 0.005]]), w = noise(0.02, seed); return tail([fill(len * 3.2, (t, i) => tanh(drive * o(t) * min(1, exp(-(t - 0.03) / len))) / tanh(drive) + (w[i] || 0) * click * exp(-t / 0.0016))]); }
  function snare(f, body, air, len, seed) { // body and wires; the wires differ left and right
    const a = swept(f, [[90, 0.01]]), b = swept(f * 1.78, [[60, 0.006]]), d = len * 5, mid = eq(eq(noise(d, seed), 'hp', 900), 'pk', 4800, 0.8, 5), tone = fill(d, t => body * (a(t) * exp(-t / 0.05) + 0.45 * b(t) * exp(-t / 0.028)));
    return tail([1, 2].map(ch => { const w = eq(noise(d, seed + ch), 'hp', 1500); return tone.map((x, i) => { const t = i / sr; return tanh(1.3 * (x + air * (mid[i] * 0.6 + w[i] * 0.35) * (0.7 * exp(-t / 0.014) + 0.5 * exp(-t / len)))); }); }));
  }
  function clap(seed) { return tail([1, 2].map(ch => { const w = eq(noise(0.3, seed + ch), 'bp', 1700, 0.9), at = [0, 0.011, 0.021, 0.03]; return w.map((x, i) => { const t = i / sr; let e = 0; at.forEach((a, k) => { if (t >= a) e = max(e, exp(-(t - a) / (k === 3 ? 0.07 : 0.005))); }); return x * e; }); })); }
  function metal(len, d, hp, seed) { // hats, ride and crash: six clashing square waves and noise
    const F = [2453, 3271, 3907, 4517, 5641, 6733]; return tail([1, 2].map(ch => { const r = rand(seed + ch), ph = F.map(() => r()), w = noise(d, seed * 7 + ch), a = fill(d, (t, i) => { let y = 0; for (let k = 0; k < 6; k++) y += (F[k] * t * (1 + ch * 0.003) + ph[k]) % 1 < 0.5 ? 1 : -1; return (y * 0.1 + w[i] * 0.8) * min(1, t / 0.0006) * exp(-t / len); }); return eq(eq(a, 'hp', hp), 'hp', hp * 0.8); }));
  }
  const S = { kick: norm(kick(54, 0.075, 1.7, 0.3, 1)), snare: norm(snare(192, 0.9, 0.9, 0.085, 11)), ghost: norm(snare(226, 0.5, 0.6, 0.03, 21), 0.5), clap: norm(clap(31), 0.7), hat: norm(metal(0.022, 0.12, 7000, 41), 0.6), open: norm(metal(0.09, 0.32, 6800, 51), 0.6), crash: norm(metal(0.42, 1.7, 3600, 61), 0.7) };
  S.swell = S.crash.map(a => a.slice(0, n(1.3)).reverse().map((x, i, q) => x * (1 - i / q.length < 0.01 ? (1 - i / q.length) * 100 : 1)));
  S.air = [noise(1, 5)]; S.breath = norm([eq(noise(1, 6), 'bp', 1000, 1.6)], 0.8); // hiss, and hiss around 1 kHz for the flute
  S.tick = tail([fill(0.03, t => (sin(TAU * 5900 * t) + 0.5 * sin(TAU * 8300 * t)) * exp(-t / 0.0035) * min(1, t / 0.0003))]);

  await rest();
  /* the break: two bars played on a second, smaller kit in a room, then squeezed. step() cuts it up */
  const st = 60 / 174 / 4, total = round(32 * st * sr), L = new Float32Array(total), R = new Float32Array(total), jr = rand(77);
  const kit = { k: norm(kick(68, 0.05, 1.4, 0.35, 2)), s: norm(snare(238, 0.6, 0.9, 0.055, 71)), g: norm(snare(262, 0.45, 0.6, 0.028, 81), 0.8), h: norm(metal(0.03, 0.12, 5600, 91), 0.8), o: norm(metal(0.12, 0.4, 5200, 95), 0.8) };
  const beat = { k: ['9.7.......8.7...', '9.5.......7..6..'], s: ['....9.......9...', '....9.......9...'], g: ['.......5.4.....5', '..3....5.5....46'], h: ['7363736373637363', '736373637363.363'], o: ['................', '............5...'] };
  for (const k in beat) beat[k].forEach((r, b) => [...r].forEach((c, i) => { if (c === '.') return; const at = round((b * 16 + i + (i % 2 ? 0.1 : 0)) * st * sr + jr() * 0.004 * sr), v = +c / 9 * (0.9 + 0.2 * jr()) * (k === 'h' ? 0.33 : k === 'o' ? 0.3 : 0.8), src = kit[k], l = src[0], q = src[1] || l; for (let j = 0; j < l.length; j++) { const x = (at + j) % total; L[x] += l[j] * v; R[x] += q[j] * v; } }));
  S.brk = norm([L, R].map((d, ch) => { // small room: four combs, run twice so that the end rings into the start
    const y = new Float32Array(total); for (const ms of [23.1, 29.7, 34.3, 39.9]) { const m = round((ms + ch * 0.9) * sr / 1000), c = new Float32Array(m); let p = 0, lp = 0; for (let i = 0; i < 2 * total; i++) { const x = i % total, o = c[p]; lp += (o - lp) * 0.45; c[p] = d[x] * 0.3 + lp * 0.66; p = (p + 1) % m; if (i >= total) y[x] += o; } }
    const e = d.map((x, i) => tanh(2.1 * (x + 0.2 * y[i]))); return eq(e, 'hp', 170); }), 0.8);

  await rest();
  /* strings: a plucked string model, two strings a few cents apart, a knock of the wood and a soft sine under it */
  const string = (m, d) => { const f = hz(m), y = arr(d), r = rand(m * 13); [[-1.6, 0.6], [2.2, 0.4]].forEach(([cents, amp]) => {
    const P = sr / (f * 2 ** (cents / 1200)), b = 0.3 * (hz(62) / f) ** 1.35, D = P - b, N = floor(D - 0.3), fr = D - N, a = (1 - fr) / (1 + fr), g = 10 ** (-3 * P / sr / (4.2 - (m - 58) * 0.055)), line = new Float32Array(N), pick = max(2, round(N * 0.17)); let lp = 0;
    for (let i = 0; i < N; i++) { lp += ((r() * 2 - 1) * 0.55 + (i < N * 0.17 ? 0.9 : -0.18) - lp) * 0.62; line[i] = lp; } for (let i = N - 1; i >= pick; i--) line[i] -= line[i - pick] * 0.75; const mean = line.reduce((s, x) => s + x, 0) / N;
    let p = 0, x1 = 0, ax = 0, ay = 0; for (let i = 0; i < y.length; i++) { const o = line[p] - (i < N ? mean : 0), l = g * ((1 - b) * o + b * x1); x1 = o; ay = a * l + ax - a * ay; ax = l; line[p] = ay; p = p + 1 === N ? 0 : p + 1; y[i] += o * amp; } });
    const wood = eq(noise(d, m), 'bp', 420, 2.5); for (let i = 0; i < y.length; i++) { const t = i / sr; y[i] = (y[i] + wood[i] * 0.8 * exp(-t / 0.02) + 0.34 * sin(TAU * f * t) * exp(-t / 0.5) * min(1, t / 0.006)) * min(1, t / 0.0008); }
    return tail(norm([eq(y, 'hp', f * 0.6)]), 0.12); };
  S.pluck = {}; for (const m of [58, 62, 66, 70, 74, 78, 82, 86, 90]) S.pluck[m] = string(m, 2.5 - (m - 58) * 0.04);
  await rest();
  /* glass: small FM bell for arpeggios. keys: soft electric piano */
  S.glass = {}; for (const m of [62, 69, 76, 83, 90]) { const f = hz(m); S.glass[m] = tail(norm([fill(0.55, t => (sin(TAU * f * t + 1.7 * exp(-t / 0.05) * sin(TAU * 2 * f * t)) * exp(-t / 0.13) + 0.25 * sin(TAU * f * 1.004 * t + 0.6 * exp(-t / 0.02) * sin(TAU * 3 * f * t)) * exp(-t / 0.25)) * min(1, t / 0.0015))]), 0.05); }
  S.keys = {}; for (const m of [54, 61, 68]) { const f = hz(m); S.keys[m] = tail(norm([eq(fill(2, t => (sin(TAU * f * t + (0.35 + 1.1 * exp(-t / 0.16)) * sin(TAU * f * 1.0007 * t)) * exp(-t / 0.9) + 0.1 * sin(TAU * f * 7.02 * t) * exp(-t / 0.045)) * min(1, t / 0.003)), 'hp', 45)]), 0.2); }

  await rest();
  /* pads: harmonics smeared in the spectrum with random phases, turned back into sound. Seamless loops; left and right are independent */
  function pad(m, spread, shape, seed, size = 1 << 17) {
    const re = new Float32Array(size), im = new Float32Array(size), r = rand(seed), f0 = hz(m), g = () => { const a = max(1e-9, r()); return Math.sqrt(-2 * Math.log(a)); };
    for (let h = 1; h * f0 < 11000; h++) { const c = h * f0 / sr * size, w = max(1.2, c * (2 ** (spread * (1 + h * 0.04) / 1200) - 1)), A = shape(h, h * f0) / Math.sqrt(w); for (let k = floor(c - 3 * w); k <= c + 3 * w; k++) { const e = A * exp(-(((k - c) / w) ** 2)); for (const j of [k, size - k]) { const p = r() * TAU, q = e * g(); re[j] += q * Math.cos(p); im[j] += q * sin(p); } } }
    for (let i = 1, j = 0; i < size; i++) { let b = size >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= size; len <<= 1) { const H = len >> 1, wr = new Float32Array(H), wi = new Float32Array(H); for (let k = 0; k < H; k++) { wr[k] = Math.cos(TAU * k / len); wi[k] = sin(TAU * k / len); } for (let i = 0; i < size; i += len) for (let k = 0; k < H; k++) { const a = i + k, b = a + H, x = re[b] * wr[k] - im[b] * wi[k], y = re[b] * wi[k] + im[b] * wr[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
    return norm([re, im], 0.8);
  }
  S.silk = {}; for (const m of [57, 66]) await rest(), S.silk[m] = pad(m, 14, h => h ** -1.25 * (h % 2 ? 1 : 0.75), m);
  const vowel = f => [[640, 90, 1], [1080, 110, 0.55], [2650, 200, 0.16], [3400, 260, 0.08]].reduce((s, [c, w, a]) => s + a / (1 + ((f - c) / w) ** 2), 0.02);
  S.choir = {}; for (const m of [62, 69]) await rest(), S.choir[m] = pad(m, 20, (h, f) => vowel(f) * h ** -0.35, m * 3, 1 << 16);

  await rest();
  /* room */
  S.room = [1, 2].map(ch => { const w = noise(1.1, 500 + ch); let lp = 0; for (let i = 0; i < w.length; i++) { const t = i / sr; lp += (w[i] - lp) * (0.75 * exp(-t / 0.6) + 0.08); w[i] = lp * exp(-t / 0.24) * min(1, t / 0.004); } const r = rand(600 + ch); for (let k = 0; k < 7; k++) w[n(0.006 + r() * 0.05)] += (r() < 0.5 ? -1 : 1) * 0.7; return tail([eq(w, 'hp', 340)], 0.2)[0]; });
  const out = {}; for (const k in S) out[k] = Array.isArray(S[k]) ? pack(S[k]) : Object.entries(S[k]).map(([m, a]) => [+m, pack(a)]); return out;
}

/* ---------- the band ---------- */

export async function createBand(ctx, out) {
  const S = await makeSamples(ctx), T0 = 60 / 174 / 4;
  const slow = p => { try { p.automationRate = 'k-rate'; } catch { /* older browsers keep the finer rate */ } };
  const node = (type, props = {}, ...to) => { const n = ctx['create' + type](); if (type === 'Oscillator') { slow(n.frequency); slow(n.detune); } for (const k in props) { if (n[k] instanceof AudioParam) n[k].value = props[k]; else n[k] = props[k]; } for (const x of to) n.connect(x); return n; };
  const curve = f => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = f(i / 1024 - 1); return c; };

  /* mixer */
  const master = node('Gain', { gain: 1 }, out), soft = node('WaveShaper', { curve: curve(x => tanh(1.15 * x) / 1.15) }, master);
  const glue = node('DynamicsCompressor', { threshold: -16, knee: 10, ratio: 2, attack: 0.012, release: 0.16 }, soft), mix = node('Gain', { gain: 0.3 }, glue);
  const room = node('Convolver', {}, node('Gain', { gain: 0.5 }, mix)); room.buffer = S.room;
  const wet = node('Gain', { gain: 0.45 }, mix, node('Gain', { gain: 0.35 }, room)), ends = [-0.75, 0.75].map(pan => node('StereoPanner', { pan }, wet)), echoIn = node('BiquadFilter', { type: 'bandpass', frequency: 1300, Q: 0.35 });
  [1, 0.8, 0.45, 0.25].reduce((from, gain, k) => { const d = node('Delay', { delayTime: 3 * T0 }, node('Gain', { gain }, ends[k % 2])); from.connect(d); return d; }, echoIn); // left, right, left, right. A chain, not a loop: a loop may start a block earlier or later from run to run
  const duckLow = node('Gain', {}, mix), duckMid = node('Gain', {}, mix), duckLead = node('Gain', {}, mix); // the kick pushes these down
  const bus = (name, gain, to, sends = [0, 0], pan) => { const g = node('Gain', { gain }), p = pan === undefined ? g : g.connect(node('StereoPanner', { pan })); p.connect(to); if (sends[0]) p.connect(node('Gain', { gain: sends[0] }, room)); if (sends[1]) p.connect(node('Gain', { gain: sends[1] }, echoIn)); return g; };
  const side = (to, pan) => node('StereoPanner', { pan }, to), strings = bus('zither', 0.56, duckLead, [0.3, 0.28]), glass = bus('arp', 0.21, duckMid, [0.2, 0.2]), beat = bus('hat', 0.42, mix, [0.06, 0]);
  const B = {
    kick: bus('kick', 0.56, mix), snare: bus('snare', 0.46, mix, [0.16, 0]), hat: beat, hatL: side(beat, -0.5), hatR: side(beat, 0.5), brk: bus('brk', 0.6, mix), fx: bus('fx', 0.18, mix, [0.3, 0]),
    sub: bus('bass', 0.118, duckLow), zither: strings, zitherL: side(strings, -0.42), flute: bus('flute', 0.24, duckLead, [0.42, 0.2], 0.16), arpL: side(glass, -0.65), arpR: side(glass, 0.65), keys: bus('keys', 0.28, duckMid, [0.22, 0.12]), chop: bus('chop', 0.3, duckMid, [0.35, 0.35], -0.2),
  };
  const padOut = bus('pad', 0.66, duckMid, [0.3, 0]), gate = node('Gain', {}, padOut), padTone = node('BiquadFilter', { type: 'lowpass', frequency: 1500, Q: 0.3 }, gate);
  const growl = node('WaveShaper', { curve: curve(x => tanh(3.4 * x) / 1.75) }, node('BiquadFilter', { type: 'highpass', frequency: 95, Q: 0.6 }, node('BiquadFilter', { type: 'lowpass', frequency: 2400, Q: 0.5 }, bus('bass', 0.36, duckLow))));
  const wave = (a, k) => ctx.createPeriodicWave(new Float32Array(a.length), Float32Array.from(a, x => x * k), { disableNormalization: true }), reeds = [0.6, 0.36].map(k => wave([0, 1, 0.4, 0.23, 0.08, 0.055, 0.02, 0.012], k));
  const [saw, thin] = [0.6, 0.3].map(k => wave(Array.from({ length: 48 }, (_, n) => n && 1 / n), k)); // unequal, so that they beat but never cancel

  /* voices */
  let live = [];
  const run = (src, t, end, off) => { if (off === undefined) src.start(t); else src.start(t, off); src.stop(end); live.push([src, end]); return src; };
  const near = (set, m) => set.reduce((a, b) => Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a);
  function shot(buffer, to, t, v, { rate = 1, off, dur, rel = 0.012, att = 0.0015 } = {}) { // a sample, optionally cut
    const g = node('Gain', { gain: v }, to), s = node('BufferSource', { buffer }, g); s.playbackRate.value = rate; let end = t + (buffer.duration - (off || 0)) / rate;
    if (off) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); } if (dur && t + dur < end) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0, t + dur, rel); end = min(end, t + dur + rel * 5.5); } run(s, t, end, off); return s;
  }
  function pluck(to, t, m, d, v, orn = '', step = 0.086) {
    if (orn.includes('%')) { const n = round(d / step * 1.5); for (let k = 0; k < n; k++) pluck(to, t + k * d / n, m, d / n * 1.6, v * (0.5 + 0.5 * k / n) * (k % 2 ? 0.8 : 1), k % 2 ? '>' : ''); return; }
    const [base, buffer] = near(S.pluck, m + (orn === '>' ? 4 : 0)), r = 2 ** ((m - base) / 12), s = shot(buffer, to, t, v, { rate: r, dur: d, rel: 0.13 }), p = s.playbackRate;
    if (orn.includes('^')) { const low = r * 2 ** ((m % 12 === 2 || m % 12 === 9 ? -3 : -2) / 12); p.setValueAtTime(low, t); p.setValueAtTime(low, t + 0.05); p.linearRampToValueAtTime(r * 1.004, t + 0.14); p.linearRampToValueAtTime(r, t + 0.18); }
    if (orn.includes('~') || orn.includes('^')) { let x = t + 0.24; p.setValueAtTime(r, x); for (let k = 0; x < t + d + 0.1; k++) { x += 0.093; p.linearRampToValueAtTime(r * (1 + (k % 2 ? -0.35 : 1) * min(0.0085, 0.003 + k * 0.0011)), x); } } // pressing can only raise a string, so it wavers upwards
  }
  let sung = 0, sungEnd = 0;
  function sing(t, m, d, v) { // the second voice: slides from the last note if there was no rest, breath at the start, late vibrato
    const f = hz(m), from = t - sungEnd < 0.03 && Math.abs(sung - m) < 8 ? hz(sung) : f * 0.965, end = t + d + 0.2, e = node('Gain', { gain: 0 }, B.flute), g = e.gain;
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(v * 0.8, t + 0.05); g.linearRampToValueAtTime(v, t + max(0.1, d * 0.55)); g.setValueAtTime(v, t + max(0.1, d - 0.03)); g.linearRampToValueAtTime(v * 0.25, t + max(0.13, d + 0.03)); g.linearRampToValueAtTime(0, end - 0.01);
    const a = min(0.18, d * 0.5), z = max(0.35, d * 0.8), n = floor((d + 0.19 - a) * 90), vibrato = base => Float32Array.from({ length: n }, (_, j) => base + (d > 0.3 ? 17 : 5) * min(1, j / 90 / (z - a)) * sin(TAU * 5.4 * (a + j / 90))); // a curve: an oscillator plugged into detune can crash Safari
    reeds.forEach((w, k) => { const o = node('Oscillator', { detune: k ? 5 : -4 }, e); o.setPeriodicWave(w); o.detune.setValueCurveAtTime(vibrato(k ? 5 : -4), t + a, (n - 1) / 90); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); run(o, t, end); });
    const bg = node('Gain', { gain: 0 }, e), s = node('BufferSource', { buffer: S.breath, loop: true }, bg); s.playbackRate.value = f / 500; bg.gain.setValueAtTime(0.5, t); bg.gain.exponentialRampToValueAtTime(0.08, t + 0.12); run(s, t, end, 0.1); sung = m; sungEnd = t + d;
  }
  const dark = node('BiquadFilter', { type: 'lowpass', frequency: 580, Q: 0.9 }, growl), bite = node('BiquadFilter', { type: 'lowpass', frequency: 1300, Q: 1.2 }, growl), glide = (q, a, b, t) => { q.setValueAtTime(a, t); q.linearRampToValueAtTime(b, t + 0.3); };
  let lastBass = 0, bassEnd = 0;
  function bass(t, m, d, v, open, wob) { // a sine for the depth, two saws an octave up for the voice: a steady dark path and a bright one that closes after the attack
    const f = hz(m), end = t + d + 0.05, slide = t - bassEnd < 0.02 && lastBass ? hz(lastBass) : f, env = (g, k) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + 0.005); g.gain.setValueAtTime(k, t + max(0.006, d - 0.03)); g.gain.linearRampToValueAtTime(0, t + d + 0.015); };
    const a = node('Gain', { gain: 0 }, B.sub), s = node('Oscillator', {}, a); env(a, v); s.frequency.setValueAtTime(slide, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.035); run(s, t, end);
    const up = node('Gain', { gain: open }, bite), b = node('Gain', { gain: 0 }, dark, up), g = up.gain; env(b, v * 0.42); g.setValueAtTime(open, t); g.linearRampToValueAtTime(open * 0.22, t + 0.13);
    if (wob) for (let x = t + 0.17, k = 0; x + wob < t + d; x += wob, k++) { g.setValueAtTime(open * 0.22, x); g.linearRampToValueAtTime(open * (0.5 + 0.12 * k), x + wob * 0.4); g.linearRampToValueAtTime(open * 0.22, x + wob); } // the filter opens in time with the beat on long notes
    for (const [detune, w] of [[-4, saw], [11, thin]]) { const o = node('Oscillator', { detune }, b); o.setPeriodicWave(w); o.frequency.setValueAtTime(slide * 2, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + 0.035); run(o, t, end); } lastBass = m; bassEnd = t + d;
  }
  function chord(t, voicing, d, v, set) { // sustained pad, one looped source a note
    voicing.forEach((m, k) => { const [base, buffer] = near(set, m), g = node('Gain', { gain: 0 }, padTone), s = node('BufferSource', { buffer, loop: true }, g), a = min(0.09, d * 0.2); s.playbackRate.value = 2 ** ((m - base) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + d - 0.02); g.gain.linearRampToValueAtTime(0, t + d + 0.1); run(s, t, t + d + 0.12, (m * 0.137 + k * 0.31) % 1.2); });
  }
  function push(g, t, low, back) { // down in 6 ms, back in two straight lines; starts from wherever the last push has got to
    const p = g.gain, d = g.dip; let now = 1; if (d && t - d.a < -0.025) return; if (d && t < d.c) now = t < d.a ? d.low : t < d.b ? d.low + 0.7 * (1 - d.low) * (t - d.a) / (d.b - d.a) : 1 - 0.3 * (1 - d.low) * (d.c - t) / (d.c - d.b);
    const e = g.dip = { low: min(low, now), a: t + 0.035, b: t + 0.035 + back * 1.2, c: t + 0.035 + back * 4 }; p.cancelScheduledValues(t); p.linearRampToValueAtTime(now, t); // a ramp, to redraw the piece of line that was just cancelled
    p.linearRampToValueAtTime(e.low, t + 0.006); p.setValueAtTime(e.low, e.a); p.linearRampToValueAtTime(1 - 0.3 * (1 - e.low), e.b); p.linearRampToValueAtTime(1, e.c);
  }
  function rise(t, d, v) { const g = node('Gain', { gain: 0 }, B.fx), f = node('BiquadFilter', { type: 'bandpass', Q: 1.1 }, g), s = node('BufferSource', { buffer: S.air, loop: true }, f); f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(8500, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.96); g.gain.linearRampToValueAtTime(0, t + d); run(s, t, t + d + 0.01, 0); }

  /* the sequencer */
  let h = 0, down = false, bright = 0, fader = 0;
  function step(name, bar, i, t, heat = 0.5) {
    const song = SONG[name], b = bar % INFO[name].bars, [p, k] = song.at[b], T = 60 / INFO[name].bpm / 4, menu = name === 'menu', tense = name === 'tense', r = rand((name.length * 977 + b) * 64 + i);
    if (down) { master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(1, t); down = false; }
    if (i % 8 === 0) { h = menu ? 0.4 : tense ? 0.15 + 0.85 * heat : heat; live = live.filter(x => x[1] > t); const f = 0.3 * LEVEL[name] * (0.78 + 0.58 * h - 0.14 * h * h) * (1 + 0.35 * p.e); if (f !== fader) glide(mix.gain, fader || f, f, t); fader = f; } // layers come and go on half bars only
    const on = x => h >= x - 1e-6, acc = i % 16 === 0 ? 1 : i % 8 === 0 ? 0.94 : i % 4 === 0 ? 0.88 : i % 2 === 0 ? 0.8 : 0.72, hum = a => 1 + (r() * 2 - 1) * a;
    const at = t + (i % 2 ? T * (menu ? 0.2 : 0.07) : 0), last = k === p.len - 1, four = k % 4 === 3, chords = song.chords[b], half = i >> 3, name2 = chords[half && chords.length > 1 ? 1 : 0], [, voicing] = CHORD[name2];
    const hush = p.stop && last && i > 13; // two steps of silence before the next section

    /* drums */
    const D = DRUM[p.drum], { vol } = p, pick = x => x[k % x.length][i], calm = p.drum === 'half' && !on(0.75), filling = i > 7 && (last || four) && !menu && !calm;
    let K = pick(D.k), N = pick(D.s); if (p.drum === 'half' && on(0.75)) { K = pick(DRUM.two2.k); N = DRUM.two.s[0][i]; }
    if (hush) K = N = '.';
    if (K !== '.') { const v = K === 'g' ? 0.6 : 1; shot(S.kick, B.kick, t, v * (calm ? 0.62 : min(1.05, vol)) * hum(0.04)); push(duckLow, t, 0.22, 0.05); push(duckMid, t, 0.55, 0.075); push(duckLead, t, 0.82, 0.05); }
    if (N !== '.') { shot(S.snare, B.snare, t + 0.002, (calm ? 0.4 : menu ? 0.62 : vol) * hum(0.05), { rate: hum(0.012) }); if (p.e > 0.15 || on(0.7) || menu || calm) shot(S.clap, B.snare, t + 0.004, menu ? 0.5 : 0.42); push(duckMid, t, 0.78, 0.05); }
    const H = pick(D.h); if (H !== '.' && !hush && (H !== 'g' || on(0.2))) shot(H === 'o' ? S.open : S.hat, i % 4 === 2 ? B.hat : i % 4 === 1 ? B.hatL : B.hatR, at, { x: 0.62, X: 1, g: 0.3, o: 0.75 }[H] * hum(0.16) * (calm ? 0.7 : 1), { rate: hum(0.03) });
    if (!menu && on(0.12) && !hush) { // the chopped break
      const pat = filling && on(0.25) ? FILL[last ? 'big' : 'small'].padStart(16) : D.b[k % D.b.length], c = pat[i]; if (c !== '.' && c !== ' ') { let run2 = 1; while (pat[i + run2] === '.') run2++; const s = parseInt(c, 36), up = filling && last && i > 11 ? 1.12 : 1, v = (0.55 + 0.5 * min(1, h * 1.3)) * (calm ? 0.45 : 1) * (1 + p.e * 0.5);
        shot(S.brk, B.brk, t, v * hum(0.08), { off: s * T0, dur: run2 * T - 0.004, rate: up, rel: 0.006 }); if (last && i > 13 && on(0.4)) shot(S.brk, B.brk, t + T / 2, v * 0.8, { off: s * T0, dur: T / 2 - 0.004, rate: up * 1.06, rel: 0.006 }); }
    }
    if (!menu && last && !hush && on(0.2) && (i === 8 || i === 11 || i === 13)) shot(S.kick, i === 11 ? B.hatR : B.hatL, t, 0.7, { rate: 2.7 - i * 0.1 }); // drum fill
    if (menu && last && i > 11) shot(S.ghost, B.snare, at, 0.3 + 0.1 * (i - 12));
    if (k === 0 && i === 0 && p.e >= 0.2 && on(0.2)) shot(S.kick, B.kick, t, 0.6, { rate: 0.55 }); // a deep blow under the lift
    if (k === 0 && i === 0 && (bar || !menu)) shot(S.crash, B.hat, t, (menu ? 0.5 : 1) * (0.7 + h * 0.5));
    if (last && i === 0 && !menu) { shot(S.swell, B.fx, t + 16 * T - 1.3, 1.2); if (p.drum === 'half' || tense) rise(t, 16 * T, 0.9 + h * 0.5); }
    if (p.drum === 'half' && k > 5 && !(k === 6 && i % 4) && !(k === 7 && i < 8 && i % 2) && !hush) shot(S.snare, B.snare, t, 0.12 + 0.05 * (k - 6) * 8 + (k - 6) * i * 0.02, { rate: 1 + (k - 6) * 0.12 + i * 0.008 }); // the roll into the last section
    if (p.tick && !(i % (p.tick * 2))) shot(S.tick, i % 4 ? B.hatL : B.hatR, t, i % 8 ? 0.5 : 0.8); // the pedestrian crossing under the roof, on green

    /* harmony */
    if (i === 0 || (i === 8 && chords.length > 1)) {
      const d = (chords.length > 1 ? 8 : p.stop && last ? 14 : 16) * T; chord(t, voicing, d, 0.3 * p.pad, S.silk); if (p.e < 0 || on(0.6) || p.tune === 'flute') chord(t, voicing.slice(1), d, 0.22 * p.pad, S.choir);
    }
    if (i % 8 === 0) { const f = p.open * (0.65 + 1.1 * h); if (f !== bright) { glide(padTone.frequency, bright || f, f, t); glide(bite.frequency, (bright || f) * 0.85, f * 0.85, t); } bright = f; }
    if (p.gate && on(0.3)) { const x = p.gate[i] === 'x' ? 1 : 0.35; gate.gain.setTargetAtTime(x, t, 0.012); } else if (i % 8 === 0) gate.gain.setTargetAtTime(1, t, 0.03);
    const comp = menu ? ['x.....x....x....', 'x.....x...x...x.'] : p.drum === 'half' ? ['x...............'] : ['...x..x.....x..x', '..x..x....x..x..'];
    if ((menu || (on(0.2) && p.tune !== 'flute')) && comp[k % comp.length][i] === 'x') (i > 13 ? CHORD[song.chords[(b + 1) % song.chords.length][0]][1] : voicing).forEach((m, j) => { const [base, buffer] = near(S.keys, m); shot(buffer, B.keys, at + j * (menu ? 0.009 : 0.002), acc * hum(0.1) * (menu ? 0.55 : 0.42), { rate: 2 ** ((m - base) / 12), dur: menu ? 5 * T : 1.3 * T, rel: 0.05 }); });
    const c = p.arp[i]; if (c && c !== '.' && !hush && (menu || on(0.25))) {
      const pool = [...voicing, ...voicing.map(m => m + 12)], m = pool[+c] + 12, [base, buffer] = near(S.glass, m); shot(buffer, i % 2 ? B.arpL : B.arpR, at, acc * hum(0.12) * (0.55 + 0.45 * h), { rate: 2 ** ((m - base) / 12) });
      if (on(0.7) && i % 3 === 0) { const [b2, buf2] = near(S.glass, m + 12); shot(buf2, i % 2 ? B.arpR : B.arpL, at, 0.35 * acc, { rate: 2 ** ((m + 12 - b2) / 12) }); }
    }

    if (p.sweep && last && i > 7 && i < 14 && on(0.2)) for (const x of [0, 1]) pluck(x ? B.zitherL : B.zither, t + x * T / 2, [59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86][(i - 8) * 2 + x], 0.3, 0.06 + 0.02 * i); // a hand across the strings
    if (p.chop && on(0.55)) { const c = ['..2..2......3...', '......2..3..1...', '..2..3......2.0.', '..3...2.....1...'][k % 4][i]; if (c !== '.') { const m = voicing[+c] + 12, [base, buffer] = near(S.choir, m), s = shot(buffer, B.chop, at, 0.8 * hum(0.1), { rate: 2 ** ((m - base) / 12), off: 0.1 + +c * 0.2, dur: 1.4 * T, rel: 0.05, att: 0.012 }), q = s.playbackRate; q.setValueAtTime(q.value * 0.92, t); q.linearRampToValueAtTime(2 ** ((m - base) / 12), at + 0.05); } } // a sung syllable, cut short

    /* bass */
    for (const n of song.low[b]) if (n.i === i && !hush) bass(t, n.midi, n.len * T - 0.012, (n.len > 1 ? 1 : 0.8) * hum(0.04) * vol, (menu ? 0.25 : 0.35) + 0.75 * h + p.e * 0.5, n.len > 5 && !menu ? 3 * T : 0);

    /* tunes */
    const z = song.zither[b].find(n => n.i === i), low = !menu && !on(0.1);
    if (z && !(low && z.len < 3 && i % 8)) {
      const d = z.len * T, v = acc * (0.72 + (z.midi - 70) * 0.012) * hum(0.06) * (p.tune === 'zither' ? 1 : 0.7) * (low ? 0.75 : 1), late = i ? 0.004 + r() * 0.005 : 0;
      pluck(B.zither, at + late, z.midi, d, v, z.orn, T); if (on(0.6) && p.tune === 'zither' && !menu) pluck(B.zitherL, at + late + 0.006, z.midi - 12, d, v * 0.7, z.orn, T);
      if (on(0.85) && p.tune === 'zither' && !menu) { const m = z.midi + 12, [base, buffer] = near(S.glass, m); shot(buffer, B.arpR, at + late, v * 0.45, { rate: 2 ** ((m - base) / 12) }); }
    }
    const g = song.zither[b].find(n => n.i === i + 1 && n.orn.includes("'")); if (g) pluck(B.zither, t + T - 0.048, g.midi + (g.midi % 12 === 6 || g.midi % 12 === 11 ? 3 : 2), 0.05, 0.4);
    const f = song.flute[b].find(n => n.i === i); if (f && (p.tune === 'flute' || menu || on(p.e > 0.25 ? 0.35 : 0.45))) sing(at, f.midi, f.len * T, (p.tune === 'flute' ? 1 : 0.62) * (0.85 + 0.15 * acc));
  }
  function stop(t) { master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(0, t, 0.09); down = true; for (const [s, end] of live) if (end > t + 0.6) try { s.stop(t + 0.6); } catch { /* already over */ } live = []; }
  return { step, stop };
}
