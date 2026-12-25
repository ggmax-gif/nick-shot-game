// Practice: what to aim at with each ball. main.js asks for an aim when the ring appears and judges the hit with it. Plain numbers, no DOM.
import { COURT as C } from './const.js';

const W = C.HW, SHORT = 1.9;      // SHORT: how far from the front wall a short ball may bounce
// area(side): where the ball has to bounce first, [x from, x to, z from, z to]. shots: the shots that count, any if left out. swipe, stick: which way to swipe or lean, in degrees from straight up to the side of the aim; null is a tap.
// fits: whether this ball allows it; ready: your special is, and it would turn a high ball into a drive.
// The strips by the side wall take a perfect hit about nine times in ten and a good one about six times: a ball that comes out from the wall is an easy one to hit back.
export const AIMS = {
  deep: { name: 'Deep', swipe: 35, stick: 90, area: s => strip(s, 2.4, W, 4.3, 8.2) },
  short: { name: 'Short', swipe: 135, stick: 90, area: s => strip(s, 2.2, W, 0, SHORT) },
  high: { name: 'High', swipe: null, stick: 0, shots: ['high', 'lob'], fits: (cue, ready) => !ready, area: () => [-W, W, 6.2, 9] },
  boast: { name: 'Boast', swipe: 90, stick: 90, shots: ['boast'], fits: cue => cue.side !== 0, area: s => strip(-s, 0.1, W, 0, SHORT) },      // off the wall at `side`, down on the other side
  back: { name: 'Back wall', swipe: 180, stick: 180, shots: ['back'], fits: cue => cue.back, area: () => [-W, W, 0, 2.4] },
};
const strip = (s, a, b, z0, z1) => s < 0 ? [-b, -a, z0, z1] : [a, b, z0, z1];

export function createAims(rng = Math.random) {
  const given = Object.fromEntries(Object.keys(AIMS).map(id => [id, 0])), fits = (id, cue, ready) => AIMS[id].fits?.(cue, ready) ?? true;
  const make = (id, side) => ({ id, side, name: AIMS[id].name, area: AIMS[id].area(side) });
  return {
    // The kind you have had least often, of those this ball allows
    next(cue, ready) {
      const can = Object.keys(AIMS).filter(id => fits(id, cue, ready)), least = Math.min(...can.map(id => given[id])), pick = can.filter(id => given[id] === least), id = pick[Math.floor(rng() * pick.length)];
      given[id]++; return make(id, id === 'boast' ? cue.side : rng() < 0.5 ? -1 : 1);
    },
    // The ring can move while you run. An aim it no longer allows becomes a short ball.
    keep(aim, cue, ready) { if (fits(aim.id, cue, ready)) return aim; given[aim.id]--; given.short++; return make('short', aim.side); },
    // hit: the event of your hit. Its `land` is where the ball will bounce, null in the tin or out
    good(aim, hit) { const { shots } = AIMS[aim.id], [x0, x1, z0, z1] = aim.area, p = hit.land; return !!p && (!shots || shots.includes(hit.shot)) && p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1; },
  };
}
// The stick may still point that way from the run, and the match would take it for running. If the target asks for it, 1 (up) or -1 (back) says that it is meant.
export const meant = (aim, kind) => aim?.id === 'high' && kind === 'deep' ? 1 : aim?.id === 'back' && kind === 'boast' ? -1 : 0;
// Which way the arrow of an aim points, in degrees clockwise from up; null is a tap
export const arrow = (aim, control) => { const a = AIMS[aim.id][control]; return a === null ? null : a * (aim.side || 1); };
