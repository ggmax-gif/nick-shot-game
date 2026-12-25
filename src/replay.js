// Keeps the last seconds of play, so that the shot that won the match can be shown again: slower, and seen from the court.
// It stores what the drawing needs and never touches the match.
const KEEP = 330, STEP = 1 / 62, SLOW = 0.42, LONGEST = 4.4, LEAD = 0.4, HOLD = 0.35;      // frames kept; seconds between them; speed; longest replay in seconds; still picture at the start, while the screen wipe clears, and at the end
const BALL = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'visible'], BODY = ['id', 'x', 'z', 'vx', 'vz', 'face', 'state', 'super', 'tell', 'energy', 'react'], SWING = ['t', 'kind', 'side', 'x', 'y', 'z', 'reach', 'super', 'deep', 'fine', 'trick', 'air'];
const copy = (to, from, keys) => { for (const k of keys) to[k] = from[k]; }, mix = (a, b, u) => a + (b - a) * u;
const frame = () => ({ t: 0, ball: {}, players: [0, 1].map(() => ({ swing: null, own: {} })) });

export function createReplay() {
  const ring = Array.from({ length: KEEP }, frame), tape = { ...frame(), phase: 'rally', cue: null, goal: null, call: null, control: 'swipe', since: -1, end: 0, fault: false, meet: { x: 0, z: 0, fx: 0, fz: 0 }, score: [0, 0] };
  let head = -1, n = 0, events = [], clock = 0, to = 0, hitAt = 0, rate = 1, lead = 0, rest = 0;
  const upTo = t => { let i = 0; while (i < n - 1 && at(i).t < t) i++; return at(i); };
  const at = i => ring[(head - n + 1 + i + KEEP) % KEEP];      // 0 is the oldest frame
  return {
    tape,
    clear() { head = -1; n = 0; events = []; },
    record(m) {
      if (n && m.time - ring[head].t < STEP) return;
      head = (head + 1) % KEEP; n = Math.min(KEEP, n + 1); const f = ring[head]; f.t = m.time; copy(f.ball, m.ball, BALL);
      f.players.forEach((p, i) => { const q = m.players[i]; copy(p, q, BODY); p.swing = q.swing ? p.own : null; if (q.swing) copy(p.own, q.swing, SWING); });
    },
    note(t, e) { if (e.type === 'hit' || e.type === 'wall' || e.type === 'floor' || e.type === 'body' || e.type === 'nick' || e.type === 'tin' || e.type === 'out' || e.type === 'point') events.push({ t, e: { ...e } }); if (events.length > 60) events.shift(); },
    // Finds your last shot and the end of the point. False when there is nothing worth showing.
    start(control) {
      const end = events.findLast(x => x.e.type === 'point'), hit = end && events.findLast(x => x.e.type === 'hit' && x.e.who === 0 && x.t <= end.t);
      if (!hit || !n || end.e.winner !== 0 || end.e.reason === 'stroke' || hit.t - 0.3 < at(0).t) return false;
      clock = Math.max(at(0).t, hit.t - 0.75); to = Math.min(ring[head].t, end.t + 0.3); hitAt = hit.t; lead = LEAD; rest = HOLD; rate = Math.max(SLOW, (to - clock) / LONGEST); tape.control = control;
      // for the camera: when the point ended, whether that was at the front of the court or over the line, and where both stood when you hit
      const [me, foe] = upTo(hit.t).players; tape.end = end.t; tape.fault = end.e.reason === 'out' || upTo(end.t).ball.z < 2.5; tape.meet = { x: me.x, z: me.z, fx: foe.x, fz: foe.z };
      events = events.filter(x => x.t > clock && x.t <= to && x.e.type !== 'point'); this.step(0); return true;
    },
    // Moves on by `real` seconds of screen time. Returns { dt, events, done }, with the picture in `tape`.
    step(real) {
      const was = clock, out = []; if (lead > 0) lead -= real; else clock = Math.min(to, clock + real * rate); if (clock >= to) rest -= real;
      while (events.length && events[0].t <= clock) out.push(events.shift().e);
      let i = 0; while (i < n - 2 && at(i + 1).t < clock) i++;
      const a = at(i), b = at(Math.min(i + 1, n - 1)), u = b.t > a.t ? Math.max(0, Math.min(1, (clock - a.t) / (b.t - a.t))) : 0, far = Math.abs(b.ball.x - a.ball.x) + Math.abs(b.ball.z - a.ball.z) > 1.5;
      tape.time = clock; tape.since = clock - hitAt; copy(tape.ball, u < 0.5 ? a.ball : b.ball, BALL); if (!far) for (const k of ['x', 'y', 'z']) tape.ball[k] = mix(a.ball[k], b.ball[k], u);
      tape.players.forEach((p, k) => {
        const q = a.players[k], r = b.players[k]; copy(p, q, BODY); p.x = mix(q.x, r.x, u); p.z = mix(q.z, r.z, u); p.face = q.face + Math.atan2(Math.sin(r.face - q.face), Math.cos(r.face - q.face)) * u;
        p.swing = q.swing ? p.own : null; if (!q.swing) return; const same = r.swing && r.swing.t >= q.swing.t; copy(p.own, same ? r.swing : q.swing, SWING); p.own.t = same ? mix(q.swing.t, r.swing.t, u) : q.swing.t + clock - a.t;
      });
      return { dt: clock - was, events: out, done: rest <= 0 };
    },
  };
}
