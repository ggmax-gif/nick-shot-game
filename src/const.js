// Shared facts. Units: metres and seconds.
// Axes: x right, y up, z towards the camera. Front wall is z = 0, back wall is z = L.
export const COURT = { W: 6.4, HW: 3.2, L: 9.75, FRONT_OUT: 4.57, SERVICE: 1.78, TIN: 0.48, BACK_OUT: 2.13, SHORT: 5.44, BOX: 1.6, T: { x: 0, z: 5.7 } };
export const BUILD = 25;                     // goes up with every version put on the link, so a match report says which numbers it was played with
export const BALL_R = 0.05;                // a real ball is 0.02; this is as small as it can be and still read on a phone
// Speed kept by the ball: e along the normal, m along the surface. A warm squash ball rebounds to 25-30% of a 2.54 m drop
// (World Squash ball specification), which is e = 0.50 to 0.55, and less the harder it is hit.
export const BOUNCE = { front: { e: 0.66, m: 0.95 }, side: { e: 0.58, m: 0.93 }, back: { e: 0.34, m: 0.84 }, floor: { e: 0.47, m: 0.76 } };
export const sideOut = z => COURT.FRONT_OUT + (COURT.BACK_OUT - COURT.FRONT_OUT) * (z / COURT.L); // out line slopes down the side walls

// Timing of a hit relative to ideal contact, in seconds (absolute error)
export const WINDOW = { perfect: 0.085, good: 0.2, late: 0.16 };
// Seconds the ring closes on screen before that moment, for hands that are usually late (minus: after it), for volleys and for
// balls after the bounce. since = the first build with these numbers. node tests/tune.mjs says what to put here
export const RING_AT = { since: 11, swipe: { volley: 0.025, bounce: -0.05 }, stick: { volley: 0, bounce: 0 } };

// stats 1..5. build: height in metres, bulk multiplier
export const CAST = {
  kai:   { name: 'Kai',   line: 'Hits first, thinks later',  move: 'Comet Drive',   speed: 3, power: 4, touch: 3, stamina: 4, height: 1.74, bulk: 1.0,  skin: '#f2b48c', hair: '#e8412c', hair2: '#ff8a3c', eye: '#c8401e', shirt: '#ffffff', trim: '#e8412c', shorts: '#23264a', shoe: '#ff5a36', racket: '#ffcf33', aura: '#ff6a2b', style: 'spiky' },
  mei:   { name: 'Mei',   line: 'Already there',             move: 'Swallow Cut',   speed: 5, power: 2, touch: 4, stamina: 3, height: 1.58, bulk: 0.86, skin: '#f7c9a4', hair: '#1fb7b0', hair2: '#7ff0de', eye: '#0f8f8a', shirt: '#ffd23f', trim: '#1b2a49', shorts: '#1b2a49', shoe: '#ffffff', racket: '#ff5d8f', aura: '#2fe6d4', style: 'twintails' },
  bruno: { name: 'Bruno', line: 'The wall apologises',       move: 'Thunder Slab',  speed: 2, power: 5, touch: 2, stamina: 5, height: 1.9,  bulk: 1.28, skin: '#a86a43', hair: '#f6d04d', hair2: '#fff0a0', eye: '#3a6ea8', shirt: '#2f5bd8', trim: '#ffffff', shorts: '#101a3a', shoe: '#ffd23f', racket: '#ffffff', aura: '#ffd93b', style: 'pompadour' },
  sora:  { name: 'Sora',  line: 'Never seems to hurry',      move: 'Phantom Nick',  speed: 3, power: 2, touch: 5, stamina: 4, height: 1.7,  bulk: 0.92, skin: '#e8b793', hair: '#e9ecf5', hair2: '#b9c3e6', eye: '#6a5acd', shirt: '#6a4fd0', trim: '#e9ecf5', shorts: '#2a2348', shoe: '#e9ecf5', racket: '#7cf0ff', aura: '#b58cff', style: 'bob' },
  reina: { name: 'Reina', line: 'Undefeated. Bored of it.',  move: 'Queen’s Verdict', speed: 4, power: 4, touch: 5, stamina: 3, height: 1.78, bulk: 0.95, skin: '#f4cbb0', hair: '#1a1530', hair2: '#8a2be2', eye: '#d4145a', shirt: '#1a1530', trim: '#ffcf4a', shorts: '#d4145a', shoe: '#1a1530', racket: '#ffcf4a', aura: '#ff2e88', style: 'long' },
  tariq: { name: 'Tariq', line: 'Paints with a racket',      move: 'Masterstroke',  speed: 3, power: 3, touch: 5, stamina: 3, height: 1.76, bulk: 0.95, skin: '#c98d5f', hair: '#5a3226', hair2: '#ff8a2b', eye: '#b8761a', shirt: '#2fae5a', trim: '#fff0cf', shorts: '#34204a', shoe: '#ff8a2b', racket: '#ff8a2b', aura: '#7be04a', style: 'topknot' },
  mira:  { name: 'Mira',  line: 'Runs until you stop',       move: 'Endless Tide',  speed: 5, power: 2, touch: 2, stamina: 5, height: 1.55, bulk: 0.86, skin: '#dda27a', hair: '#ff8272', hair2: '#ffc4a8', eye: '#2a6fc0', shirt: '#a9dcff', trim: '#1d55b8', shorts: '#1c2a5e', shoe: '#ffffff', racket: '#ff6f61', aura: '#4aa8ff', style: 'braid' },
};
// What to know about each of them as a rival: how they play, and what troubles them. It describes STYLE in sim.js, and npm test plays it.
export const ADVICE = {
  kai: ['Volleys hard, every chance he gets.', 'Mix in high balls. He swings too hard at them.'],
  mei: ['Guesses a side and gets there first.', 'See which side she leans to. Hit to the other.'],
  bruno: ['Waits far back and hits hard.', 'Mix in short balls. He is slow to come forward.'],
  sora: ['Drops it short, again and again.', 'Keep it deep. From the back she misses more.'],
  tariq: ['Aims for the corner of wall and floor, from anywhere.', 'Hit it far from him. At full stretch he misses.'],
  mira: ['Gets to everything and plays it high.', 'Play short, then deep. She stays in front.'],
  reina: ['Quick, strong and exact.', 'Surprise her. Never play the same shot twice in a row.'],
};
export const HEROES = ['kai', 'mei', 'bruno', 'sora'];      // the four of the ladder
export const BOSS = 'reina';
export const GUESTS = ['tariq', 'mira'];                    // playable from the start; you meet them in cups, the daily match and practice, never on a ladder
export const ROSTER = [...HEROES, ...GUESTS, BOSS];         // everybody, in the order of the player screen
// The climb: three of the first four in order, then the boss. assist = how much the game helps you
export const RUNGS = [{ skill: 0.04, assist: 0.7, theme: 'noon' }, { skill: 0.27, assist: 0.4, theme: 'sunset' }, { skill: 0.46, assist: 0.4, theme: 'noon' }, { skill: 0.73, assist: 0.4, theme: 'night' }];
export const ladderFor = hero => hero === BOSS ? [...HEROES] : GUESTS.includes(hero) ? ['kai', 'bruno', 'sora', BOSS] : [...HEROES.filter(id => id !== hero), BOSS];

// The cup: three matches, and one defeat puts you out. Each cup opens the next. The final is against the boss.
export const CUPS = [
  { name: 'Bronze', color: '#d98a4e', low: '#a85a2a', skill: [0.05, 0.15, 0.25], assist: 0.5 },
  { name: 'Silver', color: '#dfe6f5', low: '#9aa6cc', skill: [0.22, 0.34, 0.44], assist: 0.4 },
  { name: 'Gold', color: '#ffd23f', low: '#e09a1a', skill: [0.45, 0.6, 0.72], assist: 0.4 },
];
// One match a day, the same rival for everybody: easiest on Monday, hardest on Sunday
export const DAILY = { skill: [0.05, 0.11, 0.18, 0.25, 0.32, 0.39, 0.46], assist: 0.45 };
// Practice: a partner who keeps the ball coming to you, never wins a point and never misses on purpose, another one each day. balls = how many you get
// The even match: a rival at your level, 0..1 on the scale of RUNGS. It is worked out from your last matches.
// slope: how fast your share of the points falls with the rival's strength (measured with tests/even.mjs); weigh: what one point says, less than 1 as points in a match hang together; keep: matches remembered, fade: what each older one counts;
// start: first guess by the ladder rivals you have beaten, spread: how far off that may be (it counts less with every match). Levels end at 0, so a new player starts at 16, not at -10; full: strength above which a rival gets extra
export const EVEN = { slope: 4.5, weigh: 0.5, keep: 12, fade: 0.88, start: [-0.1, 0.2, 0.37, 0.58, 0.75], spread: 0.25, full: 0.78 };
export const PRACTICE = { balls: 20, skill: 0.45, assist: 0.7 };
export const ROUNDS = [{ name: 'Quarter-final', theme: 'noon' }, { name: 'Semi-final', theme: 'sunset' }, { name: 'Final', theme: 'night' }];
// Who you meet: two of the others in a shuffled order, then the boss, or the last of the four when you are the boss. rnd: 0..1
export function cupDraw(hero, rnd) {
  const last = ladderFor(hero).pop(), list = ROSTER.filter(id => id !== hero && id !== last), first = list.splice(Math.floor(rnd * 0.999 * list.length), 1)[0];
  return [first, list[Math.floor(rnd * 97 % 1 * list.length)], last];
}

// Outfits: 0 is the one in CAST, 1 to 3 are won with the bronze, silver and gold cup
export const KITS = {
  kai: [{}, { shirt: '#e8412c', trim: '#ffcf33', shorts: '#1a1530', shoe: '#ffffff', racket: '#ffffff' }, { shirt: '#23264a', trim: '#5ff2ff', shorts: '#11142e', shoe: '#5ff2ff', racket: '#5ff2ff' }, { shirt: '#ffcf33', trim: '#1a1530', shorts: '#e8412c', shoe: '#ffcf33', racket: '#e8412c' }],
  mei: [{}, { shirt: '#ff5d8f', trim: '#ffffff', shorts: '#7a1f4d', shoe: '#ffffff', racket: '#2fe6d4' }, { shirt: '#ffffff', trim: '#1fb7b0', shorts: '#1fb7b0', shoe: '#1fb7b0', racket: '#ffd23f' }, { shirt: '#1b2a49', trim: '#ffcf4a', shorts: '#ffcf4a', shoe: '#ffcf4a', racket: '#ffcf4a' }],
  bruno: [{}, { shirt: '#2e9e5b', trim: '#ffffff', shorts: '#123d2a', shoe: '#ffffff', racket: '#ffd23f' }, { shirt: '#e9ecf5', trim: '#2f5bd8', shorts: '#2f5bd8', shoe: '#1a1530', racket: '#2f5bd8' }, { shirt: '#1a1530', trim: '#ffcf4a', shorts: '#2b2350', shoe: '#ffcf4a', racket: '#ffcf4a' }],
  sora: [{}, { shirt: '#ffb3d1', trim: '#6a4fd0', shorts: '#6a4fd0', shoe: '#ffffff', racket: '#6a4fd0' }, { shirt: '#a8f5dc', trim: '#0b3b46', shorts: '#0b3b46', shoe: '#e9ecf5', racket: '#ffd23f' }, { shirt: '#fff3d0', trim: '#e0a020', shorts: '#e0a020', shoe: '#fff3d0', racket: '#ffcf4a' }],
  tariq: [{}, { shirt: '#ff8a2b', trim: '#fff0cf', shorts: '#1f3d3a', shoe: '#2fae5a', racket: '#2fae5a' }, { shirt: '#fff0cf', trim: '#34204a', shorts: '#34204a', shoe: '#e04a7a', racket: '#e04a7a' }, { shirt: '#34204a', trim: '#ffcf4a', shorts: '#1a1530', shoe: '#ffcf4a', racket: '#ffcf4a' }],
  mira: [{}, { shirt: '#ffd0c4', trim: '#5b3a9e', shorts: '#2c1d52', shoe: '#ffffff', racket: '#4aa8ff' }, { shirt: '#ffffff', trim: '#12a08a', shorts: '#0d3f46', shoe: '#12a08a', racket: '#ff6f61' }, { shirt: '#1d55b8', trim: '#ffcf4a', shorts: '#12214e', shoe: '#ffcf4a', racket: '#ffcf4a' }],
  reina: [{}, { shirt: '#6a1fb8', trim: '#ffffff', shorts: '#3a1268', shoe: '#1a1530', racket: '#ffffff' }, { shirt: '#e9ecf5', trim: '#ff2e88', shorts: '#ff2e88', shoe: '#e9ecf5', racket: '#ff2e88' }, { shirt: '#ffcf4a', trim: '#d4145a', shorts: '#d4145a', shoe: '#ffcf4a', racket: '#d4145a' }],
};
export const dressed = (id, kit = 0) => kit ? { ...CAST[id], ...KITS[id][kit] } : CAST[id];

// Three stars for each rival on the ladder, kept for each player. All need a win; they may come from different matches.
export const STARS = [{ name: 'Win', next: 'One win, one star.' }, { name: 'Win by 3', next: 'Win by 3 for another star.' }, { name: 'Weak spot', next: 'Score from the weak spot for another star.' }];
export const MARGIN = 3;
// Dares, from easy to hard. Each one wins a racket: frame, tip of the frame, grip. need = how often, or how much. They count in every match except practice.
export const DARES = [
  { id: 'loss', name: 'Good sport', text: 'Play a match you lose to the end.', racket: { frame: '#9be15d', tip: '#ffffff', grip: '#1f6b3a' } },
  { id: 'air', name: 'Out of the air', text: 'Win a point with a volley.', racket: { frame: '#ff8a3c', tip: '#2fe6d4', grip: '#1f3d3a' } },
  { id: 'both', name: 'Both ways', text: 'Win a match in Swipe and one in Stick.', need: 2, racket: { frame: '#ff5d8f', tip: '#2fe6d4', grip: '#2fe6d4' } },
  { id: 'clean', name: 'Clean sheet', text: 'Win a match without losing a point.', racket: { frame: '#dfe6f5', tip: '#7cf0ff', grip: '#4a5a86' } },
  { id: 'nick', name: 'Dead end', text: 'Win a point in the nick, the corner of wall and floor.', racket: { frame: '#5ff2ff', tip: '#ff2e88', grip: '#ff2e88' } },
  { id: 'row', name: 'Like clockwork', text: 'Hit 5 perfect shots in a row.', need: 5, racket: { frame: '#2f5bd8', tip: '#ffffff', grip: '#ffd23f' } },
  { id: 'dive', name: 'Floor burn', text: 'Dive for a ball and win the rally.', racket: { frame: '#e8412c', tip: '#ffd23f', grip: '#7a1a12' } },
  { id: 'high', name: 'Breather', text: 'Hit 5 high balls in one match.', need: 5, racket: { frame: '#a9dcff', tip: '#ffffff', grip: '#2a6fc0' } },
  { id: 'spot', name: 'Homework', text: 'Win 3 points straight from the weak spot in one match.', need: 3, racket: { frame: '#ffffff', tip: '#e8412c', grip: '#e8412c' } },
  { id: 'long', name: 'Marathon', text: 'Win a rally of 20 hits or more.', need: 20, racket: { frame: '#2e9e5b', tip: '#ffcf33', grip: '#123d2a' } },
  { id: 'save', name: 'Back from the dead', text: 'Save a ball that is dying in the nick.', racket: { frame: '#8a4be8', tip: '#c8ff2e', grip: '#3a1268' } },
  { id: 'back', name: 'Comeback', text: 'Win a match after being 3 points behind.', racket: { frame: '#ff4fa0', tip: '#ffffff', grip: '#7a1f4d' } },
  { id: 'stars', name: 'Night sky', text: 'Get all 12 stars with one player.', need: 12, racket: { frame: '#ffcf33', tip: '#fff3b0', grip: '#8a5a00' } },
];

// Open-air glass court on a Hong Kong rooftop at three times of day
export const THEMES = {
  noon:   { name: 'Rooftop, noon',   skyTop: '#1e8fe6', skyLow: '#bfeaff', cloud: '#ffffff', cloudShade: '#a9cdf0', floor: '#0e7f8c', floor2: '#0b6f7c', wall: '#0a5a72', line: '#ffffff', tin: '#ff5a3c', tinInk: '#ffffff', frame: '#f4f7fb', city: ['#7fb6dd', '#5c9bcb', '#3f7fb4'], light: '#fff6dd', shade: '#7fa8d8', accent: '#ffd23f' },
  sunset: { name: 'Rooftop, sunset', skyTop: '#5b3fa8', skyLow: '#ffb27a', cloud: '#ffd9b8', cloudShade: '#e07a8c', floor: '#8c2f5e', floor2: '#7c2752', wall: '#5f2458', line: '#fff3e0', tin: '#12a5a0', tinInk: '#fff3e0', frame: '#ffe9d6', city: ['#b0567f', '#8a3f78', '#5e2f68'], light: '#ffd2a0', shade: '#7a4a9a', accent: '#ffe14d' },
  night:  { name: 'Rooftop, night',  skyTop: '#0d1240', skyLow: '#3a3f9e', cloud: '#5a62b8', cloudShade: '#343a86', floor: '#2546b8', floor2: '#1f3ca3', wall: '#1a2c80', line: '#eaf6ff', tin: '#ff3d81', tinInk: '#ffffff', frame: '#cfe0ff', city: ['#2a2f7a', '#1f2463', '#161a4d'], light: '#dfe8ff', shade: '#4a50b0', accent: '#5ff2ff' },
};
export const BALL_COLOR = '#ffffff';       // a white ball, as played on glass courts: a black one would vanish on these walls
export const INK = '#1a1530';

// The soundtracks, in the order of the music button; the first is the game's own. Each is a file, src/tune-<id>.js, and only the chosen one is loaded.
// loud: loudness by song as measured, in LUFS, so that all of them can play at the same level.
export const TUNES = [
  { id: 'avenue', name: 'Rooftop Avenue', loud: { menu: -20.8, match: -19.3, tense: -19.7 } },
  { id: 'ace', name: 'Rooftop Ace', loud: { menu: -21.3, match: -20.4, tense: -19.9 } },
  { id: 'tideline', name: 'Neon Tideline', loud: { menu: -20.9, match: -19.6, tense: -19.9 } },
];
