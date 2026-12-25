// Rooftop city funk for Nick Shot. Score first, then the instruments (computed once into buffers), then the band.
export const TITLE = 'Rooftop Avenue';

/* ---------- score ----------
   Lines are read left to right in 16th steps: 'c5.2' = a note of 2 steps, 'c5' = 1 step, '_4' = rest of 4 steps. The last note may run into the next bar.
   A bar is [section, chords, lead, piano answer, strings, brass, bass line of its own]; 'Cm9 F9@8' = F9 from step 8. */

const SONGS = {
  match: { bpm: 122, swing: 0.13, trim: 0.94, bars: [
    // A: the call. Lead asks, piano answers in the gap
    ['A', 'Fm9', '_2 c5.2 eb5.2 g5.6 f5.2 eb5.2'],
    ['A', 'Bb13', 'f5.3 d5.3 bb4.4 _6', '_10 f5 g5 bb5.2 g5.2'],
    ['A', 'Ebmaj9', '_2 bb4.2 d5.2 f5.6 eb5.2 d5.2'],
    ['A', 'Cm9', 'eb5.3 c5.3 g4.4 _6', '_10 g5 bb5 c6.2 bb5.2', '', '_10 b _ B _3', 'R.3 x _ 3 5 R.2 x 7 _ O.2 7 a'],
    ['A', 'Fm9', '_2 c5.2 eb5.2 g5.4 ab5.2 bb5.4'],
    ['A', 'G7b9', 'ab5.3 f5.3 d5.2 b4.4 _4', '_12 d5 f5 ab5 b5'],
    ['A', 'Cm9', '_2 c5.2 d5.2 eb5.4 g5.6', '', '', '_12 b _3'],
    ['A', 'Bbm9 Eb13@8', 'ab5.3 f5.3 db5.2 eb5.4 _4', '_12 bb4 db5 eb5 g5', '', '_8 B _2 b _4', 'R.3 x _ O R 5 R.2 x O R 3 5 a'],
    // B: the lift
    ['B', 'Abmaj9', 'c5.6 eb5.6 g5.4', '', 'c6.16'],
    ['B', 'Db9', 'ab5.6 g5.2 f5.8', '', 'cb6.16'],
    ['B', 'Gm7 C7b9@8', 'd5.3 f5.3 bb5.2 g5.4 e5.4', '', 'bb5.8 bb5.8'],
    ['B', 'Fm9 Bb13@8', 'f5.2 g5.2 ab5.2 c6.6 bb5.2 ab5.2', '', 'c6.8 bb5.2 c6.2 d6.2 f6.2', '_8 W.7 _'],
    // C: chorus
    ['C', 'Abmaj9', 'g5.3 eb5.3 c5.2 bb5.6 g5.2', '', 'eb6.16', 'B _15'],
    ['C', 'Bb13', 'ab5.3 f5.3 d5.2 c6.6 ab5.2', '', 'd6.8 f6.8', '_6 B _9'],
    ['C', 'Gm7', 'bb5.3 g5.3 d5.2 f5.4 _4', '_12 g5 bb5 d6 f6', 'f6.16', '_12 B _ B _'],
    ['C', 'C7b9', '_2 e5.2 g5.2 bb5.4 ab5.2 g5.4', '', 'e6.8 c6.2 db6.2 e6.2 g6.2', 'B _15'],
    ['C', 'Fm9', 'ab5.3 f5.3 c5.2 c6.6 bb5.2', '', 'ab6.6 g6.2 f6.8', '_6 B _9'],
    ['C', 'Bb13 Ebmaj9@14', 'd6.3 c6.3 bb5.2 ab5.4 f5.2 g5.12', '', 'd6.14 d6.2', '_14 B.2'],
    ['C', 'Ebmaj9', '_16', '_8 bb4 d5 f5.2 g5.2 bb5.2', 'd6.16', '_10 b b B.2 _2'],
    ['C', 'Bbm9 Eb13@8', '_16', 'db5.3 f5.3 ab5.2 g5.3 f5.3 db5.2', 'db6.16', 'B.2 _4 B.2 F.6 _2', 'R.2 O x 3 5 O.2 R.2 O 7 5 3 O a'],
    // A2: roles change, the piano calls and the lead answers
    ['a', 'Fm9', '_16', '_2 c5.2 eb5.2 g5.4 ab5 g5 f5.2 eb5.2'],
    ['a', 'Bb13', '_10 d5.2 f5.2 g5.2', 'f5.3 d5.3 bb4.4 _6'],
    ['a', 'Ebmaj9', 'bb5.6 g5.2 f5.4 g5.2 d5.2', '_16', 'g4.16'],
    ['a', 'Cm9', 'eb5.3 d5.3 g5.6 _4', '_12 d5 eb5 g5 bb5', 'g4.16', '_10 b _ B _3'],
    ['a', 'Fm9', '_2 c5 d5 eb5.2 g5.4 ab5.2 bb5.4', '', 'ab4.16'],
    ['a', 'Dm7b5 G7b9@8', 'ab5.3 f5.3 d5.2 f5.2 d5.2 b4.4', '', 'ab4.8 b4.8'],
    ['a', 'Cm9 F9@8', 'c5.3 d5.3 eb5.2 g5.4 a5.4', '', 'bb4.8 a4.8', '_8 B _7'],
    ['a', 'Bbm9 Eb13@8', 'ab5.3 f5.3 db5.2 eb5.6 _2', '_12 db5 eb5 g5 bb5', 'ab4.8 g4.8', '_8 B _2 B _4', 'R.3 x _ O R.2 R O x 7 5 3 O a'],
    // D: breakdown, bass in front, then the rise
    ['D', 'Fm9', '_2 c5.2 eb5.2 g5.10', '', ''],
    ['D', 'Gm7', '_2 d5.2 f5.2 bb5.10', '', ''],
    ['D', 'Abmaj9', '_2 eb5.2 g5.2 c6.10', '', 'c5.8 eb5.8'],
    ['D', 'Bb9sus4', '_2 f5.2 ab5.2 c6.6 _4', '', 'f5.4 ab5.4 c6.4 _4', '_4 W.8 _4'],
    // C2: chorus with a second voice, higher
    ['c', 'Abmaj9', 'g5.3 eb5.3 c5 d5 bb5.6 g5.2', '', 'eb6.8 c6.8', 'B _15'],
    ['c', 'Bb13', 'ab5.3 f5.3 d5 eb5 c6.6 ab5.2', '', 'd6.8 f6.8', '_6 B _9'],
    ['c', 'Gm7', 'bb5.3 g5.3 bb5.2 d6.8', '', 'f6.16', 'B _5 B _9'],
    ['c', 'C7b9', 'db6.3 bb5.3 g5.2 e5.4 g5.4', '', 'e6.16', '_8 B _ b _5'],
    ['c', 'Fm9', 'ab5.3 f5.3 c5 eb5 c6.6 bb5.2', '', 'eb6.8 c6.8', 'B _15'],
    ['c', 'Bb13 Ebmaj9@14', 'd6.3 c6.3 bb5.2 ab5.2 f5.2 ab5.2 bb5.12', '', 'd6.14 g6.2', '_6 B _7 B.2'],
    ['c', 'Ebmaj9', '_16', '_10 g5 f5 d5.2 bb4.2', 'g6.8 f6.8', '_10 B _ B _3'],
    ['c', 'C7b9', '_16', 'bb5.3 g5.3 e5.2 g5.2 e5 db5 bb4.4', 'db6.8 bb5.4 _4', 'F.8 _8', 'R.2 O R x 7 O.2 5.2 O 3 5 7 O a'],
  ] },
  tense: { bpm: 122, swing: 0.08, trim: 0.835, bars: [
    // A: the match hook on the same pitches, now over C minor and starting on the beat
    ['A', 'Cm9', 'c5.2 eb5.2 g5.4 _2 f5.2 eb5.2 d5.2', '', '', 'B _15'],
    ['A', 'Bb13', 'f5.3 d5.3 bb4.2 _4 d5.2 f5.2', '', '', '_8 B _ B _5'],
    ['A', 'Abmaj9', 'g5.3 eb5.3 c5.2 _4 eb5.2 g5.2', '', '', '_8 B _ B _5'],
    ['A', 'G7b9', 'ab5.3 f5.3 d5.2 b4.4 _4', '_12 b4 d5 f5 ab5', '', '_10 B _ B.2 _2'],
    ['A', 'Cm9', 'c5.2 eb5.2 g5.4 _2 bb5.2 g5.2 eb5.2', '', 'bb4.16', 'B _15'],
    ['A', 'Bb13', 'bb5.3 ab5.3 f5.2 _4 d5.2 f5.2', '', 'ab4.16', '_8 B _ B _5'],
    ['A', 'Abmaj9 Fm9@8', 'g5.3 bb5.3 c6.2 ab5.4 c6.4', '', 'c5.8 ab4.8', '_8 B _7'],
    ['A', 'G7b9', 'd6.3 b5.3 ab5.2 g5.2 _6', '_10 g5 ab5 b5.2 d6.2', 'f5.8 b5.8', 'B _5 W.8 _2', 'R R O R 3 3 O 3 5 5 O 5 7 7 O a'],
    // B: the bass climbs, long notes over it
    ['B', 'Fm9', 'ab5.6 g5.2 f5.4 _4', '_12 c5 eb5 f5 g5', 'c6.16', 'B _15'],
    ['B', 'G7b9', 'b4.4 d5.4 f5.4 ab5.4', '', 'b5.16', '_6 B _9'],
    ['B', 'Abmaj9', 'g5.6 eb5.2 c5.4 eb5.2 g5.2', '', 'c6.16', 'B _15'],
    ['B', 'Bb13', 'ab5.6 f5.2 d5.4 f5.2 ab5.2', '', 'd6.16', '_6 B _9'],
    ['B', 'Fm9', 'c6.6 ab5.2 f5.4 _4', '_12 f5 g5 ab5 c6', 'c6.16', 'B _11 B _3'],
    ['B', 'Gm7', 'd6.6 bb5.2 g5.4 _4', '_12 g5 bb5 d6 f6', 'd6.16', 'B _11 B _3'],
    ['B', 'Abmaj9', 'eb6.8 c6.4 g5.4', '', 'eb6.16', 'B _5 B _9'],
    ['B', 'Dm7b5 G7b9@8', 'd6.3 c6.3 ab5.2 b5.6 _2', '', 'd6.8 b5.8', '_8 W.7 _', 'R R O R 3 3 O 3 R R O R 7 5 3 a'],
    // C: peak, the chorus hook of the match in the minor
    ['C', 'Cm9', 'g5.3 eb5.3 c5.2 bb5.6 g5.2', '', 'eb6.8 g6.8', 'B _7 B _7'],
    ['C', 'F9', 'a5.3 f5.3 eb5.2 c6.6 a5.2', '', 'eb6.8 f6.8', '_8 B _ B _5'],
    ['C', 'Abmaj9', 'bb5.3 g5.3 eb5.2 c6.6 bb5.2', '', 'g6.8 eb6.8', 'B _7 B _7'],
    ['C', 'G7b9', 'b5.3 ab5.3 f5.2 d6.4 _4', '_12 d5 f5 ab5 b5', 'f6.8 d6.8', '_10 B _ B.2 _2'],
    ['C', 'Cm9', 'eb5.3 g5.3 bb5.2 eb6.6 d6.2', '', 'c6.8 g6.8', 'B _7 B _7'],
    ['C', 'Ebmaj9', 'd6.3 bb5.3 g5.2 f5.4 g5.2 bb5.2', '', 'f6.8 d6.8', '_8 B _ B _5'],
    ['C', 'Dbmaj9', 'c6.3 ab5.3 f5.2 eb6.6 c6.2', '', 'f6.8 ab6.8', 'B _5 B _9'],
    ['C', 'G7b9', 'd6.3 b5.3 ab5.2 g5.4 _4', '', 'f6.8 b5.4 _4', 'B.2 _4 F.6 _4', 'R R O R 3 3 O 3 R.2 O R.2 _3'],
  ] },
  menu: { bpm: 116, swing: 0.17, trim: 0.755, bars: [
    ['A', 'Dbmaj9', 'f5.3 eb5.3 c5.6 _4', '_12 ab4 c5 eb5 f5'],
    ['A', 'Cm7b5 F7b9@8', 'eb5.3 c5.3 bb4.2 a4.6 _2'],
    ['A', 'Bbm9', '_2 bb4.2 db5.2 f5.6 eb5.2 db5.2'],
    ['A', 'Abm9 Db13@8', 'eb5.3 b4.3 ab4.2 bb4.4 _4', '_12 f5 ab5 bb5.2'],
    ['A', 'Gbmaj9', '_2 db5.2 f5.2 ab5.6 gb5.2 f5.2'],
    ['A', 'Gbm6', 'eb5.3 db5.3 a4.4 db5.2 eb5.2 gb5.2'],
    ['A', 'Fm7 Bb7b9@8', 'ab5.3 f5.3 c5.2 d5.2 f5.2 ab5.4'],
    ['A', 'Ebm9 Ab13@8', 'gb5.3 f5.3 db5.2 c5.4 _4', '_12 eb5 gb5 bb5 c6', '', '', 'R.3 x _2 O 5 R.2 x O 5 3 5 a'],
    ['B', 'Gbmaj9', 'bb5.6 ab5.2 f5.4 db5.2 f5.2', '', 'db6.16', '_10 b _5'],
    ['B', 'Ab13', 'ab5.3 gb5.3 eb5.6 _4', '_12 c5 eb5 gb5 bb5', 'c6.16'],
    ['B', 'Fm7', '_2 c5.2 eb5.2 ab5.6 f5.2 eb5.2', '', 'c6.16', '_10 b _ b _3'],
    ['B', 'Bbm9', 'f5.3 db5.3 c5.6 _4', '_12 db5 f5 ab5 c6', 'db6.6 c6.10'],
    ['B', 'Ebm9', '_2 bb4.2 db5.2 gb5.4 f5.2 eb5.2 db5.2', '', 'bb5.16', '_10 b _5'],
    ['B', 'Ab9sus4 Ab13@8', 'eb5.3 f5.3 gb5.2 bb5.4 ab5.4', '', 'bb5.8 c6.8', '_8 W.6 _2'],
    ['B', 'Dbmaj9', 'f5.10 _6', '_10 eb5 f5 ab5.2 c6.2', 'c6.16', 'B _9 b _ B _3'],
    ['B', 'Ebm9 Ab13@8', '_16', 'db6.3 bb5.3 gb5.2 f5.3 eb5.3 c5.2', 'bb5.8 bb5.4 _4', '_8 b _2 b _4'],
    ['a', 'Dbmaj9', '_12 eb5.2 f5.2', 'f5.3 eb5.3 c5.4 _6'],
    ['a', 'Cm7b5 F7b9@8', 'gb5.6 eb5.2 c5.4 _4', '_12 a4 c5 eb5 gb5'],
    ['a', 'Bbm9', '_12 ab5.2 f5.2', '_2 bb4.2 db5.2 f5.4 gb5 f5 _4', 'db5.16'],
    ['a', 'Abm9 Db13@8', 'eb5.3 b4.3 eb5.2 f5.4 _4', '_12 ab4 b4 db5 f5', 'b4.8 b4.8'],
    ['a', 'Gbmaj9', '_2 db5.2 f5.2 ab5.4 bb5.2 ab5.2 f5.2', '', 'bb4.16', '_14 b _'],
    ['a', 'Gbm6', 'gb5.3 eb5.3 db5.4 eb5.2 gb5.2 a5.2', '', 'a4.16'],
    ['a', 'Fm7 Bb7b9@8', 'ab5.3 f5.3 c5.2 d5.4 f5.4', '', 'ab4.8 ab4.8', '_8 b _2 b _4'],
    ['a', 'Ebm9 Ab13@8', 'gb5.3 f5.3 bb4.2 c5.4 _4', '_12 bb5 gb5 eb5 c5', 'gb4.8 gb4.8', '_10 B _ B _3', 'R.3 x _ O R 5 R.2 O x 3 5 O a'],
  ] },
};

// What the rhythm section plays per section. Digits are velocities, 9 the loudest. Bass: R root, O octave pop, 5 7 3 chord tones, a step into the next root, x ghost, / slides in.
// comp: C and c = loud and soft piano chords. gtr: x chop, s scratch. Lists are walked through bar by bar.
const PARTS = {
  match: {
    A: { dyn: 0.8, four: 1, ride: 0.72, pad: 0.4, duck: 0.2, tone: 6500, kick: ['9......6..8.....', '9..5...6..8....4'], snare: ['....9..2.2..9...', '....9..2....9..3'], hat: ['7253725372537253', '725372537253725.'], open: ['................', '..............6.'],
      bass: ['R.3 x _2 O R.2 x R.2 _ x O a', 'R.2 _ x _ x O R _2 5.2 7.2 O a'], comp: ['C.3 _3 c.2 _2 C.2 _4', 'c _2 C.2 _2 c _2 C.3 _3'], gtr: ['..xs..x.s.xs..x.', '..xs.sx...xsx.s.'] },
    B: { dyn: 0.84, ride: 0.82, duck: 0.25, pad: 1, tone: 5000, kick: ['9.......9.......', '9.......9.....5.', '9...7...9...7...', '9...8...8.8.8888'], snare: ['............8...', '....5.......8...', '....8.......9...', '....8...6.7.7889'], hat: ['7.4.7.4.7.4.7.4.', '7253725372537253'],
      bass: ['R.6 R.2 _2 O.2 R.2 5 a', 'R.6 R.2 _2 5.2 O.2 7 a', 'R.3 R.3 O.2 R.3 R.3 O a', 'R.2 R.2 O R.2 x R.2 R.2 O R O a'], comp: ['C.6 c.6 c.4', 'C.6 c.8 _2', 'C.3 C.3 c.2 C.3 C.3 c.2', 'C.2 c.2 C.2 c.2 C.2 c.2 C.2 C'], gtr: ['................', 'x..x..x.x..x..x.'] },
    C: { dyn: 1, duck: 0.36, pad: 1, tone: 15000, kick: ['9...9...9...9...', '9...9...9...9..5'], snare: ['....9..2....9...', '....9.......9.2.'], hat: ['6.336.336.336.33'], open: ['..7...7...7...7.'],
      bass: ['R.2 O x R.2 O R 5.2 O x 7.2 O a', 'R.2 O x x R O.2 R.2 O x 5 7 O a'], comp: ['C.3 C.3 c.2 _2 C.2 _2 c.2', 'C.2 _ C.2 _ c.2 _2 C.3 _ c.2'], gtr: ['..x.s.x.s.x.s.xs', 's.x.s.xx..x.s.x.'] },
    D: { dyn: 0.66, ride: 0.66, duck: 0.12, tone: 2600, kick: ['9...............', '9.......7.......', '9...7...8...8...', '9...7.7.8888....'], snare: ['............4...', '............4...', '....4.......5...', '....5.5.6677....'], hat: ['5...4...5...4...', '5.3.4.3.5.3.4.3.', '5.3.5.3.5.3.5.3.', '5.5.5.5.5555....'],
      bass: ['R.2 x O _ x O R x O.2 _ 7 O 5 a', 'R.2 x O _ x O R x 7.2 _ O O 5 a', 'R.2 x O R x O x R O x R O x O a', 'R R O R R O R O R R O O _4'], comp: ['C.8 _8', 'c.8 _8', 'C.4 c.4 C.4 c.4', 'C.2 c.2 C.2 c.2 C.2 C.2 _4'] },
  },
  tense: {
    A: { dyn: 0.9, ride: 0.78, duck: 0.34, pad: 0.7, tone: 6000, kick: ['9...9...9...9...', '9...9..69...9...'], snare: ['....9.......9..2', '....9..2....9.2.'], hat: ['7355735573557355'], open: ['................', '..............6.'],
      bass: ['R R O R x R O R R R O R x 7 O a', 'R R O R x R O R R x O R 5 7 O a'], comp: ['C _5 C _3 C.2 _4', 'C _2 C _6 C.2 _4'], gtr: ['x.sxs.x.x.sxs.x.', 'x.sxs.xsx.sxsxxs'] },
    B: { dyn: 0.94, ride: 0.88, duck: 0.38, pad: 1, tone: 9000, kick: ['9...9...9...9...', '9...9...9..69...'], snare: ['....9.......9...', '....9.......9.33'], hat: ['7355735573557355'], open: ['..6...6...6...6.'],
      bass: ['R.2 O R R.2 O R R.2 O R 5 7 O a', 'R.2 O R R.2 O x R.2 O R 7 5 O a'], comp: ['C.3 C.3 C.4 _2 c.4', 'C.6 C.4 _2 C.4'], gtr: ['s.xsx.s.s.xsx.x.', '..xsx.s.x.xsx.xx'] },
    C: { dyn: 1, duck: 0.42, pad: 1, tone: 15000, kick: ['9...9...9...9...', '9...9...9...9.6.'], snare: ['....9..3....9..3', '....9.......9.44'], hat: ['7455745574557455'], open: ['..7...7...7...7.'],
      bass: ['R R O R x R O R R R O x R 7 O a', 'R R O R R x O R 5 5 O R 7 7 O a'], comp: ['C.3 C.3 C.2 c.2 C.3 C.3', 'C.2 _ C.3 c.2 C.2 _ C.3 C.2'], gtr: ['x.xsx.xsx.xsx.xs', 'xsx.xsx.xsx.xxxs'] },
  },
  menu: {
    A: { dyn: 0.88, ride: 0.84, duck: 0.16, tone: 6000, kick: ['9......5..8.....', '9.........8..5..'], snare: ['....7.......7...', '....7..2....7..2'], hat: ['6243624362436243'], open: ['................', '..............5.'], rim: 1,
      bass: ['R.4 _2 x R.2 _ 5.2 _ O 7 a', 'R.3 x _2 O R.2 _ R.2 x O 5 a'], comp: ['C.5 _ c.2 _2 C.4 _2', 'C.3 _3 c.2 C.3 _3 c.2'], gtr: ['..x...s...x...s.', '..x..s....x..xs.'] },
    B: { dyn: 1, duck: 0.24, pad: 1, tone: 12000, kick: ['9...7...9...7...', '9...7...9...7..4'], snare: ['....8.......8...', '....8..2....8..2'], hat: ['6.436.436.436.43'], open: ['..5...5...5...5.'],
      bass: ['R.2 O _ R.2 x O R.2 O x 5 7 O a', 'R.2 _ O x R O.2 R.2 _ O 7.2 5 a'], comp: ['C.3 C.3 c.2 _2 C.4 _2', 'C.3 _ C.3 _3 C.3 _ c.2'], gtr: ['..xs..x.s.x...xs', '..x.s.xs..x.s.x.'] },
  },
};
PARTS.match.a = { ...PARTS.match.A, dyn: 0.86, ride: 0.8, pad: 0.6, tone: 8000, kick: ['9......6..8.....', '9.....5...8..5..'], bass: ['R.2 O x _ x O R.2 x /R.2 O x 7 a', 'R.3 x _ 5 O R _ x R.2 3.2 O a'], comp: ['c _2 C.2 _2 c _2 C.3 _3', 'C.3 _ C.2 _4 C.3 _ c.2'] };
PARTS.match.c = { ...PARTS.match.C, bass: ['R.2 O x R O R O 5.2 O R 7.2 O a', 'R.2 O R x R O.2 R x O R 5 7 O a'], gtr: ['x.xsx.x.x.xsx.xs', 's.xsx.xxs.xsx.x.'] };
PARTS.menu.a = { ...PARTS.menu.A, dyn: 0.94, pad: 0.7, rim: 0, tone: 9000, bass: ['R.3 _ x O _ R.2 x 5.2 O _ 7 a', 'R.2 x _ O R.2 _ R.2 x O 5.3 a'], gtr: ['..xs..x...xs..s.', 's.x..sx...x.sxs.'] };

// s soft snare, S loud snare, h m l toms, k kick. Hats and backbeat make room from the first stroke on.
const FILLS = ['..............ss', '.............ssS', '............S.hl', '..........s.Sshl', '........S.sshhml', '........SsshhmlS'];

/* ---------- reading the score ---------- */

const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pitch = s => PC[s[0]] + (s.length > 2 ? (s[1] === 'b' ? -1 : 1) : 0) + 12 * (+s.at(-1) + 1);
const read = s => { const out = []; let i = 0; for (const w of (s || '').split(' ')) { if (!w) continue; if (w[0] === '_') { i += +w.slice(1) || 1; continue; } const [n, l] = w.split('.'), len = +l || 1; out.push({ i, n, len }); i += len; } return out; };
const tune = s => read(s).map(({ i, n, len }) => ({ i, midi: pitch(n), len }));
// Chord types: the four notes the piano plays (no root), then third, fifth, seventh for the bass
const TYPE = { maj9: [[4, 7, 11, 14], 4, 7, 11], m9: [[3, 7, 10, 14], 3, 7, 10], m7: [[3, 7, 10, 12], 3, 7, 10], 13: [[4, 10, 14, 21], 4, 7, 10], 9: [[4, 7, 10, 14], 4, 7, 10], '7b9': [[4, 7, 10, 13], 4, 7, 10], m7b5: [[3, 6, 10, 12], 3, 6, 10], m6: [[3, 7, 9, 12], 3, 7, 9], '9sus4': [[5, 7, 10, 14], 5, 7, 10] };
const chord = name => { const [, r, q] = /^([A-G]b?)(.*)$/.exec(name), pc = (PC[r[0].toLowerCase()] + (r[1] ? 11 : 0)) % 12, [v, third, fifth, seventh] = TYPE[q]; return { name, pcs: v.map(x => (x + pc) % 12), root: pc < 7 ? pc + 36 : pc + 24, third, fifth, seventh }; };
// Of all ways to place the notes between lo and hi, the one that moves least from the chord before and keeps clear of the melody notes in 'avoid'
function voice(pcs, lo, hi, was, avoid = []) {
  let best = null, cost = 1e9;
  const go = (k, set) => {
    if (k < pcs.length) { for (let m = lo + ((pcs[k] - lo) % 12 + 12) % 12; m <= hi; m += 12) go(k + 1, [...set, m]); return; }
    const s = set.sort((a, b) => a - b); let c = Math.abs(s.reduce((a, b) => a + b) / s.length - (lo + hi) / 2) * 1.2;
    for (let j = 1; j < s.length; j++) { const d = s[j] - s[j - 1]; if (d < 2) c += j === s.length - 1 ? 9 : 3; if (d > 7) c += 3; }
    if (was) for (let j = 0; j < s.length; j++) c += Math.abs(s[j] - was[j]);
    for (const m of s) for (const n of avoid) { const d = Math.abs(n - m); if (d === 1) c += 14; else if (d === 13) c += 6; }
    if (c < cost) { cost = c; best = s; }
  };
  go(0, []); return best;
}
const NOTHING = '................';
function compile(name) {
  const song = SONGS[name], bars = song.bars.map(b => ({ sec: b[0], chords: b[1].split(' ').map(w => { const [n, at] = w.split('@'); return { at: +at || 0, ...chord(n) }; }), lead: tune(b[2]), piano: tune(b[3]), strings: tune(b[4]), brass: read(b[5]), line: b[6] }));
  let ep = null, gt = null, br = null, pd = null, k = 0;
  bars.forEach((b, n) => {
    k = n && bars[n - 1].sec === b.sec ? k + 1 : 0; b.k = k; const p = b.p = PARTS[name][b.sec], pick = list => list[k % list.length];
    b.last = bars[(n + 1) % bars.length].sec !== b.sec; b.next = bars[(n + 1) % bars.length].chords[0];
    b.at = i => b.chords.filter(c => c.at <= i).pop(); b.until = i => b.chords.find(c => c.at > i)?.at ?? 16;
    for (const c of b.chords) { const until = b.until(c.at), near = [...b.lead, ...b.piano, ...b.strings].filter(n => n.len > 1 && n.i < until && n.i + n.len > c.at).map(n => n.midi); if (near.some(m => (m - c.pcs[3]) % 12 === 1)) c.pcs[3] = c.root % 12; ep = c.ep = voice(c.pcs, 53, 74, ep, near); const three = c.pcs.slice(0, 3); gt = c.gt = voice(three, 62, 79, gt, near); br = c.br = voice(three, 58, 76, br, near); pd = c.pd = voice(three, 57, 74, pd, near); }
    for (const v of ['kick', 'snare', 'hat', 'open', 'gtr']) b[v] = pick(p[v] || [NOTHING]);
    b.comp = read(pick(p.comp)); const line = read(b.line || pick(p.bass));
    b.bass = line.map(({ i, n: w, len }) => {
      const c = b.at(i), slide = w[0] === '/', t = w.at(-1), after = b.chords.find(x => x.at > i) || b.next, up = after.root > c.root, m = c.root;
      const midi = t === 'R' || t === 'x' ? m : t === 'O' ? m + 12 : t === '5' ? m + c.fifth : t === '7' ? m + c.seventh : t === '3' ? m + c.third : after.root === m ? m + c.fifth : after.root + (up ? -1 : 1);
      return { i, midi, len: Math.min(len, b.until(i) - i), ghost: t === 'x', pop: t === 'O' || (midi >= 46 && t !== 'a'), slide };
    });
    b.fill = b.last ? FILLS[4 + n % 2] : k % 4 === 3 ? FILLS[2 + (n >> 2) % 2] : k % 2 ? FILLS[(n >> 2) % 2] : NOTHING; b.from = b.last ? 0 : k % 4 === 3 ? 0.12 : 0.6; // small fills only in a long rally
  });
  // The second voice: the nearest chord note a third to a sixth under the lead
  for (const b of bars) for (const n of b.lead) { const c = n.i + n.len > 16 && n.i > 13 ? b.at(15) : b.at(n.i), pcs = [...c.pcs, c.root % 12]; let d = 3; while (d < 9 && !pcs.includes((n.midi - d) % 12)) d++; n.under = n.midi - d; }
  return { ...song, len: 60 / song.bpm / 4, bars };
}
const SCORE = { menu: compile('menu'), match: compile('match'), tense: compile('tense') };
export const INFO = Object.fromEntries(Object.entries(SCORE).map(([n, s]) => [n, { bpm: s.bpm, bars: s.bars.length }]));

export function notes(name, bar) {
  const s = SCORE[name], b = s.bars[bar % s.bars.length], out = b.chords.map(c => ({ part: 'harmony', i: c.at, name: c.name }));
  for (const n of b.lead) out.push({ part: 'lead', i: n.i, midi: n.midi, len: n.len });
  for (const n of b.bass) if (!n.ghost) out.push({ part: 'bass', i: n.i, midi: n.midi, len: n.len });
  for (const h of b.comp) for (const midi of b.at(h.i).ep) out.push({ part: 'chord', i: h.i, midi, len: h.len });
  for (const n of b.brass) for (const midi of b.at(n.i).br) out.push({ part: 'chord', i: n.i, midi, len: n.len });
  if (b.p.pad) for (const c of b.chords) for (const midi of c.pd) out.push({ part: 'chord', i: c.at, midi, len: b.until(c.at) - c.at });
  for (const n of [...b.piano, ...b.strings]) out.push({ part: 'counter', i: n.i, midi: n.midi, len: n.len });
  return out;
}

/* ---------- instruments, computed into buffers ---------- */

const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const chance = (a, b, c) => dice(a * 7919 + b * 104729 + c * 1299709)(); // the same number for the same place in the song

function filter(d, sr, type, f, q = 0.707, db = 0) {
  const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), a = Math.sin(w) / 2 / q, A = 10 ** (db / 40); let b0, b1, b2, a0 = 1 + a, a2 = 1 - a;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = a; b1 = 0; b2 = -a; } else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a2 = 1 - a / A; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const a1 = -2 * c;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
  return d;
}
// One decaying partial
function ring(d, sr, f, amp, tau) {
  if (f > sr * 0.42) return; const w = TAU * f / sr, r = Math.exp(-1 / (tau * sr)), k = 2 * r * Math.cos(w), rr = r * r, end = Math.min(d.length, tau * sr * 9); let y2 = 0, y1 = amp * r * Math.sin(w);
  for (let i = 1; i < end; i++) { d[i] += y1; const y = k * y1 - rr * y2; y2 = y1; y1 = y; }
}
function finish(chans, sr, peak = 1, out = 0.012) { // same level for every sample, and a short fade so that nothing ends in a click
  let top = 0; for (const d of chans) for (const x of d) top = Math.max(top, Math.abs(x));
  const n = Math.floor(out * sr); for (const d of chans) { for (let i = 0; i < d.length; i++) d[i] *= peak / top; for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
  return chans;
}
const noiseHit = (sr, len, seed, env, ...filters) => { const r = dice(seed), d = new Float32Array(len * sr | 0); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * env(i / sr); for (const f of filters) filter(d, sr, ...f); return d; };
const add = (d, e, g = 1) => { for (let i = 0; i < Math.min(d.length, e.length); i++) d[i] += e[i] * g; return d; };
const saw = (ph, inc) => { let v = 2 * ph - 1; if (ph < inc) { const x = ph / inc; v -= x + x - x * x - 1; } else if (ph > 1 - inc) { const x = (ph - 1) / inc; v -= x * x + x + x + 1; } return v; };
const E = (t, tau) => Math.exp(-t / tau);

// Each entry returns [channels, ...]; pitched ones are made every few semitones and stretched in between
const MAKE = {
  kick(sr) {
    const d = new Float32Array(0.36 * sr | 0); let ph = 0;
    for (let i = 0; i < d.length; i++) { const t = i / sr; ph += (60 + 100 * E(t, 0.026) + 260 * E(t, 0.005)) / sr; d[i] = Math.tanh(1.9 * Math.sin(TAU * ph) * (0.55 * E(t, 0.068) + 0.55 * E(t, 0.03))) * Math.min(1, t / 0.0006); }
    return [add(d, noiseHit(sr, 0.02, 11, t => E(t, 0.0022), ['bp', 3600, 0.6]), 0.7)];
  },
  snare(sr) {
    const body = new Float32Array(0.3 * sr | 0); let ph = 0;
    for (let i = 0; i < body.length; i++) { const t = i / sr; ph += (186 + 70 * E(t, 0.012)) / sr; body[i] = Math.sin(TAU * ph) * E(t, 0.045) * 0.5 + Math.sin(TAU * ph * 1.83) * E(t, 0.028) * 0.25; }
    const wire = s => noiseHit(sr, 0.3, s, t => Math.min(1, t / 0.0005) * (0.8 * E(t, 0.045) + 0.22 * E(t, 0.12)), ['hp', 1500, 0.6], ['lp', 9500], ['pk', 3200, 0.8, -4]);
    const m = wire(21); return [22, 23].map(s => add(add(body.slice(), m, 0.75), wire(s), 0.5));
  },
  clap: sr => [31, 32].map(s => noiseHit(sr, 0.32, s, t => { let e = 0; for (const [at, g] of [[0, 0.7], [0.0105 + s % 2 * 0.001, 0.8], [0.0215, 1]]) if (t >= at) e = g * E(t - at, 0.0045); return e + (t > 0.0215 ? 0.45 * E(t - 0.0215, 0.055) : 0); }, ['hp', 850], ['bp', 1650, 0.55], ['lp', 9000])),
  rim(sr) { const d = noiseHit(sr, 0.09, 41, t => 0.4 * E(t, 0.002), ['hp', 1200]); ring(d, sr, 465, 0.5, 0.012); ring(d, sr, 1130, 0.5, 0.014); ring(d, sr, 1720, 0.4, 0.01); return [d]; },
  hat: (sr, v) => metal(sr, 0.09, 50 + v * 3, 0.019 + v * 0.004, 7600, 0.8), open: sr => metal(sr, 0.42, 60, 0.13, 7000, 0.7), tamb: sr => metal(sr, 0.2, 70, 0.05, 6000, 1.6),
  shaker: sr => [81, 82].map(s => noiseHit(sr, 0.11, s, t => (t < 0.018 ? (t / 0.018) ** 1.6 : E(t - 0.018, 0.022)), ['hp', 5200], ['lp', 11000])),
  crash: sr => metal(sr, 1.7, 90, 0.42, 3600, 0.5),
  tom(sr) { const d = noiseHit(sr, 0.4, 101, t => 0.3 * E(t, 0.006), ['lp', 3500]); let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += (128 + 70 * E(t, 0.03)) / sr; d[i] += Math.sin(TAU * ph) * E(t, 0.11); } return [d]; },
  conga(sr) { const d = noiseHit(sr, 0.26, 111, t => 0.25 * E(t, 0.004), ['bp', 1400, 0.7]); ring(d, sr, 292, 0.9, 0.065); ring(d, sr, 455, 0.3, 0.03); ring(d, sr, 706, 0.16, 0.018); return [d]; },
  noise: sr => [noiseHit(sr, 1, 121, () => 1)],
  // Slapped string: many partials, the high ones die first; plus the knock of the string on the fret
  thumb: (sr, m) => [string(sr, m, 0.95, { at: 0.17, tilt: 0.72, tau: 0.7, damp: 0.13, knock: [1900, 0.6, 0.005], drive: 1.6, low: 0.35 })],
  pop: (sr, m) => [string(sr, m, 0.5, { at: 0.09, tilt: 0.42, tau: 0.34, damp: 0.09, knock: [3100, 0.9, 0.004], drive: 1.9, low: 0.25 })],
  ghost: sr => [string(sr, 40, 0.09, { at: 0.2, tilt: 0.7, tau: 0.018, damp: 0.02, knock: [1300, 1.2, 0.006], drive: 1.2, low: 0.3 })],
  chop: (sr, m) => [filter(filter(string(sr, m, 0.3, { at: 0.13, tilt: 0.5, tau: 0.075, damp: 0.07, knock: [2600, 0.5, 0.004], drive: 1.3, low: 0 }), sr, 'pk', 1500, 0.9, -5), sr, 'hp', 320)],
  scratch: (sr, v) => [noiseHit(sr, 0.07, 131 + v, t => Math.min(1, t / 0.001) * E(t, 0.011 + v * 0.003), ['bp', 2300 + 500 * v, 0.9], ['hp', 900])],
  // Glassy electric piano: two frequency modulated pairs, a warm one and a bell-like one that fades early
  ep(sr, m) {
    const f = hz(m), d = new Float32Array(1.6 * sr | 0), w = TAU * f / sr, k = f * 14 > 11000 ? 7 : 14, body = clamp(1.7 - (m - 48) * 0.028, 0.55, 1.7), life = 1.15 - (m - 48) * 0.014;
    for (let i = 0; i < d.length; i++) { const t = i / sr, a = w * i, amp = Math.min(1, t / 0.0015) * (0.45 * E(t, 0.22) + 0.55 * E(t, life)); d[i] = amp * (Math.sin(a + (body * E(t, 0.32) + 0.22) * Math.sin(a)) + 0.45 * Math.sin(a * 1.0017 + 1.05 * E(t, 0.06) * Math.sin(a * k)) + 0.1 * Math.sin(2 * a) * E(t, 0.5)); }
    return [d];
  },
  brass: (sr, m) => [0, 1].map(side => {
    const v = [0, 1, 2].map(j => { const r = dice(151 + j + (j === 1 ? 0 : side * 9)); return { f: hz(m) * 2 ** ((j - 1) * (side ? 6 : 5) / 1200), ph: r(), late: r() * 0.007 }; }), d = new Float32Array(0.8 * sr | 0); let a = 0, b = 0, g = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr; let x = 0; for (const o of v) { const u = t - o.late; if (u < 0) continue; const inc = o.f * (1 - 0.035 * E(u, 0.018)) / sr; o.ph += inc; if (o.ph >= 1) o.ph -= 1; x += saw(o.ph, inc) * Math.min(1, u / 0.012); }
      if (i % 16 === 0) g = 1 - Math.exp(-TAU * (700 + 4800 * Math.min(1, t / 0.022) * (0.3 + 0.7 * E(t, 0.11))) / sr); a += (x - a) * g; b += (a - b) * g; d[i] = b * (0.45 + 0.55 * E(t, 0.13));
    } return d;
  }),
  // String section that loops without a seam: every voice fits a whole number of periods into the loop
  strings: (sr, m) => { const len = 1.25; return [0, 1].map(side => {
    const n = len * sr | 0, d = new Float32Array(n), f0 = hz(m), v = [-2, -1, 0, 1, 2].map(j => ({ inc: Math.round(f0 * 2 ** (j * (side ? 8 : 6) / 1200) * n / sr) / n, ph: dice(161 + m + j + (j ? side * 9 : 0))() }));
    let a = 0, b = 0; const g = 1 - Math.exp(-TAU * Math.min(5200, 2200 + f0 * 2) / sr);
    for (const pass of [0, 1]) for (let i = pass ? 0 : n - 3000; i < n; i++) { let x = 0; for (const o of v) { let p = (o.ph + o.inc * i) % 1; x += saw(p, o.inc); } a += (x - a) * g; b += (a - b) * g; if (pass) d[i] = b; }
    return d; }); },
};
function metal(sr, len, seed, tau, low, grit) { // cymbals: a cloud of high partials and noise, different left and right
  const r = dice(seed), parts = Array.from({ length: 22 }, () => [low * 0.7 + r() ** 1.3 * 8500, 0.3 + 0.7 * r(), 0.5 + r()]);
  return [1, 2].map(s => { const d = noiseHit(sr, len, seed + s, t => grit * Math.min(1, t / 0.0006) * (0.6 * E(t, tau * 0.6) + 0.4 * E(t, tau * 1.5))); for (const [f, a, l] of parts) ring(d, sr, f * (1 + 0.002 * s), a * 0.16, tau * l); return filter(filter(d, sr, 'hp', low, 0.8), sr, 'lp', 14500, 0.6); });
}
function string(sr, m, len, { at, tilt, tau, damp, knock: [kf, kg, kt], drive, low }) {
  const f = hz(m), d = new Float32Array(len * sr | 0);
  for (let n = 1; n * f < 8500 && n < 60; n++) ring(d, sr, n * f * Math.sqrt(1 + 5e-5 * n * n), (Math.abs(Math.sin(Math.PI * n * at)) + 0.08) / n ** tilt, tau / (1 + damp * n + 0.004 * n * n));
  if (low) ring(d, sr, f, low, tau * 0.8);
  add(d, noiseHit(sr, 0.05, 141 + m, t => kg * E(t, kt), ['bp', kf, 0.8])); let top = 0; for (const x of d) top = Math.max(top, Math.abs(x));
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / top * drive) * Math.min(1, i / sr / 0.0008); return d;
}
const RANGE = { thumb: [31, 35, 39, 43, 47], pop: [43, 48, 53], chop: [62, 66, 70, 74, 78], ep: [52, 56, 60, 64, 68, 72, 76, 80, 84], brass: [58, 63, 68, 73, 78], strings: [57, 62, 67, 72, 77, 82], hat: [0, 1, 2], scratch: [0, 1] };

async function makeKit(ctx) {
  const sr = ctx.sampleRate, kit = {}; let since = performance.now();
  for (const name of Object.keys(MAKE)) {
    kit[name] = [];
    for (const m of RANGE[name] || [0]) {
      const chans = finish(MAKE[name](sr, m), sr, 0.9, name === 'strings' || name === 'noise' ? 0 : 0.012), b = ctx.createBuffer(chans.length, chans[0].length, sr); chans.forEach((d, c) => b.getChannelData(c).set(d)); kit[name].push({ m, b });
      if (performance.now() - since > 12) { await new Promise(r => setTimeout(r)); since = performance.now(); } // give the page a chance to draw
    }
  }
  return kit;
}

/* ---------- the band ---------- */

export async function createBand(ctx, out) {
  const kit = await makeKit(ctx), sr = ctx.sampleRate;
  const node = (type, props = {}, ...to) => { const n = ctx['create' + type](); for (const k in props) { if (n[k] instanceof AudioParam) n[k].value = props[k]; else n[k] = props[k]; } for (const d of to) n.connect(d); return n; };
  const gain = (v, ...to) => node('Gain', { gain: v }, ...to), panner = (pan, to) => node('StereoPanner', { pan }, to), pass = (type, frequency, to, Q = 0.7) => node('BiquadFilter', { type: type + 'pass', frequency, Q }, ...[to].flat());

  // Mix: parts > buses > (sweep filter, duck) > glue compressor > soft saturation > out
  const curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; curve[i] = Math.tanh(1.15 * x) / 1.15; }
  const fade = gain(1, out), trim = gain(1, fade), warm = node('WaveShaper', { curve }, trim), glue = node('DynamicsCompressor', { threshold: -20, knee: 8, ratio: 2, attack: 0.02, release: 0.15 }, warm), sum = gain(0.3, glue);
  const duck = gain(1, sum), bassDuck = gain(1, sum), sweep = pass('low', 9000, duck, 0.9);
  // Room: a short bright tail made of noise, the lows kept out
  const ir = ctx.createBuffer(2, 1.3 * sr | 0, sr); for (const c of [0, 1]) { const d = noiseHit(sr, 1.3, 171 + c, t => (t < 0.012 ? 0 : E(t, 0.24)), ['lp', 7000, 0.6], ['hp', 300]); for (const [at, g] of [[0.013, 5], [0.021, -4], [0.034, 3.4], [0.047, -2.6]]) d[(at + c * 0.004) * sr | 0] += g; ir.getChannelData(c).set(finish([d], sr, 1)[0]); }
  const wet = gain(0.7, sum), room = node('Convolver', { buffer: ir }, wet), hall = pass('high', 320, room);
  // Echo: four repeats a dotted eighth apart, from side to side. A chain, as a feedback loop differs from run to run
  const echo = pass('band', 1500, [], 0.4), taps = []; for (const k of [0, 1, 2, 3]) { const d = node('Delay', {}, panner(k % 2 ? 0.75 : -0.75, gain([0.5, 0.42, 0.17, 0.1][k], sum))); (taps[k - 1] || echo).connect(d); taps.push(d); }
  const lfo = (f, depth, ...params) => { const o = node('Oscillator', { frequency: f }), g = gain(depth); o.connect(g); for (const p of params) g.connect(p); o.start(); return g; };
  const send = (from, to, level) => from.connect(gain(level, to));
  const bus = {}, make = (name, level, to, { hp, pan, hall: h, echo: e } = {}) => { let head = to; if (pan !== undefined) head = panner(pan, head); if (hp) head = pass('high', hp, head); const g = bus[name] = gain(level, head); if (h) send(g, hall, h); if (e) send(g, echo, e); return g; };
  make('kick', 0.64, sum); make('snare', 0.68, sum, { hp: 110, hall: 0.25 }); make('hat', 0.42, sum, { pan: 0.15 }); make('perc', 0.34, sum, { pan: -0.3, hall: 0.15 }); make('tom', 0.55, sum, { hall: 0.2 }); make('cym', 0.26, sum, { hall: 0.1 });
  make('bass', 0.6, bassDuck, { hp: 62 }); make('gtrL', 0.36, sweep, { hp: 330, pan: -0.72, hall: 0.12 }); make('gtrR', 0.32, sweep, { hp: 330, pan: 0.72, hall: 0.12 }); make('brass', 0.22, sweep, { hp: 230, hall: 0.3 }); make('strings', 0.2, sweep, { hp: 260, hall: 0.35 }); make('fx', 0.12, duck, { hall: 0.3 });
  // Piano through a stereo chorus: two short wobbling delays, and a slow drift from side to side
  const epPan = panner(0, sweep), epEq = pass('high', 170, epPan); lfo(0.9, 0.22, epPan.pan);
  for (const [pan, time, rate] of [[-1, 0.011, 0.55], [1, 0.016, 0.71]]) { const d = node('Delay', { delayTime: time }, panner(pan, gain(0.5, sweep))); lfo(rate, 0.0022, d.delayTime); epEq.connect(d); }
  make('ep', 0.235, epEq, { hall: 0.18 }); make('solo', 0.3, epEq, { hall: 0.25, echo: 0.35 });

  // Two gliding single voices, a wind synth in character: the lead and the voice under it
  const shape = node('Oscillator').context.createPeriodicWave(new Float32Array(24), Float32Array.from({ length: 24 }, (_, n) => n && (n % 2 ? 1 : 0.62) / n ** 1.1));
  const singer = (name, level, pan) => {
    const b = make(name, level, duck, { hp: 240, pan, hall: 0.26, echo: 0.3 }), amp = gain(0, b), lp = pass('low', 900, amp, 1.1);
    const wide = node('Delay', { delayTime: 0.014 }, panner(name === 'lead' ? 0.9 : -0.9, gain(0.3, b))); amp.connect(wide); lfo(0.43, 0.0018, wide.delayTime);
    const osc = [-6, 6].map((detune, j) => { const o = node('Oscillator', { detune }, gain(j ? 0.55 : 0.45, lp)); if (j) o.setPeriodicWave(shape); else o.type = 'sawtooth'; o.start(); return o; });
    const s = { on: false, end: -1 }, still = (o, base, t) => { o.detune.cancelScheduledValues(t); o.detune.setValueAtTime(base, t); };
    s.play = (t, midi, len, v, tied) => {
      const f = hz(midi), dur = len * now.len; amp.gain.cancelScheduledValues(t);
      for (const o of osc) { if (tied) o.frequency.setTargetAtTime(f, t, 0.011); else { o.frequency.setValueAtTime(f * 0.965, t); o.frequency.setTargetAtTime(f, t, 0.014); } }
      amp.gain.setTargetAtTime(v, t, 0.009); amp.gain.setTargetAtTime(v * 0.74, t + 0.07, 0.1); if (dur > 0.5) amp.gain.setTargetAtTime(v * 0.95, t + 0.34, 0.2); amp.gain.setTargetAtTime(0, t + dur + 0.1, 0.03); // the last in case no step follows
      const open = 900 + f * 1.1 + 1500 * v; lp.frequency.setTargetAtTime(open * 1.35, t, 0.012); lp.frequency.setTargetAtTime(open * 0.85, t + 0.06, 0.16);
      // Late vibrato, written as a curve: an oscillator plugged into detune can crash Safari
      osc.forEach((o, j) => { const base = j ? 6 : -6; still(o, base, t); if (dur > 0.4) o.detune.setValueCurveAtTime(Float32Array.from({ length: Math.ceil(100 * (dur - 0.24)) }, (_, k) => base + 17 * (1 - Math.exp(-k / 13)) * Math.sin(2 * Math.PI * 5.4 * k / 100)), t + 0.2, dur - 0.24); });
      s.on = true;
    };
    s.rest = (t, tied) => { amp.gain.cancelScheduledValues(t); osc.forEach((o, j) => still(o, j ? 6 : -6, t)); amp.gain.setTargetAtTime(0, t, tied ? 0.012 : 0.035); s.on = false; };
    return s;
  };
  const lead = singer('lead', 0.265, 0), second = singer('second', 0.16, 0.3);

  const now = { name: '', len: 0.12, heat: 0, sing: false, count: 0 }; let live = [], quiet = false;
  const nearest = (list, m) => list.reduce((a, b) => (Math.abs(b.m - m) <= Math.abs(a.m - m) ? b : a));
  // Plays one or more notes of a sampled instrument through one envelope
  function hit(to, name, t, v, { notes: ns, rate = 1, dur, attack = 0, release = 0.03, tone, strum = 0, from = 0, fall, pick = 0 } = {}) {
    let head = bus[to]; if (tone) head = pass('low', tone, head, 0.5);
    const g = gain(attack ? 0 : v, head), loop = name === 'strings' || name === 'noise'; let end = 0;
    if (attack) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, attack); } if (dur) g.gain.setTargetAtTime(0, t + dur, release);
    (ns || [0]).forEach((m, j) => {
      const { m: base, b } = ns ? nearest(kit[name], m) : kit[name][pick], s = node('BufferSource', { buffer: b, loop }, g), r = rate * (ns ? 2 ** ((m - base) / 12) : 1), at = t + j * strum;
      s.playbackRate.setValueAtTime(r * 2 ** (from / 12), at); if (from) s.playbackRate.setTargetAtTime(r, at, 0.02); if (fall) s.playbackRate.setTargetAtTime(r * 0.62, t + dur * 0.55, 0.16);
      end = Math.min(loop ? 1e9 : at + b.duration / r * (fall ? 1.6 : 1), dur ? t + dur + release * 7 : 1e9); s.start(at); s.stop(end); live.push({ s, end, off: [g, tone ? head : g] });
    });
    return g;
  }
  const push = (p, depth, t, back) => { p.setTargetAtTime(1 - depth, t, 0.006); p.setTargetAtTime(1, t + 0.05, back); };

  function step(name, bar, i, t, heat = 0) {
    const S = SCORE[name], B = S.bars[bar % S.bars.length], P = B.p, len = S.len, id = bar * 16 + i;
    if (quiet) { fade.gain.cancelScheduledValues(t); fade.gain.setTargetAtTime(1, t, 0.004); quiet = false; }
    if (name !== now.name) { for (const s of [lead, second]) if (s.on) { s.rest(t); s.end = -1; } now.name = name; now.len = len; now.sing = false; trim.gain.setTargetAtTime(S.trim, t, 0.01); for (const d of taps) d.delayTime.setValueAtTime(len * 3, t); }
    if (i % 8 === 0) { // layers change here, on half bars; the melody changes hands only between phrases
      now.heat = name === 'menu' ? 0.5 : name === 'tense' ? 0.15 + 0.85 * clamp(heat) : clamp(heat); // match point never goes quite calm
      if (now.heat >= 0.12) now.sing = true; else if (i === 0 && bar % 2 === 0) now.sing = false;
      live = live.filter(x => x.end > t - 0.5 || x.off.forEach(n => n.disconnect())); // unplug what is over
    }
    const h = now.heat, rise = (a, b) => clamp((h - a) / (b - a)), on = (a, low = 0.55) => (h >= a ? low + (1 - low) * rise(a, 1) : 0), at = t + 0.004 + (i % 2 ? S.swing * len : 0), human = (k, ms) => at + chance(id, k, 1) * ms / 1000, dyn = P.dyn * (0.86 + 0.14 * h), menu = name === 'menu';
    const C = B.at(i), digit = s => (s[i] === '.' ? 0 : +s[i] / 9), first = i === 0 && B.k === 0;

    // The sweep filter follows section and rally; before a chorus it closes and opens again
    if (i % 8 === 0) sum.gain.setTargetAtTime(0.3 * (P.ride || 1) ** (1 - 0.4 * h), t, 0.012);
    if (i % 8 === 0) { const lift = B.sec === 'B' && !menu && name === 'match' ? [1, 0.8, 0.3, 0.9][B.k] : B.sec === 'D' ? 0.7 + 0.5 * B.k : 1; sweep.frequency.setTargetAtTime(clamp(P.tone * lift * (0.62 + 0.6 * h), 700, 17000), t, i || !first ? 0.35 : 0.01); }

    // drums
    const fi = B.fill.search(/[^.]/), filling = fi >= 0 && i >= fi && h >= B.from, f = filling ? B.fill[i] : '.', four = P.four && h >= 0.5, kv = four && !B.last ? (i % 4 ? 0 : 1) : digit(B.kick), sv = digit(B.snare), hv = digit(B.hat), ov = four ? (i % 4 === 2 ? 0.6 : 0) : digit(B.open);
    if (kv && (h >= 0.12 || kv > 0.6)) { hit('kick', 'kick', at, (0.55 + 0.45 * kv) * (0.72 + 0.28 * dyn)); push(duck.gain, P.duck * (0.6 + 0.6 * h), at, 0.07); push(bassDuck.gain, 0.3, at, 0.035); }
    if (sv && !(filling && f !== '.')) {
      const v = sv * (0.6 + 0.4 * dyn), late = human(1, 4) + 0.003;
      if (sv < 0.45) { if (h >= 0.25) hit('snare', 'snare', late, v * 0.55, { tone: 3200 }); }
      else if (P.rim) { hit('snare', 'rim', late, v * 0.5); hit('snare', 'clap', late, v * 0.25); } // menu only: during a match it could pass for the ball
      else if (h < 0.12) hit('snare', 'snare', late, v * 0.6, { tone: 2600 });
      else { hit('snare', 'snare', late, v); const c = on(0.2, 0.4); if (c && P.dyn > 0.7) hit('snare', 'clap', late + 0.002, v * c * 0.75); }
    }
    if (f !== '.') { const v = (0.45 + 0.4 * h) * (f === 's' ? 0.6 : 1) * (0.8 + 0.2 * i / 15); if (f === 's' || f === 'S') hit('snare', 'snare', at, v, { rate: 1 + chance(id, 2, 2) * 0.03 }); else hit('tom', 'tom', at, v, { rate: { h: 1.5, m: 1.2, l: 0.92 }[f] }); }
    if (hv && !filling && (h >= 0.12 || i % 2 === 0)) hit('hat', 'hat', human(3, 5), hv * (0.75 + 0.25 * chance(id, 4, 1)) * (0.7 + 0.3 * h), { pick: id * 7 % 3, rate: 0.97 + 0.06 * chance(id, 5, 1) });
    if (ov && !filling && h >= 0.12) hit('hat', 'open', at, ov * (0.55 + 0.35 * h), { dur: len * 1.7, release: 0.02 });
    if (on(0.28) && P.dyn > 0.7) hit('perc', 'shaker', human(6, 4), (i % 4 === 2 ? 0.75 : i % 2 ? 0.3 : 0.5) * on(0.28, 0.45));
    if (on(0.62) && P.dyn > 0.7 && i % 8 === 4) hit('perc', 'tamb', at, 0.7 * on(0.62));
    if ((on(0.48) || (menu && B.sec !== 'A')) && P.dyn > 0.7) { const c = '..5..3.7..5.37..'[i]; if (c !== '.') hit('perc', 'conga', human(7, 5), c / 9 * on(0.48), { rate: c > 4 ? 1 : 1.34 }); }
    if (first && B.sec !== 'D' && (h >= 0.12 || bar % S.bars.length === 0)) hit('cym', 'crash', at, (menu ? 0.4 : 0.5) + 0.4 * h);
    if (h >= 0.8 && i === 0 && B.k === 4) hit('cym', 'crash', at, 0.55, { rate: 1.12 });

    // bass
    for (const n of B.bass) if (n.i === i) {
      const v = (n.ghost ? 0.5 : n.pop ? 0.8 : i === 0 ? 1 : 0.86) * (0.9 + 0.1 * chance(id, 8, 1)) * (0.8 + 0.2 * dyn);
      if (n.ghost) { if (h >= 0.12) hit('bass', 'ghost', at, v, { rate: 0.95 + 0.12 * chance(id, 9, 1) }); }
      else hit('bass', n.pop ? 'pop' : 'thumb', at, v, { notes: [n.midi], dur: Math.max(0.06, n.len * len - 0.012), release: 0.014, from: n.slide ? -2 : 0, tone: 1500 + 2600 * h + (n.pop ? 1200 : 0) });
    }

    // piano chords, guitar, pad, brass
    for (const n of B.comp) if (n.i === i) { const loud = n.n === 'C', v = (loud ? 1 : 0.6) * dyn * (0.92 + 0.12 * chance(id, 10, 1)); hit('ep', 'ep', human(11, 5), v, { notes: C.ep, dur: n.len * len * (h < 0.12 ? 1.8 : 0.94), release: 0.05, strum: 0.004, tone: 2200 + 4800 * v }); }
    const g = B.gtr[i]; if (g !== '.') for (const [side, need] of [['gtrL', 0], ['gtrR', 0.5]]) if (h >= need && !(side === 'gtrR' && i % 4 === 0)) {
      const late = human(side === 'gtrL' ? 12 : 13, 7), v = dyn * (h < 0.12 ? 0.6 : 1) * (0.75 + 0.35 * chance(id, 14, side.length)) * (i % 4 === 2 ? 1 : 0.8);
      if (g === 's') hit(side, 'scratch', late, v * 0.42, { pick: id % 2 }); else hit(side, 'chop', late, v, { notes: side === 'gtrL' ? C.gt : [C.gt[1], C.gt[2], C.gt[0] + 12], strum: i % 4 ? 0.003 : 0.006, dur: 0.085, release: 0.02 });
    }
    if (P.pad && (i === C.at)) { const until = B.until(i) - i; hit('strings', 'strings', at, 0.4 * P.pad * dyn * (0.6 + 0.4 * h), { notes: C.pd, attack: 0.09, dur: until * len, release: 0.12 }); }
    for (const n of B.brass) if (n.i === i && h >= 0.28) {
      const v = on(0.28, 0.6) * (n.n === 'b' ? 0.6 : 0.95) * dyn, d = n.len * len;
      if (n.n === 'W') { const e = hit('brass', 'brass', at, 0.05, { notes: C.br, dur: Math.min(d, 0.72), release: 0.03, tone: 2600 }); e.gain.setTargetAtTime(v * 0.9, at, d * 0.5); } else hit('brass', 'brass', human(15, 3), v, { notes: C.br, dur: n.n === 'F' ? 0.62 : Math.max(0.09, d * 0.8), release: 0.035, fall: n.n === 'F' });
    }

    // peak: chord notes in sixteenths high up, grouped in threes against the beat
    if (h >= 0.7 && P.pad > 0.65 && !menu && !filling) hit('solo', 'ep', human(19, 4), (id % 3 ? 0.13 : 0.24) * dyn * on(0.7), { notes: [C.gt[(id >> 1) % 3] + 12], dur: len * 1.5, release: 0.05, tone: 6000 });

    // melody. Under heat 0.12 the piano hums it; from there on the lead sings
    const sing = now.sing || menu, abs = now.count++;
    for (const n of B.lead) if (n.i === i) {
      const v = (0.74 + 0.16 * h) * (0.86 + 0.14 * P.dyn) * (n.len > 3 ? 1 : n.len < 2 ? 0.72 : n.i % 4 ? 0.8 : 0.9) * (0.96 + 0.08 * chance(id, 16, 1));
      if (sing) { const tied = lead.end === abs; lead.play(at, n.midi, n.len, v, tied); lead.end = abs + n.len; if (h >= 0.6 || (menu && B.sec === 'B')) { second.play(at + 0.006, n.under, n.len, v, second.end === abs); second.end = abs + n.len; } }
      else hit('solo', 'ep', human(17, 5), v * 0.7, { notes: [n.midi], dur: n.len * len * 1.1, release: 0.09, tone: 2600 });
      if (sing && h >= 0.85) hit('strings', 'strings', at, 0.55, { notes: [n.midi - 12], attack: 0.03, dur: n.len * len * 0.95, release: 0.06 });
    }
    for (const s of [lead, second]) if (s.on && s.end === abs + 1) { const follows = B.lead.some(n => n.i === i + 1); s.rest(t + len + (i % 2 ? 0 : S.swing * len) - (follows ? 0.012 : 0.025), follows); if (!follows) s.end = -1; }
    for (const n of B.piano) if (n.i === i) hit('solo', 'ep', human(18, 5), (0.62 + 0.25 * h) * (n.len > 1 ? 1 : 0.8), { notes: h >= 0.85 ? [n.midi, n.midi + 12] : [n.midi], dur: n.len * len * 1.05, release: 0.08, tone: 4200 });
    if (h >= 0.4) for (const n of B.strings) if (n.i === i) hit('strings', 'strings', at, 0.7 * on(0.4, 0.6) * dyn, { notes: h >= 0.75 ? [n.midi, n.midi - 12] : [n.midi], attack: 0.05, dur: n.len * len * 0.97, release: 0.12 });

    // noise that rises into the next section
    if (i === 0 && !menu && B.last && 'BD'.includes(B.sec)) { const g2 = hit('fx', 'noise', at, 0.02, { dur: len * (B.sec === 'D' ? 12 : 15), release: 0.02 }); g2.gain.setTargetAtTime(0.5 + 0.4 * h, at, len * 8); }
  }
  function stop(t) { quiet = true; fade.gain.setTargetAtTime(0, t, 0.07); for (const x of live) if (x.end > t + 0.4) { try { x.s.stop(t + 0.4); } catch { /* already over */ } } live = []; for (const s of [lead, second]) { s.rest(t); s.end = -1; } now.name = ''; }
  return { step, stop };
}
