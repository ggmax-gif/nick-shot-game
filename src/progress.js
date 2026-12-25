// What you have won and what it opens. Plain data in, plain data out: main.js keeps the save, ui.js only reads it.
import { ROSTER as EVERY, BOSS, CUPS, KITS, RUNGS, ROUNDS, CAST, DAILY, EVEN, PRACTICE, DARES, MARGIN, ladderFor, cupDraw, TUNES } from './const.js';
import { starred, starCount, settle } from './dares.js';
import { LANGS, t } from './lang.js';
import { STYLE } from './sim.js';
import { SHOTS, NAMES } from './names.js';

const own = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
const fit = c => c && EVERY.includes(c.hero) && Number.isInteger(c.tier) && CUPS[c.tier] && Number.isInteger(c.round) && ROUNDS[c.round] && Array.isArray(c.draw) && c.draw.length === 3 && c.draw.every(id => EVERY.includes(id) && id !== c.hero)
  ? { hero: c.hero, tier: c.tier, round: c.round, draw: [...c.draw], ...(Array.isArray(c.score) && c.score.length === 2 && c.score.every(n => Number.isInteger(n) && n >= 0 && n < 5) && { score: [...c.score], ...(c.behind > 0 && c.behind < 6 && Number.isInteger(c.behind) && { behind: c.behind }), ...(Array.isArray(c.energy) && c.energy.length === 2 && c.energy.every(n => n >= 0 && n <= 1) && { energy: [...c.energy] }) }) } : null;      // a cup under way: score = the match you left
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, dayNo = k => Math.round(Date.UTC(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8)) / 864e5), keyOf = n => new Date(n * 864e5).toISOString().slice(0, 10);
const bout4 = r => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && r[1] >= 0 && r[1] <= 1 && r[2] >= 0 && r[3] >= 0 && r[2] + r[3] > 0 && r[2] + r[3] < 100;      // a match in form: [when, how strong the rival was, your points, theirs]
const latest = list => [...new Map(list.map(r => [r[0], r])).values()].sort((a, b) => a[0] - b[0]).slice(-EVEN.keep);
const WALLS = ['coachedBoast', 'coachedWall', 'coachedStickBoast', 'coachedStickWall'];      // lessons passed: the boast, and the shot off the back wall. boasts, backs: how often you have played them, up to 9; holds: how often you have held a button to aim; got: how many of the rival's shots of each kind you have got back, until their names are no longer shown
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;      // by the clock on the wall, not by UTC
// A clean save from whatever was stored, including saves from before the cup existed
export function load(old) {
  const o = old && typeof old === 'object' ? old : {}, beaten = {}, cups = {}, kit = {}, stars = {}, near = {};
  for (const h of EVERY) {
    const b = own(o.beaten, h), c = own(o.cups, h), k = own(o.kit, h);
    if (Array.isArray(b)) beaten[h] = ladderFor(h).filter(id => b.includes(id));
    if (Array.isArray(c)) cups[h] = CUPS.map((_, i) => i).filter(i => c.includes(i));
    if (cups[h]?.includes(k - 1)) kit[h] = k;
    if (beaten[h]?.length) stars[h] = Object.fromEntries(beaten[h].map(id => [id, own(own(o.stars, h), id) & 7 | 1]));      // a rival beaten before there were stars has the first one
  }
  for (const d of DARES) if (d.need && own(o.near, d.id) > 0) near[d.id] = Math.min(d.need - 1, Math.floor(own(o.near, d.id)));
  const dares = DARES.map(d => d.id).filter(id => Array.isArray(o.dares) && o.dares.includes(id));
  const boss = o.boss === true || Object.values(beaten).some(b => b.includes(BOSS)), hero = EVERY.includes(o.hero) && (o.hero !== BOSS || boss) ? o.hero : 'kai';
  const cup = fit(o.cup), left = Object.fromEntries(Object.values(o.left && typeof o.left === 'object' ? o.left : {}).map(fit).filter(Boolean).map(c => [c.hero + c.tier, c]));      // left: cups set aside for another one
  return { hero, lang: LANGS.some(l => l.id === o.lang) ? o.lang : null, tune: TUNES.some(x => x.id === o.tune) ? o.tune : TUNES[0].id, control: o.control === 'stick' ? 'stick' : 'swipe', target: +o.target === 11 ? 11 : 5, event: ['cup', 'daily', 'practice'].includes(o.event) ? o.event : 'ladder', muted: o.muted === true, coached: o.coached === true, coachedStick: o.coachedStick === true, coachedHigh: o.coachedHigh === true, coachedStickHigh: o.coachedStickHigh === true, ...Object.fromEntries(WALLS.map(k => [k, o[k] === true])), boasts: Math.max(0, Math.min(9, Math.floor(+o.boasts) || 0)), holds: Math.max(0, Math.min(9, Math.floor(+o.holds) || 0)), backs: Math.max(0, Math.min(9, Math.floor(+o.backs) || 0)), got: Object.fromEntries(SHOTS.map(k => [k, Math.max(0, Math.min(NAMES.enough, Math.floor(+own(o.got, k)) || 0))])), beaten, cups, kit, boss, cup, left, stars, dares, near, modes: { swipe: own(o.modes, 'swipe') === true, stick: own(o.modes, 'stick') === true }, seen: Math.min(dares.length, Math.floor(+o.seen) || 0), racket: dares.includes(o.racket) ? o.racket : '',      // stars: bits by player and rival; dares: done; near: the best try at the others; seen: how many when you last looked; racket: '' is your own
    days: Array.isArray(o.days) ? [...new Set(o.days.filter(k => typeof k === 'string' && DAY.test(k)))].sort().slice(-400) : [],      // daily matches won
    form: Object.fromEntries(['swipe', 'stick'].map(c => [c, latest([own(o.form, c)].flat().filter(bout4))])), evens: Math.max(0, Math.min(1e6, Math.floor(+o.evens) || 0)),      // your last matches, and how many even ones you have finished
    aimed: Object.fromEntries(['swipe', 'stick'].map(c => [c, Math.max(0, Math.min(PRACTICE.balls, Math.floor(+own(o.aimed, c)) || 0))])) };      // most balls on target in one practice
}
// Wins only ever add up, so what another open tab has written meanwhile is kept
export function merge(s, disk) {
  for (const h of EVERY) {
    if (disk.beaten[h]) s.beaten[h] = ladderFor(h).filter(id => disk.beaten[h].includes(id) || s.beaten[h]?.includes(id));
    for (const id in disk.stars[h]) (s.stars[h] ||= {})[id] = s.stars[h][id] | disk.stars[h][id];
    if (disk.cups[h]) s.cups[h] = CUPS.map((_, i) => i).filter(i => disk.cups[h].includes(i) || s.cups[h]?.includes(i));
  }
  s.dares = DARES.map(d => d.id).filter(id => s.dares.includes(id) || disk.dares.includes(id)); for (const id in disk.near) s.near[id] = Math.max(s.near[id] || 0, disk.near[id]); for (const c in s.modes) s.modes[c] ||= disk.modes[c]; s.seen = Math.max(s.seen, disk.seen);
  s.days = [...new Set([...s.days, ...disk.days])].sort(); for (const c in s.aimed) s.aimed[c] = Math.max(s.aimed[c], disk.aimed[c]); for (const c in s.form) s.form[c] = latest([...disk.form[c], ...s.form[c]]);
  for (const k of ['boss', 'coached', 'coachedStick', 'coachedHigh', 'coachedStickHigh', ...WALLS]) s[k] ||= disk[k]; for (const k of ['boasts', 'backs', 'holds']) s[k] = Math.max(s[k], disk[k]); for (const k of SHOTS) s.got[k] = Math.max(s.got[k], disk.got[k]);
  settle(s);
}

export const players = s => s.boss ? EVERY : EVERY.filter(id => id !== BOSS);                                          // who you can play as
export const won = (s, hero, tier) => !!s.cups[hero]?.includes(tier);
export const cupOpen = (s, tier) => tier ? EVERY.some(h => won(s, h, tier - 1)) : EVERY.some(h => s.beaten[h]?.length);
export const kitOpen = (s, hero, kit) => !kit || won(s, hero, kit - 1);
export const rungOpen = (s, hero) => { const i = ladderFor(hero).findIndex(id => !s.beaten[hero]?.includes(id)); return i < 0 ? 3 : i; };      // furthest ladder rival you may play
export const kitOf = (s, hero) => kitOpen(s, hero, s.kit[hero] || 0) ? s.kit[hero] || 0 : 0;
export const kitCount = s => EVERY.reduce((n, h) => n + (s.cups[h]?.length || 0), 0);
export const starsOf = (s, hero, foe) => s.stars[hero]?.[foe] || 0;                                                     // bits: 1 a win, 2 by three, 4 a point from the weak spot
export const racketOf = s => DARES.find(d => d.id === s.racket && s.dares.includes(d.id))?.racket;                    // undefined: the player's own
export { KITS, starCount };

// The match about to be played: who, how strong, which court
export const ladderBout = (hero, rung) => ({ event: 'ladder', label: rung, rung, foe: ladderFor(hero)[rung], ...RUNGS[rung] });
export function cupBout(s) { const { tier, round, draw } = s.cup, c = CUPS[tier]; return { event: 'cup', label: `c${tier}${round}`, tier, round, draw, foe: draw[round], skill: c.skill[round], assist: c.assist, theme: ROUNDS[round].theme }; }
export const weekday = day => (dayNo(day) + 3) % 7;        // 0 is Monday
export function dailyBout(hero, day) {                // the same for everybody on that date; whoever plays as today's rival meets the next one
  const n = dayNo(day), k = EVERY.length, i = (n * 3 + Math.floor((n + 3) / 7)) % k,      // all seven in a week, and no weekday belongs to anybody
    foe = EVERY[i] === hero ? EVERY[(i + 1) % k] : EVERY[i], w = weekday(day);
  return { event: 'daily', label: `d${w}`, day, foe, kit: 1 + n % 3, skill: DAILY.skill[w], assist: DAILY.assist, theme: ROUNDS[n % 3].theme };
}
// Your level with this way of playing, 0..1: the rival's strength at which you would share the points. The likeliest one given your last matches, new ones counting more.
export function levelOf(s, control) {
  const beat = 1 + Math.max(-1, ...Object.entries(s.beaten).flatMap(([h, ids]) => ids.map(id => ladderFor(h).indexOf(id)))), list = s.form[control]; let sum = 0, all = 0;
  for (let L = 0; L <= 1.0001; L += 0.01) {
    let fit = EVEN.fade ** list.length * -((L - EVEN.start[beat]) ** 2) / (2 * EVEN.spread ** 2);
    list.forEach(([, k, a, b], i) => { const x = EVEN.slope * (L - k); fit += EVEN.weigh * EVEN.fade ** (list.length - 1 - i) * -(a * Math.log1p(Math.exp(-x)) + b * Math.log1p(Math.exp(x))); });
    const p = Math.exp(fit); sum += p * L; all += p;
  }
  return sum / all;
}
export const shown = level => Math.round(100 * level);
export function evenBout(s, control = s.control) {                         // another rival each time; Reina only for whoever has beaten her
  const n = s.evens, list = players(s).filter(id => id !== s.hero), level = levelOf(s, control), foe = list[n % list.length];
  return { event: 'even', label: `e${shown(level)}`, level, foe, kit: Math.floor(n / list.length) % 4, skill: Math.min(level, EVEN.full), extra: Math.min(1, Math.max(0, level * (STYLE[foe].edge || 1) - EVEN.full) / (1 - EVEN.full)),      // whoever is at full strength earlier gets the extra earlier
    assist: Math.max(RUNGS[3].assist, RUNGS[0].assist - 1.1 * level), theme: ROUNDS[n % 3].theme };
}
const partner = (hero, n) => { const list = EVERY.filter(id => id !== BOSS && id !== hero); return list[n % list.length]; };        // another one each day, never the boss
export const practiceBout = (hero, day) => ({ event: 'practice', label: 'p', foe: day ? partner(hero, dayNo(day)) : ladderFor(hero)[1], skill: PRACTICE.skill, assist: PRACTICE.assist, theme: 'noon' });
export function streak(s, today) { let n = dayNo(today), count = 0; if (!s.days.includes(today)) n--; while (s.days.includes(keyOf(n))) { n--; count++; } return count; }      // days won in a row; today still counts as open
export const lastWeek = (s, today) => Array.from({ length: 7 }, (_, i) => { const day = keyOf(dayNo(today) - 6 + i); return { day, weekday: weekday(day), won: s.days.includes(day) }; });
export const placeIn = (s, hero, tier) => s.cup?.hero === hero && s.cup.tier === tier ? s.cup : s.left[hero + tier];      // your place in a cup you have not finished
// Enter a cup, or go on with the one you left with the same player. Another cup under way is set aside. rnd: 0..1
export function enterCup(s, hero, tier, rnd) {
  const c = placeIn(s, hero, tier) || { hero, tier, round: 0, draw: cupDraw(hero, rnd) };
  if (c !== s.cup) { if (s.cup) s.left[s.cup.hero + s.cup.tier] = s.cup; delete s.left[hero + tier]; s.cup = c; }
  return cupBout(s);
}

// Writes a finished match into the save. facts: { by: points ahead, spot: points straight from the weak spot }. Returns what is new: [{ kind: 'boss' | 'cup' | 'kit', text, ... }], what comes next,
// on the ladder the stars { had, has } as bits, and whether that made it all twelve.
export function finish(s, hero, bout, victory, { by = 0, spot = 0, score = null, now = 0 } = {}) {
  const was = levelOf(s, s.control); if (score) s.form[s.control] = latest([...s.form[s.control], [Math.max(now, (s.form[s.control].at(-1)?.[0] ?? 0) + 1), bout.level ?? bout.skill, ...score]]);      // every match against the computer counts towards your level; always the newest, also when the clock was once ahead
  const news = [], open = CUPS.map((_, i) => cupOpen(s, i)), boss = s.boss;
  let champion = false, next = null, stars = null, sky = false;
  if (bout.event === 'even') {
    s.evens++; const a = shown(was), b = shown(levelOf(s, s.control)); news.push({ kind: 'level', text: t(a === b ? 'Your level stays at {b}' : 'Your level: {a} → {b}', { a, b }) });
    return { news, champion, next: evenBout(s).foe };
  }
  if (bout.event === 'daily') {
    if (victory && !s.days.includes(bout.day)) { s.days = [...s.days, bout.day].sort(); const n = streak(s, bout.day); news.push({ kind: 'day', text: n > 1 ? t('{n} days in a row', { n }) : t('Daily match won') }); }
    return { news, champion, next };
  }
  if (bout.event === 'ladder') {
    const had = starsOf(s, hero, bout.foe), has = victory ? had | 1 | (by >= MARGIN) << 1 | (spot > 0) << 2 : had; stars = { had, has }; if (has) (s.stars[hero] ||= {})[bout.foe] = has; sky = starred(s);
    if (victory) { const b = s.beaten[hero] ||= []; if (!b.includes(bout.foe)) b.push(bout.foe); champion = bout.rung === 3; if (!champion) next = ladderFor(hero)[bout.rung + 1]; }
  } else if (!victory) s.cup = null;
  else if (bout.round < 2) { s.cup = { hero, tier: bout.tier, round: bout.round + 1, draw: [...bout.draw] }; next = bout.draw[bout.round + 1]; }      // a new round starts without a score
  else {
    champion = true; s.cup = null;
    if (!won(s, hero, bout.tier)) { (s.cups[hero] ||= []).push(bout.tier); s.cups[hero].sort(); news.push({ kind: 'kit', hero, kit: bout.tier + 1, text: t('New outfit: {name} {cup}', { name: CAST[hero].name, cup: t(CUPS[bout.tier].name) }) }); }
  }
  if (victory && bout.foe === BOSS) s.boss = true;
  if (s.boss && !boss) news.push({ kind: 'boss', text: t('You can now play as {name}', { name: CAST[BOSS].name }) });
  CUPS.forEach((c, i) => { if (!open[i] && cupOpen(s, i)) news.push({ kind: 'cup', tier: i, text: t('{cup} Cup is open', { cup: t(c.name) }) }); });
  return { news, champion, next, stars, sky };
}
