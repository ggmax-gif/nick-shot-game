// Watches a match for dares (DARES in const.js) and writes them into the save the moment they are done. Plain data, no DOM.
import { DARES, MARGIN } from './const.js';

const NEED = Object.fromEntries(DARES.map(d => [d.id, d.need || 1]));
export const starCount = (s, hero) => Object.values(s.stars[hero] || {}).reduce((n, m) => n + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0);
// How far along a dare is, for the list: 0 to need
export const progress = (s, id) => s.dares.includes(id) ? NEED[id] : Math.min(NEED[id], id === 'both' ? +s.modes.swipe + +s.modes.stick : id === 'stars' ? Math.max(0, ...Object.keys(s.stars).map(h => starCount(s, h))) : s.near[id] || 0);
// Writes a result into the save; true if it finishes the dare now
export function reach(s, id, n = 1) {
  if (s.dares.includes(id)) return false;
  if (n < NEED[id]) { if (NEED[id] > 1 && n > (s.near[id] || 0)) s.near[id] = n; return false; }
  s.dares.push(id); return true;
}
// After two saves are joined: what neither had done alone may be done now
export const settle = s => { for (const id of ['both', 'stars']) reach(s, id, progress(s, id)); };
export function starred(s) { return reach(s, 'stars', progress(s, 'stars')); }

// One per match. control: 'swipe' | 'stick'; score: where the match starts, not 0-0 for a cup match taken up again; worst: the most points you were behind before you left it
export function createDares(s, control, score = [0, 0], worst = 0) {
  let behind = Math.max(worst, score[1] - score[0]), high = 0, row = 0, air = false, dived = false;
  return {
    get behind() { return behind; },
    // counts: false during the lessons, whose hits are given away. spot: points straight from the weak spot so far. Returns the ids done by this event.
    event(e, m, spot = 0, counts = true) {
      const out = [], done = (id, n) => { if (counts && reach(s, id, n)) out.push(id); };
      if (e.type === 'hit') {
        if (e.shot === 'serve') { air = dived = false; return out; }
        if (e.who || !counts) return out;
        air = e.air; dived ||= e.dive; row = e.quality === 'perfect' ? row + 1 : 0; if (e.shot === 'high' || e.shot === 'lob') high++;
        done('row', row); done('high', high); if (e.dig) done('save');
      } else if (e.type === 'call' && e.call !== 'nolet') air = dived = false;
      else if (e.type === 'point') {
        const won = e.winner === 0, [a, b] = m.score, clear = won && e.reason !== 'stroke';
        behind = Math.max(behind, b - a);
        if (clear) { if (air) done('air'); if (dived) done('dive'); if (e.reason === 'nick') done('nick'); done('spot', spot); }
        if (won) done('long', e.rally);
        if (e.last) {
          if (won) { if (counts) s.modes[control] = true; done('both', progress(s, 'both')); if (behind >= MARGIN) done('back'); if (!b) done('clean'); } else done('loss');
        }
        air = dived = false;
      }
      return out;
    },
  };
}
