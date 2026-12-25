// Two people, two devices, one match. Each device runs its own Match with its owner as player 0 and the other person as player 1, whose run,
// swing and shots arrive as messages. Both stand on the same side of the court, so nothing is mirrored: only the two players are swapped.
//
// Who decides: whoever has to hit the ball in the air. Their device alone says whether it was hit, missed, a let or a stroke, and the other one
// waits for that. So the two never have to agree on a judgement, and nobody loses a point because a message was late. Only the tin and "out" are
// called on both sides at once: the flight is worked out from the same numbers with the same sums, so it ends the same way.
//
// Hiding the delay: a hit takes a moment to arrive, and so does the answer. The ball you have hit therefore flies a little slower at first,
// until it is as far behind as the answer will be late. The ball that comes to you is never touched: your timing is what it is in any other match.
import { Match, H, TIME, STAMINA, WARY, STICK, secs, fly } from './sim.js';
import { COURT as C, CAST } from './const.js';

export const NET = {
  beat: 16,             // ticks between two reports of where you are: 15 a second
  slow: 0.6, fast: 1.25, pull: 1 / 50,      // slowest and fastest the outgoing ball may fly to keep step with the other device, and how hard it is pulled, per tick of difference
  stall: 0.45,          // seconds without news after which the ball stands still and waits
  wait: 0.9,            // and after which the screen says so
  most: 0.4,            // longest delay (s, there and back) that is hidden; with more the ball stands still for a moment
  help: 0.4,            // how much the game helps, as in a ladder match
  step: 0.7, window: 1.1, calm: 1.25,      // stick mode against swipe mode: share of the first steps that the game runs, width of the good timing window, and of the one in which a tired player makes no mistakes
  weary: 0.35, burn: 1,      // a computer rival makes mistakes when it is tired, and that is how long rallies end. Here it goes for both: chance of a fault when quite spent, unless the hit is perfect; and stamina used, times that of other matches
  serve: 12,            // seconds until the serve plays itself, so nobody can hold up the match
  stern: 0.5,           // share of the usual punishment for a badly timed shot (GIFT.slip)
  give: 1,              // a player you only hear of late moves away late: they may hide this much more of the wall for each second of delay before it is a stroke
  catch: 16,            // top speed (m/s) of the other player when their picture has fallen behind
  blend: 0.1,           // seconds over which a ball that was drawn in the wrong place slides onto its true path
};
const r3 = v => Math.round(v * 1000) / 1000, num = (v, a = -1e4, b = 1e4) => typeof v === 'number' && v >= a && v <= b;
const KINDS = ['drive', 'cross', 'volley', 'smash', 'lob', 'high', 'drop', 'boast', 'back', 'serve', 'bolt'], CALLS = ['let', 'stroke', 'nolet'];
const WHYS = ['wall', 'swing', 'path', 'reach', 'body', 'ran'], ENDS = ['miss', 'winner', 'nick', 'super', 'body'], onCourt = (x, z) => num(x, -C.HW, C.HW) && num(z, 0, C.L);
// Nothing from the other device is used before it has been looked at: k = kind of message
const FINE = {
  b: m => num(m.n, 0) && num(m.f, 0) && num(m.r, 0, 2) && onCourt(m.x, m.z) && num(m.vx, -40, 40) && num(m.vz, -40, 40) && num(m.e, 0, 1) && num(m.u, 0, 1)
    && (!m.s || (Array.isArray(m.s) && m.s.length === 12 && KINDS.includes(m.s[1]) && m.s.slice(2, 6).every(v => num(v, -12, 12)) && num(m.s[6]))) && (!m.q || (Array.isArray(m.q) && m.q.length === 8 && m.q.slice(0, 5).every(v => num(v, -12, 12)) && m.q.slice(5).every(v => num(v)))),
  h: m => m.h && KINDS.includes(m.h.kind) && ['perfect', 'good', 'ok'].includes(m.h.quality) && num(m.h.gap, 0, 9) && Array.isArray(m.v) && KINDS.includes(m.v[0]) && m.v.slice(1, 4).every(v => num(v, -1e5, 1e5)) && onCourt(m.x, m.z) && num(m.y, 0, 4) && num(m.d, 0, 1e6) && num(m.f, 0, 1e6),
  s: () => true, m: () => true, t: m => num(m.n, 0), d: m => m.w === 0 || m.w === 1,
  p: m => (m.w === 0 || m.w === 1) && ENDS.includes(m.r),
  c: m => CALLS.includes(m.c) && WHYS.includes(m.y) && ['', 'again', 'turn'].includes(m.o) && (m.a === undefined || (Number.isInteger(m.a) && num(m.a, 0, 10))),      // a: how many of ten referees agree
};
export const fine = m => !!m && typeof m === 'object' && Object.hasOwn(FINE, m.k) && !!FINE[m.k](m);

export class OnlineMatch extends Match {
  // first: do you serve first? delay: seconds a message takes there and back, as measured before the match. send(message): to the other device, in order
  constructor({ first, delay = 0.1, foeControl = 'swipe', send, ...o }) {
    super({ ...o, assist: NET.help, skill: 0.775 }); this.step1 = NET.step; this.weary = NET.weary; if (o.control === 'stick') { this.wide = NET.window; this.calm = NET.calm; }
    this.online = true; this._send = send; this._inbox = []; this._silent = false; this.waiting = false; this.odd = 0;       // odd: messages that made no sense at that moment; must stay 0
    this._shot = 0; this._beatK = 0; this._sig = ''; this._debt = secs(delay) + 6; this._far = { f: 0, r: 1, k: 0 };      // _shot: hits so far; _debt: ticks the answer to a hit is late; _far: the ball's clock on the other device: ticks flown, its rate, and when we last heard
    this._skip = { x: 0, y: 0, z: 0, at: -9 };
    this.server = first ? 0 : 1; this._style = {}; this._green = 0; this._stern = NET.stern; this._used = true;
    const [a, b] = this._c, him = CAST[this.players[1].id], me = CAST[this.players[0].id];      // the other person's body follows the rules of yours, not a computer's
    Object.assign(b, { react: a.react, wary: WARY.you + WARY.help * NET.help + (foeControl === 'stick' ? STICK.wary : 0), pace: 1, gain: 1, limit: a.limit / (1 + 0.6 * (me.height - 1.72)) * (1 + 0.6 * (him.height - 1.72)), top: 5.8 + 0.37 * him.speed, max: 5.8 + 0.37 * him.speed });
    a.burn *= NET.burn; this.players[1].tell = 0.6;
    this._spots(); this._c.forEach(c => { c.x = c.spot.x; c.z = c.spot.z; }); this._net = { x: b.x, z: b.z, vx: 0, vz: 0, k: 0 };
    this._holdBall(); this._publish();
  }

  // ----- messages -----
  receive(m) { if (fine(m)) this._inbox.push(m); else this.odd++; }
  step(dt) {
    while (this._inbox.length) { const m = this._inbox.shift(); this['_on_' + m.k](m); }
    super.step(dt);
  }
  _tell(m) { this._send(m); }
  _tick() {
    super._tick();
    const c = this._c[0], s = this.players[0].swing, sig = s ? `${s.side}${s.kind}${c.hold}${c.swingAt}` : '', since = this._k - this._beatK;
    if (this.phase !== 'over' && (since >= NET.beat || (since >= 3 && sig !== this._sig))) { this._sig = sig; this._beat(); }
  }
  // Where you are, what your racket is doing, and how far the ball has flown on your device
  _beat() {
    const c = this._c[0], p = this.players[0], s = p.swing, q = this._turn === 0 ? c.plan : null, k = this._beatK = this._k;
    this._tell({ k: 'b', n: this._shot, f: this._flown, r: r3(this._rate), x: r3(c.x), z: r3(c.z), vx: r3(c.vx), vz: r3(c.vz), e: r3(p.energy), u: r3(p.super),
      s: s && s.kind !== 'serve' && (c.hold || c.swingAt > k) ? [s.side === 'fore' ? 1 : 0, s.kind, r3(s.x), r3(s.y), r3(s.z), r3(s.reach), c.swingAt - k, c.hold ? 1 : 0, s.deep ? 1 : 0, s.super ? 1 : 0, s.trick, s.air ? 1 : 0] : 0,
      q: q && q.reachable ? [r3(q.x), r3(q.y), r3(q.z), r3(q.sx), r3(q.sz), q.at - k, r3(q.gap), q.volley ? 1 : 0] : 0 });
  }
  _on_b(m) {
    const c = this._c[1], p = this.players[1], k = this._k; this._net = { x: m.x, z: m.z, vx: m.vx, vz: m.vz, k }; p.energy = m.e; p.super = m.u;
    c.max = c.top * (1 - STAMINA.legs * this._tired(1));
    if (this._turn !== 1 || m.n !== this._shot || this.phase !== 'rally') return;      // from before your last hit arrived there
    this._far = { f: m.f, r: m.r, k };
    if (m.q) { const [x, y, z, sx, sz, left, gap, volley] = m.q; c.plan = { x, y, z, sx, sz, at: k + left, ideal: k + left, gap, volley: !!volley, side: x >= sx ? 'fore' : 'back', reachable: true, limit: c.limit, cmd: null }; }
    if (m.s) {
      const [fore, kind, x, y, z, reach, left, hold, deep, boost, trick, air] = m.s, s = p.swing && (c.hold || c.swingAt > k) ? p.swing : (p.swing = { t: 0, fine: 0.8 });
      Object.assign(s, { kind, side: fore ? 'fore' : 'back', x, y, z, reach, super: !!boost, deep: !!deep, air: !!air, trick: ['back', 'legs'].includes(trick) ? trick : '' }); c.swingAt = k + left; c.hold = !!hold;
    } else if (c.hold) { p.swing = null; c.hold = false; }
  }

  // ----- hits -----
  _fire(i, h, s, f, boost, down) {
    if (i === 1) { super._fire(1, h, s, f, boost, down); this._shot++; return; }
    const { x, y, z } = this._b, d = this._k - this._hitK, n = this._flown;      // d: how long this ball was in the air here, hanging included; n: how far it had flown
    super._fire(0, h, s, f, boost, down); this._shot++; this._far = { f: -this._debt, r: 1, k: this._k + this._debt }; const q = this._c[1].plan; if (q) { q.at += this._debt; q.ideal = q.at; }      // until they report, a guess: they start this much later
    this._tell({ k: 'h', x, y, z, v: [s.kind, s.vx, s.vy, s.vz, s.cut || 0], h: { kind: h.kind, deep: !!h.deep, quality: h.quality, gap: h.gap, late: !!h.late, err: h.err || 0, dig: !!h.dig, air: !!h.air }, b: boost ? 1 : 0, l: down ? 1 : 0, d, f: n });
    this._beat();
  }
  _on_h(m) {
    const serve = m.h.kind === 'serve', b = this._b, B = this.ball;
    if (serve ? this.phase !== 'serve' || this.server !== 1 : this.phase !== 'rally' || this._turn !== 1) { this.odd++; return; }
    if (serve) this._phase('rally'); else this._debt = Math.min(secs(NET.most), Math.max(0, this._debt + Math.min(secs(0.015), 0.35 * (this._k - this._hitK - m.d - this._debt))));      // up only slowly: one message that was held up says little about the next
    this._skip = { x: B.x - m.x, y: B.y - m.y, z: B.z - m.z, at: this.time, ticks: serve ? 0 : m.f - this._flown };
    const s = { kind: m.v[0], vx: m.v[1], vy: m.v[2], vz: m.v[3], cut: m.v[4] ? 1 : 0 };
    b.x = m.x; b.y = m.y; b.z = m.z; this._fire(1, m.h, s, fly(m.x, m.y, m.z, s, serve ? this.box : 0, this._path), !!m.b, !!m.l);
  }
  _whiff(i, dive = false, how = null) { super._whiff(i, dive, how); if (i === 0) this._tell({ k: 'm', d: dive ? 1 : 0 }); }
  _on_m(m) { if (this.phase === 'rally' && this._turn === 1) super._whiff(1, !!m.d); else this.odd++; }

  // ----- serving -----
  _serveTick(t) {
    if (this.server === 0) {
      const was = this._serveAt; if (t > NET.serve) this._wantServe = true;
      super._serveTick(t); if (!was && this._serveAt) this._tell({ k: 's' });
    } else this._holdBall(this._serveAt ? 1 - Math.max(0, this._serveAt - this._k) * H / TIME.toss : 0);
  }
  _on_s() {
    if (this.phase === 'rally' && this._turn === 1) for (let n = 0; n < 2400 && this.phase === 'rally'; n++) { this._flown++; this._ballTick(true); }      // over there your last ball is long in the tin or out, and here you were not looking
    if (this.phase === 'point' || this.phase === 'let' || this.phase === 'intro') this._toServe();      // their clock is a little ahead
    if (this.phase !== 'serve' || this.server !== 1 || this._serveAt) { this.odd++; return; }
    this._serveAt = this._k + secs(TIME.toss); this._newSwing(1, { ...this._servePoint(), side: 'fore', at: this._serveAt, gap: 0 }, 'serve'); this.events.push({ type: 'serve', who: 1 });
  }

  // ----- decisions: only while the ball is yours to hit -----
  _award(w, reason) {
    if (this._silent || reason === 'tin' || reason === 'out') return super._award(w, reason);
    if (this._turn !== 0) return;                    // theirs to say
    super._award(w, reason); this._tell({ k: 'p', w: 1 - w, r: reason });
  }
  _on_p(m) { if (this.phase !== 'rally' || this._turn !== 1) { this.odd++; return; } super._award(m.w, m.r); }
  _halt(i, call, agree) {
    this._silent = true; const done = super._halt(i, call, agree); this._silent = false;
    if (done) this._tell({ k: 'c', c: call[0], y: call[1], o: call[2] || '', a: agree });
    return done;
  }
  // An old picture of the other player is no ground for a stroke: a let at most
  _fair(call) { return call?.[0] === 'stroke' && this._k - this._net.k > secs(0.3) ? ['let', call[1]] : call; }
  _agree(call, judge) { return this._k - this._net.k > secs(0.3) ? undefined : super._agree(call, judge); }      // nor can anybody say from it how clear the call was
  _inWay(i, q, lean) { return this._fair(super._inWay(i, q, lean)); }
  _blocked(i, q, lean) { return this._fair(super._blocked(i, q, lean)); }
  _show(call, who, why, more = '', agree) { super._show(call, who, why, more, agree); if (call === 'nolet' && !this._silent) this._tell({ k: 'c', c: call, y: why, o: more, a: agree }); }
  _on_c(m) {
    if (this.phase !== 'rally' || this._turn !== 1) { this.odd++; return; }
    this._silent = true;
    if (m.c === 'nolet') super._show('nolet', 1, m.y, m.o, m.a); else { if (m.c === 'let') this._lets = 0; super._halt(1, [m.c, m.y, m.o], m.a); }      // the count of lets is kept by whoever calls them
    this._silent = false;
  }
  // Each device watches only its own player. If your own shot comes back into you, that is still for the other one to rule on.
  _touch(i) { return i === 0 && super._touch(0); }
  _touched(i) { if (i === 0 && this._turn === 1) { this._tell({ k: 't', n: this._shot }); return true; } return super._touched(i); }
  _on_t(m) { if (this.phase === 'rally' && this._turn === 0 && m.n === this._shot) super._touched(1); }      // too late if you have already hit it
  _drop(i) { super._drop(i); if (!this._silent) this._tell({ k: 'd', w: 1 - i }); }
  _on_d(m) { if (this.phase !== 'point' && this.phase !== 'let') return; this._silent = true; super._drop(m.w); this._silent = false; }

  // ----- the ball on its way to the other player -----
  _hang() {
    this.give = Math.min(0.2, this._debt * H * NET.give);
    if (this._turn !== 1 || this.phase !== 'rally') { this.waiting = false; super._hang(); return; }
    const F = this._far, c = this._c[1], q = c.plan, age = this._k - F.k;
    F.r = this._ease(F.r, q && this._b.walls ? { at: q.at, cmd: !c.hold && c.swingAt > this._k } : null, this._k, F.f, c); F.f += F.r;      // over there the ball hangs for a late swing by the same rule
    this.waiting = age > secs(NET.wait);
    if (age > secs(NET.stall) && this._b.walls) { this._rate = Math.max(0, this._rate - 12 * H); return; }
    this._rate = Math.min(NET.fast, Math.max(NET.slow * F.r, F.r - (this._flown + this._part - F.f) * NET.pull));
  }
  _flight(live) {
    if (this._turn !== 1) return super._flight(live);
    for (this._part += this._rate; this._part > 1 - 1e-9 && this.phase === 'rally';) { this._part = Math.max(0, this._part - 1); this._flown++; this._ballTick(live); }
  }
  _publish() {
    super._publish(); const s = this._skip; if (!s) return;
    const w = 1 - (this.time - s.at) / NET.blend; if (w <= 0 || w > 1) return;
    const B = this.ball; B.x += s.x * w; B.y = Math.max(0.02, B.y + s.y * w); B.z += s.z * w;
  }

  // ----- the other player's body -----
  _aim(i, ...how) { if (i === 0) super._aim(0, ...how); }      // they plan their own run
  _newSwing(i, q, kind) { super._newSwing(i, q, kind); if (i === 1 && kind !== 'serve') this._c[1].hold = true; }
  _playerTick(i) {
    if (i === 0) return super._playerTick(0);
    const c = this._c[1], s = this._net, ph = this.phase, mine = ph === 'rally' && this._turn === 1, old = (this._k - s.k) * H, go = old < 0.3 ? 1 : 0;
    const lead = go * (old + (mine ? 0 : Math.min(0.1, this._debt * H / 2))), ex = s.x + s.vx * lead - c.x, ez = s.z + s.vz * lead - c.z;      // when it is your ball you see where they are now, as near as can be told, for they are judged on it
    const g = Math.min(1, 25 * H), vx = s.vx * go + ex * 9, vz = s.vz * go + ez * 9, cap = Math.min(1, NET.catch / (Math.hypot(vx, vz) || 1));      // after a gap they run to where they should be, faster than anyone can, but they do run
    c.vx += (vx * cap - c.vx) * g; c.vz += (vz * cap - c.vz) * g; c.x += c.vx * H; c.z += c.vz * H; this._fence(c);
    this._pose(1, ph, this._since * H, mine);
  }
}
