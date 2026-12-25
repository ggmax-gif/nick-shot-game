// The name of the rival's shot, small above their head, for people who are new to squash: until you have got that kind of shot back `enough` times.
// Plain numbers, no DOM: main.js knows where things are on screen, ui.js writes the word.
import { t } from './lang.js';

// secs = how long it stays, wait = seconds after the hit in which it may still find a place, enough = balls of that kind you have to get back, gap = px above the head, clear = px kept free on both sides of the ball's path when it looks for its place, keep = the same once it is up,
// soon = seconds the ball's path is looked at ahead, step = seconds between the moments for which it looks for room, alone = seconds after which it leaves when the rival is no longer in the picture
export const NAMES = { secs: 0.7, enough: 3, wait: 0.25, gap: 4, clear: 14, keep: 8, soon: 0.12, step: 0.07, alone: 0.4 };
// The words of the buttons, of the targets in practice and of your own call-outs, so that one shot has one name everywhere
const WORD = { short: 'Short', high: 'High', boast: 'BOAST!', back: 'BACK WALL!', smash: 'SMASH!' }, KIND = { drop: 'short', high: 'high', lob: 'high', boast: 'boast', back: 'back', smash: 'smash' };
export const SHOTS = Object.keys(WORD);
export const kindOf = hit => KIND[hit.shot] || '';   // '' for a drive, a cross-court, a volley or a serve: they have no name here
export const wordFor = kind => t(WORD[kind]).replace('!', '');

// save.got counts the balls you got back after their name was on screen: often there is no room for it, and a name nobody saw has taught nothing.
// hit() hears every hit and says which name to show, '' for none; learning: the first lessons, where nothing is named or counted.
export function createNames(save, store) {
  let named = '';                                    // the kind of shot that was named and that you now have to get back
  return {
    hit(e, learning) {
      const back = named; named = '';
      if (e.who === 0) { if (back && e.land && save.got[back] < NAMES.enough) { save.got[back]++; store(); } return ''; }      // in the tin or out is not back
      const kind = kindOf(e); return kind && !learning && save.got[kind] < NAMES.enough && !e.super && !e.nick && !e.dig && e.land ? kind : '';      // the special has its panel, a nick shot says VOLLEY IT! or PERFECT ONLY!, a rescue NO WAY!; a shot into the tin is over at once
    },
    seen(kind) { named = kind; },
    lost() { named = ''; },                          // the rally is over
  };
}

// Does the line from p to q touch the box?
function cuts([x, y], [u, v], a, b, c, d) {
  let from = 0, to = 1;
  for (const [at, by, lo, hi] of [[x, u - x, a, c], [y, v - y, b, d]]) { if (!by) { if (at < lo || at > hi) return false; continue; } const s = (lo - at) / by, e = (hi - at) / by; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); }
  return from <= to;
}
// May a box of w by h stand with its top left corner at (l, r)? way: the ball's path as points, kept `clear` px away; round: circles to keep out of [x, y, radius]; shut: boxes [left, top, right, bottom]; W, H: the screen
export const free = (l, r, { w, h, W, H, way, clear, round, shut }) => l >= 6 && r >= 6 && l + w <= W - 6 && r + h <= H - 6
  && !way.some((p, i) => cuts(p, way[i + 1] || p, l - clear, r - clear, l + w + clear, r + h + clear)) && !round.some(([x, y, d]) => Math.hypot(Math.max(l - x, 0, x - l - w), Math.max(r - y, 0, y - r - h)) < d) && !shut.some(([a, b, c, d]) => l < c && l + w > a && r < d && r + h > b);
// look: { x, y: the top of the head, room: what free() needs, side: px from the middle of the head to clear it }. spot: from there to the name. The camera swings after the ball, so the rival may leave the picture: the name then stays at that edge of the screen
export const stand = ({ x, y, room }, [a, b]) => [Math.max(6, Math.min(room.W - 6 - room.w, x + a)), y + b];
export const fits = (look, spot) => free(...stand(look, spot), look.room);
// Where the name goes: above the head, else above and to one side, beside it, a little higher, or beside the shoulder. looks: how things stand now and at each later step. It takes the first place that stays free all the time, else one that
// stays free for the first 0.45 s. Null if there is none, or if the rival is not in the picture.
export function place(looks) {
  const { x, room: { w, h, W, side } } = looks[0], up = -NAMES.gap - h; if (x < 0 || x > W) return null;
  const spots = [[-w / 2, up], [-w - 2, up], [2, up], [-w - side, 0], [side, 0], [-w / 2, up - 18], [-w - side, h], [side, h]], free = some => spots.find(spot => some.every(l => fits(l, spot)));
  return free(looks) || free(looks.slice(0, 7)) || null;
}
