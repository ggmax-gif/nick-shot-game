// "Rooftop Ace": the soundtrack of Nick Shot. All instruments are calculated into short AudioBuffers once and played from there. One motif
// (three falling notes, a leap up, a sigh) is the chorus of the match, the alarm of match point and the relaxed tune of the menu.
export const TITLE = 'Rooftop Ace';

/* ---------- the score ----------
   lines: note, octave (5 if left out), .length in 16th steps (2 if left out), r = rest, / slides in from the note before, ! accent. '|' is only for the eye.
   gtr: S sustained, s short, M/m palm mute, - holds. bass: R root, 8 octave, 5 3 7 chord tones, l step up into the next chord, u step down into it. */

const SONG = {
  match: { bpm: 166, key: 2, parts: [
    { name: 'A', vol: 0.84, chords: 'D|A/C#|Bm7|D/A|G|D/F#|Em7|A7sus4 A7', drums: 'abacabaf', gtr: 'abacabde', bass: 'abadagef', second: 0.18,
      lead: `r a4 d e f#.3! e.3 d|e.6/ r.10|r b4 d e f#.3! a.3 f#|e d.6/ r.8|r d e f# g.3! f#.3 e|f#.6 r d e f# a|b.3! a.3 g e.3 f#.3 g|a.8/ r.8`,
      ctr: `r.16|r.6 a4 c# e a.4|r.16|r.8 f# e d a4|r.16|a4.6 r.10|g4.8 b4.4 d.4|d.8 e c# e g` },
    { name: "A'", vol: 0.88, chords: 'D|A/C#|Bm7|Am7 D7|G|Gm6|D/F#|F#7', drums: 'abacabag', gtr: 'abafghgi', bass: 'acafehcj', second: 0.18,
      lead: `r a4 d e f#! a.4/ f#|e.6 r e f# e c#|r b4 d e f#.3! a.3 b|c6.3! b.3 a f#.6 r|r d g a b! a b d6|a#.6/ a g.4 e.4|f#.6 r d f# a.4|a#.8/! r.8`,
      ctr: `f#4.8 r.8|a4.6 b4 c#.4 a4.4|d.8 f#4.4 b4.4|e.6 c a4.4 c.4|b4.8 d.4 b4.4|d.4 e.4 a#4.4 g4.4|a4.4 d.4 r.8|r c# e f# a# r.6` },
    { name: 'B', vol: 0.62, chords: 'Bm7|F#m7|Gmaj7|D/F#|Em7|F#7/A#|Gmaj7|A7sus4 A7', drums: 'hhhijklm', gtr: '....jkli', bass: 'kkklmmmn', second: 0, tone: 1,
      lead: `f#.6 e.6 d.4|a.10/ r f# e|d.6 e.6 f#.4|d.10 r d e|g.3 f#.3 e g.6 f#|f#.3 e.3 c# a#.6/ r|b.3 a.3 g b.6 c#6|d6.8! c#6.4 a4 d`,
      ctr: `r.4 b4.4 f#4.8|r.4 c#.4 a4.8|r.4 b4.4 d.4 g4.4|f#4.8 a4.4 d.4|b4.8 e.8|c#.8 e.4 c#.4|d.8 g4.4 b4.4|e.8 r.8` },
    { name: 'C', vol: 1, chords: 'G|A|F#m7|Bm7|G|A|Bb|C D', drums: 'ppoqppor', gtr: 'dndodndp', bass: 'opqropqs', second: 0.28,
      lead: `f#.3! e.3 d b.6/! a|f# e.8/ r c# d|e.3! d.3 c# a.6/! f#|e d.8/ r d e|f#.3! g.3 a d6.6/! c#6|c#6 a.6 r a b c#6|d6.6! c6 a# f d.4|e.3! g.3 e f#.3! a.3 f#`,
      ctr: `b4.8 g4 b4 d.4|c#.4 e4.4 a4 c# a4.4|a4.8 c# e c#.4|b4.4 f#4.4 b4 d b4.4|d.8 b4 d g.4|e.8 c#.4 e.4|f.8 f4.4 a#4.4|g4.4 c.4 a4.4 d.4` },
    { name: "C'", vol: 1.06, key: 4, chords: 'A|B|G#m7|C#m7|A B|C D|E|E A7', drums: 'ppoqpstf', gtr: 'dndofpot', bass: 'opqtssou', second: 0.28,
      lead: `g#.3! f#.3 e c#6.6/! b|g# f#.8/ r d# e|f#.3! e.3 d# b.6/! g#|f# e.6/ g# a g# f#|g#.3! a.3 b d#6.6/! b|g.3! e.3 g a.3! f#.3 b|e6.12/! r.4|r b g# b c#6.3! b.3 g`,
      ctr: `c#.6 b4 a4 c# e.4|d#.8 d# b4 f#4.4|b4.8 d# f# d#.4|c#.4 g#4.4 b4.4 c#.4|e.4 c#.4 f#.4 d#.4|c.4 g4.4 d.4 a4.4|g#4 b4 e g#.6 f# e|e.8 c#.4 a4.4` },
  ] },
  tense: { bpm: 166, key: 2, parts: [
    { name: 'T1', vol: 0.92, chords: 'Bm|Bm|G|G|Em|Em|F#7sus4|F#7', drums: 'uuuvuuuw', gtr: 'qrqrqrqs', bass: 'vwvwvwvx', riff: 1,
      lead: `f#.3! e.3 d b.6/! a|f#.10/ r.6|e.3! d.3 b4 g.6/! f#|d.10/ r.6|g.3! f#.3 e b.6/! a|g.6 r e f# g.4|b.3! c#6.3 b f#.6 r|a#.10/! r.6`,
      ctr: `r.16|r.8 b4 d f#.4|r.16|r.8 g4 b4 d.4|r.16|r.8 b4.8|c#.8 b4.8|c#.4 e.4 c# e f#.4` },
    { name: 'T2', vol: 1, chords: 'Bm|A/C#|D|Em|G|A|Bm|F#7/A#', drums: 'AAAvAAAw', gtr: 'uuuquuus', bass: 'afcwayax', riff: 1,
      lead: `b.3! a.3 f# d6.6/! c#6|c#6 a.6/ r a b c#6|d6.3! c#6.3 a f#.6 r|g.3! a.3 b e6.6/! d6|d6 b.8/ r b d6|c#6.3! b.3 a e.6 r|f#.3! e.3 d b.6/! a|a#.8/! c#6.4 r.4`,
      ctr: `d.8 f#.8|e.8 a4.8|f#.8 d.4 a4.4|b4.8 g4.8|b4.8 d.8|e.8 c#.8|b4.8 d.4 f#.4|e.8 c#.8` },
    { name: 'T3', vol: 1.02, chords: 'G|A|F#7/A#|Bm|G|A|C|F#7', drums: 'xxxyzzzw', gtr: 'ttttddss', bass: 'zzz0vwvx',
      lead: `d.12/ r b4|e.12/ r c#|f#.12/ r e|d.4 f#.4 b.8/!|b.3! a.3 g d6.6/! c#6|c#6.3! b.3 a e6.6/! d6|e6.8/! g.4 c6.4|c#6.3! a#.3 f# a#.4 c#6.4`,
      ctr: `g4.4 b4.4 g4.4 b4.4|a4.4 c#.4 a4.4 c#.4|a#4.4 c#.4 a#4.4 e4.4|f#4.4 b4.4 d.4 f#.4|d.8 b4.4 g.4|e.8 c#.4 a.4|g.8 e.4 g.4|e.8 c#.8` },
  ] },
  menu: { bpm: 104, key: 2, swing: 0.14, parts: [
    { name: 'A', vol: 0.95, chords: 'Gmaj7|A7|F#m7|Bm7|Em7|A7sus4|D6|D9', drums: '11121113', bass: '12131218', second: 0, tone: 1,
      lead: `f#.3 e.3 d.4 b.4/ a|f# e.6/ r.4 c# e|e.3 d.3 c#.4 a.4/ f#|f# d.6/ r.8|g.3 f#.3 e.4 d6.4/ b|b a.6/ r.4 g a|f#.3 e.3 a4 d.6/ r|r.10 c d e`,
      ctr: `r.16|r.8 a4 c# g4.4|r.16|r.8 f# e d a4|r.16|r.8 d e a4.4|r.10 a4 b4 f#|e.6 c a4.4 r.4` },
    { name: "A'", vol: 1, chords: 'Gmaj7|Gm6|F#m7|B7|Em7|A7|D6|Dm7 G7', drums: '11121113', bass: '11121219', second: 0, tone: 1,
      lead: `f#.3 e.3 d.4 b d6/ b|a# g.6/ r e g a#|a.3 f#.3 e.4 c#6.4/ a|b a f#.4 d#.4 r.4|g.3 f#.3 e.4 b d6/ b|c#6.6/ b a.4 e g|f#.3 a.3 b d.6/ r|r.4 f.3 e.1 d.4 b4.4`,
      ctr: `b4.8 d.4 f#.4|d.8 a#4.4 d.4|c#.8 a4.8|d#.8 a4.8|b4.8 g4.8|e.8 c#.4 g4.4|r.8 a4 b4 f#.4|d.6 r.10` },
    { name: 'B', vol: 1, key: 5, chords: 'Bbmaj7|C7|Am7|Dm7|Gm7|C7|F6|A7sus4 A7', drums: '45454546', bass: '45464579', second: 0, tone: 1,
      lead: `d.6 f.6 a.4|g.10 r e f|g.6 e.6 c.4|f.10/ r.6|a#.3 a.3 g d6.6/ c6|a# g.8/ r g a|a.3 g.3 c f.6/ r|e.4 g.4 a c# e.4`,
      ctr: `r.16|r.8 c e a#4.4|r.16|r.8 a4 d a4.4|a#4.8 g4.8|e.8 c.4 e.4|a4.8 d.4 a4.4|d.8 e.4 c#.4` },
  ] },
};
const GTR = { a: 'M.m.m.S---m.M.m', b: 'M.m.m.m.S-----m', c: 'S---m.m.M.m.S---', d: 'S-----S-----S---', e: 'S-----M.m.S-S-S-', f: 'S-----m.', g: 'S-----m.S---m.m', h: 'S-----S---S-----', i: 'S-------.', j: 'm.',
  k: 'M.m.m.m.', l: 'S-------', n: 'S-----S-----m.m', o: 'S-----S---S-m.m', p: 'S--S--S-', q: 'S-mS-mS-mS-mS-S-', r: 'S-mS-mS-mS-mM.M.', u: 'S---M.m.', s: 'S--S--S--S--S-S-', t: 'S---------------', '.': '.' };
const BASS = { a: 'R.R.R.R.R.R.8.R', b: 'R.R.R.R.5.R.8.l', c: 'R.R.R.R.8.R.5.l', d: 'R.R.R.R.8.8.5.u', e: 'R.R.R.R.R.R.5.7', f: 'R.R.R.R.R.R.8.5', g: 'R.R.R.R.8.5.R.u', h: 'R.R.R.R.R.R.3.5', i: '.', j: 'R-------8.5.3.R',
  k: 'R-------------5', l: 'R-------R-----5', m: 'R.', n: 'R-------.', o: 'R.R.8.5.R.R.3.5', p: 'R.R.8.R.5.R.8.l', q: 'R.R.8.R.R.5.8.l', r: 'R.R.8.5.R.7.5.u', s: 'R.R.8.l.', t: 'R.R.8.5.R.5.8.u', u: 'R.R.8.5.R.R.3.5',
  v: 'R-.R-.R-.R-.R.R.', w: 'R-.R-.R-.R-.8.5.', x: 'R-.R-.R-.R-.R.R.', y: 'R.R.R.R.R.R.8.l.', z: 'R-------R-----R', 0: 'R-------R.R.R.R',
  1: 'R--.R.8-..5-..R', 2: 'R--.R.8-..5-..l', 3: 'R--.R.8-..7-..u', 4: 'R-----8-R---5-', 5: 'R-----8-R---5-l', 6: 'R-----8-R---7-u', 7: 'R-----8-R---5-3-', 8: 'R--.R.8-..7-5-l', 9: 'R--.R.5-R--.R.l' };

// Patterns of 2, 4 or 8 steps repeat, others are filled up with rests. Drum bars, loudness 1-9 per step: k kick, s snare, g ghost notes, h closed hat, o open hat, H M L toms, c crash, r ride, p rim, z shaker, n clap
const DRUM = {
  a: { k: '9.......9.7', s: '....9...', h: '8.5.7.5.', g: '.......2.2' },
  b: { k: '9.....7...8', s: '....9...', h: '8.5.7.5.8.5.7', o: '..............7', g: '.......2.......3' },
  c: { k: '9.......9.7...6', s: '....9.......9..5', h: '8.5.7.5.8.5.7', o: '..............7', g: '.......2.2' },
  f: { k: '9...8...', s: '....9...8.89', h: '8.5.7', H: '............98', L: '..............98' },
  g: { k: '9.......8', s: '....9', h: '8.5.7', H: '........9.8', M: '...........8.8', L: '..............99', c: '9' },
  h: { k: '7.............4', h: '5...4...', s: '........5' },
  i: { k: '7.........5...5', h: '5...4...5...4.4', s: '........5', L: '............5.6' },
  j: { k: '7...', h: '6.5.', s: '....4...6...4.5' },
  k: { k: '8...', L: '9.....8...8', H: '............7.8', s: '....6...7...7.7' },
  l: { k: '8...', s: '4.4.5.5.6.6.6677', L: '8.......' },
  m: { k: '9', s: '9', c: '9' },
  p: { k: '9...8...', s: '....9...', n: '....5...', h: '6...', o: '..8.', g: '.......2.2.....2' },
  o: { k: '9...8...9.7.8', s: '....9...', n: '....5...', h: '6...', o: '..8.', g: '.......2.' },
  q: { k: '9...8...', s: '....9.....8.9.79', h: '6...', o: '..8...8...8' },
  r: { k: '9..9..9.', s: '....9.......9.99', h: '6...', o: '..8...8...8' },
  s: { k: '9..9..9.', s: '9..9..9.9..9..99', c: '9.......' },
  t: { k: '9.....7.8.9', s: '....9...', h: '6...', o: '..8.', c: '9', g: '.......2.2.....2' },
  u: { k: '9..9..9..9..9.9', s: '....8...', L: '8..7..8..7', M: '............7.7', h: '6.4.' },
  v: { k: '9..9..9..9..9.9', s: '....8.......8.88', L: '8..7..8..7', H: '............8.8', h: '6.4.' },
  w: { k: '9..9..9..9..9.9', s: '9..9..9..9..9999', c: '9', L: '9..9..9..9' },
  A: { k: '9...8...9...8.7.', s: '....9.......9...', L: '......6', h: '6.4.', o: '..7.' , g: '.......2.2.....2' },
  x: { k: '9.......7', L: '8.......6.....6', h: '5...' },
  y: { k: '9.......9.9.9.9', L: '8.......7.7.8.8', s: '........5.6.7.8' },
  z: { k: '9..9..9..9..9.9', s: '....9.......9.99', L: '8..7..8..7', c: '9', h: '6.4.' },
  1: { k: '8.....5.7', s: '....5...', p: '....8...', h: '6.4.', z: '5335' },
  2: { k: '8.....5.7.....4', s: '....5...', p: '....8.......8..4', h: '6.4.6.4.6.4.6', o: '..............5', z: '5335' },
  3: { k: '8.....5.7', s: '....6.......6.45', h: '6.4.6.4.6.4', z: '5335', H: '..............5' },
  4: { k: '8.....5.7..5', s: '....7...', n: '....6...', h: '6.4.', z: '5335' },
  5: { k: '8.....5.7..5', s: '....7...', n: '....6...', h: '6.4.6.4.6.4.6', o: '..............5', z: '5335', g: '.......2.2.....2' },
  6: { k: '8.....5.7', s: '....7.......7466', n: '....6...', h: '6.4.6.4.6.4', z: '5335' },
};
for (const t of [GTR, BASS, ...Object.values(DRUM)]) for (const k in t) if (typeof t[k] === 'string') t[k] = [2, 4, 8].includes(t[k].length) ? t[k].repeat(16 / t[k].length) : t[k].padEnd(16, '.');
// String figure of match point, accents in 3+3+3+3+2+2: steps in the scale above the root
const RIFF = [4, 0, 0, 5, 0, 0, 4, 0, 0, 2, 0, 0, 3, 0, 1, 0];

/* ---------- reading it ---------- */

const PC = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11, bb: 10 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], m6: [0, 3, 7, 9], 6: [0, 4, 7, 9], 9: [0, 4, 7, 10, 2] };
const MAJOR = [0, 2, 4, 5, 7, 9, 11], mod = x => ((x % 12) + 12) % 12, hz = m => 440 * 2 ** ((m - 69) / 12);

function readChord(name, key) {
  const [, r, q, , b] = /^([A-G][#b]?)([^/]*)(\/(.+))?$/.exec(name), root = PC[r.toLowerCase()], pcs = QUAL[q].map(x => mod(root + x));
  let scale = MAJOR.map(x => mod(x + key)); // scale of the bar: a borrowed note replaces its neighbour (a raised third the one below, others the one above)
  pcs.forEach((p, k) => { if (!scale.includes(p)) scale = scale.filter(s => s !== mod(QUAL[q][k] === 4 ? p - 1 : p + 1)).concat(p); });
  scale.sort((x, y) => x - y);
  const low = b ? PC[b.toLowerCase()] : root;
  return { name, root, pcs, scale, bass: 28 + mod(low - 4), power: 38 + mod(root - 2) };
}
function readLine(text, bars) { // -> per bar a list of notes
  const out = Array.from({ length: bars }, () => []); let at = 0, prev = 0;
  for (const tok of text.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const [, n, o = 5, len = 2, mark] = /^(r|[a-g]#?)(\d)?(?:\.(\d+))?([/!]*)$/.exec(tok);
    if (n !== 'r') { const midi = PC[n] + 12 * (+o + 1); out[at >> 4].push({ i: at & 15, midi, len: +len, from: mark.includes('/') ? prev : 0, acc: mark.includes('!') }); prev = midi; }
    at += +len;
  }
  return out;
}
const holds = (row, i) => { let n = 1; while (row[i + n] === '-') n++; return n; };

function voicing(ch, prev, lo, hi, tune) { // four voices, smallest movement from the chord before, no semitones against the tune
  const pool = [], pick = []; for (let m = lo; m <= hi; m++) if (ch.pcs.includes(m % 12)) pool.push(m);
  const rub = m => tune.reduce((a, n) => a + ([1, 13].includes(Math.abs(n.midi - m)) ? n.len * 0.9 : 0), 0), must = ch.pcs.filter((_, k) => k !== 2 && k < 4); let best = null, cost = 1e9;
  (function go(k) {
    if (pick.length > 3) {
      const have = pick.map(m => m % 12); if (!must.every(p => have.includes(p))) return;
      let c = Math.abs(pick[0] + pick[3] - lo - hi) * 0.35 + (have.includes(ch.pcs[2]) ? 0 : 3) + Math.max(0, pick[3] - pick[0] - 17) * 3; for (let j = 0; j < 4; j++) c += (prev ? Math.abs(pick[j] - prev[j]) : 0) + rub(pick[j]) + (j && pick[j] - pick[j - 1] < 3 ? 4 : 0);
      if (c < cost) { cost = c; best = [...pick]; } return;
    }
    for (let j = k; j < pool.length; j++) { pick.push(pool[j]); go(j + 1); pick.pop(); }
  })(0);
  return best;
}
function harmonyBelow(n, ch) { // second voice: a third in the scale of the bar, chord tones for notes that are held
  const down = []; for (let m = n.midi - 3; m >= n.midi - 9; m--) if (ch.scale.includes(mod(m))) down.push(m);
  if (n.len >= 4 || n.i % 8 === 0) return down.find(m => ch.pcs.includes(mod(m)) && n.midi - m !== 6) ?? down[0];
  return down.find(m => n.midi - m === 3 || n.midi - m === 4) ?? down[0];
}
function compile(song) {
  const bars = []; let prev = null;
  for (const p of song.parts) {
    const names = p.chords.split('|').map(s => s.trim().split(' ')), n = names.length, lead = readLine(p.lead, n), ctr = readLine(p.ctr, n);
    names.forEach((pair, b) => {
      const chords = pair.map(c => readChord(c, p.key ?? song.key)), pads = chords.map((c, k) => (prev = voicing(c, prev, song.swing ? 56 : 57, song.swing ? 73 : 75, [...lead[b], ...ctr[b]].filter(x => chords.length < 2 || (k ? x.i + x.len > 8 : x.i < 8)))));
      bars.push({ part: p, b, n, chords, pads, lead: lead[b], ctr: ctr[b], gtr: p.gtr && GTR[p.gtr[b]], drums: DRUM[p.drums[b]], pattern: BASS[p.bass[b]] });
    });
  }
  bars.forEach((bar, k) => {
    const next = bars[(k + 1) % bars.length].chords[0], [c0, c1 = c0] = bar.chords; bar.bass = [];
    for (let i = 0; i < 16; i++) {
      const s = bar.pattern[i]; if ('.-'.includes(s)) continue;
      const c = i < 8 ? c0 : c1, to = i < 8 && c1 !== c0 ? c1 : next, at = k => { let m = c.bass; while (m % 12 !== (c.pcs[k] ?? c.root)) m++; return m; };
      let m = c.bass;
      if (s === '8') m += 12; else if (s > '0' && s < '9') m = at({ 3: 1, 5: 2, 7: 3 }[s]);
      else if (s === 'l') m = to.bass - (c.scale.includes(mod(to.bass - 1)) ? 1 : 2); else if (s === 'u') m = to.bass + (c.scale.includes(mod(to.bass + 1)) ? 1 : 2);
      bar.bass.push({ i, midi: m, len: holds(bar.pattern, i) });
    }
    for (const nn of bar.lead) nn.low = harmonyBelow(nn, nn.i < 8 ? c0 : c1);
  });
  return bars;
}
const SCORE = Object.fromEntries(Object.entries(SONG).map(([k, s]) => [k, compile(s)]));
export const INFO = Object.fromEntries(['menu', 'match', 'tense'].map(k => [k, { bpm: SONG[k].bpm, bars: SCORE[k].length }]));

export function notes(name, bar) {
  const b = SCORE[name][bar % SCORE[name].length], half = b.chords.length > 1 ? 8 : 16, out = [];
  b.chords.forEach((c, k) => out.push({ part: 'harmony', i: k * 8, name: c.name }));
  for (const [part, list] of [['lead', b.lead], ['counter', b.ctr], ['bass', b.bass]]) for (const { i, midi, len } of list) out.push({ part, i, midi, len });
  b.pads.forEach((v, k) => v.forEach(midi => out.push({ part: 'chord', i: k * 8, midi, len: half })));
  return out;
}

/* ---------- instruments ---------- */

const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const chance = (a, b) => { let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }; // fixed for each place in the song
const FS = 44100, HI = 48000, LO = 24000;

function filter(x, sr, type, f, q = 0.707, db = 0) { // biquad
  const w = 2 * Math.PI * Math.min(f, sr * 0.47) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (db / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; }
  return x;
}
const shape = (x, sr, list) => { for (const s of list.split(', ')) { const [type, ...v] = s.split(' '); filter(x, sr, type, ...v.map(Number)); } }; // type, frequency, Q, dB
const make = (sec, sr, fn) => { const x = new Float32Array(Math.ceil(sec * sr)); if (fn) for (let i = 0; i < x.length; i++) x[i] = fn(i / sr, i); return x; };
const level = (x, peak) => { let p = 1e-9; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= peak / p; return x; };
const loud = (x, target, from = 0, to = x.length) => { let e = 1e-12; for (let i = from; i < to; i++) e += x[i] * x[i]; const k = target / Math.sqrt(e / (to - from)); for (let i = 0; i < x.length; i++) x[i] *= k; };
const ends = (x, sr, a = 0.0005, r = 0.02) => { const n = Math.ceil(a * sr), m = Math.ceil(r * sr); for (let i = 0; i < n; i++) x[i] *= i / n; for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m; return x; };
const half = x => { const y = new Float32Array(x.length >> 1); for (let i = 0; i < y.length; i++) y[i] = 0.25 * (x[2 * i - 1] || 0) + 0.5 * x[2 * i] + 0.25 * (x[2 * i + 1] || 0); return y; };
const mix = (a, b, k = 1) => { for (let i = 0; i < a.length && i < b.length; i++) a[i] += b[i] * k; return a; };

// Plucked string: noise runs round a delay line and loses its highs on every turn
function string(x, sr, f, { at = 0, amp = 1, ring = 4, dull = 0.35, pick = 0.13, rnd }) {
  const P = sr / f - dull, N = Math.floor(P - 0.2), fr = P - N, c = (1 - fr) / (1 + fr), line = new Float32Array(N), g = 10 ** (-3 / (f * ring)), comb = Math.max(1, Math.round(N * pick));
  let lp = 0; for (let i = 0; i < N; i++) { lp += ((rnd() * 2 - 1) - lp) * 0.55; line[i] = lp; } const raw = line.slice(); for (let i = 0; i < N; i++) line[i] = (raw[i] - raw[(i + comb) % N]) * amp;
  let p = 0, last = 0, ax = 0, ay = 0;
  for (let i = Math.floor(at * sr); i < x.length; i++) { const v = line[p], s = g * ((1 - dull) * v + dull * last); last = v; const y = c * (s - ay) + ax; ax = s; ay = y; line[p] = y; if (++p === N) p = 0; x[i] += v; }
}
// Amplifier and box
function amp(x, sr, drive) {
  shape(x, sr, 'hp 110 0.7, pk 750 0.6 5, lp 6500 0.7'); loud(x, 0.2, 0, Math.min(x.length, sr * 0.3));
  for (let i = 0; i < x.length; i++) { const v = x[i] * drive + 0.12; x[i] = Math.tanh(v) - 0.119; }
  shape(x, sr, 'hp 75 0.8, pk 140 0.9 5, pk 460 0.9 -1.5, pk 2300 1.1 2.5, lp 4300 0.9, lp 5200 0.6');
}
const saw = (p, dt) => { let v = 2 * p - 1; if (p < dt) { p /= dt; v -= p + p - p * p - 1; } else if (p > 1 - dt) { p = (p - 1) / dt; v -= p * p + p + p + 1; } return v; }; // rounded at the jump
// Several detuned saws with vibrato, spread left and right
function saws(sec, f, { n, cents, vib, rnd, stereo = true, scoop = 0 }) {
  const L = make(sec, HI), R = stereo ? make(sec, HI) : L;
  for (let k = 0; k < n; k++) {
    const det = n > 1 ? cents * (2 * k / (n - 1) - 1) + (rnd() - 0.5) * 3 : 0, rate = 4.9 + rnd() * 1.5, ph = rnd() * 6.28, pan = stereo ? (k % 2 ? 1 : -1) * (0.35 + 0.6 * rnd()) : 0, gl = Math.sqrt((1 - pan) / 2), gr = Math.sqrt((1 + pan) / 2); let p = rnd(), dt = 0;
    for (let i = 0; i < L.length; i++) {
      if (!(i & 31)) { const t = i / HI; dt = f * 2 ** ((det + vib * Math.min(1, t * 3) * Math.sin(6.283 * rate * t + ph) - scoop * Math.exp(-t / 0.025)) / 1200) / HI; }
      p += dt; if (p >= 1) p -= 1; const v = saw(p, dt);
      L[i] += v * gl; if (stereo) R[i] += v * gr;
    }
  }
  return stereo ? [L, R] : [L];
}
const METAL = [317, 465, 535, 806, 1047, 1313];
const metal = (t, k) => { let v = 0; for (const f of METAL) v += (t * f * k) % 1 < 0.5 ? 1 : -1; return v / 6; };

function buildKit(rnd) {
  const nz = () => rnd() * 2 - 1, K = {}, exp = Math.exp, sin = x => Math.sin(6.28318 * x);
  let ph = 0; K.k = [make(0.34, FS, t => { ph += (56 + 170 * exp(-t / 0.014) + 75 * exp(-t / 0.05)) / FS; return Math.tanh(2.4 * sin(ph) * exp(-t / 0.088)); })];
  mix(K.k[0], filter(filter(make(0.03, FS, t => nz() * exp(-t / 0.0035) + 0.7 * sin(2700 * t) * exp(-t / 0.004)), FS, 'lp', 5600), FS, 'hp', 900), 0.75);
  const snare = (bright, dec, body) => { const b = make(0.36, FS, t => { const p = 178 * t + 0.9 * (1 - exp(-t / 0.014)); return body * (0.75 * sin(p) * exp(-t / 0.07) + 0.6 * sin(p * 1.83 + 0.2) * exp(-t / 0.05)); }), n = make(0.36, FS, t => nz() * (0.8 * exp(-t / (dec * 0.35)) + 0.42 * exp(-t / dec))); shape(n, FS, 'hp 1300 0.6, pk 2500 1 -4'); filter(n, FS, 'lp', bright, 0.6); mix(b, n, 1.7); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * 1.5); return b; };
  K.s = [snare(11500, 0.125, 0.8)]; K.s2 = [snare(9500, 0.115, 0.85)]; K.g = [snare(5200, 0.06, 0.45)];
  const hat = (dec, sec, f, m, noise) => [0, 1].map(() => { const x = make(sec, FS, t => (m * metal(t, 1.62) + noise * nz()) * exp(-t / dec)); filter(x, FS, 'hp', f, 0.8); filter(x, FS, 'hp', f * 0.8, 0.7); return x; });
  K.h = hat(0.02, 0.1, 7600, 0.6, 0.8); K.h2 = hat(0.026, 0.12, 7000, 0.75, 0.6); K.o = hat(0.13, 0.42, 6600, 0.8, 0.7); K.z = hat(0.028, 0.11, 6800, 0.05, 1); for (const x of K.z) for (let i = 0; i < 700; i++) x[i] *= (i / 700) ** 1.5;
  K.r = hat(0.3, 0.8, 5600, 1, 0.22); K.t = hat(0.045, 0.16, 8600, 1, 0.5);
  K.c = [0, 1].map(() => { // crash: a cloud of bell partials plus noise that darkens
    const x = make(1.7, FS); for (let k = 0; k < 26; k++) { const f = 1900 * 5.4 ** rnd(), d = 0.25 + 0.75 * rnd(), w = 2 * Math.cos(6.28318 * f / FS), dec = exp(-1 / (d * FS)); let y1 = 0, y2 = Math.sin(6.28318 * f / FS) * 0.06; const a = w * dec, b = dec * dec; for (let i = 0; i < x.length; i++) { const y = a * y1 - b * y2; y2 = y1; y1 = y; x[i] += y; } }
    let lp = 0; const n = make(1.7, FS, t => { const v = nz() * (0.9 * exp(-t / 0.09) + 0.5 * exp(-t / 0.42)); lp += (v - lp) * (0.35 + 0.6 * exp(-t / 0.3)); return lp; }); level(x, 0.5); filter(n, FS, 'hp', 3200, 0.6); return ends(mix(x, level(n, 0.8)), FS, 0.0005, 0.25);
  });
  [['H', 176], ['M', 128], ['L', 88]].forEach(([n, f]) => { let p = 0; const x = make(0.5, FS, t => { p += f * (1 + 0.55 * exp(-t / 0.03)) / FS; return Math.tanh(1.5 * (sin(p) * exp(-t / 0.15) + 0.3 * sin(p * 1.6) * exp(-t / 0.05))); }); mix(x, filter(make(0.06, FS, t => nz() * exp(-t / 0.012)), FS, 'lp', 4800), 0.9); K[n] = [x]; });
  K.p = [filter(make(0.07, FS, t => (sin(1720 * t) * 0.7 + sin(480 * t) + nz() * 0.3) * exp(-t / 0.011)), FS, 'hp', 300)];
  K.n = [0, 1].map(() => { const x = make(0.2, FS, t => { let v = 0; for (const a of [0, 0.011, 0.022]) if (t >= a) v = exp(-(t - a) / (a > 0.02 ? 0.05 : 0.006)); return nz() * v; }); filter(x, FS, 'bp', 1500, 0.8); return x; });
  for (const [n, chs] of Object.entries(K)) for (const x of chs) { level(x, 0.9); ends(x, FS, n === 'k' ? 0.0003 : 0.0004, 0.02); }
  return K;
}

export async function createBand(ctx, out) {
  const rnd = random(1207), pause = () => new Promise(r => setTimeout(r)), I = {};
  const store = (chs, sr) => { const b = ctx.createBuffer(chs.length, chs[0].length, sr); chs.forEach((x, c) => b.copyToChannel(x, c)); return b; };
  const bank = (name, keys, sr, fn, extra = {}) => { I[name] = { keys, bufs: keys.map(k => store(fn(k), sr)), ...extra }; };

  const kit = {}; for (const [k, v] of Object.entries(buildKit(rnd))) kit[k] = store(v, FS);
  await pause();
  // guitars: root, fifth, octave, two takes
  const chord = (k, sec, ring, dull, drive, target) => [0, 1].map(side => { const x = make(sec, HI); [0, 7, 12].forEach((iv, n) => string(x, HI, hz(k + iv) * 2 ** ((side ? 6 : -1) / 1200 + (rnd() - 0.5) * 0.002), { at: 0.002 + n * (side ? 0.0055 : 0.004), amp: [1, 0.9, 0.7][n], ring, dull, pick: side ? 0.11 : 0.16, rnd })); amp(x, HI, drive); const y = half(x); loud(y, target, 0, Math.min(y.length, 0.4 * LO)); return ends(y, LO, 0.001, 0.05); });
  bank('gtr', [38, 40, 42, 44, 46, 48], LO, k => chord(k, 1.52, 9, 0.26, 15, 0.16)); await pause();
  bank('mute', [38, 41, 44, 47], LO, k => chord(k, 0.3, 0.22, 0.5, 9, 0.17)); await pause();
  // bass guitar with pick, a little drive and a sine
  bank('bass', [28, 31, 34, 37, 40, 43, 46], LO, k => { const x = make(1.5, HI), f = hz(k); string(x, HI, f, { ring: 2.4, dull: 0.42, pick: 0.2, rnd }); filter(x, HI, 'lp', 3400); loud(x, 0.22, 0, HI * 0.3); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 2.2); shape(x, HI, 'pk 750 0.9 2, pk 200 0.7 3, lp 1700 0.6'); const y = half(x); loud(y, 0.15, 0, LO * 0.3); for (let i = 0; i < y.length; i++) { const t = i / LO; y[i] += 0.12 * Math.sin(6.28318 * f * t) * Math.min(1, t * 160) * Math.exp(-t / 1.1); } return [ends(y, LO, 0.001, 0.05)]; });
  await pause();
  // string section and brass section
  bank('str', [55, 59, 63, 67, 71, 75, 79, 83, 87], LO, k => {
    const chs = saws(1.35, hz(k), { n: 6, cents: 13, vib: 9, rnd }).map(x => { shape(x, HI, 'lp 5200 0.6, hp 190 0.6, pk 1100 1 -3, pk 3000 1.2 2'); return half(x); });
    for (const x of chs) loud(x, 0.12); const a = Math.round(0.4 * LO), b = Math.round(1.33 * LO), w = Math.round(0.3 * LO); // the end melts into the start of the loop
    for (const x of chs) for (let i = 0; i < w; i++) { const u = i / w, j = b - w + i; x[j] = x[j] * Math.cos(u * 1.5708) + x[j - (b - a)] * Math.sin(u * 1.5708); } for (const x of chs) x.copyWithin(b, a, a + x.length - b); return chs;
  }, { loop: [0.4, 1.33] }); await pause();
  bank('brs', [52, 56, 60, 64, 68, 72, 76, 80], LO, k => { const [x] = saws(0.9, hz(k), { n: 3, cents: 7, vib: 6, rnd, stereo: false, scoop: 70 }); let y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const t = i / HI, c = Math.min(0.62, 6.283 * (700 + 3900 * Math.min(1, t / 0.035) * Math.exp(-t / 0.35)) / HI); y1 += (x[i] - y1) * c; y2 += (y1 - y2) * c; x[i] = Math.tanh(y2 * 1.1); } filter(x, HI, 'hp', 170); const y = half(x); loud(y, 0.13, 0, LO * 0.3); return [ends(y, LO, 0.006, 0.06)]; });
  await pause();
  // the lead: three saws through a small amplifier with a vowel-like filter; a flute-like soft voice with breath. Their pitches are whole Hertz, so one second is an exact loop
  const whole = k => Math.round(hz(k)), turn = [0.15, 1.15];
  bank('ld', [60, 64, 68, 72, 76, 80, 84, 88, 92], LO, k => {
    const f = whole(k), d = Math.max(1, Math.round(f * 0.0035)), x = make(1.2, HI); [[f, 1], [f - d, 0.36], [f + d + 1, 0.3]].forEach(([q, a], n) => { let p = n * 0.37; for (let i = 0; i < x.length; i++) { p += q / HI; if (p >= 1) p -= 1; x[i] += a * saw(p, q / HI); } });
    let y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const c = Math.min(0.7, 6.283 * (900 + 3600 * (1 - Math.exp(-i / HI / 0.018))) / HI); y1 += (x[i] - y1) * c; y2 += (y1 - y2) * c; x[i] = Math.tanh(1.3 * y2 + 0.2) - 0.197; }
    shape(x, HI, 'hp 210, pk 950 0.9 3, pk 2700 1 1.5, lp 5600 0.6'); const y = half(x); loud(y, 0.16, 0.2 * LO); return [ends(y, LO, 0.004, 0.001)];
  }, { loop: turn, f: whole });
  bank('sft', [69, 73, 77, 81, 85, 89], LO, k => {
    const f = whole(k), air = make(1, LO, () => rnd() * 2 - 1), n = make(1.2, LO, (t, i) => air[i % LO]); filter(n, LO, 'bp', Math.min(f * 2, 5000), 1.6);
    const x = make(1.2, LO, (t, i) => { const w = 6.28318 * f * t, e = 1 - Math.exp(-t / 0.02); return Math.sin(w) + 0.32 * e * Math.sin(2 * w + 0.4) + 0.2 * e * Math.sin(3 * w) + 0.05 * Math.sin(4 * w) + n[i] * (0.09 + 0.5 * Math.exp(-t / 0.025)); }); loud(x, 0.16, 0.2 * LO); return [ends(x, LO, 0.006, 0.001)];
  }, { loop: turn, f: whole });
  await pause();
  // electric piano (FM), plucked string
  bank('ep', [50, 55, 60, 65, 70, 75], LO, k => { const f = hz(k), s = Math.sin, w = 6.28318; return [ends(make(1.5, LO, t => { const e = Math.exp(-t / 0.75); return 0.2 * e * (s(w * f * t + (1.5 * Math.exp(-t / 0.3) + 0.25) * s(w * f * t)) + 0.35 * Math.exp(-t / 0.08) * s(w * f * t + 0.8 * s(w * f * 14 * t)) + 0.3 * s(w * f * 1.003 * t)); }), LO, 0.002, 0.1)]; });
  bank('plk', [57, 62, 67, 72, 77, 82, 87], LO, k => { const x = make(1, HI); string(x, HI, hz(k), { ring: 1.4, dull: 0.3, pick: 0.2, rnd }); string(x, HI, hz(k) * 1.002, { ring: 1.1, dull: 0.4, pick: 0.31, amp: 0.8, rnd }); filter(x, HI, 'hp', 200); const y = half(x); loud(y, 0.14, 0, LO * 0.2); return [ends(y, LO, 0.001, 0.06)]; });
  await pause();

  /* ---------- the desk ---------- */
  const node = (type, props = {}, to) => { const n = ctx['create' + type](); for (const k in props) { if (n[k] instanceof AudioParam) n[k].value = props[k]; else n[k] = props[k]; } if (to) n.connect(to); return n; };
  const gain = (g, to) => node('Gain', { gain: g }, to), slow = p => { try { p.automationRate = 'k-rate'; } catch { /* old browser */ } }; // cheaper
  const eq = (type, frequency, Q, g, to) => { const n = node('BiquadFilter', { type, frequency, Q, gain: g }, to); for (const p of [n.frequency, n.Q, n.gain, n.detune]) slow(p); return n; };
  const curve = fn => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = fn(i / 1024 - 1); return c; };
  const end = gain(1, out), ceiling = node('WaveShaper', { curve: curve(x => { const a = Math.abs(x); return Math.sign(x) * (a < 0.5 ? a : 0.5 + 0.17 * Math.tanh((a - 0.5) / 0.17)); }) }, end);
  const trim = gain(0.6, ceiling), glue = node('DynamicsCompressor', { threshold: -20, knee: 10, ratio: 2, attack: 0.012, release: 0.16 }, trim);
  const warm = node('WaveShaper', { curve: curve(x => Math.tanh(1.25 * x) / 1.12) }, glue), sum = gain(1, warm);
  // reverbs: a bright hall, a small room for the drums
  const impulse = (sec, pre, dark) => { const sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.ceil(sec * sr), sr), r = random(77 + sec * 10); for (let c = 0; c < 2; c++) { const x = make(sec, sr); let lp = 0; const from = Math.floor((pre + c * 0.0013) * sr); for (let i = from; i < x.length; i++) { const t = (i - from) / sr, u = t / (sec - pre); lp += ((r() * 2 - 1) - lp) * (0.9 - dark * Math.min(1, u * 1.6)); x[i] = lp * Math.exp(-5.2 * u) * (1 - u); } for (let k = 0; k < 7; k++) x[from + Math.floor(r() * 0.045 * sr)] += (r() - 0.5) * 2.2; filter(x, sr, 'hp', 320, 0.7); b.copyToChannel(x, c); } return b; };
  const hall = node('Convolver', { buffer: impulse(1.35, 0.016, 0.62) }, gain(0.62, sum)), room = node('Convolver', { buffer: impulse(0.3, 0.003, 0.4) }, gain(0.55, sum));
  // echo on dotted eighths, left and right in turn; taps, as a loop differs from run to run
  const eDark = eq('lowpass', 3000, 0.6, 0), eIn = eq('highpass', 450, 0.7, 0, eDark), eOut = gain(0.5, sum), sides = [-0.75, 0.75].map(pan => node('StereoPanner', { pan }, eOut)), taps = []; eOut.connect(gain(0.25, hall));
  [1, 0.8, 0.34, 0.25, 0.1].forEach((g, k) => { const d = node('Delay', { delayTime: 0.27 }, gain(g, sides[k % 2])); (taps[k - 1] || eDark).connect(d); taps.push(d); });
  eIn.channelCount = 2; eIn.channelCountMode = 'explicit'; // a change of width cuts the echoes off
  // a slow chorus for keys and leads
  const spread = gain(1), drift = node('Oscillator', { frequency: 0.55 }), sway = gain(0.0014); drift.connect(sway); drift.start();
  [[0.013, -1], [0.0195, 1]].forEach(([time, pan]) => { const d = node('Delay', { delayTime: time }, node('StereoPanner', { pan }, sum)); spread.connect(d); if (pan > 0) sway.connect(d.delayTime); else sway.connect(gain(-1, d.delayTime)); });
  const pump = gain(1, sum), pumpBass = gain(1, sum); // both step back under every kick

  const desk = {}, decks = [{}, {}];
  // A mixer channel. All but the drums have two inputs (decks), so a new song can start while the old one is let go
  function channel(name, g, { to = sum, toHall = 0, echo = 0, toRoom = 0, wide = 0, pan = 0, fx = [] }) {
    const tail = pan ? node('StereoPanner', { pan }, to) : to, lev = gain(g, tail); if (toHall) lev.connect(gain(toHall, hall)); if (echo) lev.connect(gain(echo, eIn)); if (toRoom) lev.connect(gain(toRoom, room)); if (wide) lev.connect(gain(wide, spread));
    let head = lev; for (const f of fx.reverse()) { f.connect(head); head = f; } desk[name] = { lev, g };
    if (!/kick|snare|hat|perc|tom|crash|fx/.test(name)) decks.forEach((d, k) => { d[name] = gain(k ? 0 : 1, head); }); else decks[0][name] = decks[1][name] = head;
  }
  channel('kick', 0.23, { toRoom: 0.06 });
  channel('snare', 0.158, { toRoom: 0.4, toHall: 0.06 }); channel('hat', 0.074, { pan: 0.18, toRoom: 0.1 }); channel('perc', 0.09, { pan: -0.25, toRoom: 0.1 });
  channel('tomH', 0.17, { pan: -0.45, toRoom: 0.35 }); channel('tomM', 0.17, { toRoom: 0.35 }); channel('tomL', 0.19, { pan: 0.45, toRoom: 0.3 }); channel('crash', 0.12, { toHall: 0.1 });
  channel('bass', 0.34, { to: pumpBass, fx: [eq('peaking', 1100, 0.7, -6), eq('lowpass', 3200, 0.6, 0)] });
  const gLP = eq('lowpass', 4200, 0.6, 0); channel('gtr', 0.31, { to: pump, toRoom: 0.12, fx: [eq('highpass', 95, 0.7, 0), eq('peaking', 1500, 0.6, -6), gLP] });
  const sLP = eq('lowpass', 5000, 0.5, 0); channel('str', 0.11, { to: pump, toHall: 0.35, fx: [eq('highpass', 240, 0.6, 0), sLP] });
  channel('ctr', 0.24, { to: pump, toHall: 0.35, echo: 0.06, fx: [eq('highpass', 260, 0.6, 0)] }); channel('brs', 0.32, { to: pump, toHall: 0.3, pan: 0.22 });
  channel('ep', 0.17, { to: pump, toHall: 0.22, wide: 0.7 }); channel('plk', 0.13, { to: pump, toHall: 0.25, echo: 0.3, pan: 0.38, wide: 0.5, fx: [eq('highpass', 300, 0.6, 0)] });
  const lLP = eq('lowpass', 5000, 0.5, 0); channel('lead', 0.48, { toHall: 0.24, echo: 0.26, wide: 0.22, fx: [lLP] }); channel('low', 0.42, { pan: -0.5, toHall: 0.3, echo: 0.12 }); channel('high', 0.32, { pan: 0.5, toHall: 0.3, echo: 0.12 });
  channel('soft', 0.55, { toHall: 0.4, echo: 0.3, wide: 0.35 });
  channel('fx', 0.08, { toHall: 0.3 });

  const hiss = store([make(1.2, FS, () => rnd() * 2 - 1)], FS);

  /* ---------- playing ---------- */
  const set = (p, v, t) => p.setValueAtTime(v, t), ramp = (p, v, t) => p.linearRampToValueAtTime(v, t), slide = (p, v, t) => p.exponentialRampToValueAtTime(v, t), ease = (p, v, t, c) => p.setTargetAtTime(v, t, c);
  let deck = 0, ringing = [];
  const keep = (n, till) => { ringing.push([n, till]); };
  // One note from a buffer. d = seconds it is held, then it is let go over r seconds
  function shot(buf, ch, t, g, { rate = 1, d = 0, a = 0, r = 0.04, off = 0, loop } = {}) {
    const v = gain(0, decks[deck][ch]), s = node('BufferSource', { buffer: buf }, v), len = (buf.duration - off) / rate; s.playbackRate.value = rate;
    if (loop) { s.loop = true; s.loopStart = loop[0]; s.loopEnd = loop[1]; } const hold = loop ? d : d ? Math.min(d, len - r) : len;
    if (a) { set(v.gain, 0, t); ramp(v.gain, g, t + a); } else set(v.gain, g, t);
    if (d) { set(v.gain, g, t + Math.max(hold, a + 0.001)); ramp(v.gain, 0, t + Math.max(hold, a + 0.001) + r); }
    s.start(t, off); if (d) s.stop(t + Math.max(hold, a) + r + 0.01); keep(s, t + hold + r);
  }
  const nearest = (b, m) => b.keys.reduce((k, x, j) => Math.abs(x - m) < Math.abs(b.keys[k] - m) ? j : k, 0);
  function play(name, ch, t, m, g, o = {}) { const b = I[name], k = nearest(b, m); shot(b.bufs[k], ch, t, g, { loop: b.loop, ...o, rate: 2 ** ((m - b.keys[k]) / 12) }); }
  // The singing lead: a scoop or a slide into the note, vibrato that sets in late, a swell on long notes
  function sing(name, ch, t, m, d, g, { from, acc, spot }) {
    const b = I[name], k = nearest(b, m), rate = hz(m) / b.f(b.keys[k]), v = gain(0, decks[deck][ch]), s = node('BufferSource', { buffer: b.bufs[k], loop: true, loopStart: b.loop[0], loopEnd: b.loop[1] }, v), stop = t + d + 0.12, p = s.playbackRate;
    if (from) { set(p, rate * 2 ** (Math.max(-3, Math.min(3, from - m)) / 12), t); slide(p, rate, t + 0.075); } else { set(p, rate * (acc ? 0.965 : 0.985), t); slide(p, rate, t + 0.035); }
    if (d > 0.3) { const q = 6.28318 * (5.3 + 0.7 * chance(spot, 5)), n = Math.ceil(90 * d - 4); p.setValueCurveAtTime(Float32Array.from({ length: n }, (_, j) => rate * (1 + 0.0135 * Math.min(1, j / 90 / (Math.min(d, 0.5) - 0.14)) * Math.sin(q * (0.14 + j / 90)))), t + 0.14, (n - 1) / 90); } // a curve: an oscillator plugged into p can crash Safari
    set(v.gain, 0, t); ramp(v.gain, g, t + 0.01); ramp(v.gain, g * 0.82, t + Math.min(0.16, d * 0.8)); if (d > 0.5) ramp(v.gain, g * 0.98, t + d * 0.8); ease(v.gain, 0, t + d, 0.02);
    s.start(t); s.stop(stop); keep(s, stop);
  }
  function rise(t, d, g) { const v = gain(0, decks[deck].fx), b = eq('bandpass', 700, 0.9, 0, v), s = node('BufferSource', { buffer: hiss, loop: true }, b); set(b.frequency, 700, t); slide(b.frequency, 8500, t + d); set(v.gain, 0.01, t); slide(v.gain, g, t + d); ramp(v.gain, 0, t + d + 0.03); s.start(t); s.stop(t + d + 0.05); keep(s, t + d); }

  const WHERE = { k: 'kick', s: 'snare', g: 'snare', h: 'hat', o: 'hat', z: 'perc', t: 'perc', r: 'hat', p: 'snare', n: 'snare', H: 'tomH', M: 'tomM', L: 'tomL', c: 'crash' };
  function hit(kind, t, vel, spot) {
    const v = (vel / 9) ** 1.5 * (0.93 + 0.14 * chance(spot, 11)); let buf = kit[kind], rate = 1;
    if (kind === 's' && chance(spot, 3) > 0.5) buf = kit.s2; if (kind === 'h' && (vel < 6 || chance(spot, 4) > 0.6)) buf = kit.h2; if (kind !== 'k') rate = 0.985 + 0.03 * chance(spot, 6);
    shot(buf, WHERE[kind], t + (kind === 'k' ? 0 : 0.004 * chance(spot, 9)), v, { rate });
    if (kind === 'k') { for (const [p, low, back] of [[pump, 0.68, 0.07], [pumpBass, 0.6, 0.045]]) { ease(p.gain, 1 - (1 - low) * v, t, 0.006); ease(p.gain, 1, t + 0.045, back); } }
  }
  const MIX = { match: {}, tense: { bass: 0.82, brs: 1.15 }, menu: { bass: 1.3, soft: 0.8, plk: 0.8, ep: 0.95, str: 0.8, kick: 0.85, perc: 1.1, hat: 1.5, snare: 1.15 } }, OUT = { match: 0.98, tense: 0.77, menu: 1.08 };
  let now = null, heat = 0, stopped = false, padEnd = 0;

  function enter(name, t) { // a new song starts: the old one goes down in a blink
    const old = decks[deck]; deck = 1 - deck;
    for (const k in decks[deck]) if (decks[deck][k] !== old[k]) { ease(old[k].gain, 0, t, 0.018); decks[deck][k].gain.cancelScheduledValues(t); set(decks[deck][k].gain, 1, t); }
    for (const k in desk) ease(desk[k].lev.gain, desk[k].g * (MIX[name][k] ?? 1), t, 0.01);
    const three = 60 / SONG[name].bpm * 0.75; for (const d of taps) set(d.delayTime, three, t); padEnd = 0;
  }

  function step(name, bar, i, t, hot = 0.3) {
    const song = SONG[name], len = 60 / song.bpm / 4, score = SCORE[name], B = score[bar % score.length], P = B.part, menu = name === 'menu', tense = name === 'tense', spot = bar * 16 + i, again = Math.floor(bar / score.length) % 2 && P.name === 'A' && B.b < 4;
    if (stopped) { stopped = false; end.gain.cancelScheduledValues(t); ease(end.gain, 1, t, 0.004); }
    if (now === null || (i === 0 && (now.name !== name || bar !== now.bar + 1))) enter(name, t); now = { name, bar };
    if (ringing.length > 300) ringing = ringing.filter(x => x[1] > t - 1);
    if (i % 8 === 0) { // layers change on half bars only
      heat = menu ? 0.5 : tense ? 0.12 + 0.88 * hot : hot; ease(gLP.frequency, 2300 + 2700 * heat, t, 0.08); ease(sLP.frequency, 3000 + 3500 * heat, t, 0.08); ease(lLP.frequency, 3400 + 2600 * heat, t, 0.08);
    }
    const h = heat, at = t + (i % 2 ? (song.swing || 0) * len : 0), c = B.chords[i < 8 || !B.chords[1] ? 0 : 1], pad = B.pads[i < 8 || !B.pads[1] ? 0 : 1], low = P.name === 'B' && !menu && B.b < 4, quiet = low && h < 0.7, drive = low && !quiet, drums = drive ? DRUM.j : B.drums, gtr = drive ? GTR.k : B.gtr;

    if (i % 8 === 0) ease(sum.gain, OUT[name] * P.vol * (drive ? 1.12 : P.name === 'B' && !menu && B.b > 3 ? 1.08 + 0.1 * (B.b - 4) : 1) * (menu ? 1 : 0.8 + 0.2 * Math.min(1, h / 0.3) + 0.2 * Math.max(0, h - 0.3)), t, 0.05);

    /* drums */
    for (const k in drums) {
      let v = +drums[k][i]; if (!v) continue;
      if (!menu) { if (k === 'g' && h < 0.42) continue; if (h < 0.12) { if (k === 'k' && v < 8) continue; if (k === 's') v -= 2; if ('HML'.includes(k)) v -= 2; } if (k === 'o' && h < 0.12) { hit('h', at, 5, spot); continue; } }
      hit(k, at, v, spot);
    }
    if (i === 0 && B.b === 0 && (menu ? P.name === 'B' : !quiet)) hit('c', at, h < 0.12 ? 5 : menu ? 5 : 9, spot);
    if (!menu && !quiet && P.name !== 'B') {
      if (i === 0 && B.b === 4 && h >= 0.55) hit('c', at, 7, spot);
      if (h >= 0.55 && !B.drums.c) hit('t', at, i % 4 === 2 ? 7 : i % 2 ? 3 : 5, spot + 1); // tambourine
      if (h >= 0.8 && i % 4 === 0 && 'CT'.includes(P.name[0])) hit('r', at, 7, spot);
      if (h >= 0.8 && i % 4 === 2 && drums.k[i] === '.' && (i === 6 || i === 14)) hit('k', at, 6, spot);
    }
    if (!menu && P.name === 'B' && B.b === 6 && i === 0) rise(at, len * 24, 0.9);
    if (B.b === 7 && (tense ? i === 0 : P.name[0] === 'C' && i === 8)) rise(at, len * (16 - i), 0.7);

    /* bass */
    if (drive) { if (i % 2 === 0) play('bass', 'bass', at, c.bass + (i === 12 ? 12 : 0), i % 4 ? 0.8 : 0.95, { d: len * 1.8, r: 0.03 }); }
    else for (const b of B.bass) if (b.i === i) play('bass', 'bass', at, b.midi, (tense || i % 4 === 0 ? 1 : 0.84) * (quiet ? 0.75 : 1), { d: b.len * len * (b.len > 1 ? 0.92 : 1.5), r: 0.03 });

    /* guitars */
    if (gtr) {
      const s = gtr[i], m = c.power;
      if (s === 'S' && h >= 0.12 && !again) play('gtr', 'gtr', at, m, i % 8 === 0 ? 1 : 0.9, { d: holds(gtr, i) * len * 0.95, r: 0.05 });
      else if ('SMm'.includes(s)) play('mute', 'gtr', at, m, (s === 'm' ? 0.75 : 1) * (h < 0.12 ? 0.85 : 1));
    }

    /* chords: string section, electric piano */
    if (i % 8 === 0) {
      const full = B.chords.length > 1 ? 8 : 16, want = menu ? P.name === 'B' : quiet || h >= 0.2;
      if (want && t > padEnd - 0.02) { const L = i ? 8 : full; pad.forEach((m, k) => play('str', 'str', at, m, (k === 3 ? 0.9 : 0.75) * (quiet ? 0.8 : 1), { d: L * len * 0.97, a: 0.06, r: 0.12 })); padEnd = t + L * len; }
    }
    if (menu) { const hitAt = P.name === 'B' ? [0, 6, 12] : [0, 3, 10]; if (hitAt.includes(i)) pad.forEach((m, k) => play('ep', 'ep', at + k * 0.006, m, (i ? 0.75 : 1) * (0.9 - k * 0.05), { d: (i === 3 ? 2 : 3) * len * 1.6, r: 0.12 })); }
    const pick = '..1..3.2...2.31.'[i]; if (menu && P.name !== 'A' && pick !== '.') play('plk', 'plk', at, pad[pick] + 12, 0.33, { d: len * 2, r: 0.08 });
    if (quiet) { if (i % 2 === 0) play('ep', 'ep', at, pad['01232123'[i / 2]] + (i % 8 === 6 ? 12 : 0), i % 8 ? 0.7 : 0.95, { d: 4 * len, r: 0.15 }); }

    /* match point: string figure and brass hits */
    if (P.riff && h >= 0.1) {
      const k = RIFF[i], sc = c.scale, m = 71 - mod(71 - c.root) + mod(sc[(sc.indexOf(c.root) + k) % 7] - c.root); play('str', 'ctr', at, m, k ? 0.85 : 0.42, { d: len * 0.8, a: 0.004, r: 0.05, off: 0.08 });
    }
    if (P.riff && B.b % 4 === 0 && (i === 0 || i === 3 || i === 6)) for (const m of pad.slice(1)) play('brs', 'brs', at, m, i ? 0.75 : 1, { d: i === 6 ? len * 5 : len * 1.8, r: 0.06 });

    /* second voices */
    for (const x of B.ctr) if (x.i === i && h >= (P.second ?? 0.1)) {
      const d = x.len * len * 0.96;
      if (menu) play('plk', 'plk', at, x.midi, 0.9, { d, r: 0.1 });
      else { play('str', 'ctr', at, x.midi, 0.8, { d, a: d > 0.4 ? 0.04 : 0.006, r: 0.08, off: d > 0.4 ? 0 : 0.06 }); if (h >= 0.55 || x.len <= 2) play('brs', 'brs', at, x.midi - (x.midi > 74 ? 12 : 0), 0.7, { d: Math.min(d, 0.8), r: 0.06 }); if (h >= 0.75) play('str', 'ctr', at, x.midi + 12, 0.4, { d, a: 0.03, r: 0.08 }); }
    }

    /* the tune */
    for (const x of B.lead) if (x.i === i) {
      const d = x.len * len * (x.len > 3 ? 0.96 : 0.9), v = (x.acc ? 1 : x.i % 4 ? 0.8 : 0.88) * (1 + (x.midi - 78) * 0.012), soft = P.tone && !drive, o = { from: x.from, acc: x.acc, spot };
      if (again || h < 0.12 || (soft && (menu || B.b < 4))) { sing('sft', 'soft', at, x.midi, d, v * 0.5, o); if (again) play('plk', 'plk', at, x.midi, 0.8, { d, r: 0.1 }); }
      else { sing('ld', 'lead', at, x.midi, d, v * 0.45, o);
        if (h >= (P.key === 4 ? 0.25 : 0.55)) sing('ld', 'low', at + 0.004, x.low, d, v * 0.45, { ...o, from: 0, spot: spot + 1 }); if (h >= (P.key === 4 ? 0.6 : 0.8)) { const oct = x.midi > 81 ? -12 : 12; sing('ld', 'high', at + 0.002, x.midi + oct, d, v * 0.35, { ...o, from: x.from && x.from + oct, spot: spot + 2 }); } }
    }
    if (P.name[0] === 'C' && h >= 0.2) for (const x of B.lead) if (x.i === i) play('str', 'str', at, x.midi, 0.75, { d: x.len * len * 0.95, a: 0.02, r: 0.07, off: 0.05 }); // violins double the chorus
    /* glitter on top of a long rally */
    if (!menu && h >= 0.8 && !P.riff && P.name !== 'B') play('plk', 'plk', at, pad['02132132'[i % 8]] + 12, i % 4 ? 0.5 : 0.75, { d: len * 2, r: 0.08 });
  }
  function stop(t) { stopped = true; end.gain.cancelScheduledValues(t); ease(end.gain, 0, t, 0.09); for (const [n, till] of ringing) if (till > t + 0.6) try { n.stop(t + 0.6); } catch { /* already over */ } ringing = []; now = null; }
  return { step, stop };
}
