// What the match report shows. main.js feeds it every step and event of a match. Plain numbers, no DOM.
import { COURT as C } from './const.js';

export const MIDDLE = 1.5;                           // metres from the T that still count as the middle of the court
const SHOT = ['winner', 'nick', 'super', 'miss'];    // points won by the last shot; the others are a tin, an out or a stroke
const kindOf = shot => shot === 'high' || shot === 'lob' ? 'high' : ['drop', 'boast', 'back'].includes(shot) ? 'short' : 'deep';

export function createStats() {
  // Pairs are [you, the rival]. shots: yours that bounced, with where (metres) and whether they ended the rally your way, untouched or by forcing a mistake. weak: [shots that found the weak spot, of which won at once]
  const s = { run: [0, 0], middle: [0, 0], secs: 0, top: [0, 0], winners: [0, 0], faults: [0, 0], rallies: [], kinds: { deep: 0, short: 0, high: 0 }, shots: [], weak: [0, 0] };
  let old = null, air = null, last = null, sharp = false;      // air: your shot before its bounce; last: your latest shot, if it bounced; sharp: it found the weak spot
  return {
    get weak() { return s.weak; },
    step(m, dt) {
      if (m.phase !== 'rally') { old = null; return; }
      const now = m.players.map(p => ({ x: p.x, z: p.z })); s.secs += dt;
      now.forEach((p, i) => { if (old) s.run[i] += Math.hypot(p.x - old[i].x, p.z - old[i].z); if (Math.hypot(p.x - C.T.x, p.z - C.T.z) < MIDDLE) s.middle[i] += dt; });
      old = now;
    },
    event(e) {
      if (e.type === 'hit') {
        air = null; if (e.who === 0) { last = null; sharp = false; } if (e.shot === 'serve') return;      // the rival's own hit keeps your last shot: it may have forced the mistake that comes next
        if (kindOf(e.shot) === 'deep' && e.z > 2.5) s.top[e.who] = Math.max(s.top[e.who], e.speed);      // a lift from right under the front wall leaves the racket fast, but nobody would call it hard
        if (e.who === 0) { air = kindOf(e.shot); s.kinds[air]++; if (e.weak) { sharp = true; s.weak[0]++; } }
      } else if (e.type === 'floor' && e.n === 1 && air) { last = { x: e.x, z: e.z, kind: air, won: false }; s.shots.push(last); air = null; }
      else if (e.type === 'call' && e.call !== 'nolet') { air = last = null; sharp = false; }
      else if (e.type === 'point') {
        s.rallies.push(e.rally);
        if (e.winner === 0 && last && e.reason !== 'stroke') last.won = true;
        if (SHOT.includes(e.reason)) s.winners[e.winner]++;
        else if (e.reason !== 'stroke') s.faults[1 - e.winner]++;
        if (e.winner === 0 && sharp && e.reason !== 'stroke') s.weak[1]++;
        air = last = null; sharp = false;
      }
    },
    // Rounded for the page: metres, km/h, percent of the time the ball was in play
    done() {
      const n = s.rallies.length || 1;
      return { ...s, run: s.run.map(Math.round), top: s.top.map(v => Math.round(v * 3.6)), middle: s.middle.map(v => Math.round(100 * v / (s.secs || 1))), mean: s.rallies.reduce((a, b) => a + b, 0) / n, longest: Math.max(0, ...s.rallies) };
    },
  };
}
