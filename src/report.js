// What a match says about your timing: one line of text per match, for the result screen and for tuning the game to real players.
// No DOM and no three here, so tests/tune.mjs reads the same format. All timing errors are in milliseconds: minus = early.
import { t } from './lang.js';
const KEEP = 60;                                     // matches kept on the device

export function createReport(info) {                 // { build, control, hero, rival, rung, target, screen, touch }
  const hits = [], ends = {}, calls = {}; let frames = 0, seconds = 0, lag = 0, swings = 0;
  const add = (o, k) => { o[k] = (o[k] || 0) + 1; };
  return {
    frame(s) { frames++; seconds += s; },
    swing(ms) { if (ms >= 0 && ms < 250) { swings++; lag += ms; } },          // from the touch to the game hearing of it
    hit(e) { if (e.who === 0 && e.err !== undefined) hits.push({ ms: Math.round(e.err * 1000), q: e.quality[0], v: !!e.air, h: e.shot === 'high', x: false }); },      // p, g or o
    fault() { if (hits.length) hits[hits.length - 1].x = true; },
    point(e) { add(ends, (e.winner ? 'r' : 'y') + ':' + e.reason); },
    call(e) { add(calls, (e.who ? 'r' : 'y') + ':' + e.call); },
    done: score => ({ ...info, score: [...score], hits, ends, calls, secs: Math.round(seconds), fps: seconds ? Math.round(frames / seconds) : 0, lag: swings ? Math.round(lag / swings) : 0 }),
  };
}

export const middle = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), i = b.length >> 1; return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2; };
// typical error (median), and its spread as a standard deviation that a few wild swings do not upset
export function timing(hits) {
  const ms = hits.map(h => h.ms), mid = middle(ms);
  return { n: ms.length, mid, spread: 1.4826 * middle(ms.map(m => Math.abs(m - mid))), perfect: hits.filter(h => h.q === 'p').length, good: hits.filter(h => h.q === 'g').length, faults: hits.filter(h => h.x).length };
}
export const MOST = 0.75;                            // from this share on your errors have one direction, early or late
// How far off you usually are, in ms, when most swings are off and they go both ways, else 0: the middle of early and late is close to nothing, and "Right on time" would be wrong
export function bothWays(hits) {
  const { n, perfect } = timing(hits), early = hits.filter(h => h.ms < 0).length;
  return n && perfect * 2 < n && Math.max(early, n - early) < MOST * n ? middle(hits.map(h => Math.abs(h.ms))) : 0;
}
export function verdict(hits) {                      // one short line for the result screen
  const { n, mid } = timing(hits), both = bothWays(hits); if (n < 5) return ''; if (both) return t('Usually {s} s off', { s: (both / 1000).toFixed(2) });
  return Math.abs(mid) < 20 ? t('Right on time') : t(mid < 0 ? 'Usually {s} s early' : 'Usually {s} s late', { s: (Math.abs(mid) / 1000).toFixed(2) });
}

// One match as one line, short enough to paste into a chat
const list = o => Object.entries(o).map(([k, n]) => `${k}=${n}`).join(',') || '-', unlist = s => s === '-' ? {} : Object.fromEntries(s.split(',').map(p => { const [k, n] = p.split('='); return [k, +n]; }));
export const pack = r => `NS1 b${r.build} ${r.control} ${r.hero} ${r.rival} ${r.rung} ${r.target} ${r.score.join('-')} ${r.secs}s ${r.fps}fps ${r.lag}ms ${r.screen}${r.touch ? 't' : 'm'} ${list(r.ends)} ${list(r.calls)} ${r.hits.map(h => h.ms + h.q + (h.v ? 'v' : '') + (h.h ? 'h' : '') + (h.x ? 'x' : '')).join(' ')}`.trim();
const unwrap = text => text.replace(/[\u00a0\u202f]/g, ' ').replace(/[ \t]*\r?\n(?:[ \t]*>)*[ \t]*(?![ \t>]*\r?$|.*NSF?1 b\d)/gm, ' ');      // mail cuts long lines and marks quoted ones; an empty line ends the text
export function unpack(text) {                       // every report found in a piece of text; anything else in it is ignored
  const out = [];
  for (const m of unwrap(text).matchAll(/NS1 b(\d+) (swipe|stick) (\w+) (\w+) (\d+|c\d+|d\d|e\d+|p|o) (\d+) (\d+)-(\d+) (\d+)s (\d+)fps (\d+)ms (\d+x\d+)([tm]) (\S+) (\S+)((?: -?\d+[pgo]v?h?x?)*)/g))
    out.push({ build: +m[1], control: m[2], hero: m[3], rival: m[4], rung: isNaN(m[5]) ? m[5] : +m[5], target: +m[6], score: [+m[7], +m[8]], secs: +m[9], fps: +m[10], lag: +m[11], screen: m[12], touch: m[13] === 't', ends: unlist(m[14]), calls: unlist(m[15]),
      hits: m[16].trim().split(' ').filter(Boolean).map(h => { const [, ms, q, v, high, x] = h.match(/^(-?\d+)([pgo])(v?)(h?)(x?)$/); return { ms: +ms, q, v: !!v, h: !!high, x: !!x }; }) });
  return out;
}

// Reports kept on this device, newest last
const spare = [];                                    // reports that could not be stored: kept until the page closes
const box = () => { try { return globalThis.localStorage; } catch { return null; } };      // a sandboxed frame throws as soon as it is named
const stored = store => { try { const a = JSON.parse(store.getItem('nickshot-reports')); return Array.isArray(a) ? a.filter(s => typeof s === 'string') : []; } catch { return []; } };
export const kept = (store = box()) => [...stored(store), ...spare].slice(-KEEP);
export function keep(line, store = box()) { try { store.setItem('nickshot-reports', JSON.stringify([...stored(store), line].slice(-KEEP))); } catch { spare.push(line); } }

// A player's answers as one line, followed by their last matches. Unanswered questions are '-'.
export const ASK = [
  { id: 'timing', ask: 'Hitting on time is', options: [['hard', 'Too hard'], ['fair', 'Fair'], ['easy', 'Too easy']] },
  { id: 'calls', ask: 'Let and stroke calls are', options: [['wrong', 'Often wrong'], ['right', 'Right'], ['none', 'Saw none']] },
  { id: 'squash', ask: 'I play real squash', options: [['never', 'Never'], ['some', 'A little'], ['often', 'A lot']] },
];
export const SENT = 20;                              // matches that go with the answers
export function packAnswers(build, a, lines = []) {
  const words = String(a.words || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  return [`NSF1 b${build} ${ASK.map(q => `${q.id}=${q.options.some(o => o[0] === a[q.id]) ? a[q.id] : '-'}`).join(' ')} "${words}"`, ...lines.slice(-SENT)].join('\n');
}
export function unpackAnswers(text) {
  return [...unwrap(text).matchAll(/^.*?NSF1 b(\d+) timing=(\S+) calls=(\S+) squash=(\S+) "(.*)"/gm)].map(m => ({ build: +m[1], timing: m[2], calls: m[3], squash: m[4], words: m[5] }));
}
