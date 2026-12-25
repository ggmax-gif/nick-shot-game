// What your last matches say about your game: where the points go, how your timing is, and the one thing to practise first.
// Plain data in and out, no DOM: ui.js puts it on the page.
import { unpack, timing, bothWays, MOST } from './report.js';
import { t } from './lang.js';

export const LAST = 10, ENOUGH = { matches: 2, lost: 12 };      // matches looked at; fewer matches or lost points than this say nothing
// What cost you points, by the reason the match gives for them
const CAUSE = { tin: 'fault', out: 'fault', miss: 'miss', nick: 'nick', winner: 'winner', super: 'winner', stroke: 'stroke', body: 'stroke' };
const NAMES = { fault: 'Tin or out', miss: 'Missed balls', nick: 'Rival’s nick shots', winner: 'Rival’s other winners', stroke: 'Strokes' };
// Share of these points that a practice can save. Faults and misses: all, a swing on time does neither. A nick shot takes a perfect hit, so as many as your share of those, but at least `nick`.
// The rival's other winners and strokes: bots that aimed away from the rival lost a third and a fifth fewer points that way. Strokes count a little more here, so that the advice is never about a single point.
const SAVES = { fault: 1, miss: 1, nick: 0.3, winner: 0.35, stroke: 0.25 };
const SHARP = 0.42;                                  // with a smaller share of perfect hits than this, missed balls and nick shots are a matter of timing first: such bots lost 34 to 40 fewer points in 100 with better timing, and 5 to 9 fewer by swinging at every ring

const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1), off = ms => (Math.abs(ms) / 1000).toFixed(2);
export const offBy = ms => Math.abs(ms) < 20 ? t('On time') : t(ms < 0 ? '{s} s early' : '{s} s late', { s: off(ms) });
// Your usual error. mid: in ms, minus = early. both: how far off when it goes both ways, else 0
export const typical = hits => { const { n, mid, perfect } = timing(hits); return n ? { n, mid, both: bothWays(hits), perfect: perfect / n } : null; };
export const usual = x => x.both ? t('{s} s off', { s: off(x.both) }) : offBy(x.mid);

// lines: report lines, oldest first, as kept() gives them. mode: 'swipe' | 'stick'
// Returns { matches, won, lost, groups: [{ id, name, n }] largest first, timing: { all, bounce, volley }, faults: { n, early, late, by }, more, advice: { id, focus, text, values } | null }
// more: how many more matches it needs; 0 = enough, or you lose too few points for ten matches to tell. text is English for t(); focus: the practice, 'timing' | 'nick' | 'any'
export function coach(lines, mode) {
  const list = unpack([lines].flat().join('\n')).filter(r => r.control === mode && r.rung !== 'p').slice(-LAST), hits = list.flatMap(r => r.hits), bad = hits.filter(h => h.x).map(h => h.ms);
  const count = Object.fromEntries(Object.keys(NAMES).map(id => [id, 0])); let won = 0, lost = 0;
  for (const r of list) for (const [k, n] of Object.entries(r.ends)) if (k[0] === 'y') won += n; else { lost += n; count[CAUSE[k.slice(2)] || 'winner'] += n; }
  const out = {
    matches: list.length, won, lost, groups: Object.keys(NAMES).filter(id => count[id]).map(id => ({ id, name: NAMES[id], n: count[id] })).sort((a, b) => b.n - a.n),
    timing: { all: typical(hits), bounce: typical(hits.filter(h => !h.v)), volley: typical(hits.filter(h => h.v)) },
    faults: { n: bad.length, early: bad.filter(ms => ms < 0).length, late: bad.filter(ms => ms >= 0).length, by: mean(bad.map(Math.abs)) }, more: 0, advice: null,
  };
  if (out.matches >= ENOUGH.matches && lost >= ENOUGH.lost) return { ...out, advice: advise(count, lost, bad, out) };
  const each = (lost + ENOUGH.lost / ENOUGH.matches) / (list.length + 1), more = Math.max(ENOUGH.matches - list.length, Math.ceil((ENOUGH.lost - lost) / each));      // at the rate you have lost points so far, with one ordinary match added to it
  return { ...out, more: list.length + more <= LAST ? more : 0 };
}

// The advice that could save the most points
function advise(count, m, bad, { timing: { all }, faults }) {
  const saves = { ...count, fault: faults.n };       // without the swings that went wrong there is nothing to say about them
  for (const id in saves) saves[id] *= id === 'nick' ? Math.max(SAVES.nick, all?.perfect || 0) : SAVES[id];
  const id = Object.keys(saves).reduce((a, b) => saves[b] > saves[a] ? b : a), n = count[id], say = (text, focus, values = { n, m }) => ({ id, focus, text, values });
  if (id === 'fault') return { ...late(bad, faults), id, focus: 'timing' };
  if (all?.n >= 5 && all.perfect < SHARP && (id === 'miss' || id === 'nick')) return say(id === 'miss' ? '{n} of the {m} points you lost were balls you could reach but did not hit, and only {p}% of your swings were on time. Swing just as the ring closes.' : '{n} of the {m} points you lost were nick shots, and only {p}% of your swings were on time. The pink ring needs a swing exactly on time.', 'timing', { n, m, p: Math.round(100 * all.perfect) });
  if (id === 'miss') return say('{n} of the {m} points you lost were balls you could reach but did not hit. Swing at every ring, even if you are late.', 'any');
  if (id === 'nick') return say('{n} of the {m} points you lost were nick shots. You can save them: volley when it says VOLLEY IT!, or hit exactly on time at the pink ring.', 'nick');
  if (id === 'winner') return say('{n} of the {m} points you lost were shots you could not reach. Aim away from the rival: a rival who has to run plays fewer of them.', 'any');
  return say('{n} of the {m} points you lost were strokes or balls that hit you. Aim at the side walls, so that the ball does not come back to where you stand.', 'any');
}
function late(bad, { n, early, late, by }) {         // which way the faults were off
  const one = Math.max(early, late), s = off(mean(bad.filter(ms => ms < 0 === early > late)));
  if (one < MOST * n) return { text: 'Your {n} shots in the tin or out were {s} s off on average: {a} early and {b} late. Swing just as the ring closes.', values: { n, s: off(by), a: early, b: late } };
  if (one === n) return { text: early ? 'All {n} of your shots in the tin or out were swung early, by {s} s on average. Wait for the ring to close.' : 'All {n} of your shots in the tin or out were swung late, by {s} s on average. Swing sooner, just as the ring closes.', values: { n, s } };
  return { text: early > late ? '{k} of your {n} shots in the tin or out were swung early, by {s} s on average. Wait for the ring to close.' : '{k} of your {n} shots in the tin or out were swung late, by {s} s on average. Swing sooner, just as the ring closes.', values: { k: one, n, s } };
}
