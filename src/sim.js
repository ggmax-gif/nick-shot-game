// The whole match with no DOM, no three and no Math.random. Everything advances in fixed 1/240 s ticks.
import { COURT as C, BALL_R as R, BOUNCE, WINDOW, CAST, sideOut } from './const.js';
import { ending, choose } from './react.js';

export const H = 1 / 240, EVERY = 4; const G = 9.8;               // EVERY: ticks between samples of a predicted flight
const XW = C.HW - R, ZB = C.L - R;                   // ball centre when it touches a side or back wall
export const secs = s => Math.round(s / H);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sgn = v => (v < 0 ? -1 : 1);

const { front: FRONT, side: SIDE, back: BACK, floor: FLOOR } = BOUNCE;
const CUT = { front: 0.78, floor: 0.85 };             // a cut ball (drop, boast) comes off the front wall and the floor deader by these factors
const F = { front: 1, left: 2, right: 4, back: 8, floor: 16, nick: 32 }, WALLS = ['front', 'left', 'right', 'back'];

// v = speed towards the front wall, z = first bounce when tight, loose = first bounce when loose, lo..hi = height band on the front wall
export const SHOTS = {
  drive:  { v: 24.0, z: 7.0, loose: 5.4, lo: 0.95, hi: 3.3 },
  cross:  { v: 24.0, z: 6.9, loose: 5.4, lo: 0.95, hi: 3.3 },
  volley: { v: 23.0, z: 7.0, loose: 5.4, lo: 0.9, hi: 3.3 },
  smash:  { v: 32.0, z: 5.0, loose: 4.6, lo: 0.68, hi: 2.2 },
  lob:    { v: 10.0, z: 7.9, loose: 6.0, lo: 3.4, hi: 4.25 },
  high:   { v: 13.0, z: 7.9, loose: 6.4, lo: 2.15, hi: 3.7 },           // above the service line: slow and deep, for time to get back and to breathe
  drop:   { v: 10.0, z: 1.0, loose: 2.6, lo: C.TIN + 0.14, hi: 1.05, cut: 1 },
  bolt:   { v: 25.0, z: 5.0, loose: 5.0, lo: 0.68, hi: 1.7 },            // a deep super: low and hard, second bounce at the back wall
  serve:  { v: 14.0, z: 7.7, loose: 7.2, lo: 2.3, hi: 3.9 },
};
// Rallies speed up from this many hits on, by `step` a hit, up to `top`. NICK: chance that a perfectly timed short shot rolls out of the nick, plus this much times touch.
export const TEMPO = { from: 5, step: 0.02, top: 0.5 };
export const NICK = { base: 0.05, touch: 0.03 };
// A ball that dies in the nick can still be dug out, in both modes, but only with perfect timing. sprint = how much faster you may run for it,
// reach = and stretch further (m), rival = chance that the strongest rival digs yours out.
// FEED: in the practice for them about every second ball is one: chance that the partner tries while they are fewer than that, and once they are not.
export const FEED = { due: 0.95, not: 0.3 };
export const DIG = { sprint: 1.7, reach: 0.4, rival: 0.35 };
// A high ball gives whoever gets to it in comfort time to set up: this much more accurate
export const SETUP = 0.2;
const PACE = { perfect: 1.05, good: 1, ok: 0.9 };
// How a badly timed ball is punished. tight, pace = how much better the rival's own shot gets. The last three count only for the
// last two rivals (_stern): kill = chance it answers short, away from you, nick = chance that this shot dies in the nick,
// slip = chance that your badly timed shot goes in the tin or out.
export const GIFT = { tight: 0.5, pace: 0.15, kill: 1, nick: 0.7, slip: 0.4 };
export const PRESSURE = { perfect: 1.2, good: 1, ok: 0.3 };   // how error-prone the rival is on a ball you hit with this timing: a loose ball is easy to play
export const TIGHT = { perfect: 0.8, good: 0.55, ok: 0.25 };
const GAIN = { perfect: 0.26, good: 0.11, ok: 0.03 };

const STANCE = { side: 0.74, back: 0.34, volley: 0.8 };   // where the feet go relative to the ball; a volley is met further in front, which leaves room to be late
export const STUN = { you: 0.05, rival: 0.3 };         // seconds longer it takes to read a super; in stick mode your own thumb decides
export const LEGS = { you: 0.55, rival: 0.38 };       // share of full speed at which you get back to the T after a shot; in stick mode a cap, so neither mode recovers better
// Stamina, the same for both players: 1 = fresh, 0 = spent. run = used per second at 1 m/s, growing with the square of the speed;
// swing, lunge, dive = used by one; idle = regained per second while (nearly) standing; rest = share of what is missing that comes back
// between points. fit = how much less each point of the stamina stat uses. Below `from` you get slower (legs) and less accurate
// (loose), and the rival makes more mistakes (err), so a rally you keep alive, or a rival you keep running, goes your way in the end.
export const STAMINA = { run: 0.0027, swing: 0.008, lunge: 0.012, dive: 0.045, idle: 0.02, slow: 1.5, rest: 0.4, fit: 0.1, from: 0.5, legs: 0.22, loose: 0.2, err: 0.05 };
// How often the rival plays high: base, and more when stretched, deep in a corner or tired.
export const LIFTS = { base: 0.05, stretched: 0.3, back: 0.12, tired: 0.4 };
// How often the rival plays off another wall: from a back corner at a stretch (times its strength), off the back wall when stretched close to it, and now and then to surprise you.
export const OFF = { corner: 0.35, back: 0.2, show: 0.05 };
// How it answers your high and short balls: play more than `from` of them since your last drive (soft) and it sees the next one
// coming and, reaching it in comfort, attacks it short. read = chance for each one more, up to `most`, for the strongest rival;
// nick = share of those that die in the nick. Drives are never counted, however many you play.
export const READ = { read: 0.45, most: 0.9, nick: 0.35, from: 2 };
// How each of them plays as your rival, on top of their stats. Habits: short, lift, flair = how much more they like a short ball, a high
// ball, a try for the nick; wary = how much less they like to volley, eager = and how much more a weak one does; pace = speed of their shots; back = metres behind the T they wait.
// weak = the ball that troubles them (_weakTo), and what it does: slow = seconds more to react, loose = accuracy lost, err = more mistakes.
// fit = share less that tired legs cost them.
// The advice about each of them (ADVICE in const.js) must stay true: npm test plays it.
export const STYLE = {
  kai:   { wary: -0.26, eager: 0.15, pace: 1.06, short: -0.15, lift: -0.05, weak: 'high', slow: 0, loose: 0.4, err: 0.5, edge: 1.22 },
  mei:   { lean: 1.2, short: 0.1, weak: 'lean', slow: 0.18, loose: 0.3, err: 0.11, edge: 1.3 },
  bruno: { back: 0.6, pace: 1.06, short: -0.25, weak: 'short', slow: 0.08, loose: 0.4, err: 0.15, edge: 1.12 },
  sora:  { pace: 0.95, short: 0.3, wary: 0.08, flair: 0.6, feast: true, weak: 'deep', slow: 0, loose: 0.35, err: 0.13, edge: 1.1 },
  tariq: { short: 0.15, flair: 0.22, weak: 'stretch', slow: 0, loose: 0.1, err: 0.22, edge: 1 },
  mira:  { lift: 0.25, short: -0.1, pace: 0.95, front: 3.2, weak: 'front', slow: 0.32, loose: 0.4, err: 0.2, edge: 1.24 },
  reina: { wary: -0.07, short: 0.05, weak: 'change', slow: 0.05, loose: 0.3, err: 0.1, fit: 1, pace: 1.07, flair: 0.12, edge: 1.06 },
};
export const SPOT = { sharp: WINDOW.perfect, row: 1 };        // row: for a high or a short ball, only so many in a row, also from one rally to the next: they see the same one coming again.
                                                      // only a perfect hit finds the weak spot, in both modes: with 0.15 s a careless player who repeats one shot beat rival 3 too often
// Shots that meet another wall before the front wall. side = how flat a swipe must be to be a boast (its sideways share; about 25 degrees),
// zone = metres from the front wall: a ball that comes back further than this is close enough to the back wall for a swipe down to mean that wall,
// lean = unless the swipe is tilted more than this (about 35 degrees), which still plays it short. from = with the Boast button the stick decides, so from here on.
// safe = share of the usual faults on a badly timed shot off the back wall: it is the shot for a ball that has gone past you.
export const WALL = { side: 0.9, zone: 8, lean: 0.57, from: 6.5, safe: 0.5 };
const viaWall = kind => kind === 'boast' || kind === 'back';
const HEROIC = 1.25;                                 // extra dive reach against a super
const LUNGE = 0.28, DIVE = 0.8, STRETCH = 1.45;      // metres short of the stance: lunge from, dive from, dive limit
// How much better a volley must look than waiting for the bounce: for you, plus more with help on; for the rival, less with skill.
// wild = accuracy a volley costs.
// Where a volley is met, as in real matches: chest to head high, from around the T. lo = never lower, yours = unless you swing early at it on purpose, near = never nearer to the front wall (m); best, ease = height it is liked best at, and so far off costs nothing;
// line = nearer to the front wall than this (m) every metre costs `front`: nobody runs in to scoop up a ball that is about to bounce
export const AIR = { lo: 0.95, yours: 0.6, near: 2, best: 1.45, ease: 0.3, off: 0.6, line: 5.2, front: 0.35 };
// Yours: a little lower and further forward is fine, but the ring asks for a volley less often, or every ring closes the same time after the wall and a blind rhythm wins. SAVE: a ball that will die in the nick you may take anywhere (VOLLEY IT!)
export const MINE = { ...AIR, lo: 0.8, front: 0.1 }, SAVE = { lo: 0.3, near: 0 };
export const WARY = { you: 0.3, help: 0.3, rival: 0.47, skill: 0.1, wild: 0.15 };
// Getting out of the other player's way. body = radius of a body plus the ball, edge = how far outside the line from the ball to
// the corner of the front wall you go, room = distance from where they will swing, path = distance from their run to the ball,
// legs = share of full speed while you are still in the way. see = seconds after your shot until you hurry: later when you timed
// it badly. bend = how far a stick run that stays in the way is turned aside, from the start:
// without that help the thumb gave away a stroke every 7 rallies.
export const CLEAR = { body: 0.3, edge: 0.45, room: 1.5, path: 0.95, legs: 0.9, bend: 0.75, see: { perfect: 0.2, good: 0.35, ok: 0.6 } };
// When the referee stops play. wall = share of the front wall the other player hides from the ball, swing = metres from the ball
// at which their body stops the swing, room = or spoils it, bump = distance between the two bodies at which a run is blocked.
// Anything less is minimal interference and is played on. ahead = ticks before the hit, hold = ticks the racket then stays back,
// see = seconds until the two react to it, wait = seconds until they walk back after a let,
// down = the share they may hide while still down from a dive. lets = most lets in a row, after that play goes on, or a steady rhythm could repeat the same one for ever.
export const CALL = { wall: 0.15, down: 0.4, swing: 0.6, room: 0.85, bump: 0.35, ahead: secs(0.12), hold: secs(0.7), see: 0.24, wait: 1.1, lets: 2 };
// How clear a call was: ten referees judge the same moment by the same rules, each with the limits in CALL moved by up to `spread`, evenly spaced. Five of them settle for a let
// a little sooner than the game does and five a little later, so at least five always come to the call that was made. The call never depends on them.
// Above 0.17 even a let half way between "no room" and "room enough" would divide them. close: up to so many who agree, the screen says it was a close call.
export const PANEL = { spread: 0.12, close: 8 };
const TEN = Array.from({ length: 10 }, (_, k) => PANEL.spread * (k - 4.5) / 4.5);
// The ball on its way back from the front wall. body = distance from the middle of a player that is a touch, both = distance between the two players at which it is a let, top = height of a body, low = of one lying down, clear = how near it may pass:
// a player who sees it coming that close within `see` seconds gives way by up to `step` m/s; a weak rival only `slack` of that.
export const TOUCH = { body: 0.2, both: 0.95, top: 1.6, low: 1, clear: 0.36, see: 0.3, step: 3.5, slack: 0 };
// The target on the wall in swipe mode: half its width and height in metres for each timing, so that nearly every
// shot that is not a fault lands inside. It always lies on the part of the wall that counts: above the tin, between the side walls.
export const AREA = { perfect: { w: 0.6 }, good: { w: 0.65 }, ok: { w: 0.8 }, high: 0.42, low: 0.25 };      // a short shot gets a low strip, a deep one a taller box
const AROUND = [0.7, 0.4, 0.1, -0.3, -0.7, -1];      // other aims to try, as shares of the one you asked for, when a body is in the line of your shot
// For the drawing only, no rule looks at these. FLEX: a ball this far out of reach (m), but further than a lunge, is met in the splits instead of a dive.
// STUNT: now and then an easy ball is played behind the back or, a low one, between the legs: chance for each point of touch.
// What a rival gains above full strength (extra 0..1): share of speed, share fewer mistakes and timing errors, fit = share less that tired legs and the weak spot cost them. Not a quicker start: it would run through your shot on its way to the wall
export const EXTRA = { pace: 0.3, steady: 0.8, fit: 0.75 };
const FLEX = { kai: 1, mei: 1.3, bruno: 0, sora: 1.2, reina: 1.05, tariq: 1.15, mira: 1.3 }, STUNT = 0.03, FINE = { perfect: 1, good: 0.8, ok: 0.35 };
const SNATCH = 0.45;                                 // metres you stretch at most to step in and volley early
const SPARE = 0.1;                                   // seconds the ring tries to leave before the second bounce, for late swings
// Once the ring has closed without a hit the ball hangs: it flies on at this share of its speed while a late swing can still
// reach it, so the racket meets it where it is. time = seconds it hangs if you do not swing, ease = change of speed per second.
export const HANG = { speed: 0.3, time: 0.2, ease: 25 };
const LEAD = secs(0.04);                             // a late swing still needs this long to come through
const TURN = secs(0.12);                             // and a change between forehand and backhand this long
// Stick mode asks one thumb to run and aim while the other hits, so it gets this much help. Tuned with tests/bots.mjs
// until its win rates came close to those of swipe mode.
export const STICK = {
  window: 1.4,                                       // width of the good timing window, times that of swipe mode
  eased: 1,                                          // the same for a shot you held to aim: the game did the running, so it is timed as in swipe mode. At 1.4 holding and letting go at every bounce, blind, won all matches against rival 3
  bend: 0.85,                                        // how far a run in roughly the right direction is bent towards the ball
  stroll: 0.6,                                       // share of full speed at which you drift there with the stick at rest
  lean: 0.2, throw: 7,                               // a press may stretch this far (m) at once, and this much further per second of warning
  first: 0.33, step: 0.35,                           // for so many seconds after the rival's hit no thumb can have reacted, so the game takes the first steps: this share of the run is the game's
  far: 1.6,                                          // a late press never stretches further than this (m)
  spare: 0.3, wary: 0,                            // the same as SPARE; and added to WARY.you, or the spare time would turn half your shots into volleys
  eye: 0.45,                                         // seconds before the ring closes from which you may change hands
  look: 0.35,                                        // seconds ahead in which a press picks the meeting point
  tap: 0.18,                                         // a button let go within so many seconds was a tap: it counts from the touch
  keep: 0.15,                                        // both thumbs come up together: a stick let go within so many seconds before the button still aims a held shot
  lift: 0.8,                                         // Deep with the stick this far forward is a high ball
  push: 0.6, drop: 0.4,                              // a push forward begins above the first and ends below the second
  ahead: 0.5, fresh: 0.2,                            // begun with the ball further ahead than this (m) it was the run there, unless it came within so many seconds of the press
};
export const TIME = { intro: 1, feed: 1, point: 1.7, cheer: 0.85, rivalServe: 1.1, toss: 0.55, let: 1.9, late: secs(0.28), lateVolley: secs(0.2), follow: 0.45, preSwing: 0.6 };

export function makeRng(seed) {                      // mulberry32
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.gauss = sd => sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return next;
}

const CALM = Object.assign(() => 0.5, { gauss: () => 0 });      // the shot as meant, for the target on the wall

// ---------- ball ----------
const newBall = () => ({ x: 0, y: 1, z: 6, vx: 0, vy: 0, vz: 0, n: 0, walls: 0, nick: false, cut: 0 });
function launch(b, x, y, z, v) { b.x = x; b.y = y; b.z = z; b.vx = v.vx; b.vy = v.vy; b.vz = v.vz; b.n = 0; b.walls = 0; b.nick = false; b.cut = v.cut || 0; }

// One tick. Returns the surfaces touched as F bits. b.n counts floor bounces, b.walls counts front wall hits.
function stepBall(b) {
  let f = 0;
  b.x += b.vx * H; b.z += b.vz * H; b.y += b.vy * H - G * H * H / 2; b.vy -= G * H;
  if (b.z < R) { b.z = R; b.vz *= -FRONT.e * (b.cut ? CUT.front : 1); b.vx *= FRONT.m; b.vy *= FRONT.m; b.walls++; f |= F.front; }
  else if (b.z > ZB) { b.z = ZB; b.vz *= -BACK.e; b.vx *= BACK.m; b.vy *= BACK.m; f |= F.back; }
  if (Math.abs(b.x) > XW) { f |= b.x < 0 ? F.left : F.right; b.x = sgn(b.x) * XW; b.vx *= -SIDE.e; b.vy *= SIDE.m; b.vz *= SIDE.m; }
  if (b.y < R) {
    b.y = R;
    if (b.vy > -0.35) { b.vy = 0; b.vx *= 1 - 1.5 * H; b.vz *= 1 - 1.5 * H; }   // rolling
    else {
      b.n++; f |= F.floor;
      if (b.n === 1 && b.walls && XW - Math.abs(b.x) < 0.04) { b.nick = true; f |= F.nick; b.vy = 0.55; b.vx = -sgn(b.x) * 0.35; b.vz *= 0.45; }
      else { b.vy *= -FLOOR.e * (b.cut ? CUT.floor : 1); b.vx *= FLOOR.m; b.vz *= FLOOR.m; }
    }
  }
  return f;
}

// The one rulebook. It referees the rally and also checks planned shots, so the two can never disagree.
// box: 0 in a rally, else the side (-1 | 1) the serve came from. Returns 'tin' | 'out' | 'double' | null.
function referee(b, f, box) {
  if (f & F.front && b.walls === 1) { if (b.y < C.TIN) return 'tin'; if (b.y > C.FRONT_OUT || (box && b.y < C.SERVICE)) return 'out'; }
  if (f & (F.left | F.right) && b.y > sideOut(b.z)) return 'out';
  if (f & F.back && b.y > C.BACK_OUT) return 'out';
  if (f & F.floor) {
    if (!b.walls) return 'tin';                      // never reached the front wall
    if (b.n === 1 && box && (b.x * box > 0 || b.z < C.SHORT)) return 'out';
    if (b.n === 2) return 'double';
  }
  return null;
}

// Flies a shot to its second bounce or its fault. hf, tf: height and time at the front wall; bx, bz, tb: first bounce;
// x2, z2, t: where and when it ends. `path` is optional storage for samples.
const probe = newBall();
export function fly(x, y, z, v, box = 0, path = null) {
  const b = probe, r = { call: null, hx: 0, hf: 0, tf: 0, bx: 0, bz: 0, tb: 0, x2: 0, z2: 0, t: 0, nick: false };
  launch(b, x, y, z, v);
  if (path) path.n = 0;
  for (let k = 0; k < 2400 && !r.call; k++) {
    if (path && k % EVERY === 0) { const i = path.n++; path.x[i] = b.x; path.y[i] = b.y; path.z[i] = b.z; path.up[i] = b.walls; path.b[i] = b.n; }
    const f = stepBall(b);
    if (f & F.front && b.walls === 1) { r.hx = b.x; r.hf = b.y; r.tf = k * H; }
    if (f & F.floor && b.n === 1) { r.bx = b.x; r.bz = b.z; r.tb = k * H; }
    r.call = referee(b, f, box); r.t = (k + 1) * H;
  }
  r.x2 = b.x; r.z2 = b.z; r.nick = b.nick;
  return r;
}

// ---------- shot planner ----------
// No air drag, so for a chosen speed v towards the wall the launch that bounces at (bx, bz) has a closed form.
function solve(x, y, z, bx, bz, v, cut = 0) {
  const t1 = (z - R) / v, t2 = (bz - R) / (FRONT.e * (cut ? CUT.front : 1) * v), k = t1 + FRONT.m * t2;
  const vy = (R - y + G * (t1 * t1 / 2 + FRONT.m * t1 * t2 + t2 * t2 / 2)) / k;
  return { vx: (bx - x) / k, vy, vz: -v, cut, hf: y + vy * t1 - G * t1 * t1 / 2 };
}
// Slower shots arc higher, so front wall height falls as v rises: bisect v until the ball meets the wall inside lo..hi.
function solveBand(x, y, z, bx, bz, v, { lo, hi, cut }) {
  let s = solve(x, y, z, bx, bz, v, cut);
  if (s.hf >= lo && s.hf <= hi) return s;
  const goal = s.hf > hi ? hi - 0.03 : lo + 0.03;
  let a = s.hf > hi ? v : 3, b = s.hf > hi ? 48 : v;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; s = solve(x, y, z, bx, bz, m, cut); if (s.hf > goal) a = m; else b = m; }
  return s;
}
// Back wall first: hard and upwards, below its out line, then the length of the court to height hf on the front wall.
function solveBack(x, y, z, hx, hf, v) {
  const t0 = (ZB - z) / v, t1 = (ZB - R) / (BACK.e * v), k = t0 + BACK.m * t1;
  return { vx: (hx - x) / k, vz: v, vy: (hf - y + G * (t0 * t0 / 2 + BACK.m * t0 * t1 + t1 * t1 / 2)) / k };
}
const SLOPES = [0.85, 0.65, 1.05, 0.5, 1.4, 1.9, 2.6, 3.6];      // metres sideways for each metre forward: the steep ones reach the far wall
// Side wall first, then front wall, dying at the front on the far side.
function solveBoast(x, y, z, side, v, slope, hf) {
  const zw = z - Math.abs(side * XW - x) / slope;
  if (zw < 1) return null;
  const vz = v / Math.hypot(1, slope), t1 = (z - zw) / vz, t2 = (zw - R) / (vz * SIDE.m);
  return { cut: 1, vx: side * slope * vz, vz: -vz, vy: (hf - y + G * (t1 * t1 / 2 + SIDE.m * t1 * t2 + t2 * t2 / 2)) / (t1 + SIDE.m * t2) };
}

// o: { x, y, z, kind, deep, aim (-1..1, sign = side), tight 0..1, pace, nick (bool), box, fault ('tin'|'out'), rng }
// Returns { kind, vx, vy, vz, flight }. Every launch is flown before it is returned; a bad one falls back to something safer.
export function planShot(o) {
  const { x, y, z, rng, box = 0, pace = 1 } = o, loose = 1 - o.tight;
  const short = !o.deep && !viaWall(o.kind), s = SHOTS[short ? 'drop' : o.bolt && o.kind !== 'lob' ? 'bolt' : o.kind === 'high' && z < 4 ? 'lob' : o.kind];      // from the front a high ball has to go right over the rival
  const legal = v => { if (!v) return null; const f = fly(x, y, z, v, box); return f.call === 'double' ? f : null; };
  const done = (kind, v, flight) => ({ kind, vx: v.vx, vy: v.vy, vz: v.vz, cut: v.cut, flight });
  if (o.kind === 'boast') {
    const want = sgn(o.aim), from = Math.round((1 - Math.abs(o.aim)) * 3);      // a smaller aim tries another angle, to get round a body
    if (o.fault) for (const slope of SLOPES) { const v = solveBoast(x, y, z, want, 17, slope, 0.2 + 0.2 * rng()), f = v && fly(x, y, z, v); if (f && f.call === 'tin') return done('boast', v, f); }
    for (const slope of SLOPES.slice(from)) for (const v of [14.5, 12.5, 17, 21]) {
      const b = solveBoast(x, y, z, want, v * Math.sqrt(pace), slope, C.TIN + 0.2 + loose * 0.35), f = legal(b);
      if (f && f.bz < 4.2 && f.hf > C.TIN + 0.08 && f.bx * want < 0 && !f.nick) return done('boast', b, f);
    }
    return planShot({ ...o, kind: 'drop', deep: false });
  }
  if (o.kind === 'back') {
    const hx = clamp(lerp(0.7, 2.2, o.tight) * o.aim + rng.gauss(0.35) * loose, -2.6, 2.6), goal = 1.9 + 0.6 * loose, at = (v, k) => { const t = (ZB - z) / k; return y + v.vy * t - G * t * t / 2; };
    if (o.fault) { const over = rng() < 0.5, k = over ? 22 : 17, v = solveBack(x, y, z, hx, over ? 3 : 0.2, k); if (over) v.vy = Math.max(v.vy, (C.BACK_OUT + 0.3 - y) * k / (ZB - z) + G * (ZB - z) / k / 2); const f = fly(x, y, z, v); if (f.call === 'out' || f.call === 'tin') return done('back', v, f); }
    for (const k of [20, 22, 24, 26, 28, 31]) for (const hf of [goal, goal + 0.4, 0.85]) {
      const v = solveBack(x, y, z, hx, hf, k * Math.sqrt(pace)), f = legal(v);
      if (f && at(v, k * Math.sqrt(pace)) < C.BACK_OUT - 0.08 && f.hf > C.TIN + 0.12 && !f.nick) return done('back', v, f);
    }
    return planShot({ ...o, kind: 'boast', aim: sgn(x) });
  }
  const wide = lerp(1.35, XW - 0.13, o.tight) * o.aim;
  const bx = clamp(wide + rng.gauss(0.32) * loose, -XW + 0.12, XW - 0.12);
  const bz = clamp(lerp(s.loose, s.z, o.tight) + rng.gauss(0.4) * loose, 0.85, 8.4);
  if (o.fault) {
    const t = (z - R) / (s.v * pace), hf = o.fault === 'tin' ? 0.2 + 0.2 * rng() : C.FRONT_OUT + 0.15 + 0.4 * rng();
    const v = { ...solve(x, y, z, bx, bz, s.v * pace), vy: (hf - y + G * t * t / 2) / t }, f = fly(x, y, z, v, box);
    if (f.call === o.fault) return done(o.kind, v, f);
  }
  if (o.nick) for (let i = 0; i < 13; i++) {        // the crack is a few cm wide: nudge the aim until the test flight dies in it
    const v = solveBand(x, y, z, sgn(o.aim) * (XW - 0.03 + 0.012 * (i - 4)), bz, s.v * pace, { ...s, hi: s.hi + 0.25 }), f = legal(v);
    if (f && f.nick) return done(o.kind, v, f);
  }
  for (const [tx, tz, spec] of [[bx, bz, s], [bx * 0.8, (bz + s.loose) / 2, s], [bx * 0.7, 5.6, SHOTS.drive], [bx * 0.5, 7, SHOTS.lob]]) {
    const v = solveBand(x, y, z, tx, tz, spec.v * pace, spec), f = legal(v);
    if (f && f.hf > C.TIN + 0.06 && f.hf < C.FRONT_OUT - 0.06) return done(spec === SHOTS.lob && o.kind !== 'high' ? 'lob' : o.kind, v, f);
  }
  const v = solveBand(x, y, z, 0, 6, 9, SHOTS.lob);  // the tests never get this far
  return done('lob', v, fly(x, y, z, v, box));
}

// Swipe direction to intent. a is the sideways share of the swipe; near vertical keeps the ball on its own side,
// a swipe across the court gets wider with the angle and is full width from 30 degrees. A swipe at a wall plays the ball off that wall: flat for
// the side wall you swipe at, down for the back wall when the ball is close to it.
export function readSwipe(dx, dy, ballX, ballZ = 0) {
  const len = Math.hypot(dx, dy) || 1, a = dx / len, own = sgn(ballX);
  const deep = dy / len > -0.25, m = Math.abs(a);
  const aim = m < 0.2 || sgn(a) === own ? own : sgn(a) * lerp(0.4, 1, clamp((m - 0.2) / 0.3, 0, 1));
  if (m > WALL.side) return { deep: false, aim: sgn(a), wall: 'side' };
  if (!deep && m < WALL.lean && ballZ > WALL.zone) return { deep, aim: aim, wall: 'back' };
  return { deep, aim, wall: '' };
}

const openSide = (own, foeX) => foeX * own > 0.7 ? -own : own;      // for a high ball
// What a swipe asks for. No direction at all is a tap: a high ball, sent to the side the rival has left open.
function intent(dx, dy, ballX, foeX, ballZ) {
  const own = sgn(ballX);
  return dx || dy ? readSwipe(dx, dy, ballX, ballZ) : { deep: true, high: true, aim: openSide(own, foeX), wall: '' };
}

// Share of the front wall, 0..1, that a body at (ox, oz) hides from a ball at (x, z)
export function hides(x, z, ox, oz) {
  const d = Math.hypot(ox - x, oz - z);
  if (d <= CLEAR.body) return 1;
  const a = Math.atan2(ox - x, z - oz), w = Math.asin(CLEAR.body / d), lo = Math.max(a - w, -1.5), hi = Math.min(a + w, 1.5);
  if (lo >= hi) return 0;                             // beside the ball or behind it
  return Math.max(0, Math.min(x + z * Math.tan(hi), C.HW) - Math.max(x + z * Math.tan(lo), -C.HW)) / (2 * C.HW);
}

// ---------- match ----------
const HOLD = -0.07;                                  // an unanswered swing waits here, racket back, until a swipe or the end of the late window
function stance(q, x, z) {                           // where to stand to meet a ball at (x, z) on the side already chosen
  q.sx = clamp(x - (q.side === 'fore' ? 1 : -1) * STANCE.side, -C.HW + 0.35, C.HW - 0.35);
  q.sz = clamp(z + (q.volley && q.y < 1.95 ? STANCE.volley : STANCE.back), 0.6, C.L - 0.35);
}
const body = () => ({ x: 0, z: 0, vx: 0, vz: 0, plan: null, reactAt: 0, busyUntil: 0, swingAt: 0, hold: false, pose: null, poseUntil: 0, turned: NONE, spot: { x: 0, z: 0 }, home: { x: 0, z: 0 }, tried: false, round: false, behind: 0 });
const stroke = kind => kind === 'cross' ? 'drive' : kind === 'high' ? 'lob' : kind === 'back' ? 'boast' : kind;      // the swing that plays this shot
const NONE = -1e9, STILL = { vx: 0, vy: 0, vz: 0 };

export class Match {
  constructor({ control = 'swipe', target = 5, you = 'kai', rival = 'mei', skill = 0.4, extra = 0, seed = 1, assist = 0.5, practice = false, focus = '' } = {}) {
    Object.assign(this, { control, target, practice, focus, skill: clamp(skill, 0, 1), assist: clamp(assist, 0, 1) });
    this.rng = makeRng(seed);
    this.events = []; this.time = 0; this.phase = 'intro'; this.server = practice ? 1 : 0; this.score = [0, 0]; this.rally = 0; this.box = 1;
    this.ball = { x: 0, y: 1, z: 6, vx: 0, vy: 0, vz: 0, visible: true };
    this.players = [you, rival].map(id => ({ id, x: 0, z: 0, vx: 0, vz: 0, face: 0, state: 'ready', swing: null, super: 0, tell: 0, energy: 1, react: '' }));
    this.players[1].tell = clamp(1.25 - 0.9 * this.skill, 0.4, 1);             // how plainly its wind-up shows the shot: better rivals give less away
    this._fancy = makeRng(seed ^ 0x51ed27); this._mood = 1;                    // its own dice, so the drawing never changes a match
    this.cue = null;
    this._cue = { t: 0, total: 0, x: 0, y: 0, z: 0, queued: false, volley: false, perfect: WINDOW.perfect };
    this._b = newBall(); this._e = { x: 0, y: 1.3, z: 0 };                    // the simulated ball; the serve contact point
    this._fed = this._nicks = 0;                                              // practice: balls the partner has sent you, serves too, and how many of them die in the nick
    this._feel = ['', '']; this._felt = [['', ''], ['', '']]; this._low = [1, 1];      // how each player takes the end of this rally, and the last two times; the least stamina each had in it
    this._acc = 0; this._k = 0; this._since = 0;                              // time not yet simulated; tick count; ticks in this phase
    this._flown = 0; this._rate = 1; this._part = 0;                          // the ball's own clock: ticks flown since the last hit, its speed, the share of a tick left over
    this._turn = -1; this._hitK = 0; this._frontT = 0; this._wallK = 0;       // who plays next; tick of the last hit; its seconds to the front wall; tick it got there
    this._serveAt = 0; this._wantServe = false;
    this._path = { n: 0, x: new Float64Array(600), y: new Float64Array(600), z: new Float64Array(600), up: new Uint8Array(600), b: new Uint8Array(600) };
    this._way = { n: 0, x: new Float64Array(600), y: new Float64Array(600), z: new Float64Array(600), up: new Uint8Array(600), b: new Uint8Array(600) }; this._plan = null;
    this._stick = { x: 0, y: 0 }; this._press = { kind: '', at: NONE, from: NONE, high: false, low: false, side: 0, aimed: false, lean: null }; this._was = { x: 0, y: 0, at: NONE }; this._hold = null; this._used = this._fwd = this._toBall = this._bwd = this._toBack = false; this._upAt = this._downAt = NONE; this._lean = 0; this._early = { dx: 0, dy: 0, at: NONE }; this._drag = this._sent = this.goal = null;
    this._live = { super: false, told: false, warned: false, down: 0, soft: 0, weak: false, up: false, last: '', used: '', row: 0, nick: false, high: false, missed: false, by: 0, press: 1, see: 0, bumped: false, agree: 0, touched: false };     // the shot now in the air
    this.calls = !practice; this.call = null; this.give = 0; this.wide = control === 'stick' ? STICK.window : 1; this.step1 = STICK.step; this.weary = 0; this.calm = 1; this._lets = 0; this._spent = [false, false];                                      // is there a referee; the let or stroke being shown; online: share of the wall they may hide on top, because they saw you late. step1: share of the first steps the game runs in stick mode; weary: chance that you hit out or into the tin when quite spent, unless you time it perfectly; calm: how much wider perfect is for that
    const k = this._skill = Math.min(1, this.skill * (practice ? 1 : STYLE[rival]?.edge || 1) / 0.775) ** 2.05;           // strength: gentle at low skill, level with you from 0.775
    const x = this._extra = clamp(extra, 0, 1);                                // on top of full strength, for even matches with somebody who beats the boss: faster, steadier and better timed
    // Everything that differs between the two sides is here; both use the same movement, planner and rules.
    const green = this._green = clamp(1 - this.skill / 0.3, 0, 1);              // a beginner is slower and sloppier than the curve alone allows; gone from skill 0.3
    this._stern = practice ? 0 : clamp((this.skill - 0.25) / 0.2, 0, 1);                      // the first two rivals let a badly timed ball go, the last two do not
    this._c = [
      { ...body(), wary: WARY.you + WARY.help * this.assist + (control === 'stick' ? STICK.wary : 0), react: 0.1 - 0.04 * this.assist, effort: 1, limit: STRETCH * (1 + 0.24 * this.assist), pace: 1, gain: 1 },
      { ...body(), wary: WARY.rival - WARY.skill * k, react: 0.17 - 0.11 * k + 0.14 * green, effort: 0.93 + 0.075 * k - 0.18 * green, limit: STRETCH * (0.92 + 0.26 * k), pace: (0.9 + 0.15 * k + EXTRA.pace * x) * (1 - 0.1 * this.assist), gain: 0.42 + 0.55 * k },
    ];
    const y = this._style = practice ? {} : STYLE[rival] || {}; this._c[1].wary += (y.wary || 0) - (y.eager || 0) * (1 - this._skill); this._c[1].pace *= y.pace || 1; this._guess = 0; this._worn = (1 - EXTRA.fit * x) * (1 - (y.fit || 0));      // _guess: the side it leans to, -1 or 1; _worn: share of the mistakes of tired legs it makes
    this._c.forEach((c, i) => {
      const a = CAST[this.players[i].id];
      c.top = c.max = (5.8 + 0.37 * a.speed) * c.effort; c.acc = 29 + 2.2 * a.speed; c.burn = 1.3 - STAMINA.fit * a.stamina;
      c.power = a.power; c.touch = a.touch; c.limit *= 1 + 0.6 * (a.height - 1.72);
    });
    this._spots();
    this._c.forEach(c => { c.x = c.spot.x; c.z = c.spot.z; });
    this._holdBall(); this._publish();
  }

  // ----- input -----
  swipe(dx, dy) {
    if (this.phase === 'serve') { if (this.server === 0) this._wantServe = true; return; }
    if (this.phase !== 'rally' || this.control !== 'swipe') return;
    const q = this._c[0].plan;
    if (this._turn !== 0) return;
    if (!this._b.walls) { this._early = { dx, dy, at: this.time }; this._sitBack(); return; }
    const v = this._snatch(this.time); if (v) this._take(v);
    if (v || (q && q.reachable)) this._command(0, { ...intent(dx, dy, (v || q).x, this._c[1].x, (v || q).z), at: this.time });
    else if (!q && !this._c[0].tried) this._whiff(0);     // too late: the swing meets air
  }
  // A thumb on its way: where its swipe would send the ball if it let go now. (0, 0) when it has swiped or left the screen.
  aim(dx, dy) { this._drag = dx || dy ? { dx, dy } : null; this.goal = this._goal(); }
  stick(x, y) {
    const l = Math.max(1, Math.hypot(x, y)), c = this._c[0], q = c.plan, old = this._stick; if (Math.hypot(x, y) <= 0.1 && Math.hypot(old.x, old.y) > 0.1) this._was = { x: old.x, y: old.y, at: this.time }; this._stick.x = x / l; this._stick.y = y / l; if (Math.hypot(x, y) > 0.1) this._used = true;
    const fwd = this._stick.y > (this._fwd ? STICK.drop : STICK.push);
    if (fwd && !this._fwd) { this._upAt = this.time; this._toBall = !this._pressed && !this._hold && !(q && q.cmd) && (!q || c.z - q.sz > STICK.ahead); }
    this._fwd = fwd;
    const bwd = this._stick.y < -(this._bwd ? STICK.drop : STICK.push);
    if (bwd && !this._bwd) { this._downAt = this.time; this._toBack = !this._pressed && !this._hold && !(q && q.cmd) && (!q || q.sz - c.z > STICK.ahead); }
    this._bwd = bwd;
  }
  // Is the stick up to ask for a high ball, or only still forward from the run to the ball?
  // Where the stick aims. Letting go of the button settles it, so the thumb may run on at once and the ball still goes where the target was
  get _settled() { return !this._hold && this._press.set; }
  get _aimed() { const s = this._stick, w = this._was; return (!this._hold && this._press.lean) || (this._hold && Math.hypot(s.x, s.y) <= 0.1 && this.time - w.at < STICK.keep ? w : s); }
  get _up() { return this._settled ? this._press.high : this._aimed.y > STICK.lift && (!this._toBall || this._upAt > this._press.from - STICK.fresh); }
  get _down() { return this._settled ? this._press.low : this._aimed.y < -STICK.lift && (!this._toBack || this._downAt > this._press.from - STICK.fresh); }      // the same for the back wall
  // kind: 'deep', 'short' or 'boast'; side: the wall a flick on the glass points at, -1 or 1, else the stick decides
  // when: when it counts from; since: when the button went down; aimed: it was held to aim. A second press keeps the window of the first, or a tap after letting go would widen it
  // high, low: the stick was up or back when the button of a tap went down. Both thumbs may be up again by now
  press(kind, side = 0, when = this.time, since = when, aimed = false, lean = null, high = false, low = false) {
    if (this.phase === 'serve') { if (this.server === 0) this._wantServe = true; return; }
    if (this.phase === 'rally' && this.control === 'stick' && this._turn === 0) { const q = this._c[0].plan, again = this._pressed, at = again ? this._press.at : when, held = aimed || (this._press.aimed && (again || !!(q && q.cmd))); this._press = { kind, at, from: again ? at : since, high: false, low: false, side, aimed: held, lean }; this._press.high = high || this._up; this._press.low = low || this._down; this._press.set = !!lean; if (!this._b.walls || when < this._wallK * H) this._sitBack(when); if (this._b.walls) this._pressTick(); }      // at once, like a swipe: a step later the ball may be past
  }
  // Stick mode, for a button that stays down: from the rival's hit on the game finishes the run and the stick aims, and letting go hits.
  // A quick tap, or a touch with the ring about to close, is a plain press and counts from the touch.
  hold(kind, side = 0) {
    if (this.control !== 'stick' || (this.phase !== 'rally' && this.server === 0)) return this.press(kind, side);      // your own serve goes at once, theirs is a hit to wait for
    const P = this._hold; this._hold = { kind, side, from: this.time, on: false, early: this._turn !== 0, eased: !!P && (P.eased || (P.on && this.time - P.from >= STICK.tap)) }; this._holdTick();      // eased: another button was held until now, so a tap on this one is timed as a held shot
  }
  release(kind) {
    const P = this._hold; if (!P || P.kind !== kind) return;
    const { x, y } = this._aimed; this._hold = null; if (!P.on) return;
    const tap = this.time - P.from < STICK.tap; if (!tap || !P.early) this.press(P.kind, P.side, tap ? P.from : this.time, P.from, !tap || P.eased, tap ? null : { x, y }, tap && P.high, tap && P.low);      // let go right after the rival's hit: it was meant for the ball before
  }
  drop() { this._hold = null; }                      // the finger was taken away by the system, or play is paused: no shot
  get _holding() { return !!this._hold && this._hold.on; }
  get ease() { return this._press.aimed ? Math.min(this.wide, STICK.eased) : this.wide; }      // widens your good timing window
  get held() { return this._press.aimed; }           // your latest shot was held to aim
  _holdTick() {
    const P = this._hold, q = this._c[0].plan; if (!P || this._turn !== 0) return;
    if (!P.on) {
      if (this._pressed || (q && q.cmd)) { this._hold = null; return this.press(P.kind, P.side); }      // a second press changes the shot, not its timing
      if (P.early) P.from = this.time;
      P.on = true; this._press = { kind: P.kind, at: NONE, from: P.from, high: false, low: false, side: P.side, aimed: P.eased }; const { y } = this._stick; P.high = y > STICK.lift && this._up; P.low = y < -STICK.lift && this._down;
      if (this._b.walls && (!q || this._snatch(P.from))) { this._hold = null; return this.press(P.kind, P.side, P.from, P.from, P.eased); }      // the ball is flying past right now: when the finger lifts it would be too late for the volley
      this._press.aimed = true;
    }
    if (q && this.time - P.from < STICK.tap && q.ideal * H - P.from < STICK.tap) { this._hold = null; this.press(P.kind, P.side, P.from, P.from, P.eased); }
  }
  // A volley has to be timed. Asked for before the ball has even reached the front wall, the shot waits for the bounce if it
  // can; otherwise one blind swing at the rival's hit would volley everything and win matches without looking at the ring.
  _sitBack(at = this.time) {
    const c = this._c[0], q = c.plan;
    if (!q || !q.volley || q.cmd || q.ideal * H - at <= WINDOW.good * this.ease) return;
    const f = this._findContact(0, this._k + 1, true);
    if (f && f.reachable) { c.plan = f; this._newSwing(0, f, this._kind(f, { deep: true, aim: 1 })); this._showCue(f); }
  }

  // ----- clock -----
  step(dt) {
    this._acc += clamp(dt, 0, 0.25);
    while (this._acc >= H) { this._acc -= H; this._tick(); }
    this._publish();
  }
  _tick() {
    this._k++; this._since++;
    const t = this._since * H, ph = this.phase;
    if (ph === 'intro') { this._holdBall(); if (t >= TIME.intro) this._toServe(); }
    else if (ph === 'serve') this._serveTick(t);
    else if (ph === 'rally') this._flight(true);
    else if (ph === 'point') {
      this._flight(false);
      if (t >= (this.practice ? TIME.feed : TIME.point)) this._winner() < 0 ? this._toServe() : this._finish();
    } else if (ph === 'let') { this._flight(false); if (t >= TIME.let) this._toServe(); }
    if (this.call && this._since === CALL.hold) this._c.forEach((c, i) => { if (c.hold) { c.hold = false; this.players[i].swing = null; } });     // the striker lowers the racket
    for (let i = 0; i < 2; i++) this._playerTick(i);
    this._separate();
    if (this.phase === 'rally' && this._b.walls) { this._turns(); if (!this._touch(this._live.by)) this._touch(1 - this._live.by); }
    this._hang();
  }
  // Practice has no last point: main.js says when it is over
  end() { this.server = 0; this._turn = -1; this._phase('over'); this._stop(); }
  _finish() { this._phase('over'); this.events.push({ type: 'over', winner: this._winner() }); }
  _phase(p) { this.phase = p; this._since = 0; }
  _winner() {
    const [a, b] = this.score;
    return this._wins(a, b) ? 0 : this._wins(b, a) ? 1 : -1;
  }
  _wins(a, b) { return a >= this.target && (this.target < 11 || a - b >= 2); }   // a short match ends on the target, a full game needs two clear
  get serving() { return this.phase === 'serve' && !!this._serveAt; }      // the ball has been tossed up
  // Who would win the match with the next point: -1 nobody, 0 you, 1 the rival, 2 either
  get matchPoint() {
    const [a, b] = this.score, you = this._wins(a + 1, b), foe = this._wins(b + 1, a);
    return this._winner() >= 0 ? -1 : you && foe ? 2 : you ? 0 : foe ? 1 : -1;
  }

  // ----- serve -----
  _spots() {
    const s = this._c[this.server].spot, r = this._c[1 - this.server].spot;
    s.x = this.box * 2.3; s.z = 6.25; r.x = -this.box * 1.55; r.z = 7.5;
  }
  _toServe() {
    this._phase('serve'); this.call = null; this._low = [1, 1]; this._spent = [false, false]; this._wantServe = false; this._serveAt = 0; this.rally = 0; this._live.soft = 0; this._live.last = '';
    this._spots();
    if (this.matchPoint >= 0) this.events.push({ type: 'matchPoint', who: this.matchPoint });
  }
  _servePoint() { const c = this._c[this.server], e = this._e; e.x = c.x + 0.5; e.z = c.z - 0.4; return e; }
  _holdBall(toss = 0) {                              // in the free hand, then a short toss up to the contact point
    const c = this._c[this.server], b = this._b, e = this._servePoint();
    launch(b, lerp(c.x - 0.28, e.x, toss), lerp(0.98, e.y, toss) + 1.3 * toss * (1 - toss), lerp(c.z - 0.32, e.z, toss), STILL);
  }
  _serveTick(t) {
    const i = this.server, c = this._c[i];
    if (this._serveAt) {
      const left = (this._serveAt - this._k) * H;
      this._holdBall(1 - Math.max(0, left) / TIME.toss);
      if (left <= 0) { this._phase('rally'); this._strike(i, { kind: 'serve', deep: true, aim: -this.box, quality: 'good', gap: 0 }); }
      return;
    }
    this._holdBall();
    const settled = this._c.every(q => Math.hypot(q.x - q.spot.x, q.z - q.spot.z) < 0.12) || t > 2;
    if (!settled || !(i === 0 ? this._wantServe : t >= (this.practice ? 0.4 : TIME.rivalServe))) return;
    this._serveAt = this._k + secs(TIME.toss);
    this._newSwing(i, { ...this._servePoint(), side: 'fore', at: this._serveAt, gap: 0 }, 'serve');
    this.events.push({ type: 'serve', who: i });
  }

  // ----- ball and rules -----
  // One tick of the ball's clock, which runs slow only while it hangs
  _flight(live) {
    this._part += this._rate;
    if (this._part > 1 - 1e-9) { this._part = Math.max(0, this._part - 1); this._flown++; this._ballTick(live); }
  }
  // How fast the ball flies in the tick after k, when it has flown n ticks. q: your contact if you could hit the ball now, else null.
  // It never reaches its second bounce while it hangs, so a swing that comes in that time always finds it.
  _ease(rate, q, k, n, c = this._c[0]) {
    const late = q ? k - q.at : -1, hang = late >= 0 && (q.cmd || late < secs(HANG.time)), step = HANG.ease * H;
    if (!hang) return Math.min(1, rate + step);
    const need = q.cmd ? c.swingAt - k : secs(HANG.time) + LEAD - late, most = Math.max(0, (this._path.n - 2) * EVERY - n) / Math.max(1, need);
    return Math.min(most, Math.max(HANG.speed, rate - step));
  }
  _hang() {
    const c = this._c[0], q = this._turn === 0 ? c.plan : null, b = this._b;
    this._rate = this._ease(this._rate, q && q.reachable && (q.cmd || Math.hypot(b.x - c.x, b.z - c.z) < q.limit + 0.95) ? q : null, this._k, this._flown);
  }
  get _start() { return this._k - this._flown; }     // the tick at which sample 0 of the flight would lie if the ball had never hung
  _ballTick(live) {
    const b = this._b, f = stepBall(b);
    if (!f) return;
    const speed = Math.hypot(b.vx, b.vy, b.vz), { x, y, z } = b;
    for (const wall of WALLS) if (f & F[wall]) this.events.push({ type: 'wall', wall, x, y, z, speed });
    if (f & F.floor) this.events.push({ type: 'floor', x, z, n: b.n, speed });
    if (!live) return;
    if (f & F.nick) this.events.push({ type: 'nick', x, z });
    const by = this._live.by, call = referee(b, f, this.rally === 1 ? this.box : 0);
    if (call === 'tin' || call === 'out') {
      this.events.push(call === 'tin' ? { type: 'tin', x, y } : { type: 'out', x, y, z });
      this._award(1 - by, call);
    }
    // 'miss' = the loser could have reached it but never swung, or swung too late
    else if (call === 'double') {
      const q = this._c[1 - by].plan; if (q && q.reachable && this._k > q.at) this._live.missed = true;     // the ring closed and nobody swung: a miss, not a winner
      if (this._live.bumped) this._show('nolet', 1 - by, 'reach', '', this._live.agree || undefined);
      this._award(by, b.nick ? 'nick' : this._live.super ? 'super' : this._live.missed ? 'miss' : 'winner');
    }
    else if (f & F.front && b.walls === 1) { this._wallK = this._k; this._aim(1 - by); }
  }
  _award(w, reason) {
    if (this.practice) {                             // no score, and the partner always serves
      this.events.push({ type: 'point', winner: w, reason, rally: this.rally, last: false, held: this._holding });
      this._won = w; this.box = -this.box; this.server = 1; this._turn = -1; this._phase('point'); this._stop(); return;
    }
    this.score[w]++; this._lets = 0;
    this.events.push({ type: 'point', winner: w, reason, rally: this.rally, last: this._winner() >= 0, held: this._holding }); this._react(w, reason);
    this.box = w === this.server ? -this.box : 1;
    this.players.forEach(p => { p.energy += (1 - p.energy) * STAMINA.rest; });
    this.server = w; this._turn = -1; this._phase('point');
    this._stop();
  }
  // How both take it (react.js). After the last point they win and lose as ever, and so they do in practice and during the lessons
  _react(w, reason) {
    const on = this.calls && this._winner() < 0, refused = this.call?.call === 'nolet';      // whoever is refused a let asks the referee, as after a stroke against them
    this._feel = this.players.map((p, i) => {
      if (!on) return '';
      const end = r => ending(i === w, refused && i !== w ? 'stroke' : reason, r, this._low[i]), take = choose(end(this.rally), this._felt[i], this.score[i], this.score[1 - i], this.rally, end(0)); this._felt[i] = [take, this._felt[i][0]]; return take;
    });
  }
  _stop() {
    this._press.at = this._early.at = NONE; this._hold = null;
    this._c.forEach((c, i) => { c.plan = null; c.hold = false; if (c.swingAt > this._k) this.players[i].swing = null; });
    this._spots();
  }

  // ----- lets and strokes -----
  // The referee decides from where the other player stands, never from where you aim, so aiming at a body gains nothing.
  // Just before you hit: null, or the call and why. lean: 0 for the game itself; a referee of PANEL who gives a let sooner (+) or later (-) in place of a stroke or of playing on.
  _inWay(i, q, lean = 0) {
    const c = this._c[i], o = this._c[1 - i], s = this.players[i].swing || q, t = Math.max(0, c.swingAt - this._k) * H, ox = o.x + o.vx * t, oz = o.z + o.vz * t, near = Math.hypot(ox - s.x, oz - s.z), more = 1 + lean, less = 1 - lean;
    const fl = near / SHOTS.drive.v;                 // they keep moving while the ball flies to them
    const wall = q.cmd && q.cmd.wall ? 0 : hides(s.x, s.z, ox + o.vx * fl, oz + o.vz * fl);
    if (this._k < this._live.down) return wall > CALL.down * less || near < CALL.swing * more ? ['let', wall > CALL.down * less ? 'wall' : 'swing'] : null;      // nobody loses the point for lying where they saved the ball: play goes round them, or the rally is replayed
    if (c.round && !c.tried && near < CALL.swing * less) return ['stroke', 'swing'];      // no room to swing is a stroke, turned or not (8.13.1)
    if (wall > (CALL.wall + this.give) * (c.tried || c.round ? less : more)) return c.tried ? ['let', 'wall', 'again'] : c.round ? ['let', 'wall', 'turn'] : ['stroke', 'wall'];      // a second try, or after turning: never more than a let (8.11.1)
    if (near < CALL.swing * less) return c.tried ? ['let', 'swing', 'again'] : ['stroke', 'swing'];
    return near < CALL.room * more ? ['let', 'swing'] : null;
  }
  // How many of the ten come to this call? judge(lean): the call of one of them
  _agree(call, judge) { return TEN.filter(lean => judge(lean) === call).length; }
  // Has the ball passed behind the striker from one side to the other? Then they have turned with it.
  _turns() {
    const c = this._c[1 - this._live.by], b = this._b, side = b.z > c.z ? sgn(b.x - c.x) : 0;
    if (side && c.behind && side !== c.behind) c.round = true;
    c.behind = side;
  }
  // The ball, on its way back, touches player i. The shooter was hit by their own shot and loses the rally; so does a striker who runs
  // into it. A let if the two were on top of each other, or if the striker had already swung and could still have played it (9.2).
  _touch(i) {
    const b = this._b, c = this._c[i], L = this._live;
    if (L.touched || b.y > (c.pose === 'dive' && c.busyUntil - this._k > secs(0.2) ? TOUCH.low : TOUCH.top) || Math.hypot(b.x - c.x, b.z - c.z) >= TOUCH.body) return false;
    L.touched = true;
    return this._touched(i);
  }
  _touched(i) {
    const b = this._b, c = this._c[i], L = this._live, s = 1 - L.by, o = this._c[1 - i];
    if (!this.calls || (this.control === 'stick' && !this._used) || (i === 0 && i === s && (this.control === 'swipe' || (c.plan && c.plan.cmd)))) return false;      // in swipe mode the game runs you to the ball, and in stick mode it does once you have pressed, so that is not your fault: play on
    const again = i !== s && this._c[s].tried, q = this._c[s].plan;
    const apart = Math.hypot(o.x - c.x, o.z - c.z), foul = lean => i !== s && !again && q && q.reachable && this._inWay(s, q, lean)?.[0] === 'stroke';      // the shooter stands in the striker's way as well: no let, the point
    if (foul()) this._award(s, 'body');
    else if (again ? q && q.reachable : apart < TOUCH.both) { if (!this._halt(s, ['let', i === s ? 'ran' : 'body', again ? 'again' : ''], this._agree('let', lean => (again ? this._could(q, lean) : apart < TOUCH.both * (1 + lean) && !foul(lean)) && 'let'))) return false; }
    else this._award(again ? i : 1 - i, again ? 'miss' : 'body');
    this._drop(i);
    return true;
  }
  _drop(i) { const b = this._b; this.events.push({ type: 'body', who: i, x: b.x, y: b.y, z: b.z, speed: Math.hypot(b.vx, b.vy, b.vz) }); b.vx *= -0.12; b.vz *= -0.12; b.vy = 0.8; }      // the ball falls off the body
  // On your way to the ball: their body squarely in your path. A let if they were trying to clear, a stroke if they just stood there.
  _blocked(i, q, lean = 0) {
    const c = this._c[i], o = this._c[1 - i], dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), gx = q.sx - c.x, gz = q.sz - c.z, g = Math.hypot(gx, gz);
    const clears = (this._k - this._hitK) * H < 0.5 * (1 + lean) || Math.hypot(o.vx, o.vz) > 1 - lean, less = clears ? 1 - lean : 1 + lean;
    if (d > CALL.bump || g < 0.4 || dx * gx + dz * gz < 0.5 * less * d * g || c.vx * gx + c.vz * gz < g * less) return null;      // the bump is the same for all ten: play stops at the first touch, so it is always at its limit
    return [clears ? 'let' : 'stroke', 'path'];
  }
  // Would a referee who leans that way say that this ball could have been reached?
  _could(q, lean) { return q.gap <= (q.reachable ? Math.max(q.gap, q.limit) : q.limit) * (1 + lean); }
  // How many of the ten say the same of a player who was blocked on the way to the ball: a let or a stroke, or no let because the ball was gone
  _sure(i, q, call) { return this._agree(call, lean => { const b = this._blocked(i, q, lean); return b && this._could(q, call === 'stroke' ? -lean : lean) ? b[0] : 'nolet'; }); }
  _show(call, who, why, more = '', agree) {
    const s = this.players[who].swing, b = this._b, o = this._c[1 - who];
    this.call = { call, who, why, more, agree, x: s ? s.x : b.x, z: s ? s.z : b.z, ox: o.x, oz: o.z };
    this.events.push({ type: 'call', ...this.call });
  }
  _halt(i, [call, why, more], agree) {
    const p = this.players[i], s = p.swing, c = this._c[i], at = c.swingAt;
    if (call === 'let' && ++this._lets > CALL.lets) return false;
    this._show(call, i, why, more, agree);
    if (call === 'stroke') this._award(i, 'stroke'); else {                                            // a let: no point, same server, same box, and a special shot spent in the rally comes back
      this._phase('let'); this._turn = -1; this._stop(); this._react(i, 'let');
      this.players.forEach((a, n) => { if (this._spent[n]) a.super = 1; });
    }
    if (s && (why === 'wall' || why === 'swing')) { p.swing = s; c.swingAt = at; c.hold = true; }      // the swing is held back
    return true;
  }

  // ----- contact planning -----
  // Distance a body covers in t seconds towards (ux, uz), from its present velocity and acceleration limit.
  _run(c, ux, uz, t, top = c.max) {
    if (t <= 0) return 0;
    const v = c.vx * ux + c.vz * uz, ta = Math.max(0, (top - v) / c.acc);
    return t < ta ? v * t + c.acc * t * t / 2 : v * ta + c.acc * ta * ta / 2 + top * (t - ta);
  }
  // Best place to meet the ball between tick `from` and its second bounce, or the least hopeless one: in the air or, with
  // `low`, only after the bounce. Each sample of the flight gets a cost: awkward height, a rushed ring, a long run, a stretch.
  _findContact(i, from, low = false) {
    const c = this._c[i], P = this._path, limit = c.limit * (this._live.super ? HEROIC : 1), wait = Math.max(c.reactAt, c.busyUntil) - this._k, start = this._start;
    const spare = i === 0 && this.control === 'stick' ? STICK.spare : SPARE;
    let air = null, floor = null, airCost = 1e9, floorCost = 1e9;
    const A = i && !this.online ? AIR : MINE, { lo, near } = A === MINE && this._live.nick ? SAVE : A;
    for (let k = Math.max(1, Math.ceil((from - start) / EVERY)); k < P.n - (i ? 0 : 5); k++) {   // for you never right at the second bounce: the ball could not hang there
      const y = P.y[k], flying = !P.b[k];
      if (!P.up[k] || y > 2.35 || (flying ? y < lo || P.z[k] < near : y < R + 0.05) || (low && flying)) continue;
      const x = P.x[k], z = P.z[k], at = start + k * EVERY, t = (at - this._k) * H, run = t - Math.max(0, wait) * H - 0.05;
      const shown = k * EVERY * H, rest = (P.n - 1 - k) * EVERY * H;   // seconds the ring would be on screen; seconds the ball lives on after it
      const over = y > 1.95 && y < 2.3 && flying;    // a lob low enough to smash
      let base = 0.2 * t + (over ? 0 : flying ? A.off * Math.max(0, Math.abs(y - A.best) - A.ease) : y < 0.3 ? 0.4 + (0.3 - y) * 3 : y > 1.4 ? 0.25 : 0.9 * Math.abs(y - 0.7));
      if (flying) base += (over ? 0.1 : c.wary) + A.front * Math.max(0, A.line - z);
      if (shown < 0.6) base += (0.6 - shown) * 3;
      if (z > 9.1) base += (z - 9.1) * 2;
      if (rest < spare) base += (spare - rest) * 8;
      for (let s = -1; s <= 1; s += 2) {             // s = 1: ball on the player's right, forehand
        const sx = clamp(x - s * STANCE.side, -C.HW + 0.35, C.HW - 0.35), sz = clamp(z + (flying && !over ? STANCE.volley : STANCE.back), 0.6, C.L - 0.35);
        if ((x - sx) * s < 0.4) continue;
        const dx = sx - c.x, dz = sz - c.z, d = Math.hypot(dx, dz);
        const gap = d < 0.02 ? 0 : Math.max(0, d - this._run(c, dx / d, dz / d, run));   // metres short of the stance on arrival
        const w = base + d * (over ? 0.2 : 0.1) + gap * 1.1 + (gap > DIVE ? 0.5 : 0) + (gap > limit ? 3 + gap : 0) + (s < 0 ? 0.06 : 0);
        if (w >= (flying ? airCost : floorCost)) continue;
        const q = { at, x, y, z, sx, sz, side: s > 0 ? 'fore' : 'back', gap, volley: flying, reachable: gap <= limit, limit, ideal: at, cmd: null };
        if (flying) { air = q; airCost = w; } else { floor = q; floorCost = w; }
      }
    }
    const best = !floor || airCost < floorCost ? air || floor : floor;
    return (best && best.reachable) || !this._live.nick || low ? best : this._dig(i, from) || best;
  }
  // The last chance on a ball that dies in the nick: just after it lands, sprinting. Null if even that is too far.
  _dig(i, from) {
    const c = this._c[i], P = this._path, start = this._start; let k = 1;
    while (k < P.n && !P.b[k]) k++;
    const at = start + k * EVERY; if (k >= P.n - 3 || at < from) return null;
    const x = P.x[k], z = P.z[k], q = { at, x, y: P.y[k], z, sx: 0, sz: 0, side: x > 0 ? 'fore' : 'back', gap: 0, volley: false, dig: true, reachable: true, limit: c.limit + DIG.reach, ideal: at, cmd: null };
    stance(q, x, z); q.gap = this._short(c, q);
    return q.gap <= q.limit + (i === 0 && this.control === 'stick' ? 1.5 : 0) ? q : null;      // in stick mode the ring shows where to run
  }
  // Metres short of a contact already chosen, if you ran for it from here
  _short(c, q) {
    const dx = q.sx - c.x, dz = q.sz - c.z, d = Math.hypot(dx, dz), wait = Math.max(0, c.reactAt - this._k, c.busyUntil - this._k);
    return d < 0.02 ? 0 : Math.max(0, d - this._run(c, dx / d, dz / d, (q.at - this._k - wait) * H - 0.05, q.dig ? c.max * DIG.sprint : c.max));
  }
  // Commit to a contact and show the cue. Runs when the ball has come off the front wall, and again when a chance went by.
  _aim(i, from = this._k + 1, low = false) {
    const c = this._c[i], old = c.plan, p = this.players[i];
    let q = old;
    if (!old || low || old.at < from || !old.reachable || this._short(c, old) > old.limit + (i === 0 && this.control === 'stick' ? 0 : 0.35)) q = c.plan = this._findContact(i, from, low);
    if (!q) { if (c.hold) p.swing = null; if (i === 0) this.cue = null; return; }
    if (q === old) q.gap = Math.min(q.limit, this._short(c, q));      // a promise already made: the last steps are quicker if they must be
    this._newSwing(i, q, this._kind(q, { deep: true, aim: sgn(q.x) }));
    if (i === 1) { if (q.reachable) this._think(q); return; }
    this._showCue(q);
    if (q.reachable && this._early.at >= this._hitK * H)      // swiped while this ball was still on its way to the wall
      this._command(0, { ...intent(this._early.dx, this._early.dy, q.x, this._c[1].x, q.z), at: this._early.at });
    this._early.at = NONE;
  }
  _showCue(q) { this.cue = q && q.reachable ? this._cue : null; if (q) this._cue.dig = !!q.dig; if (q && q.dig && q.reachable && !this._live.told) { this._live.told = true; this.events.push({ type: 'dig' }); } if (q && q.volley && q.reachable && this._live.nick && !this._live.warned) { this._live.warned = true; this.events.push({ type: 'volleyIt' }); } if (q) this._cue.total = (q.at - this._k) * H; }
  // Swinging well before the ring at a ball still in the air: step in and volley it, if you can get there in comfort.
  // Returns that contact, or null. `at` is when you swung; the ideal moment is when the ball is nearest.
  _snatch(at) {
    const c = this._c[0], q = c.plan, T = this._path, now = this._flown / EVERY, start = this._start;
    if (!q || q.cmd || q.volley || !this._b.walls || this._b.n || q.ideal * H - at <= WINDOW.good * this.ease) return null;
    let ideal = -1, least = 1e9, best = null, cost = 1e9;
    for (let k = Math.max(1, Math.ceil(now - 0.2 / H / EVERY)); k < T.n && k < now + 0.3 / H / EVERY && !T.b[k]; k++) {
      const x = T.x[k], y = T.y[k], z = T.z[k], t = Math.max(0, (k - now) * EVERY * H);
      if (!T.up[k] || y < AIR.yours || z < AIR.near || y > 2.3) continue;
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 0.01, near = d - this._run(c, dx / d, dz / d, t);
      if (near < least) { least = near; ideal = k; }
      const gap = Math.max(0, near - 0.95), w = gap + 0.6 * t;
      const side = Math.abs(x - c.x) < 0.35 ? q.side : x >= c.x ? 'fore' : 'back';
      if (k < now + (side === q.side ? LEAD : TURN) / EVERY || gap > SNATCH || w >= cost) continue;
      cost = w; best = { at: start + k * EVERY, x, y, z, sx: 0, sz: 0, gap, volley: true, reachable: true, limit: c.limit, ideal: 0, cmd: null, side };
    }
    if (best) { best.ideal = Math.min(best.at, start + ideal * EVERY); stance(best, best.x, best.z); }
    return best;
  }
  _take(q) { this._c[0].plan = q; this._newSwing(0, q, 'volley'); }
  _newSwing(i, q, kind) {
    const p = this.players[i], c = this._c[i];
    if (p.swing && c.swingAt > this._k && p.swing.side !== q.side) c.turned = this._k;
    const easy = kind !== 'serve' && !q.volley && q.gap < 0.1 && this._mood < STUNT * c.touch && p.super < 1 && q.y < 1 && q.z > 2.5 && Math.abs(q.x) < 2.5;
    p.swing = { t: 0, kind, side: q.side, x: q.x, y: q.y, z: q.z, reach: clamp(q.gap / STRETCH, 0, 1), super: false, deep: true, fine: 0.8, air: !!q.volley, trick: !easy ? '' : q.side === 'back' && q.y > 0.25 ? 'back' : q.y < 0.5 ? 'legs' : '' };
    c.swingAt = q.at; c.hold = i === 0 && kind !== 'serve';
  }
  _command(i, cmd) {
    const c = this._c[i], q = c.plan, off = a => Math.abs(a.at - q.ideal * H), again = q.cmd;
    if (i === 0 && q.cmd && off(q.cmd) > off(cmd)) cmd = { ...cmd, at: q.cmd.at };   // a second swipe changes the shot, not the timing: no gain from hammering
    q.cmd = cmd; c.hold = false;
    const s = this.players[i].swing;
    if (i === 1) c.swingAt = cmd.whiff ? Math.round(cmd.at / H) : q.at;        // the rival's timing shows in the shot, not in when it is hit
    else {
      if (!again || this._k < q.at) {                // nor can it put off a swing that is already late, which would hold the ball in the air
        const soon = c.swingAt = Math.max(q.at, this._k + LEAD), late = this._meet(c, q, soon);
        if (late) c.swingAt = Math.max(q.at, this._k + this._notice(late.gap));
      }
      this._follow(c, q, c.swingAt);
    }
    if (s) { s.kind = stroke(this._kind(q, cmd)); s.deep = cmd.deep; s.super = this.players[i].super >= 1 && cmd.wall !== 'side'; }
  }
  // Ticks the body needs to bring the racket to a ball this far out of reach: more for a dive, and for a stretch it has not begun
  _notice(gap) {
    if (gap > DIVE && this.control === 'swipe' && this._c[0].plan.gap > DIVE) return secs(-HOLD);      // the dive has begun, only the arm is waiting
    if (gap > DIVE) return secs(0.13 + Math.max(0, gap - 1) * 0.08);
    return this.control === 'stick' ? Math.max(LEAD + secs(Math.max(0, gap - STICK.lean - this._lean / 2) / STICK.throw), this._c[0].turned + TURN - this._k) : LEAD;
  }
  // Keep the racket on the point where a late swing will meet the ball
  _follow(c, q, at) {
    const s = this.players[0].swing, m = s && this._meet(c, q, at);
    if (m) { s.x = m.x; s.y = m.y; s.z = m.z; }
  }
  // Where a swing that lands at tick `at`, after the ring has closed, meets the ball. Null for a swing that is not late.
  _meet(c, q, at) {
    return at > q.at ? this._ahead(q, at, c) : null;
  }
  // Where the ball will be at tick `at` if you hit it no sooner. n: ticks it will have flown
  _ahead(q, at, c = this._c[0]) {
    let part = this._part, rate = this._rate, n = this._flown;
    for (let k = this._k; k < at; k++) { rate = this._ease(rate, q, k, n); part += rate; if (part > 1 - 1e-9) { part = Math.max(0, part - 1); n++; } }
    const P = this._path, i = Math.min(n / EVERY, P.n - 1), a = Math.floor(i), b = Math.min(a + 1, P.n - 1), u = i - a;
    const x = lerp(P.x[a], P.x[b], u), z = lerp(P.z[a], P.z[b], u);
    return { n, x, y: lerp(P.y[a], P.y[b], u), z, gap: Math.max(0, Math.hypot(x - c.x, z - c.z) - 0.95) };
  }
  _quality(q, you) {
    const e = Math.abs(q.cmd.at - q.ideal * H);
    return e <= WINDOW.perfect ? 'perfect' : e <= WINDOW.good * (you ? this.ease : 1) ? 'good' : 'ok';
  }
  // The situation upgrades the shot.
  _kind(q, cmd) {
    if (cmd.wall) return cmd.wall === 'side' ? 'boast' : 'back';
    if (cmd.deep && cmd.high) return q.gap > DIVE ? 'lob' : 'high';
    if (cmd.deep && q.y > 1.9) return 'smash';
    if (cmd.deep && q.gap > DIVE) return 'lob';
    if (q.volley) return 'volley';
    return cmd.deep ? 'drive' : 'drop';
  }

  // ----- striking -----
  // How accurate and how fast a shot will be. Used for the shot itself and for the target on the wall.
  _form(i, h) {
    const c = this._c[i], serve = h.kind === 'serve', boost = !serve && h.kind !== 'boast' && this.players[i].super >= 1, touch = (c.touch - 3) * 0.035;
    const gift = i === 1 && !serve ? Math.max(0, 1 - this._live.press) : 0;
    const tight = boost ? 1 : clamp(TIGHT[h.quality] + touch + GIFT.tight * gift - (serve ? 0 : STAMINA.loose * this._tired(i) * (i ? this._worn : 1)) + (!serve && this._live.high && h.gap < LUNGE ? SETUP : 0) - (i === 1 && this._live.weak ? this._style.loose * (1 - EXTRA.fit * this._extra) : 0) - 0.3 * clamp(h.gap / STRETCH, 0, 1) - (h.air ? WARY.wild : 0), 0.05, 1);   // a volley wins time, not accuracy
    const tempo = this.practice ? 1 : 1 + clamp((this.rally - TEMPO.from) * TEMPO.step, 0, TEMPO.top) + clamp((this.rally - 45) * 0.02, 0, 0.5);      // long rallies speed up, so none lasts for ever
    const pace = PACE[h.quality] * (0.87 + 0.042 * c.power) * c.pace * tempo * (boost ? 1.5 : 1) * (1 + GIFT.pace * gift);
    return { boost, tight, pace };
  }
  _name(kind, aim, x, boost) { if (boost && (kind === 'lob' || kind === 'high')) kind = 'drive'; return kind === 'drive' && aim * x < 0 && Math.abs(x) > 0.4 ? 'cross' : kind; }
  // Where on the front wall shot h is meant to hit from (x, y, z), and how far it may stray: half the width and height of the target
  _spot(x, y, z, h) {
    const { boost, tight, pace } = this._form(0, h), { flight, kind } = this._plan = planShot({ x, y, z, kind: this._name(h.kind, h.aim, x, boost), deep: h.deep, aim: h.aim, tight, bolt: boost, rng: CALM, pace }), deep = h.deep && !viaWall(kind), way = [];      // way: for a shot off another wall, points on its flight to the front wall
    if (viaWall(kind)) { const s = this._plan, W = this._way; fly(x, y, z, s, 0, W); for (let k = 0; k < W.n && !W.up[k]; k += 3) way.push([W.x[k], W.y[k], W.z[k]]); }
    const { w } = AREA[h.quality], up = deep ? AREA.high : AREA.low, side = C.HW - w - 0.06;
    return { x: clamp(flight.hx, -side, side), y: clamp(flight.hf, C.TIN + up + 0.06, C.FRONT_OUT - up - 0.06), w, h: up, deep, way, kind, side: sgn(this._plan.vx) };
  }
  // The target on the front wall, until the ball gets there: in swipe mode from the first move of your thumb, in stick mode while you hold a button.
  // Under a moving thumb it shows a shot made at this moment, so it tightens as the ring closes. set = you have swiped or let go.
  _goal() {
    const stick = this.control === 'stick', on = this._holding; if (this.phase !== 'rally' || (stick && !this._press.aimed) || (on && this.time - this._hold.from < STICK.tap)) return null;      // a button just touched may be a tap, which shows no target
    if (this._turn !== 0) return this._live.by === 0 && !this._b.walls ? this._sent : null;
    const q = this._c[0].plan, e = this._drag || (this._early.at >= this._hitK * H ? this._early : null); if (!q || !q.reachable || (stick && !on && !q.cmd && !this._pressed)) return null;
    if ((this._drag || on) && q.volley && !this._b.walls && q.ideal * H - this.time > WINDOW.good * this.ease) return null;      // a swipe now would wait for the bounce instead (_sitBack)
    const cmd = stick ? on || !q.cmd ? { ...this._order(q), at: on ? this.time : this._press.at } : this._aimNow(q) : e ? { ...intent(e.dx, e.dy, q.x, this._c[1].x, q.z), at: e.at ?? this.time } : q.cmd; if (!cmd) return null;
    if (e && q.cmd && Math.abs(q.cmd.at - q.ideal * H) > Math.abs(cmd.at - q.ideal * H)) cmd.at = q.cmd.at;      // a second swipe keeps the worse timing, as in _command
    const c = this._c[0], s = { ...q, ...this._meet(c, q, q.cmd ? c.swingAt : Math.max(q.at, this._k + LEAD)) };      // a late swing meets the ball further on, from where the body is
    return { ...this._spot(s.x, s.y, s.z, { kind: this._kind(s, cmd), deep: cmd.deep, aim: cmd.aim, quality: this._quality({ cmd, ideal: q.ideal }, true), gap: s.gap, air: q.volley }), set: !this._drag && !on };
  }
  // h: { kind, deep, aim, quality, gap, late, fault }. The ball leaves from where it is now.
  _strike(i, h) {
    const p = this.players[i], c = this._c[i], b = this._b, { x, y, z } = b, L = this._live, serve = h.kind === 'serve', down = (c.pose === 'dive' || c.pose === 'splits') && this._k - c.poseUntil < secs(0.3);      // down: hitting from the floor
    const { boost, tight, pace } = this._form(i, h);
    const luck = boost ? 0.2 : h.quality === 'perfect' ? NICK.base + NICK.touch * c.touch : 0;
    const nick = !h.deep && !viaWall(h.kind) && h.gap < LUNGE && (luck > this.rng() || !!h.kill);
    const shot = (aim, roll = nick) => {
      return planShot({ x, y, z, kind: this._name(h.kind, aim, x, boost), deep: h.deep, aim, tight, nick: roll, bolt: boost, rng: this.rng, pace: serve ? 1 : pace, box: serve ? this.box : 0, fault: boost ? null : h.fault });
    };
    let to = h.aim, s = shot(to), f = fly(x, y, z, s, serve ? this.box : 0, this._path);
    if (!serve && !h.fault) for (const k of AROUND) {      // never through a body: the shot goes round it, and does not come straight back into yours
      if (!this._through(1 - i) && !this._returns(i, h.gap, down)) break;
      s = shot(to = h.aim * k); f = fly(x, y, z, s, 0, this._path);
    }
    if ((i === 1 || this.online) && f.nick && !this._savable(f, boost, 1 - i)) for (const k of [0.9, 0.8, 0.65]) { s = shot(to = h.aim * k, false); f = fly(x, y, z, s, 0, this._path); if (!f.nick) break; }      // a nick you could never get to stays out of the nick
    if (i === 0) this._sent = serve || (this.control === 'stick' && !this._press.aimed) ? null : { ...this._spot(x, y, z, { ...h, aim: to }), set: true };
    this._fire(i, h, s, f, boost, down);
  }
  // The planned shot s, which flies f (its samples are in _path), leaves the racket from where the ball is now.
  _fire(i, h, s, f, boost, down) {
    const p = this.players[i], c = this._c[i], b = this._b, { x, y, z } = b, L = this._live, serve = h.kind === 'serve';
    launch(b, x, y, z, s);
    if (i === 0) { this._press.at = this._early.at = NONE; if (this._hold) { this._hold.on = false; this._hold.early = true; } } else {      // a button still down after another shot was played: it waits for the next ball
      this._fed++; if (f.nick) this._nicks++; }
    this._lean = 0;
    this.rally++; if (!serve) this._spend(i, STAMINA.swing + (h.gap > DIVE ? STAMINA.dive : h.gap > LUNGE ? STAMINA.lunge : 0)); this._turn = 1 - i; this._hitK = this._k; this._flown = this._part = 0; this._rate = 1;
    L.by = i; L.super = boost; L.told = L.warned = false; if (i === 0) L.soft = h.kind === 'high' || !h.deep ? L.soft + (s.kind === 'back' ? 3 : 1) : 0; L.nick = f.nick; L.high = s.kind === 'high' || s.kind === 'lob'; L.missed = L.bumped = L.touched = false; L.see = serve ? CLEAR.see.good : CLEAR.see[h.quality]; L.press = serve || this.practice ? 1 : lerp(PRESSURE[h.quality], 1, Math.max(this._green, clamp((this.rally - 45) / 15, 0, 1)));   // the beginner errs on anything, and so does everyone in a very long rally
    const dive = h.gap > DIVE || down, lunge = h.gap > LUNGE; L.down = h.dig || dive ? this._k + secs(1.1) : 0;
    c.plan = null; c.hold = false; c.swingAt = this._k; c.tried = false;
    if (!down) c.pose = this._reach(i, h.gap, y); c.poseUntil = this._k + secs(dive ? 0.42 : 0.28);
    c.busyUntil = this._k + secs(dive ? 0.95 : lunge ? 0.42 : 0.2);
    if (!p.swing) this._newSwing(i, { x, y, z, side: x >= c.x ? 'fore' : 'back', at: this._k, gap: h.gap }, h.kind);
    Object.assign(p.swing, { kind: stroke(s.kind), x, y, z, reach: clamp(h.gap / STRETCH, 0, 1), super: boost, deep: h.deep, fine: FINE[h.quality] });
    const hit = { type: 'hit', who: i, shot: s.kind, quality: h.quality, super: boost, late: !!h.late, err: h.err, trick: p.swing.trick, air: !!h.air, dig: !!h.dig, nick: f.nick, stretched: lunge, dive, x, y, z, speed: Math.hypot(s.vx, s.vy, s.vz), weak: false, land: f.call === 'double' ? { x: f.bx, z: f.bz } : null }; this.events.push(hit);      // nick: it will die there. weak: it finds the rival's weak spot. land: where it will bounce
    if (boost) { p.super = 0; this._spent[i] = true; }
    else if (!serve && p.super < 1 && !(this.practice && i === 1)) {
      p.super = Math.min(1, p.super + GAIN[h.quality] * c.gain);
      if (p.super >= 1) this.events.push({ type: 'superReady', who: i });
    }
    if (i === 0) this.cue = null;
    // The receiver starts running after a reaction time, before the ring appears.
    this._frontT = f.tf; this._mood = this._fancy();
    const o = this._c[1 - i], Y = this._style; L.weak = i === 0 && this._weakTo(s.kind, h, f);
    if (i === 1) { this._guess = Y.lean ? (this.rng() < 0.5 ? -1 : 1) : 0; L.up = Y.front && z < 4.2; }
    o.reactAt = this._k + secs(o.react + (L.weak ? Y.slow * (Y.lean ? 1 - this._extra : 1) : 0) + (boost ? (i ? STUN.you : STUN.rival) : s.kind === 'smash' ? 0.2 : 0)); o.tried = o.round = false; o.behind = 0;
    o.plan = this._findContact(1 - i, this._k + 1);
    if (i === 0 && !serve && Math.abs(h.err) <= SPOT.sharp && o.plan) { if (Y.weak === 'stretch') L.weak = o.plan.gap > 0.1; else if (Y.weak === 'deep') L.weak = h.deep && !o.plan.volley && o.plan.z > 6.8; }
    hit.weak = L.weak;
    if (i === 1) this._showCue(o.plan);               // the ring starts with the rival's hit, to leave time to read a quick ball
  }
  // Is this shot of yours, flying f, the kind that troubles the rival? Only one hit on time (SPOT), or a blind rhythm would find it too. 'stretch' and 'deep' are known only once it has planned its run.
  _weakTo(kind, h, f) {
    const Y = this._style, o = this._c[1], L = this._live, type = !h.deep ? 'short' : kind === 'high' || kind === 'lob' ? 'high' : 'deep', was = L.last;
    if (h.kind === 'serve') return false; L.last = type; L.row = type === L.used ? L.row + 1 : 1; L.used = type; if (Math.abs(h.err) > SPOT.sharp) return false;
    const fresh = L.row <= SPOT.row;
    return Y.weak === 'high' ? type === 'high' && fresh : Y.weak === 'short' ? type === 'short' && fresh : Y.weak === 'lean' ? Math.abs(o.x) > 0.5 && f.bx * o.x < 0
      : Y.weak === 'front' ? h.deep && o.z < 4.6 : Y.weak === 'change' ? !!was && was !== type : false;
  }
  // Could you still dig out this flight, which dies in the nick?
  _savable(f, boost, i = 0) {
    const c = this._c[i], q = { x: f.bx, y: R, z: f.bz, side: f.bx > 0 ? 'fore' : 'back', volley: false, sx: 0, sz: 0 }; stance(q, q.x, q.z);
    const dx = q.sx - c.x, dz = q.sz - c.z, d = Math.hypot(dx, dz) || 0.01, wait = Math.max(c.react + (boost ? STUN.you : 0), (c.busyUntil - this._k) * H);
    return d - this._run(c, dx / d, dz / d, f.tb - wait - 0.1, c.max * DIG.sprint) <= c.limit + DIG.reach;
  }
  // Does the shot now in _path pass through player i on its way to the front wall?
  _through(i) {
    const P = this._path, o = this._c[i];
    for (let k = 0; k < P.n && !P.up[k]; k++) { const t = k * EVERY * H; if (P.y[k] < 1.75 && Math.hypot(P.x[k] - o.x - o.vx * t, P.z[k] - o.z - o.vz * t) < CLEAR.body) return true; }
    return false;
  }
  // Would this shot come straight back into player i, who has just hit it and cannot get out of the way yet?
  _returns(i, gap, down) {
    const P = this._path, c = this._c[i], end = (gap > DIVE || down ? 0.95 : gap > LUNGE ? 0.42 : 0.2) + 0.15;
    for (let k = 0; k < P.n && k * EVERY * H < end; k++) { const t = (1 - Math.exp(-5 * k * EVERY * H)) / 5; if (P.up[k] && P.y[k] < TOUCH.top && Math.hypot(P.x[k] - c.x - c.vx * t, P.z[k] - c.z - c.vz * t) < TOUCH.clear) return true; }
    return false;
  }
  _whiff(i, dive = false, how = null) {                          // a swing that meets only air
    const c = this._c[i], b = this._b, k = this._k;
    this.events.push({ type: 'miss', who: i, ...how });
    if (!this.players[i].swing) this._newSwing(i, { x: b.x, y: clamp(b.y, 0.3, 1.6), z: b.z, side: b.x >= c.x ? 'fore' : 'back', at: k, gap: 1 }, 'drive');
    c.tried = true; c.hold = false; c.swingAt = k;
    c.pose = dive ? c.pose === 'splits' && k - c.poseUntil < secs(0.3) ? 'splits' : 'dive' : 'swing'; c.poseUntil = k + secs(dive ? 0.5 : 0.3); c.busyUntil = k + secs(dive ? 0.9 : 0.35);
  }
  // Runs every tick for the player whose turn it is, once the cue exists.
  _contactTick(i) {
    const c = this._c[i], q = c.plan;
    if (!q || !this._b.walls) return;
    const late = this._k - q.at, manual = i === 0 && this.control === 'stick', calls = this.calls && (this.control === 'swipe' || this._used), block = calls && this._blocked(i, q);      // no calls until the stick is used: the game placed you, not your thumb
    if (block && q.reachable && this._halt(i, block, this._sure(i, q, block[0]))) return;
    if (block) { const L = this._live; L.agree = q.reachable ? 0 : Math.min(L.bumped ? L.agree : 10, this._sure(i, q, 'nolet')); L.bumped = true; }      // in the way, but of a ball that was gone: no let. agree: when it was closest to a let; 0 = no matter of limits, the lets were used up
    if (calls && q.cmd && !q.cmd.whiff && q.reachable && !q.seen && this._k >= c.swingAt - CALL.ahead) {
      q.seen = true; const call = this._inWay(i, q); if (call && this._halt(i, call, this._agree(call[0], lean => this._inWay(i, q, lean)?.[0]))) return;
    }
    if (!q.reachable) {
      if (late < 0) return;
      c.plan = null;
      if (!c.tried && !manual) this._whiff(i, q.gap < 2.6);       // from further away a dive would look silly
    } else if (q.cmd && this._k >= c.swingAt) {
      const b = this._b, air = b.n === 0, gap = late > 0 ? Math.max(0, Math.hypot(b.x - c.x, b.z - c.z) - 0.95) : q.gap;
      if (q.dig && i === 0 && this._quality(q, true) !== 'perfect') { const err = q.cmd.at - q.ideal * H; this._whiff(0, true, { dig: true, late: err > 0 }); c.plan = null; return; }
      if (q.cmd.whiff || gap > q.limit + 0.3 || b.y > 2.6) { this._whiff(i); this._live.missed = true; this._aim(i, this._k + secs(0.3)); return; }
      const cmd = manual ? this._aimNow(q) : q.cmd, quality = this._quality(q, i === 0);
      const kind = this._kind({ x: b.x, y: b.y, z: b.z, gap, volley: air }, cmd);
      this._strike(i, { kind, deep: cmd.deep, aim: cmd.aim, kill: cmd.kill, quality, gap, air, dig: q.dig, late: q.cmd.at > q.ideal * H, err: q.cmd.at - q.ideal * H, fault: q.dig ? null : this._fault(i, cmd.deep, quality, gap, Math.abs(q.cmd.at - q.ideal * H), kind) });
    } else if (!q.cmd && q.volley && late > (manual ? TIME.late : TIME.lateVolley)) { this._live.missed = true; this._aim(i, this._k + secs(0.04), true); }     // too late for the volley: try for it after the bounce
    else if (!q.cmd && late > TIME.late) { this._live.missed = true; this._aim(i, this._k + secs(0.06)); }
    else if (manual && !q.cmd) this._ready(c, q, this._meet(c, q, this._k) || q);
    else if (i === 0 && late > 0) this._follow(c, q, q.cmd ? c.swingAt : this._k);      // the body follows the ball while it waits for a late swipe
  }
  // ----- stamina -----
  _tired(i) { return clamp((STAMINA.from - this.players[i].energy) / STAMINA.from, 0, 1); }      // 0 until it is half gone, 1 when it is all gone
  _spend(i, n) { if (this.practice) return; const p = this.players[i]; p.energy = clamp(p.energy - (n > 0 ? n * this._c[i].burn : n), 0, 1); }
  _breathe(i) {
    const c = this._c[i], v = Math.hypot(c.vx, c.vz);
    if (this.phase === 'rally') this._spend(i, (v < STAMINA.slow ? -STAMINA.idle : STAMINA.run * v * v) * H);
    c.max = c.top * (1 - STAMINA.legs * this._tired(i));
  }
  // You only ever fault on a badly timed shot: a short one at full stretch, or any once the rally is long. The rival makes errors according to skill.
  _fault(i, deep, quality, gap, off, kind) {
    if (this.practice && i === 1) return null;
    const mine = quality !== 'ok' ? 0 : Math.max(GIFT.slip * this._stern, !deep && gap > DIVE ? 0.2 : 0, this.practice ? 0 : clamp((this.rally - 14) * 0.012, 0, 0.2));
    const p = i === 0 ? mine + (off <= WINDOW.perfect * this.calm ? 0 : this.weary * this._tired(0)) : (lerp(0.029, 0.008, this._skill) * (1 - EXTRA.steady * this._extra) + 0.1 * this._green) * this._live.press * (deep ? 1 : 1.6) * (gap > LUNGE ? 1.8 : 1) + STAMINA.err * this._tired(1) * this._worn + (this._live.weak ? this._style.err : 0) * (1 - EXTRA.fit * this._extra);
    return this.rng() < p * (kind === 'back' ? WALL.safe : 1) ? (deep && this.rng() < 0.5 ? 'out' : 'tin') : null;
  }

  // ----- rival -----
  _think(q) {
    const k = this._skill, rng = this.rng, you = this._c[0], Y = this._style, err = rng.gauss(lerp(0.109, 0.036, k) * (1 - EXTRA.steady * this._extra)) * this._live.press;
    const cmd = { at: q.at * H + err, whiff: err > WINDOW.late, deep: true, aim: 0, wall: '' };
    if (q.dig) cmd.whiff = rng() >= DIG.rival * k;
    if (this.practice) {                             // hit cleanly but not tightly, to either side
      Object.assign(cmd, { at: q.at * H + 0.12, whiff: false, deep: rng() > 0.12, high: rng() < 0.15, aim: (rng() < 0.5 ? -1 : 1) * lerp(0.3, 0.85, rng()) });
      if (this.focus === 'nick' && rng() < (this._nicks * 2 <= this._fed ? FEED.due : FEED.not)) { cmd.deep = cmd.high = false; cmd.kill = true; cmd.aim = sgn(cmd.aim); }      // a try for the nick; _strike sees to it that you can get there
      this._command(1, cmd); return;
    }
    if (rng() < 0.42 * (1 - k)) cmd.aim = (rng() - 0.5) * 1.1;        // straight back through the middle
    else {
      let best = -1e9;
      for (const deep of [true, false]) for (const side of [-1, 1]) {
        const d = Math.hypot(side * 2.3 - you.x - you.vx * 0.25, (deep ? 8.3 : 2) - you.z - you.vz * 0.25);
        const leg = deep ? (q.z + 8) / 13 + 0.15 : q.z / 7.5 + 0.55;  // seconds you would have
        const v = d / 5 - leg - (deep ? 0 : 0.12 + 0.5 * q.gap - (Y.short || 0)) + rng.gauss(0.6 - 0.5 * k);
        if (v > best) { best = v; cmd.deep = deep; cmd.aim = side; }
      }
      const off = q.gap > LUNGE && q.z > 7.5 ? (Math.abs(q.x) > 2.1 && rng() < OFF.corner * k ? 'side' : q.z > WALL.zone && rng() < OFF.back ? 'back' : '') : q.z > WALL.zone && rng() < OFF.back / 3 ? 'back' : q.gap < LUNGE && q.z > 5 && Math.abs(q.x) > 1.2 && rng() < OFF.show ? 'side' : '';
      if (off) { cmd.deep = false; cmd.wall = off; cmd.aim = sgn(q.x); }
    }
    const L = LIFTS;
    if (cmd.deep && !cmd.wall && rng() < L.base + (Y.lift || 0) + (q.gap > LUNGE ? L.stretched : 0) + (q.z > 7.5 ? L.back : 0) + L.tired * this._tired(1)) { cmd.high = true; if (Math.abs(cmd.aim) < 1) cmd.aim = sgn(cmd.aim || q.x); }
    const gift = Math.max(0, 1 - this._live.press);
    if (q.gap < LUNGE && rng() < GIFT.kill * gift * this._stern) { cmd.deep = cmd.high = false; cmd.kill = rng() < GIFT.nick; cmd.wall = ''; cmd.aim = you.x > 0 ? -1 : 1; }
    else if (q.gap < LUNGE && !q.dig && rng() < Math.min(READ.most, READ.read * (this._live.soft - READ.from)) * (0.3 + 0.7 * k)) { cmd.deep = cmd.high = false; cmd.kill = rng() < READ.nick; cmd.wall = ''; cmd.aim = you.x > 0 ? -1 : 1; }
    else if (Y.flair && !q.dig && !cmd.wall && (!Y.feast || this._live.last === 'short') && rng() < Y.flair * (0.4 + 0.6 * k)) { cmd.deep = cmd.high = false; cmd.kill = rng() < READ.nick; cmd.aim = you.x > 0 ? -1 : 1; }
    if (cmd.whiff) cmd.at = q.at * H + 0.06;
    this._command(1, cmd);
  }

  // ----- stick mode -----
  get _pressed() { return this._press.at >= this._hitK * H; }       // a press is waiting for its ball
  _stickAim(ballX) {
    const x = this._aimed.x, own = sgn(ballX), side = sgn(x), m = Math.abs(x);
    const high = this._press.high || this._up;       // a short tap counts too: the stick may be back before the ball is hit
    return { aim: m < 0.25 ? high ? openSide(own, this._c[1].x) : own : side === own ? own : side * clamp(m * 1.4, 0.4, 1), wall: '', high };
  }
  // What the waiting press asks for at the ball q. Boast: the stick picks the wall, the nearest one if it is at rest, the back wall if it is pulled back.
  _order(q, rest = sgn(q.x)) {
    const P = this._press, x = this._aimed.x, side = P.side || (Math.abs(x) < 0.25 ? rest : sgn(x));
    if (P.kind !== 'boast') return { deep: P.kind !== 'short', ...this._stickAim(q.x) };
    return { deep: false, wall: !P.side && (P.low || this._down) && q.z > WALL.from ? 'back' : 'side', aim: side };
  }
  // The shot you asked for, aimed where the stick points now. Only one off the back wall is settled by the press.
  _aimNow(q) { return q.cmd.wall === 'back' ? q.cmd : { ...q.cmd, ...(q.cmd.wall ? this._press.kind === 'boast' && this._order(q, q.cmd.aim) : this._stickAim(q.x)) }; }
  // Until you press, the racket is ready on the ball's side. The body leans out to a distant ball only as the ring closes,
  // and only while you are running at it.
  _ready(c, q, at) {
    const dx = at.x - c.x, dz = at.z - c.z, d = Math.hypot(dx, dz) || 0.01, left = (q.at - this._k) * H;
    const want = left < 0.22 && (c.vx * dx + c.vz * dz) / d > 1.5 ? clamp(d - 1, 0, 1) : 0;
    this._lean += clamp(want - this._lean, -STICK.throw * H, STICK.throw * H);
    const s = this.players[0].swing; if (!s) return;
    if (left < STICK.eye) this._grip(q, at.x - c.vx * Math.max(0, left) * 0.5);      // from where you will be, not where you are, so the change comes early
    const k = Math.min(1, (1 + this._lean) / d);
    s.x = c.x + dx * k; s.y = at.y; s.z = c.z + dz * k; s.reach = this._lean / STRETCH;
  }
  // Your thumb may have run you past the ball: change hands once it is clearly on the other side
  _grip(q, x) {
    const c = this._c[0], s = this.players[0].swing;
    if ((x - c.x) * (q.side === 'fore' ? 1 : -1) > -0.35) return;
    q.side = q.side === 'fore' ? 'back' : 'fore'; stance(q, q.x, q.z); if (s) { s.side = q.side; c.turned = this._k; }
  }
  // A press counts from the rival's hit on, like a swipe. It waits until the ring is about to close, then takes the
  // closest meeting point around that moment, or the first one you can reach.
  _pressTick() {
    const P = this._press, c = this._c[0], T = this._path, plan = c.plan, start = this._start;
    if (!this._pressed || !this._b.walls || (plan && plan.cmd)) return;
    const v = P.at >= this._wallK * H ? this._snatch(P.at) : null;
    if (v) { this._take(v); this._command(0, { ...this._order(v), at: P.at }); P.at = NONE; return; }
    if (plan && plan.dig) {                          // no other meeting point will do, and you must be close enough
      if ((plan.at - this._k) * H < STICK.look && this._short(c, plan) <= plan.limit) { this._command(0, { ...this._order(plan), at: P.at }); P.at = NONE; }
      return;
    }
    const ideal = plan ? plan.ideal : this._k, late = plan && this._k + LEAD > plan.at && this._meet(c, plan, this._k + LEAD);
    if (late && late.gap <= Math.min(plan.limit, STICK.far)) {   // late, but the ball is still here; a stretch takes the body a moment longer
      this._grip(plan, late.x);
      this._command(0, { ...this._order(late), at: P.at }); P.at = NONE; return;
    }
    if (plan && plan.reachable && (ideal - this._k) * H > STICK.look) return;
    let best = null, cost = 1e9;
    for (let k = Math.max(1, Math.min(Math.ceil((this._flown + LEAD) / EVERY), Math.max(T.n - 2, Math.ceil(this._flown / EVERY)))); k < T.n && (start + k * EVERY - this._k) * H <= STICK.look; k++) {
      const x = T.x[k], y = T.y[k], z = T.z[k], at = start + k * EVERY, t = (at - this._k) * H;
      const gap = Math.max(0, Math.hypot(x - c.x - c.vx * t * 0.8, z - c.z - c.vz * t * 0.8) - 0.95);
      const side = plan && Math.abs(x - c.x) < 0.35 ? plan.side : x >= c.x ? 'fore' : 'back', turn = plan && side !== plan.side ? TURN : 0;   // no change of hands for a ball at the body
      if (y > 2.45 || y < R + 0.01 || gap > c.limit || at - this._k < Math.max(turn, this._notice(gap))) continue;
      const w = gap + Math.abs(at - ideal) * H * 1.5 + (T.b[k] ? 0 : 0.2);
      if (w >= cost) continue;
      cost = w;
      best = { at, x, y, z, sx: 0, sz: 0, gap, volley: !T.b[k], reachable: true, limit: c.limit, ideal, cmd: null, side };
    }
    if (!best) return;
    stance(best, best.x, best.z);
    c.plan = best; this._newSwing(0, best, 'drive');
    this._command(0, { ...this._order(best), at: P.at });
    P.at = NONE;
  }

  // ----- movement -----
  _playerTick(i) {
    const c = this._c[i], p = this.players[i], ph = this.phase, k = this._k, t = this._since * H, mine = ph === 'rally' && this._turn === i;
    const manual = i === 0 && this.control === 'stick'; this._breathe(i);
    // The racket goes back before the cue shows, so the animation always has its 0.45 s.
    if (mine && c.plan && !p.swing && !this._b.walls && (c.plan.at - k) * H < TIME.preSwing) this._newSwing(i, c.plan, this._kind(c.plan, { deep: true, aim: 1 }));
    if (mine && manual) { this._holdTick(); this._pressTick(); if (!c.plan && !c.tried && this._b.walls && k % 24 === 0) this._aim(0); }
    if (mine) this._contactTick(i);
    if (k < c.busyUntil && c.pose !== 'swing') this._brake(c, 5);
    else if (this._cheering(t) || (ph === 'let' && t < CALL.wait)) this._brake(c, 7);
    else if (ph !== 'rally') this._goto(c, c.spot.x, c.spot.z, c.max * 0.85);
    else {
      const slow = k < c.busyUntil ? 0.45 : 1, q = mine && k >= c.reactAt ? c.plan : null;
      if (q && (!manual || q.cmd || this._pressed || this._holding)) this._chase(c, q);   // after a press the game finishes the run and the stick only aims
      else if (manual && !mine && this._used && (Math.hypot(this._stick.x, this._stick.y) <= 0.1 || (this._hold && this.time - this._hold.from >= STICK.tap))) { const home = this._home(i); this._goto(c, home.x, home.z, slow * (home.busy ? c.top * CLEAR.legs : c.max * LEGS.you)); }   // let go of the stick, or it only aims because a button is held: back to the T, as in swipe mode. Not for a thumb that has never moved: then a blind rhythm would beat rival 3
      else if (manual) this._steer(c, q, mine ? slow : slow * LEGS.you);
      else if (mine && k < c.reactAt) this._brake(c, 6);           // reading the shot
      else { const home = this._home(i); this._goto(c, home.x, home.z, slow * (mine ? c.max * 0.6 : home.busy ? c.top * CLEAR.legs : c.max * (i ? LEGS.rival : LEGS.you))); }      // tired or not, you get out of the way as fast as ever
    }
    this._dodge(i); this._pose(i, ph, t, mine);
  }
  _goto(c, x, z, max, ease = 0) {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), v = d < 0.015 ? 0 : Math.min(max, Math.sqrt(2 * c.acc * d) * 0.9 + ease);
    this._drive(c, d ? dx / d * v : 0, d ? dz / d * v : 0, max > c.max ? 3 : 1);
  }
  _drive(c, vx, vz, grip = 1) {
    const ax = vx - c.vx, az = vz - c.vz, a = Math.hypot(ax, az), k = a > c.acc * grip * H ? c.acc * grip * H / a : 1;
    c.vx += ax * k; c.vz += az * k; c.x += c.vx * H; c.z += c.vz * H;
    this._fence(c);
  }
  _brake(c, k) { c.vx *= 1 - k * H; c.vz *= 1 - k * H; c.x += c.vx * H; c.z += c.vz * H; this._fence(c); }
  _fence(c) {
    if (Math.abs(c.x) > C.HW - 0.33) { c.x = sgn(c.x) * (C.HW - 0.33); c.vx = 0; }
    if (c.z < 0.55 || c.z > C.L - 0.33) { c.z = clamp(c.z, 0.55, C.L - 0.33); c.vz = 0; }
  }
  _chase(c, q) {
    const late = c === this._c[0] && this._meet(c, q, this._k);
    if (late) stance(q, late.x, late.z);             // stay with the ball through the late window
    this._goto(c, q.sx, q.sz, this._rush(c, q), 0.6);
  }
  // Top speed for this ball. A lunge or dive step may briefly beat running speed, which keeps the promise made by the cue.
  _rush(c, q) {
    const left = (q.at - this._k) * H, waiting = !q.cmd && c === this._c[0] && (this._pressed || this._holding);    // pressed, but not there yet
    if (q.dig) return clamp((Math.hypot(q.sx - c.x, q.sz - c.z) - DIVE) / Math.max(left, 0.1), c.max, c.max * DIG.sprint);
    if (!q.reachable || left >= 0.3 || (left <= 0 && !waiting)) return c.max;
    return clamp((Math.hypot(q.sx - c.x, q.sz - c.z) - q.limit * 0.9) / Math.max(left, 0.1), c.max, c.max * 1.45);
  }
  // Your thumb decides. A run in roughly the right direction is bent towards the spot beside the ball and eases off there;
  // with the stick at rest you stroll to it; a run the other way is left alone.
  _steer(c, q, slow) {
    const { x, y } = this._stick, m = Math.hypot(x, y);
    let vx = x * c.max * slow, vz = -y * c.max * slow;
    const dx = q ? q.sx - c.x : 0, dz = q ? q.sz - c.z : 0, d = Math.hypot(dx, dz), first = q && this._used && (this._k - this._hitK) * H < STICK.first;
    if (d > 0.02) {
      const ux = dx / d, uz = dz / d, along = m > 0.1 ? (x * ux - y * uz) / m : 0, top = along > 0.5 ? this._rush(c, q) : c.max, v = Math.min(top * slow, d * 6);
      if (m <= 0.1) { vx = ux * v * STICK.stroll; vz = uz * v * STICK.stroll; }
      else {
        const w = STICK.bend * (0.6 + this.assist) * Math.max(clamp(along * 1.6, 0, 1), clamp(1.2 - d, 0, 0.8)), k = clamp(w, 0, 0.95);
        vx = lerp(vx, ux * v * m, k); vz = lerp(vz, uz * v * m, k);
      }
      if (first) {
        const run = Math.min(c.max * slow, d * 6); vx = lerp(vx, ux * run, this.step1); vz = lerp(vz, uz * run, this.step1);
      }
    }
    const home = this._turn === 1 ? this._home(0) : null;
    if (home && home.busy) {                         // in the rival's way: your run is bent towards open floor
      const hx = home.x - c.x, hz = home.z - c.z, h = Math.hypot(hx, hz) || 1, v = Math.min(c.top * slow * (m > 0.1 ? CLEAR.legs / LEGS.you : 1), h * 6);
      vx = lerp(vx, hx / h * v, CLEAR.bend); vz = lerp(vz, hz / h * v, CLEAR.bend);
    }
    this._drive(c, vx, vz, d && Math.hypot(vx, vz) > c.max * 1.02 ? 3 : 1);
  }
  // The T, moved out of the way of the player who is about to hit: off their run to the ball, away from their swing, and out of
  // the triangle between the ball and the front wall. `busy` is set while you are still in the way, so you hurry.
  _home(i) {
    const c = this._c[i], r = c.home, o = this._c[1 - i], q = this._turn === 1 - i ? o.plan : null;
    r.x = C.T.x; r.z = C.T.z + 0.2; r.busy = false;
    if (i === 1) {                                    // where this rival likes to wait, easy to see; never where it would be in your way, nor deep behind a ball it would have to cross in front of
      const Y = this._style, z = this._live.up ? Y.front : r.z + (Y.back || 0), free = x => !q || ((!Y.back || c.z < q.z - 0.5) && !hides(q.x, q.z, x, z) && Math.hypot(x - q.sx, z - q.sz) > CLEAR.room + 0.2), x = r.x + (Y.lean || 0) * (1 - 0.5 * this._extra) * this._guess;
      if (free(x)) { r.x = x; r.z = z; } else if (Y.lean && free(-x)) { r.x = -x; this._guess *= -1; }      // a lean that would block you goes to the other side
    }
    if (!q) return r;
    const wait = (this._k - this._hitK) * H < (i === 0 && this.control === 'stick' ? 0 : this._live.see);
    const lx = q.sx - o.x, lz = q.sz - o.z, L = Math.hypot(lx, lz);
    const off = (x, z) => { const u = L > 0.3 ? clamp(((x - o.x) * lx + (z - o.z) * lz) / L / L, 0, 1) : 1; return [x - o.x - lx * u, z - o.z - lz * u]; };
    const push = (dx, dz, want) => { const d = Math.hypot(dx, dz); if (d >= want) return; r.x += (d > 0.1 ? dx / d : r.x > c.x ? -1 : 1) * (want - d); r.z += (d > 0.1 ? dz / d : 0) * (want - d); };
    push(...off(r.x, r.z), CLEAR.path); push(r.x - q.sx, r.z - q.sz, CLEAR.room);
    if (q.z > r.z) {
      const u = (q.z - r.z) / q.z, lo = lerp(q.x, -C.HW, u) - CLEAR.edge, hi = lerp(q.x, C.HW, u) + CLEAR.edge;
      if (r.x > lo && r.x < hi) r.x = c.x - lo < hi - c.x ? lo : hi;      // the side you are already on
    }
    const left = (q.at - this._k) * H, [ex, ez] = off(c.x, c.z), d = Math.hypot(ex, ez), cross = L > 0.6 && d > 0.05 && ((c.x - o.x) * lx + (c.z - o.z) * lz) > 0;
    if (cross && d < CLEAR.path * 1.5 && (lx * ez - lz * ex) * (lx * (r.z - o.z) - lz * (r.x - o.x)) < 0) {      // the way back crosses their run: step aside and let them through first
      const k = Math.max(0, CLEAR.path - d) / d, nx = c.x + ex * k, nz = c.z + ez * k;
      if (left > 0.6 || hides(q.x, q.z, nx, nz) <= CALL.wall / 2) { r.x = nx; r.z = nz; }      // but near the hit never into the line of their shot
    }
    r.x = clamp(r.x, 0.4 - C.HW, C.HW - 0.4);
    if (i === 0 && this.control === 'swipe' && Math.abs(r.x) > C.HW - 0.33 - TOUCH.clear) {      // against a side wall there is nowhere to step aside: if your own shot comes back along it, wait on the inside
      const P = this._path;
      for (let k = Math.ceil(this._flown / EVERY); k < P.n; k++) if (P.up[k] && P.y[k] < TOUCH.top && Math.abs(P.z[k] - r.z) < 0.25 && P.x[k] * r.x > 0 && Math.abs(P.x[k] - r.x) < TOUCH.clear) { r.x = P.x[k] - sgn(r.x) * (TOUCH.clear + 0.05); break; }
    }
    const far = Math.hypot(r.x - c.x, r.z - c.z), go = Math.min(1, c.top * CLEAR.legs * (left + 0.05) / (far || 1)), now = hides(q.x, q.z, c.x, c.z);
    if (left < 0.6 && hides(q.x, q.z, c.x + (r.x - c.x) * go, c.z + (r.z - c.z) * go) > Math.max(CALL.wall / 2, now)) {      // too late to cross in front of them: stay where you are, clear of the swing
      const bx = c.x - q.x, bz = c.z - q.z, b = Math.hypot(bx, bz) || 0.01, out = Math.max(0, CALL.room + 0.15 - b) / b; r.x = clamp(c.x + bx * out, 0.4 - C.HW, C.HW - 0.4); r.z = c.z + bz * out;
    }
    r.busy = !wait && (hides(q.x, q.z, c.x, c.z) > 0 || d < CLEAR.path || Math.hypot(c.x - q.x, c.z - q.z) < CLEAR.room);
    return r;
  }
  // The ball is about to come through player i: half a step aside or a moment's wait, and it goes past. Nobody gives way while down.
  _dodge(i) {
    const c = this._c[i], P = this._path, L = this._live, q = this._turn === i ? c.plan : null, start = this._start, now = this._flown / EVERY;
    if (this.phase !== 'rally' || L.touched || (this._k < c.busyUntil && c.pose !== 'swing')) return;
    let near = TOUCH.clear, dx = 0, dz = 0, at = 0;
    for (let k = Math.max(1, Math.ceil(now)); k < P.n && (k - now) * EVERY * H < TOUCH.see; k++) {
      if (q && q.reachable && start + k * EVERY >= q.at) break;      // the ball they are about to hit
      if (!P.up[k] || P.y[k] > TOUCH.top) continue;
      const t = (k - now) * EVERY * H, x = c.x + c.vx * t - P.x[k], z = c.z + c.vz * t - P.z[k], d = Math.hypot(x, z);
      if (d < near) { near = d; dx = x; dz = z; at = t; }
    }
    if (near >= TOUCH.clear) return;
    if (near < 0.03) { dx = -this._b.vz; dz = this._b.vx; }      // dead centre: to one side of its line
    const d = Math.hypot(dx, dz) || 1, v = Math.min(TOUCH.step * (i ? lerp(TOUCH.slack, 1, this._skill) : 1), (TOUCH.clear - near) / Math.max(at, 0.03)) * H / d;
    c.x += dx * v; c.z += dz * v; this._fence(c);
  }
  _separate() {
    const [a, b] = this._c, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01;
    if (d > 0.95) return;
    const push = (0.95 - d) * 14 * H, ux = d > 0.02 ? dx / d : 1, uz = d > 0.02 ? dz / d : 0;
    if (this._turn !== 0) { a.x -= ux * push; a.z -= uz * push; this._fence(a); }   // only the player who is not about to hit gives way
    if (this._turn !== 1) { b.x += ux * push; b.z += uz * push; this._fence(b); }
  }
  _cheering(t) { return this.phase === 'over' || (this.phase === 'point' && (t < TIME.cheer || this._winner() >= 0)); }
  _reach(i, gap, y) { return gap <= DIVE ? gap > LUNGE ? 'lunge' : 'swing' : gap < FLEX[this.players[i].id] && y < 1 ? 'splits' : 'dive'; }
  _pose(i, ph, t, mine) {
    const c = this._c[i], p = this.players[i], k = this._k, v = Math.hypot(c.vx, c.vz), q = c.plan;
    const left = q ? (q.at - k) * H : 9;
    if (mine && q && left < 0.28 && left > 0 && (i === 1 || this.control === 'swipe' || q.cmd)) {
      const r = this._reach(i, q.gap, q.y); c.pose = r === 'dive' && c.pose === 'splits' && k <= c.poseUntil ? 'splits' : r;      // no change of mind on the way down
      c.poseUntil = Math.max(k, c.swingAt) + 2;
    }
    if (ph === 'rally' && p.energy < this._low[i]) this._low[i] = p.energy;
    // On a call the racket is drawn back first and play stands still, so that you see why. Only then does anybody react
    const take = (ph === 'point' && this._cheering(t)) || (ph === 'let' && t < CALL.wait) ? this._feel[i] : '', wait = take && this.call && this.call.call !== 'nolet' && t < CALL.see;
    p.react = wait ? '' : take;
    p.state = this._cheering(t) && !wait ? ((this.practice && ph === 'point' ? this._won : this.server) === i ? 'win' : 'lose')
      : ph === 'serve' && this.server === i && (this._serveAt || v < 0.4) ? 'serve'
      : k < c.poseUntil ? c.pose : k < c.busyUntil && c.pose !== 'swing' ? 'recover' : v > 0.7 ? 'run' : 'ready';
    // Look at the ball, turn into a run, turn side-on to hit.
    const b = this._b, s = p.swing;
    let want = clamp(Math.atan2(b.x - c.x, Math.max(0.8, c.z - b.z)), -0.9, 0.9);
    if (s && s.t > -0.35 && s.t < 0.2) want = s.side === 'fore' ? 0.75 : -0.75;
    else if (p.state === 'run' && v > 1.5) want = Math.atan2(c.vx, -c.vz) * 0.85;
    let d = want - p.face; d = Math.atan2(Math.sin(d), Math.cos(d));
    p.face += clamp(d * 11 * H, -13 * H, 13 * H);
    p.face = Math.atan2(Math.sin(p.face), Math.cos(p.face));
  }

  // ----- public view: internal state carried forward by the part of a tick not yet simulated, so slow motion stays smooth -----
  _publish() {
    const a = this._acc, b = this._b, B = this.ball, moving = this.phase === 'rally' || this.phase === 'point' || this.phase === 'let' || this.phase === 'over', k = moving ? this._part * H + a * this._rate : 0, w = moving ? this._rate : 1;
    this.time = this._k * H + a;
    B.vx = b.vx * w; B.vy = b.vy * w; B.vz = b.vz * w;
    B.x = clamp(b.x + b.vx * k, -XW, XW); B.y = Math.max(R, b.y + b.vy * k); B.z = clamp(b.z + b.vz * k, R, ZB);
    B.visible = this.phase !== 'over' && !((this.phase === 'point' || this.phase === 'let') && this._since * H > 1.25);
    for (let i = 0; i < 2; i++) {
      const p = this.players[i], c = this._c[i], s = p.swing;
      p.x = c.x + c.vx * a; p.z = c.z + c.vz * a; p.vx = c.vx; p.vz = c.vz;
      if (!s) continue;
      s.t = this.time - c.swingAt * H;
      const back = this.call ? Math.max(-0.32, HOLD - this._since * H * 1.6) : HOLD;      // on a call the racket is drawn back again
      if (c.hold && s.t > back) s.t = back;
      if (s.t > TIME.follow) p.swing = null;
    }
    this.goal = this._goal();
    const q = this._c[0].plan;
    if (this.cue && !q) this.cue = null;
    if (this.cue) Object.assign(this.cue, { dig: !!q.dig, t: q.at * H - this.time, x: q.x, y: q.y, z: q.z, queued: !!q.cmd || this._pressed || this._early.at >= this._hitK * H, volley: q.volley, perfect: WINDOW.perfect, side: Math.abs(q.x) > 1.4 && q.z > 5.5 ? sgn(q.x) : 0, back: q.z > WALL.zone });
  }
}
