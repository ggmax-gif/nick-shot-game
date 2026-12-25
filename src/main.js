// Joins simulation, scene, interface and sound, and owns the flow between screens.
import * as THREE from 'three';
import { CAST, COURT, CUPS, ROSTER, ROUNDS, WINDOW, BUILD, PRACTICE, DARES, ladderFor } from './const.js';
import { createAims, meant } from './aims.js';
import { load, merge, dayKey, ladderBout, cupBout, dailyBout, practiceBout, evenBout, enterCup, finish, kitOf, kitOpen, racketOf } from './progress.js';
import { createDares } from './dares.js';
import { Match, STICK, WALL, PANEL, H as TICK, EVERY } from './sim.js';
import { createCharacter } from './character.js';
import { createStage } from './stage.js';
import { createFx } from './fx.js';
import { createCamera } from './camera.js';
import { createUI } from './ui.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createReplay } from './replay.js';
import { createStats } from './stats.js';
import { createReport, verdict, pack, keep, kept, packAnswers, SENT } from './report.js';
import { coach, offBy, typical } from './coach.js';
import { t, setLang, prefer } from './lang.js';
import { installable, steady } from './install.js';
import { OnlineMatch } from './online.js';
import { createLink } from './link.js';
import { NAMES, createNames, wordFor, fits, stand, place } from './names.js';
import { connect, save as send, canSend, sendAnswers } from './cloud.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Saved choices and what has been won. Storage can be missing or throw inside a sandboxed frame.
const save = load(read());
function read() { try { return JSON.parse(localStorage.getItem('nickshot')) || {}; } catch { return {}; } }
function store() { try { merge(save, load(read())); localStorage.setItem('nickshot', JSON.stringify(save)); } catch { /* play on without saving */ } }
setLang(save.lang || prefer(navigator.languages || [navigator.language]));      // the device's language until you choose one
document.getElementById('fail').textContent = t('The game could not start here. It needs WebGL and a recent browser: try the latest Chrome or Safari.');

const canvas = document.getElementById('game');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.getElementById('fail').style.display = 'grid'; throw e; }

const scene = new THREE.Scene();
const stage = createStage(scene, 'noon');
const fx = createFx(scene); fx.reduced = reduced;
const view = createCamera(); view.reduced = reduced;
const audio = createAudio(); audio.muted = save.muted; audio.tune = save.tune;

let mode = 'title', match = null, hero = null, rival = null, bout = ladderBout(save.hero, 0), paused = false;      // bout: who you play next and how strong they are
let drill = null;                                    // practice: focus: '' for the targets alone, 'timing' or 'nick'; nicks, saved: nick shots from the partner and how many came back, dying: is this ball one; balls so far, how many of them perfect and on target, how many on target in a row; aim: the target of this ball, sent: that of the ball you have just hit, until it bounces
const replay = createReplay();
let freeze = 0, still = 0, stillIn = 0, slow = 1, slowFor = 0, stats = null, resultIn = 0, report = null, filed = null, tally = null, since = null, ended = null, dares = null, did = [], due = [];     // dares: watches for them, did: done in this match, due: not yet said on court; tally: numbers for the match report, since: the score it began at if the match was taken up again; filed: the finished report; ended: what the match has won you

// ---------- characters ----------
// Flat shadow under each player: soft edges would clash with the cel shading
const blobGeo = new THREE.CircleGeometry(0.42, 28).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: '#0b1030', transparent: true, opacity: 0.38, depthWrite: false });
function blob(id) { const m = new THREE.Mesh(blobGeo, blobMat); m.position.y = 0.014; m.scale.setScalar(CAST[id].bulk); m.renderOrder = 1; return m; }
const bodies = new Map(); // characters are costly to build, so keep the ones already made
function body(id, kit = 0, racket = '') {      // racket: the dare that won it, '' for the player's own
  const key = `${id} ${kit} ${racket}`;
  if (!bodies.has(key)) {
    for (const [k, old] of bodies) if (k.startsWith(id + ' ') && old !== hero && old !== rival) { old.root.removeFromParent(); old.dispose(); bodies.delete(k); }      // one outfit of each at a time
    const c = createCharacter(id, kit, racketById(racket)); c.calm = reduced; c.root.add(c.shade = blob(id)); bodies.set(key, c);
  }
  return bodies.get(key);
}
const racketById = id => DARES.find(d => d.id === id)?.racket;
const mine = () => body(save.hero, kitOf(save, save.hero), save.racket);
function cast(a, b, kit, racket = '') {
  for (const c of bodies.values()) scene.remove(c.root);
  hero = rival = null; hero = a && mine(); rival = b && body(b, kit, racket);
  for (const c of [hero, rival]) if (c) { c.root.visible = true; scene.add(c.root); }
  fx.shades = rival && [hero.shade, rival.shade];
}
function standAtMenu() {
  cast(save.hero, null);
  hero.root.position.set(0, 0, COURT.T.z); hero.root.rotation.set(0, Math.PI, 0);
}

// Portraits for the special-move panel, rendered once per character on a transparent background
const portraits = {};
function portrait(id, kit = id === save.hero ? kitOf(save, id) : 0) {
  const own = id === save.hero, key = `${id} ${kit} ${own ? save.racket : ''}`; if (portraits[key]) return portraits[key];
  const s = new THREE.Scene(), c = createCharacter(id, kit, own ? racketOf(save) : undefined), cam = new THREE.PerspectiveCamera(38, 1.6, 0.1, 10), head = new THREE.Vector3();
  s.add(new THREE.HemisphereLight('#ffffff', '#8a90c0', 1.6)); const sun = new THREE.DirectionalLight('#fff', 2.2); sun.position.set(2, 3, 3); s.add(sun, c.root);
  for (let i = 0; i < 40; i++) c.pose('cutin', 1 / 30);
  c.root.updateMatrixWorld(true); c.headWorld(head);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion()));
  cam.position.copy(head).addScaledVector(fwd, 0.98); cam.lookAt(head);
  const w = 800, h = 500, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const old = renderer.getClearAlpha(); renderer.setClearAlpha(0);
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  renderer.setRenderTarget(null); renderer.setClearAlpha(old);
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // WebGL rows run bottom up
  g.putImageData(img, 0, 0); rt.dispose(); c.dispose();
  return portraits[key] = cv.toDataURL('image/png');
}

// Building a character and its portrait takes a moment, so do it one at a time while the player is choosing
let warming = 0;
function warm(queue) {
  if (!queue) { const h = save.hero, b = save.event === 'daily' && dailyBout(h, dayKey()), next = save.event === 'practice' ? [practiceBout(h, dayKey()).foe] : save.event === 'ladder' ? [...ladderFor(h), evenBout(save).foe] : ladderFor(h); queue = [[h, kitOf(save, h)], ...(b ? [[b.foe, b.kit]] : [...new Set([...next, ...ROSTER])].filter(id => id !== h).map(id => [id, 0]))]; }
  clearTimeout(warming); if (!queue.length) return;
  warming = setTimeout(() => { if (queue[0][0] === save.hero) mine(); else body(...queue[0]); portrait(...queue[0]); if (mode === 'select' || mode === 'friend') warm(queue.slice(1)); }, 160);
}

// ---------- screens ----------
const steer = (x, y) => { lean = x; lift = y; match?.stick(x, y); };
let lean = 0, lift = 0;
const ui = createUI(document.getElementById('ui'), {
  start() { audio.unlock(); audio.music('menu'); toSelect(); },
  pick(id) { save.hero = id; store(); if (mode === 'friend') return; standAtMenu(); look('select', hero.root); warm(); },
  sound: n => audio.sfx(n),
  play({ hero: h = save.hero, rival: r, control = save.control, target = save.target, event = 'ladder', tier = 0, focus = '' }) {
    audio.unlock(); hangUp();      // a practice can start from the report of a match against a friend
    Object.assign(save, { hero: h, control, target, event });
    bout = event === 'cup' ? enterCup(save, h, tier, Math.random()) : event === 'daily' ? dailyBout(h, dayKey()) : event === 'practice' ? { ...practiceBout(h, dayKey()), focus: focus === 'any' ? '' : focus } : r === 'even' ? evenBout(save) : ladderBout(h, Math.max(0, ladderFor(h).indexOf(r))); store(); startMatch();
  },
  event(v) { save.event = v; day = dayKey(); store(); warm(); },
  kit(k) { if (!kitOpen(save, save.hero, k)) return; save.kit[save.hero] = k; store(); standAtMenu(); look(mode, hero.root); },
  racket(id) { if (id && !save.dares.includes(id)) return; save.racket = id; store(); if (mode !== 'result') { standAtMenu(); look(mode, hero.root); return; }
    const hid = !hero.root.visible; cast(save.hero, bout.foe, bout.kit, bout.racket); hero.root.visible = !hid; rival.root.visible = hid; hero.update(0, match.players[0], match.ball); if (!hid) look('result', hero.root); },      // on the result screen the winner changes rackets on the spot
  seen() { save.seen = save.dares.length; store(); },
  pause: () => setPaused(true), resume: () => setPaused(false), quit() { if (!net && bout.event !== 'online') return toSelect(); hangUp(); toFriend(); },
  friend: () => { audio.unlock(); audio.music('menu'); toFriend(); }, leave() { const back = net && (net.code || net.foe); hangUp(); if (back) toFriend(); else toTitle(); }, host() { dial(l => l.host(me(), save.target)); }, join(code) { dial(l => l.join(code, me()), true); },
  again() { if (bout.event === 'online') { if (net) { net.asked = true; net.link.again(); ui.rematch(t('Waiting for {foe}', { foe: foeName() }), false); } return; } if (bout.event === 'cup') bout = enterCup(save, save.hero, bout.tier, Math.random()); else if (bout.event === 'daily') bout = dailyBout(save.hero, dayKey()); store(); startMatch(); },
  next() { bout = bout.event === 'cup' ? cupBout(save) : bout.event === 'even' ? evenBout(save) : ladderBout(save.hero, Math.min(bout.rung + 1, 3)); startMatch(); },
  control(m) { save.control = m; store(); input.setMode(m); },
  target(n) { save.target = n; store(); },
  lang(id) { save.lang = id; store(); if (drill && !drill.over) counted(); },
  mute(m) { save.muted = audio.muted = m; store(); },
  tune(id) { save.tune = audio.tune = id; store(); audio.unlock(); audio.music(mode === 'match' ? music() : 'menu'); },      // on the pause screen it plays until you go on, so you hear what you choose
  stick: steer, press: pressed, hold, release, title: toTitle, skip: () => mode === 'replay' && showResult(),
  feedback: () => ({ matches: Math.min(SENT, kept().length), canSend: canSend() }), yours: mode => coach(kept(), mode),
  answers: a => packAnswers(BUILD, a, kept()), send: sendAnswers,
});
const input = createInput(canvas, {
  mode: save.control,
  swipe: swiped, aim: (x, y) => { if (match && (!paused || (!x && !y))) match.aim(...plain(x, y)); },      // lifting the thumb counts even when paused
  stick: steer, press: pressed, hold, release,
  pause: () => match && match.phase !== 'over' && setPaused(!paused),
});

// Where the character stands on screen, clear of the panels: tall screens put panels below, wide ones on the left
const FRAME = { title: [{ at: 0.5 }, { at: 0.5, x: 0.75 }], select: [{ at: 0.36 }, { at: 0.5, x: 0.75 }], result: [{ at: 0.4 }, { at: 0.5, x: 0.74 }] };
const look = (screen, who) => view.show(screen === 'result' ? 'result' : 'menu', who, FRAME[screen][+(innerWidth > innerHeight)]);
const menuData = () => ({ hero: save.hero, control: save.control, target: save.target, muted: save.muted, tune: save.tune, event: save.event, save, live: !!match && bout.event === 'online' });
function toTitle() { mode = 'title'; match = null; input.enabled = false; stage.setTheme('noon'); standAtMenu(); look('title', hero.root); ui.show('title', menuData()); }
function toSelect() { mode = 'select'; day = dayKey(); match = null; paused = false; clearTimeout(whyTimer); clearTimeout(tireTimer); input.enabled = false; fx.reset(); stage.setTheme('noon'); standAtMenu(); look('select', hero.root); ui.coach(null); ui.aim(null); view.goal = null; ui.show('select', menuData()); audio.music('menu'); warm(); }
function setPaused(p) {
  if (match && bout.event === 'online') { if (mode === 'match' && (!p || !ended)) { input.enabled = !p && !ended; ui.show(p ? 'pause' : 'match', menuData()); } return; }      // two people cannot stop the clock: only the menu opens
  if (!match || mode !== 'match' || p === paused || (p && (ended || drill?.over))) return;      // nothing to pause once the match is decided
  paused = p; if (!p) freeze = Math.max(freeze, 0.7); // stand still for a moment so the thumb can get back
  if (!p && match.call) { match.call = { ...match.call }; rule(match.call); }      // say the ruling again: it ran out, or never came, behind the menu
  input.enabled = !p; audio.music(p ? null : music()); ui.show(p ? 'pause' : 'match', menuData());
}
const music = () => match && Math.max(...match.score) >= match.target - 1 ? 'tense' : 'match';

function startMatch() {
  const { foe } = bout, cup = bout.event === 'cup', online = bout.event === 'online', practice = bout.event === 'practice', target = online ? net.target : ['ladder', 'even'].includes(bout.event) ? save.target : practice ? PRACTICE.balls : 5;
  drill = practice ? { focus: bout.focus, nicks: 0, saved: 0, dying: false, balls: 0, perfect: 0, hit: 0, run: 0, over: false, aims: createAims(), aim: null, sent: null } : null; replay.clear();
  mode = 'match'; paused = false; ended = null; freeze = stillIn = slowFor = resultIn = easy = 0; slow = 1; shown[0] = shown[1] = false; clearTimeout(whyTimer); clearTimeout(tireTimer); names.lost(); unname();
  stats = { perfect: 0, hits: 0, best: 0 }; tally = createStats(); since = null;
  report = createReport({ build: BUILD, control: save.control, hero: save.hero, rival: foe, rung: bout.label, target, screen: `${innerWidth}x${innerHeight}`, touch: navigator.maxTouchPoints > 0 });
  audio.rally(0); match = online ? new OnlineMatch({ control: save.control, foeControl: net.foe.control, target, you: save.hero, rival: foe, seed: (Date.now() & 0x7fffffff) || 1, first: net.first, delay: net.link.delay, send: net.link.send }) : new Match({ practice, focus: bout.focus, control: save.control, target, you: save.hero, rival: foe, skill: bout.skill, extra: bout.extra, seed: (Date.now() & 0x7fffffff) || 1, assist: bout.assist });
  if (cup && save.cup?.score) { match.score = [...save.cup.score]; since = save.cup.score.join('–'); save.cup.energy?.forEach((e, i) => { match.players[i].energy = e; }); }      // a cup match goes on at the score you left it, and as tired
  dares = drill || online ? null : createDares(save, save.control, match.score, cup ? save.cup?.behind : 0); did = []; due = [];
  stage.setTheme(bout.theme); cast(save.hero, foe, bout.kit, bout.racket);
  hero.root.rotation.set(0, 0, 0); rival.root.rotation.set(0, 0, 0);
  portrait(save.hero); portrait(foe, bout.kit || 0); // built now so the first special move does not stutter
  fx.reset(); view.show('play'); input.setMode(save.control); input.enabled = true;
  ui.show('match', { ...menuData(), rival: foe, cup, practice, kit: bout.kit || 0, scout: !practice && !online && !!save[taught() + 'High'] }); if (practice) counted(); if (cup) whyTimer = setTimeout(() => { if (mode === 'match' && !paused) ui.say(`${t('{cup} Cup', { cup: t(CUPS[bout.tier].name) })} · ${t(ROUNDS[bout.round].name)}`.toUpperCase(), 'super'); }, 500); audio.music(music());
  lesson = online ? -1 : !save[taught()] ? 0 : !save[taught() + 'High'] ? LESSONS.indexOf('high') : save[taught() + 'Wall'] || practice ? -1 : LESSONS.indexOf(save[taught() + 'Boast'] ? 'back' : 'boast'); told.clear(); match.calls = !basics() && !practice; ruled = 0; held = false; freeUntil = 0; ui.coach(null);
}

// ---------- first-match lessons ----------
// Play freezes as the ring closes and waits for the right input, so the first hits cannot go wrong. The high ball came later: whoever knows the
// other three is only shown that one.
// The shots off a wall come in a later match, each at the first ball that suits it; until then you play on as usual.
const LESSONS = ['up', 'down', 'tilt', 'high', 'boast', 'back'], BASICS = 4, KIND = { up: 'deep', down: 'short', high: 'deep', boast: 'boast', back: 'boast' };
let lesson = -1, held = false, freeUntil = 0, easy = 0; // freeUntil: match time before which play may not freeze again; easy: rings still shown in slow motion
const taught = () => save.control === 'stick' ? 'coachedStick' : 'coached';
const basics = () => lesson >= 0 && lesson < BASICS, suits = cue => lesson < BASICS || (!!cue && !cue.dig && !cue.volley && (LESSONS[lesson] === 'boast' ? cue.side !== 0 : cue.back));
const learning = () => lesson >= 0 && match?.phase === 'rally' && suits(match.cue);
function teach() {
  const cue = learning() && match.cue, you = match.players[0];
  held = !!cue && !cue.queued && cue.t <= 0.02 && match.time >= freeUntil && (save.control === 'swipe' || Math.hypot(cue.x - you.x, cue.z - you.z) < 1.5); // in stick mode you must have run there
  ui.coach(!cue || cue.queued ? null : held ? LESSONS[lesson] : 'wait');
  return held;
}
function passed(ok) {
  if (!held || !ok) return;
  held = false; freeUntil = match.time + 0.4;
  if (++lesson === BASICS) { lesson = -1; easy = save[taught()] ? 1 : 3; save[taught()] = save[taught() + 'High'] = true; store(); ui.coach(null); }
  else if (lesson > BASICS) { match.calls = false; save[taught() + (lesson === LESSONS.length ? `Wall` : `Boast`)] = true; if (lesson === LESSONS.length) lesson = -1; easy = 1; store(); ui.coach(null); }
}
// In the first lessons nothing goes off a wall: a flat swipe is a tilted one, and down is a short ball also at the back wall
function plain(dx, dy) { return !basics() ? [dx, dy] : Math.abs(dx) > WALL.side ? [Math.sign(dx) * 0.86, 0.51] : dy < -0.25 && Math.abs(dx) < 0.6 ? [(Math.sign(match.cue?.x) || 1) * 0.6, -0.8] : [dx, dy]; }
function swiped(dx, dy, at) {
  if (!match || paused) return;
  if (at) report.swing(performance.now() - at);
  const way = plain(dx, dy);
  if (learning()) {
    const want = LESSONS[lesson], ok = want === 'up' ? dy > 0.5 : want === 'down' ? dy < -0.3 : want === 'high' ? !dx && !dy : want === 'boast' ? Math.abs(dx) > WALL.side : want === 'back' ? dy < -0.25 && Math.abs(dx) < WALL.lean : Math.abs(dx) > 0.2;
    if (!held || !ok) return;                       // while learning, only the asked-for swipe at the right moment counts
    passed(true);
  }
  match.swipe(...way);
}
function pressed(kind, at, side = 0) {
  if (!match || paused) return;
  if (at) report.swing(performance.now() - at);
  const cue = match.cue, you = match.players[0];
  if (learning() && !held && match.time >= freeUntil && (cue ? cue.t > 0.02 || Math.hypot(cue.x - you.x, cue.z - you.z) < 1.5 : match.ball.vz < 0)) return; // while learning, a press counts once play has stopped for it
  if (held) { const want = KIND[LESSONS[lesson]]; if (want ? want !== kind : Math.abs(lean) < 0.25 || kind === 'boast') return; const up = { high: 1, back: -1 }[LESSONS[lesson]]; if (up) { if (lift * up <= STICK.lift || side) return; match.stick(0, 0); match.stick(lean, lift); } passed(true); }      // in the lesson a stick that has been up since the run counts too
  mean(kind, side); match.press(kind, side);
}
// The stick counts as meant in practice, when the target asks for it
function mean(kind, side) { const up = side ? 0 : meant(drill?.aim, kind); if (up && lift * up > STICK.lift) { match.stick(0, 0); match.stick(lean, lift); } }
// A shot button goes down: until you let go the stick aims. In the lessons and at your serve a press counts at once.
function hold(kind, at) {
  if (!match || paused) return;
  if (learning() || basics() || (match.phase !== 'rally' && match.server === 0)) return pressed(kind, at);
  if (at) report.swing(performance.now() - at);
  mean(kind, 0); match.hold(kind);
}
function release(kind) { if (!match) return; if (!kind || paused) return match.drop(); if (learning() && match._hold) { match.drop(); return pressed(kind); } mean(kind, 0); match.release(kind); }      // no kind: the finger was taken away, which is not a shot. Held since before the lesson began: letting go is the press it asks for

// ---------- events ----------
// Said after every point, because "tin" or a second bounce means nothing to someone new to squash
const WHY = {                                        // [you lost the point, you won it]
  miss: ['YOU MISSED IT', '{foe} MISSED IT'], winner: ['OUT OF REACH', 'TOO GOOD FOR {foe}'], tin: ['YOU HIT TOO LOW', '{foe} HIT TOO LOW'], out: ['YOU HIT TOO HIGH', '{foe} HIT TOO HIGH'],
  body: ['THE BALL HIT YOU', 'THE BALL HIT {foe}'],
  nick: ['{foe} SCORES', 'YOUR POINT'], super: ['{foe} SCORES', 'YOUR POINT'],
};
const why = (reason, won, foe) => WHY[reason] && t(WHY[reason][+won], { foe });
const said = (e, foe) => e.held && e.reason === 'miss' && e.winner ? t('LET GO TO HIT') : why(e.reason, !e.winner, foe);      // the ball went by while you still held the button
const RULING = {                                     // lets and strokes: [the ball was yours to hit, it was theirs]
  wall: ['{foe} BLOCKED YOUR SHOT', 'YOU BLOCKED {foe}'], swing: ['NO ROOM TO SWING', 'YOU CROWDED {foe}'],
  path: ['{foe} WAS IN YOUR WAY', 'YOU WERE IN {foe}’S WAY'], reach: ['YOU COULD NOT REACH IT', '{foe} COULD NOT REACH IT'],
  body: ['THE BALL HIT {foe}', 'THE BALL HIT YOU'], ran: ['THE BALL HIT YOU', 'THE BALL HIT {foe}'],
  again: ['YOUR SECOND TRY', '{foe}’S SECOND TRY'], turn: ['YOU HAD TURNED', '{foe} HAD TURNED'],      // why it is only a let
};
function rule(e) {
  const foe = foeName().toUpperCase(), text = t(RULING[e.more || e.why][e.who], { foe }), close = e.agree <= PANEL.close ? t('{n} of 10 referees agree', { n: e.agree }) : '';      // only a close call says so: on a clear one the line would be the same every time, and one more thing to read
  ui.say(e.call === 'nolet' ? 'NO LET' : e.call.toUpperCase(), 'call'); clearTimeout(whyTimer);
  whyTimer = setTimeout(() => { if (match && !paused) ui.say(e.call === 'let' ? `${text} · ${t('PLAY IT AGAIN')}` : e.call === 'stroke' ? `${text} · ${t(e.who === 0 ? 'YOUR POINT' : 'THEIR POINT')}` : text, 'call', close); }, 350);
}
let whyTimer = 0, ruled = 0;                          // ruled: match time of the last call, whose reason is still on screen
const pan = x => Math.max(-1, Math.min(1, x / COURT.HW)) * 0.6;
const on = {
  hit(e) {
    const you = e.who === 0, strong = e.super || e.shot === 'smash'; unname(); const kind = names.hit(e, basics() || easy > 0); if (kind && !drill?.over) named = { kind, age: 0, late: 0, spot: null };
    audio.rally(match.rally);
    audio.sfx(e.super ? 'super' : e.quality === 'perfect' ? 'perfect' : strong ? 'hit3' : e.shot === 'drop' ? 'hit1' : 'hit2', { pan: pan(e.x), gain: you ? 1 : 0.75 });
    const counts = drill && !drill.over && !basics() && !easy, saved = counts && you && drill.dying && !!e.land;      // saved: a nick shot that you got back
    if (you && counts && e.shot !== 'serve') { drill.balls++; if (saved) drill.saved++; drill.dying = false; if (e.quality === 'perfect') drill.perfect++; if (drill.aim) { drill.sent = { aim: drill.aim, good: drill.aims.good(drill.aim, e), at: null }; drill.aim = null; if (drill.sent.good) { drill.hit++; drill.run++; } else drill.run = 0; } counted(); }
    if (!you && drill) { landed(); if (e.nick && counts && drill.focus === 'nick') { drill.dying = true; drill.nicks++; } if (drill.over) resultIn = Math.min(resultIn, 0.3); }      // after the last ball nobody runs for the next one
    if (you && e.shot !== 'serve') { stats.hits++; if (e.quality === 'perfect') stats.perfect++; if (easy) easy--; else if (!basics() && !e.dig) report.hit(e); }      // slowed down hits say nothing about timing
    if (e.trick) stage.react('ooh');
    if (you && counts && drill.focus === 'timing' && e.err !== undefined) ui.say(e.quality === 'perfect' ? 'On time' : offBy(e.err * 1000), e.quality === 'perfect' ? 'perfect' : e.quality === 'good' ? 'near' : 'off');
    if (e.super) { superShow(e.who); return; }
    if (e.dig || saved) { ui.hush(); ui.say(you ? 'WHAT A GET!' : 'NO WAY!', 'perfect'); stage.react('cheer'); audio.sfx('clap'); if (!reduced) { freeze = 0.09; view.punch(0.8); view.shake(0.4); } return; }
    if (you && match.held && e.shot !== 'serve' && save.holds < 9) { save.holds++; store(); }
    const wall = you && { boast: 'boasts', back: 'backs' }[e.shot]; if (wall && save[wall] < 9) { save[wall]++; store(); }
    if (you && e.shot !== 'serve' && !(counts && drill.focus === 'timing')) ui.say(wall && e.quality !== 'ok' ? (wall === 'boasts' ? 'BOAST!' : 'BACK WALL!') : e.shot === 'smash' && e.quality !== 'ok' ? 'SMASH!' : e.shot === 'volley' && e.quality !== 'ok' ? (e.quality === 'perfect' ? 'PERFECT VOLLEY!' : 'VOLLEY!') : e.quality === 'perfect' ? 'PERFECT' : e.quality === 'good' ? 'GOOD' : e.late ? 'LATE' : 'EARLY', e.quality);
    if (!reduced && (e.quality === 'perfect' || strong)) { freeze = strong ? 0.09 : 0.045; view.punch(strong ? 1 : 0.5); view.shake(strong ? 0.5 : 0.18); }
  },
  wall(e) { audio.sfx(e.wall === 'front' ? 'wall' : 'glass', { pan: pan(e.x), gain: Math.min(1, e.speed / 22) }); },
  floor(e) { audio.sfx('bounce', { pan: pan(e.x), gain: Math.min(0.8, e.speed / 14) }); landed(); },
  serve() { const d = match.time - toldAt; if (d >= 0 && d < 2) ui.hush(); },      // the line about being tired must not hide the ball
  dig() { unname(); ui.say('PERFECT ONLY!', 'perfect'); },
  volleyIt() { unname(); ui.say('VOLLEY IT!', 'perfect'); },
  miss(e) { if (e.who === 0 && e.dig) ui.say(e.late ? 'LATE' : 'EARLY', 'ok'); },
  body(e) { audio.sfx('bounce', { pan: pan(e.x), gain: 1 }); view.shake(0.25); },
  nick() { ui.say('NICK!', 'perfect'); audio.sfx('nick'); stage.react('ooh'); },
  tin() { ui.say('TIN', 'bad'); audio.sfx('tin'); view.shake(0.25); stage.react('ooh'); },
  out() { ui.say('OUT', 'bad'); audio.sfx('ooh'); },
  superReady(e) { audio.sfx('charge'); if (e.who === 0 && !quiet()) ui.say(t('{move} READY', { move: t(CAST[save.hero].move).toUpperCase() }), 'super'); },
  call(e) {
    const held = e.call !== 'nolet'; names.lost(); ruled = match.time; rule(e); report.call(e);
    if (held) { still = bout.event === 'online' ? 0.6 : met.has(e.call) ? 0.5 : 1.1; stillIn = 0.22; met.add(e.call); audio.sfx('ooh'); stage.react('ooh'); }     // the first of each kind stays longer
  },
  point(e) {
    names.lost(); match.calls = !basics() && !drill;                         // no lets or strokes until the lessons are over
    stats.best = Math.max(stats.best, e.rally);
    if (e.winner === 1 && (e.reason === 'tin' || e.reason === 'out')) report.fault();
    report.point(e);
    const cup = bout.event === 'cup';
    if (e.last && bout.event === 'online') { ended = {}; net?.link.done(); } else if (e.last) { ended = finish(save, save.hero, bout, e.winner === 0, { by: match.score[0] - match.score[1], spot: tally.weak[1], score: [...match.score], now: Date.now() }); if (ended.sky) did.push('stars'); } else if (cup && save.cup) { save.cup.score = [...match.score]; save.cup.behind = dares.behind; save.cup.energy = match.players.map(p => p.energy); }
    if (e.last || cup) store();                       // written with the point: whoever leaves now finds it as it stood
    if (e.last) file();
    if (drill) { landed(); drill.aim = null; drill.dying = false; if (e.winner === 1 && e.reason !== 'tin' && e.reason !== 'out' && !drill.over) { drill.balls++; drill.run = 0; counted(); } if (e.winner === 1) { ui.say(said({ ...e, reason: e.reason === 'nick' ? 'miss' : e.reason }, ''), 'why'); audio.sfx('pointLost'); } return; }      // no score in practice, so nobody "scores" with a nick shot
    audio.rally(0); const good = e.winner === 0; audio.sfx(good ? 'pointWon' : 'pointLost'); audio.sfx(e.rally > 7 ? 'cheer' : 'clap'); stage.react(e.rally > 7 ? 'cheer' : 'clap');
    if (!reduced && e.reason !== 'stroke') { slow = 0.35; slowFor = 0.45; }
    const foe = foeName().toUpperCase(), text = said(e, foe);
    if (ruled < match.time - 0.1 || !ruled) whyTimer = setTimeout(() => { if (match && !paused) ui.say(text, 'why'); }, e.reason === 'nick' ? 700 : 350);
    audio.music(music());
    if (e.last) return;
    if (due.length) { clearTimeout(tireTimer); tireTimer = setTimeout(() => { if (due.length && match && mode === 'match' && !paused && match.phase !== 'over') { const [id, ...more] = due.splice(0); toldAt = match.time; audio.sfx('charge'); ui.say(`${t('DARE DONE')} · ${t(DARES.find(d => d.id === id).name).toUpperCase()}${more.length ? ` +${more.length}` : ''}`, 'call'); } }, 1500); }      // paused meanwhile: said after the next point
    else if (match.score[0] !== match.target - 1 && match.score[1] !== match.target - 1) tired(foe);
  },
  matchPoint() { const d = match.time - toldAt; if (d < 0 || d > 1) ui.say(t('MATCH POINT'), 'super'); audio.music('tense'); },      // a line that has only just come up stays: the flag under the score says it too
  over(e) {
    const won = e.winner === 0;
    audio.music(null); audio.sfx(won ? 'matchWon' : 'matchLost'); stage.react('cheer'); resultIn = 1.6;
  },
};
// Dares count once the lessons are over. They are saved at once, so leaving the match does not lose them.
function dare(e) {
  const ids = dares?.event(e, match, tally.weak[1], !basics() && !easy) || []; if (!ids.length) return;
  did.push(...ids); due.push(...ids); store();
}
// Once a match for each of you, between points: what an empty stamina bar means
const told = new Set();
function tired(foe) {
  const i = [0, 1].find(k => !told.has(k) && match.players[k].energy < 0.55); if (i === undefined) return; told.add(i);
  const words = i ? `${t('{foe} IS TIRED', { foe })} · ${t('MAKE THEM RUN')}` : `${t('YOU ARE TIRED')} · ${t('HIGH BALLS BUY REST')}`; clearTimeout(tireTimer); tireTimer = setTimeout(() => { if (match && mode === 'match' && !paused && match.phase !== 'over') { toldAt = match.time; ui.say(words, 'call'); } }, 1500);
}
let tireTimer = 0, toldAt = -9;                       // toldAt: match time of that line
// The full panel once per player and match; after that a short stop and the name, so play keeps moving
const shown = [false, false], met = new Set();        // calls already explained
const quiet = () => drill?.focus === 'timing';      // there the band or the panel would cover how early or late you were; the bar at the top still says that the special is ready
function superShow(who) {
  const id = who === 0 ? save.hero : bout.foe, c = CAST[id], first = !shown[who] && !quiet();
  shown[who] = true; freeze = bout.event === 'online' ? 0.5 : reduced ? 0.25 : first ? 0.85 : 0.3; view.punch(1); view.shake(0.6); stage.react('ooh');
  if (quiet()) return; if (first) ui.cutIn({ name: who ? foeName() : c.name, move: c.move, color: c.aura, image: portrait(id, who ? bout.kit || 0 : undefined) }); else ui.say(t(c.move).toUpperCase(), 'super');
}
// The name of the rival's shot above their head. It never stands in the way of the ball, the ring, the target on the wall or anything else on screen: then it goes to one side of the head, or stays away
const names = createNames(save, store), eye = new THREE.Vector3(), soon = new THREE.PerspectiveCamera();
let named = null;                                     // { kind, age, late: seconds it has looked for a place, spot: from the head to the name, w, h: its size, at: from the feet to the head }
function unname() { if (named) { named = null; ui.shot(null); } }
function naming(real) {
  const n = named, W = innerWidth, H = innerHeight; if (!n) return; n[n.spot ? 'age' : 'late'] += real;
  if (mode !== 'match' || paused || match.phase !== 'rally' || n.age > NAMES.secs || n.late > NAMES.wait || learning()) return unname();
  const { players: [you, foe], _path: P, _flown, cue, goal } = match, cam = view.cam, shut = ui.shut();
  rival.headWorld(eye); eye.x -= foe.x; eye.z -= foe.z; if (n.at) n.at.lerp(eye, 1 - Math.exp(-9 * real)); else Object.assign(n, { at: eye.clone() }, ui.shot(wordFor(n.kind)));      // softly: the head bobs and dips, the name should not
  // Everything in px as it will be from `s` to `s + span` seconds from now, seen by camera c
  const look = (c, s, span, clear) => {
    const dot = (x, y, z) => { eye.set(x, y, z).project(c); return [(eye.x + 1) / 2 * W, (1 - eye.y) / 2 * H]; }, metre = H / 2 / Math.tan(c.fov * Math.PI / 360) / Math.max(1, c.position.z - foe.z), way = [], round = [], step = TICK * EVERY, now = _flown / EVERY;
    for (let i = Math.floor(now + s / step); i <= Math.ceil(now + (s + span) / step) && i < P.n; i++) way.push(dot(P.x[i], P.y[i], P.z[i]));
    if (!s && _flown < EVERY && way.length) round.push([...way[0], 0.4 * metre]);      // the star of the hit
    const ring = cue ? fx.ringSize(cue, match.control, s, s + span) * H / 2 : 0; if (ring) round.push([...dot(cue.x, cue.y, cue.z), ring]);
    const run = 0.8 * Math.min(s, 0.3), back = s / 2, [x, y] = dot(foe.x * (1 - back) + foe.vx * run + n.at.x * (1 - s), n.at.y + (1.45 - n.at.y) * s + 0.26, foe.z + (COURT.T.z - foe.z) * back + foe.vz * run + n.at.z * (1 - s));      // after the shot the rival straightens up and makes for the T: measured, within about 0.1 m for the first 0.3 s
    return { x, y, room: { w: n.w, h: n.h, side: 0.3 * metre, W, H, way, round, clear, shut: [...shut, ...(goal ? [[...dot(goal.x - goal.w, goal.y + goal.h, 0), ...dot(goal.x + goal.w, goal.y - goal.h, 0)]] : []), ...(n.spot || s > 0.3 ? [] : [[...dot(you.x - 0.4, 1.75, you.z), ...dot(you.x + 0.4, 0, you.z)]])] } };      // nor over you, when it looks for its place
  };
  const now = look(cam, 0, NAMES.soon, n.spot ? NAMES.keep : NAMES.clear);
  if (n.spot) { if (!fits(now, n.spot) || (n.age > NAMES.alone && (now.x < 0 || now.x > W))) return unname(); if (n.age > 0.3) names.seen(n.kind); }      // gone sooner: nobody has read it
  else {                                             // the ball, the ring, the rival and the camera are all about to move, so it needs room at each moment of its time, not only now
    n.spot = place([now, ...Array.from({ length: 9 }, (_, i) => { const s = (i + 1) * NAMES.step; soon.copy(cam); Object.assign(soon.position, view.soon(s), { y: cam.position.y }); soon.updateMatrixWorld(); return look(soon, s, NAMES.soon, NAMES.clear); })]); if (!n.spot) return;      // the ball has only just left the racket: a moment later there may be room
  }
  ui.shotAt(...stand(now, n.spot));
}
// Practice: a target for each ball, once you know the four basic shots
function aiming() {
  const cue = match.cue, d = drill, on = mode === 'match' && d.focus !== 'nick' && !d.over && !basics() && !easy && match.phase === 'rally';
  if (!on) d.aim = null; else if (cue && !cue.queued) { const ready = match.players[0].super >= 1, was = d.aim; d.aim = was ? d.aims.keep(was, cue, ready) : d.aims.next(cue, ready); if (d.aim !== was && match._hold) mean(match._hold.kind, 0); }      // a button held since before the target came: the box shows the shot it asks for
  if (mode === 'result' || (d.sent?.at && match.time - d.sent.at > 0.5)) d.sent = null;
  fx.aim(d.aim?.area || d.sent?.aim.area || null, d.aim || !d.sent?.at ? 'wait' : d.sent.good ? 'good' : 'bad'); ui.aim(d.aim); view.goal = d.aim?.area || null;
}
// Your ball has bounced, or the partner took it before that
function landed() {
  const s = drill?.sent; if (!s || s.at) return; s.at = match.time; if (drill.over) resultIn = Math.min(resultIn, 0.7);
  if (s.good) { audio.sfx('charge'); ui.say(drill.run >= 3 ? t('{n} IN A ROW!', { n: drill.run }) : 'ON TARGET!', 'target'); }
}
// How far you are, and the end after the last ball
function counted() {
  const n = Math.min(PRACTICE.balls, drill.balls + 1), of = PRACTICE.balls; ui.train(drill.focus === 'nick' ? t('Ball {n}/{of} · saved {h}/{k}', { n, of, h: drill.saved, k: drill.nicks }) : t('Ball {n} of {of} · {h} on target', { n, of, h: drill.hit }));
  if (drill.balls >= PRACTICE.balls && !drill.over) { drill.over = true; resultIn = drill.sent && !drill.sent.at ? 3 : 1.1; input.enabled = false; }
}
// The winning shot once more. Everything drawn comes from the tape, the match itself stands still.
function startReplay() {
  if (reduced || drill || match.score[0] < match.score[1] || !replay.start(save.control)) return false;
  mode = 'replay'; input.enabled = false; hero.reset(); rival.reset(); fx.reset(); view.show('replay', null, { cut: true }); clearTimeout(whyTimer); ui.hush(); ui.show('replay', menuData()); return true;
}
function runReplay(real) {
  const { dt, events, done } = replay.step(real), m = replay.tape;
  for (const e of events) {
    fx.event(e); if (e.type === 'hit') audio.sfx(e.super ? 'super' : e.quality === 'perfect' ? 'perfect' : 'hit2', { pan: 0 }); else if (e.type === 'wall') audio.sfx(e.wall === 'front' ? 'wall' : 'glass', { gain: Math.min(1, e.speed / 22) }); else if (e.type === 'floor' || e.type === 'body') audio.sfx('bounce', { gain: Math.min(0.8, e.speed / 14) }); else if (e.type === 'nick') { audio.sfx('nick'); stage.react('ooh'); } else if (e.type === 'tin') audio.sfx('tin');
  }
  hero.update(dt, m.players[0], m.ball); rival.update(dt, m.players[1], m.ball); hero.ground(hero.shade.position); rival.ground(rival.shade.position);
  view.update(real, m); fx.update(dt, m, view.cam); stage.update(real, m.ball); if (done) showResult();
}
const file = () => { filed = report.done(match.score); if (!filed.hits.length && bout.walk) return; keep(pack(filed)); send(pack(filed)); };
function showResult() {
  if (drill) { match.end(); audio.music(null); audio.sfx('matchWon'); file(); }
  const won = !!drill || (bout.walk ? bout.walk.won : match.score[0] > match.score[1]), { foe } = bout, best = drill && !drill.focus && drill.hit > save.aimed[save.control];      // a practice with a focus sets no best
  if (best) { save.aimed[save.control] = drill.hit; store(); }
  if (mode === 'replay') { hero.reset(); rival.reset(); fx.reset(); hero.update(0, match.players[0], match.ball); rival.update(0, match.players[1], match.ball); }      // back to where the match left them
  mode = 'result'; input.enabled = false;
  (won ? rival : hero).root.visible = false; // the loser would stand in the way
  look('result', (won ? hero : rival).root);
  const timed = drill?.focus === 'timing', text = verdict(filed.hits) && (timed ? t('Perfect: {n} of {of}', { n: drill.perfect, of: PRACTICE.balls }) : verdict(filed.hits));
  ui.coach(null); ui.show('result', { ...menuData(), won, score: match.score, rival: foe, best: stats.best, perfect: stats.perfect, hits: stats.hits, stats: !drill && { ...tally.done(), since }, next: ended?.next, champion: ended?.champion, news: bout.walk ? [{ text: bout.walk.text }] : ended?.news, stars: ended?.stars, dares: did, bout, drill: drill && { ...drill, best, most: save.aimed[save.control], of: PRACTICE.balls, now: timed && typical(filed.hits), last: timed && coach(kept(), save.control) },
    timing: text && { text, hits: filed.hits, perfect: WINDOW.perfect, good: WINDOW.good * match.ease } });
  if (bout.event === 'online' && !bout.walk) { if (!net) ui.rematch(bout.off ? t('{foe} left', { foe: foeName() }) : t('Rematch'), false); else if (net.wants) ui.rematch(t('{foe} wants a rematch', { foe: foeName() }), true); }      // what happened during the replay
}

// ---------- a match against a friend ----------
// net: the line to the server and what is known about the match. It exists from the moment you make or join one until you leave.
let net = null, door = '';      // door: the address other devices can use, when this page is open on the server's own computer
const me = () => ({ hero: save.hero, control: save.control, build: BUILD, racket: save.racket || '' });
function toFriend(friend = {}, code) { mode = 'friend'; match = null; paused = false; clearTimeout(whyTimer); clearTimeout(tireTimer); input.enabled = false; fx.reset(); stage.setTheme('noon'); standAtMenu(); ui.coach(null); ui.lag(''); ui.show('friend', { ...menuData(), friend, code }); audio.music('menu'); warm(); }
function hangUp() { if (!net) return; clearInterval(net.clock); net.link.leave(); net = null; ui.lag(''); }
const NO = { code: 'No match with that code. Check the letters.', full: 'That match already has two players.', build: 'You two have different versions of the game. Reload the page on both.', busy: 'The server is full. Try again later.', line: 'The server did not answer. Try again.', late: 'Nobody came. Make a new match.', off: 'Your friend left. Make a new match.', gone: 'You were away too long.' };
function dial(first, keep = false) {
  audio.unlock(); ui.friend({ busy: true }); if (keep && net && !net.foe) { first(net.link); return; } hangUp();
  const n = net = { queue: [], foe: null, first: false, target: 5, code: '', peer: null, ok: true, asked: false, clock: 0 }, mine = f => (...a) => { if (net === n) f(...a); };
  n.link = createLink(Object.fromEntries(Object.entries({
    room(code) { n.code = code; const show = mine(() => { if (!n.foe) ui.friend({ view: 'wait', code: keep ? '' : code, url: `${door || location.origin}${location.pathname}?join=${code}` }); }); show(); if (HERE) askDoor().then(show, () => {}); },      // the server may have been started again since this page was opened
    no(why) { if (why !== 'code') { n.link.stop(); net = null; } ui.friend({ view: 'lobby', said: NO[why] || NO.line, open: true }); },
    foe({ me: foe, first, target }) {
      if (!Object.hasOwn(CAST, foe.hero)) { hangUp(); return ui.friend({ view: 'lobby', said: NO.build }); } Object.assign(n, { foe, first, target, queue: [], asked: false, wants: false, peer: null });
      const same = foe.hero === save.hero, kit = same ? (kitOf(save, save.hero) === 1 ? 2 : 1) : 0; bout = { event: 'online', label: 'o', foe: foe.hero, kit, racket: racketById(foe.racket) ? foe.racket : '', skill: 0.775, assist: 0.4, theme: ['noon', 'sunset', 'night'][n.code.charCodeAt(0) % 3] };
      match = null; mode = 'friend'; let secs = 4; const say = () => ({ view: 'versus', foe: { ...foe, kit }, first, secs, delay: secs < 4 ? n.link.delay : undefined }); fx.reset(); standAtMenu(); ui.lag(''); ui.show('friend', { ...menuData(), friend: say() }); warm([[save.hero, kitOf(save, save.hero)], [foe.hero, kit]]);
      clearInterval(n.clock); n.clock = setInterval(mine(() => { if (--secs > 0) return ui.friend(say()); clearInterval(n.clock); clearTimeout(warming); startMatch(); for (const m of n.queue.splice(0)) match.receive(m); }), 1000);
    },
    message(m) { if (match && bout.event === 'online') match.receive(m); else n.queue.push(m); },
    peer(here, left) { n.peer = here ? null : { until: performance.now() + left * 1000 }; },
    line(ok) { n.ok = ok; if (n.code && !n.foe) ui.friend({ said: ok ? '' : 'Connection lost. Trying again' }); },
    won(why) { walkover(true, t(why === 'left' ? '{foe} left' : '{foe} was away too long', { foe: foeName() })); },
    lost(why) { net = null; clearInterval(n.clock); if (match && match.phase !== 'over' && why === 'gone') return walkover(false, t(NO.gone)); if (mode === 'result') return ui.rematch(t('Rematch'), false); if (!match || match.phase !== 'over') toFriend({ said: why === 'line' ? 'The connection was lost.' : NO[why] || NO.line }); },
    again() { if (mode === 'result' && !n.asked) ui.rematch(t('{foe} wants a rematch', { foe: foeName() }), true); else n.wants = true; },
    left() { net = null; bout.off = true; if (match && match.phase !== 'over') bout.left = 0; if (mode === 'result') ui.rematch(t('{foe} left', { foe: foeName() }), false); },
  }).map(([k, f]) => [k, mine(f)])), { url: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play` });
  first(n.link);
}
// The match ends without a last point: somebody is gone
function walkover(won, text) {
  if (match?.phase === 'over' && !bout.walk) { net?.link.stop(); net = null; bout.off = true; if (mode === 'result') ui.rematch(t('{foe} left', { foe: foeName() }), false); return; }      // decided on court before the news came
  if (mode === 'match' && match && match.phase !== 'over' && !ended) { match.end(); bout.walk = { won, text }; ended = {}; input.enabled = false; audio.music(null); audio.sfx(won ? 'matchWon' : 'matchLost'); file(); net?.link.stop(); net = null; ui.lag(''); showResult(); ui.rematch(t('Rematch'), false); }
  else if (mode === 'friend') { clearInterval(net?.clock); net?.link.stop(); net = null; toFriend({ said: text }); }
}
// Both may have picked the same player
const foeName = () => CAST[bout.foe].name + (bout.foe === save.hero ? ' 2' : '');
// What holds up the match, once a frame
// bout.left: seconds since the other one left with the match decided on their side. This device gets 4 s to see that too
function lagging(real) {
  const foe = foeName(); if (bout.left >= 0 && !ended && (bout.left += real) > 4) return walkover(true, t('{foe} left', { foe })); if (!net || match.phase === 'over') return ui.lag('');
  ui.lag(!net.ok ? t('Connection lost. Trying again') : net.peer ? t('{foe} is not there · {n}', { foe, n: Math.max(0, Math.ceil((net.peer.until - performance.now()) / 1000)) }) : match.waiting ? t('Waiting for {foe}', { foe }) : '');
}

// ---------- frame ----------
let last = 0, slowFrames = 0, frames = 0, sum = 0, before = 0, settled = false, wasWide = null;
const sharp = () => Math.min(devicePixelRatio || 1, 2);
let dpr = sharp();
function resize() {
  const { clientWidth: w, clientHeight: h } = renderer.domElement;      // not innerHeight: see display-mode in index.html
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); view.resize(w, h);
  const wide = w > h;
  if (wide !== wasWide && hero && FRAME[mode]) look(mode, mode === 'result' && match.score[0] < match.score[1] ? rival.root : hero.root); // reframe only when the phone is turned
  wasWide = wide;
}
addEventListener('resize', resize);
addEventListener('pagehide', e => { if (!e.persisted) hangUp(); });      // the page is closed for good: the other player need not wait
// A page that is in view but draws nothing (a dialog, a fault) holds up the match as well: it counts as away
setInterval(() => { if (!net?.foe || document.hidden) return; const off = performance.now() - last > 2500; if (off !== !!net.off) net.link.away(net.off = off); }, 1000);
document.addEventListener('visibilitychange', () => { if (net) net.link.away(document.hidden); else if (document.hidden && mode === 'match' && match.phase !== 'over') setPaused(true); });

// Midnight with the menu open, or a win in another tab: today's match and the week are drawn again
let day = dayKey();
function newDay() {
  if (mode !== 'select' || save.event !== 'daily' || document.hidden) return; const d = dayKey(), n = save.days.length; merge(save, load(read())); if (d === day && n === save.days.length) return;
  day = d; ui.show('select', menuData()); warm();
}
setInterval(newDay, 5000); document.addEventListener('visibilitychange', newDay);

function frame(now) {
  requestAnimationFrame(frame);
  const took = (now - last) / 1000 || 0, real = Math.min(took, 0.05); last = now;
  // Drop resolution when a match runs slowly, and put it back if that did not help (a browser that caps at 30 fps gains nothing)
  if (mode !== 'match' || paused) frames = slowFrames = sum = 0; else { frames++; sum += real; if (real > 0.022) slowFrames++; }
  if (frames === 120) {
    if (before && sum > before * 0.9) { settled = true; before = 0; dpr = sharp(); resize(); }
    else if (!settled && slowFrames > 60 && dpr > 1) { before = sum; dpr = Math.max(1, dpr - 0.5); resize(); }
    else before = 0;
    frames = slowFrames = sum = 0;
  }

  tick(real, took);
  renderer.render(scene, view.cam);
}
function tick(real, took = real) {
  if (mode === 'replay') return runReplay(real);
  let dt = real;
  if (mode === 'match' && !paused) report.frame(Math.min(took, 1));      // the true time, not the capped one, or a slow phone looks faster than it is
  if (stillIn > 0 && !paused && (stillIn -= real) <= 0) freeze = still;      // a call: the racket is drawn back first, then play stands still
  if (paused) dt = 0;
  else if (lesson >= 0 && match && teach()) dt = 0;
  else if (freeze > 0) { freeze -= real; dt = 0; }
  else if (slowFor > 0) { slowFor -= real; dt *= slow; }
  else if (easy && match?.cue && !match.cue.queued) dt *= 0.6;
  if (match) {
    if (dt) {
      match.step(dt); tally.step(match, dt);
      if (mode === 'match' && match.phase !== 'over') replay.record(match);
      for (const e of match.events) { tally.event(e); dare(e); on[e.type]?.(e); fx.event(e); replay.note(match.time, e); }
      match.events.length = 0;
    }
    hero.update(dt, match.players[0], match.ball); rival.update(dt, match.players[1], match.ball);
    hero.ground(hero.shade.position); rival.ground(rival.shade.position);
    if (drill) aiming(); fx.update(dt, match, view.cam); ui.hud(match); ui.walls(mode === 'match' && !paused && save.control === 'swipe' && match.phase === 'rally' && !basics() && !drill ? match.cue : null); ui.tip(mode === 'match' && !paused && save.control === 'stick' && match.phase === 'rally' && lesson < 0 && !match.cue && save.holds < 5); if (mode === 'match' && bout.event === 'online') lagging(real);
    if (resultIn > 0 && !paused && (resultIn -= real) <= 0) { if (startReplay()) return; showResult(); }
  } else hero?.pose(mode === 'select' ? 'select' : 'idle', real);
  stage.update(real, match?.ball); view.update(real, match); naming(real);
}
resize(); toTitle(); requestAnimationFrame(frame);
installable(); steady();
const HERE = ['localhost', '127.0.0.1'].includes(location.hostname), askDoor = () => fetch('/online').then(r => r.ok ? r.text() : 'no').then(x => { const [yes, wide] = x.split(' '); if (HERE) door = wide || ''; return yes === 'yes'; });
// Is there a match server behind this page? On a claude.ai link there cannot be one, so nobody is asked
(function look(tries) {
  if (globalThis.claude || !location.protocol.startsWith('http')) return;
  askDoor().then(yes => {
    if (!yes) return; ui.online(true);
    const code = new URLSearchParams(location.search).get('join'); if (code && mode === 'title') toFriend({}, code.slice(0, 4).toUpperCase());
  }).catch(() => { if (tries) setTimeout(look, 2000, tries - 1); });      // a bad connection, not a no: ask again
})(5);
connect().catch(() => {});                           // on a claude.ai link: save match reports with the page
if (new URLSearchParams(location.search).has('debug')) window.game = { get match() { return match; }, get net() { return net; }, get mode() { return mode; }, tape: replay.tape, save, tick, renderer, scene, view, ui, on, startMatch, portrait, set rung(v) { bout = ladderBout(save.hero, v); }, set bout(v) { bout = v; }, get bout() { return bout; }, showResult, toSelect };
