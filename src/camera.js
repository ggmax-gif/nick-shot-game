// Match camera behind the glass back wall, plus a slow menu orbit and a result shot.
import * as THREE from 'three';
import { COURT, BOUNCE } from './const.js';

// One framing for a tall phone, one for a wide screen; other shapes are blended between them.
// y/z = position, pitch in degrees (down is negative)
const TALL = { aspect: 0.462, fov: 59, y: 3.6, z: 13.2, pitch: -14.7 };
const WIDE = { aspect: 1.6, fov: 42, y: 4.1, z: 15.3, pitch: -11.6 };
const RAD = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);

// Critically damped spring: smooth start and stop, no overshoot, same result at any frame rate.
function spring(s, target, time, dt) {
  const w = 2 / time, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = s.v - target, t = (s.d + w * d) * dt;
  s.d = (s.d - w * t) * k; s.v = target + (d + t) * k;
  return s.v;
}

// The same spring `secs` seconds later, if its target stays where it is
function ahead(s, target, time, secs) { const w = 2 / time, d = s.v - target; return target + (d + (s.d + w * d) * secs) * Math.exp(-w * secs); }

export function createCamera() {
  const cam = new THREE.PerspectiveCamera(60, 0.46, 0.3, 600);
  const base = { ...TALL }, side = { v: 0, d: 0 }, back = { v: 0, d: 0 }, lift = { v: 0, d: 0 };
  const pos = new THREE.Vector3(), aim = new THREE.Vector3(), focus = new THREE.Vector3(0, 0, COURT.T.z);
  const fromPos = new THREE.Vector3(), fromQuat = new THREE.Quaternion(), toQuat = new THREE.Quaternion(), turn = new THREE.Vector3();
  let mode = 'menu', subject = null, time = 0, blend = 1, fromFov = 60, fov = 60, trauma = 0, kick = 0, yaw = 0, fresh = true, incoming = false, lastVz = 0, front = false;
  const view = { at: 0.45, x: 0.5, dist: 0 }, shot = { side: 0, front: true, x: { v: 0, d: 0 }, z: { v: 0, d: 0 } };

  // Roughly where the ball will be sideways when it is next deep in the court. Used to start moving early:
  // the timing ring only appears once the ball has left the front wall, and that is too late.
  function foresee(ball) {
    const v = Math.max(5, Math.abs(ball.vz)), far = COURT.HW - 0.3; let x = ball.x + ball.vx * (ball.vz < 0 ? ball.z / v + 7.6 / (BOUNCE.front.e * v) : Math.max(0, 7.6 - ball.z) / v);
    if (Math.abs(x) > far) x = Math.sign(x) * Math.max(far - (Math.abs(x) - far) * BOUNCE.side.e, 0);
    return x;
  }

  // Frames your player, the ball and the coming contact. The later a clamp is applied, the more it matters.
  function play(dt, match) {
    const you = match?.players[0], foe = match?.players[1], ball = match?.ball, cue = match?.cue, live = you && ball.visible !== false && match.phase === 'rally';
    const px = you ? you.x : 0, pz = you ? you.z : COURT.T.z, bx = live ? ball.x + ball.vx * 0.12 : px, bz = live ? clamp(ball.z + ball.vz * 0.12, 0, COURT.L) : pz;
    if (!live) incoming = false;
    else if (ball.vz < 0 && lastVz >= 0) incoming = Math.hypot(foe.x - ball.x, foe.z - ball.z) < Math.hypot(px - ball.x, pz - ball.z);
    lastVz = live ? ball.vz : 0;
    const wide = clamp((base.aspect - TALL.aspect) / 0.8, 0, 1), reach = Math.max(pz, cue ? cue.z : 0);
    const deep = clamp((reach - 6.6) / 2.4, 0, 1) - clamp((5 - Math.max(reach, foe ? foe.z * 0.85 : 9)) / 3, 0, 1); // 1 = play at the back, -1 = everyone at the front
    const half = Math.tan(base.fov * RAD / 2) * cam.aspect, now = base.z + back.v, hold = (at, x, z, share) => { const r = Math.max(0.35, (now - z) * half * share); return clamp(at, x - r, x + r); };
    let want = cue ? px * 0.35 + cue.x * 0.55 : incoming ? px * 0.35 + foresee(ball) * 0.55 : live ? px * 0.45 + foresee(ball) * 0.45 : px * 0.65;
    const g = cue && wide < 1 && api.goal, gx = g ? clamp(cue.x, g[0] + 0.5, g[1] - 0.5) : 0, far = !!g && g[1] - g[0] < 2 && Math.abs(gx - cue.x) > 1.5;      // practice on a tall screen: a deep or short strip on the other side of the court
    if (far) want = lerp((cue.x + gx) / 2, want, wide);
    const setUp = !!you && (match.phase === 'serve' || match.phase === 'intro'); // both players and the server's ball in the picture
    if (setUp) want = (px + foe.x) / 2;
    if (live) want = hold(want, bx, bz, 0.84);
    // the rival winding up: its racket stays in the picture, because it shows which shot is coming
    const s = live && !cue && foe.swing && foe.swing.t < 0 ? foe.swing : null, rx = s ? foe.x + (s.side === 'fore' ? 0.65 : -0.65) : bx, rz = s ? foe.z : bz, wind = s && Math.abs(rx - px) > Math.abs(foe.x - px) ? rx : s ? foe.x + Math.sign(foe.x - px) * 0.35 : bx;
    if (s) want = hold(want, wind, rz, 0.94);
    if (!setUp) want = hold(want, px, pz, cue && !far ? 0.7 : 0.88);
    if (cue) want = hold(want, cue.x, cue.z, far ? 0.86 : 0.66);
    const to = clamp(want * (1 - wide * 0.8), -2.3, 2.3), lag = cue && Math.abs(cue.x - side.v) > (now - cue.z) * half ? 0.18 : 0.29, x = spring(side, to, lag, dt);   // quicker while the ring is off screen
    const apart = live && !cue ? clamp((Math.max(Math.abs(bx - px), Math.abs(wind - px)) / 2 + (s ? 0.4 : 0.5)) / half + Math.max(pz, rz) - base.z, 0, 3) * (1 - wide) : far ? clamp((Math.abs(gx - cue.x) / 2 + 0.3) / half + cue.z - base.z, 0, 3) * (1 - wide) : 0; // step back while you and the ball are far apart
    const stand = d => base.z + d * lerp(d > 0 ? 1 : 1.7, 0.6, wide), away = setUp ? 3 * (1 - wide) : Math.max(deep, apart), d = spring(back, away, 0.4, dt), z = stand(d); api.soon = secs => ({ x: ahead(side, to, lag, secs), z: stand(ahead(back, away, 0.4, secs)) });
    // tilts down when play is deep, so feet stay above the thumb, and up for a high lob near the camera
    const rise = live ? clamp((Math.atan2(ball.y - base.y, z - ball.z) / RAD - 9) * 0.5, 0, 7) : 0;
    const pitch = (base.pitch + spring(lift, rise, 0.3, dt) - clamp(d, 0, 1) * 2) * RAD;
    pos.set(x, base.y, z);
    aim.set(x * 0.86, base.y + Math.tan(pitch) * 10, z - 10); // looking slightly back to the centre shows more of the side wall
    fov = base.fov;
  }

  // Points the camera so that the subject's chest lands at (view.x, view.at) on screen, both 0..1 from the top left.
  function frameChest(height) {
    const t = Math.tan(fov * RAD / 2), dx = focus.x - pos.x, dy = focus.y + height - pos.y, dz = focus.z - pos.z, flat = Math.hypot(dx, dz);
    const turnBy = Math.atan2(dx, -dz) - Math.atan((view.x * 2 - 1) * t * cam.aspect), tilt = Math.atan2(dy, flat) - Math.atan((1 - 2 * view.at) * t);
    aim.set(pos.x + Math.sin(turnBy) * 10, pos.y + Math.tan(tilt) * 10, pos.z - Math.cos(turnBy) * 10);
  }

  // Swings in front of the subject instead of circling: the lit side, the crowd, the signs and the sky stay in the picture.
  function orbit() {
    const tall = cam.aspect < 0.8, a = -0.58 + Math.sin(time * 0.24) * 0.18, d = view.dist || (tall ? 4.3 : 4.5);
    pos.set(focus.x + Math.sin(a) * d, 1.15 + Math.sin(time * 0.33) * 0.1, focus.z + Math.cos(a) * d);
    fov = tall ? 50 : 36; frameChest(1.12);
  }

  // Low hero angle in front of the winner, creeping closer. Stays on the near side when the front wall leaves no room.
  function result(dt) {
    if (front) { turn.set(0, 0, -1).applyQuaternion(subject.quaternion); const d = Math.atan2(turn.x, turn.z) - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3); }
    const tall = cam.aspect < 0.8, d = (view.dist || (tall ? 4.2 : 4.5)) - ease(Math.min(time / 5, 1)) * 0.6, a = yaw + (0.5 - Math.min(time, 8) * 0.05) * (Math.cos(yaw) * focus.x > 0 ? -1 : 1);
    pos.set(clamp(focus.x + Math.sin(a) * d, -2.9, 2.9), 0.7, Math.max(0.5, focus.z + Math.cos(a) * d));
    fov = tall ? 50 : 38; frameChest(1.05);
  }

  // The winning shot again, from the side you are not on. Low and from the front when the point ended at the back;
  // from behind the glass when it ended at the front wall or over the line, so that the end is always in the picture.
  function replay(dt, m) {
    const p = m.players[0], f = m.players[1], b = m.ball, h = m.meet, tall = cam.aspect < 0.8, back = m.fault;
    const spotX = s => s * (back ? 1.5 : shot.front ? 2.5 : 2.2), spotZ = z => back ? 11.5 : shot.front ? 0.55 : Math.min(9.2, z + 5.4);
    if (!shot.side) {
      shot.front = p.z > 3.6 && !back; shot.side = h.x > 0 ? -1 : 1; shot.x.v = p.x; shot.z.v = p.z; shot.x.d = shot.z.d = 0;
      const clear = s => {                           // how far the rival stands from the line between the camera and you at the hit
        const cx = spotX(s), cz = spotZ(h.z), dx = h.x - cx, dz = h.z - cz, k = clamp(((h.fx - cx) * dx + (h.fz - cz) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(cx + dx * k - h.fx, cz + dz * k - h.fz);
      };
      if (clear(shot.side) < 0.6 && clear(-shot.side) > clear(shot.side)) shot.side *= -1;
    }
    const w = clamp((m.since - 0.12) / 0.3, 0, 1), pull = m.since < 0 ? 0.2 : lerp(0.3, 0.8, clamp((m.time - m.end + 0.6) / 0.4, 0, 1)), lag = back ? 0.3 : 0.5;      // you, until the ball has left the racket; then the rival who has to get it; at the end the ball
    const x = spring(shot.x, lerp(lerp(p.x, f.x, w), b.x, pull), lag, dt), z = spring(shot.z, lerp(lerp(p.z, f.z, w), b.z, pull), lag, dt);
    pos.set(spotX(shot.side), back ? 3 : shot.front ? 0.85 : 1.5, spotZ(p.z));
    aim.set(x, (tall ? 1.25 : 1.05) + (back ? clamp(b.y - 2.5, 0, 3) * 0.7 : 0), z); if (Math.hypot(aim.x - pos.x, aim.z - pos.z) < 1.6) aim.z = pos.z + (shot.front ? 1.6 : -1.6);
    fov = clamp(Math.atan((tall ? back ? 4.4 : 3.2 : 1.9) / pos.distanceTo(aim)) * 114.6, tall ? 44 : 28, tall ? 78 : 52);      // the same size on screen near and far
  }

  const api = {
    cam,
    reduced: false,
    soon: () => cam.position,      // in play: where it will be `secs` seconds from now, as long as it follows the same ball
    goal: null,      // practice: the area to hit, [x from, x to, z from, z to]
    resize(w, h) {
      cam.aspect = w / Math.max(1, h);
      const t = clamp((cam.aspect - TALL.aspect) / (WIDE.aspect - TALL.aspect), 0, 1);
      for (const k in base) base[k] = lerp(TALL[k], WIDE[k], t);
      base.aspect = cam.aspect;
      // screens narrower than the tall preset keep its width of court and show more height instead
      if (cam.aspect < TALL.aspect) base.fov = 2 * Math.atan(Math.tan(TALL.fov * RAD / 2) * TALL.aspect / cam.aspect) / RAD;
      cam.updateProjectionMatrix();
    },
    // opts (menu and result only): at, x = where the chest sits on screen, 0..1 from the top left; dist = metres away
    show(next, target, { at = 0.45, x = 0.5, dist = 0, cut = false } = {}) {
      if (cut) fresh = true; shot.side = 0;
      if (!fresh) { fromPos.copy(cam.position); fromQuat.copy(cam.quaternion); fromFov = cam.fov; blend = 0; }
      if (next === 'play') side.v = side.d = back.v = back.d = lift.v = lift.d = 0;
      mode = next; subject = target || null; time = 0;
      view.at = at; view.x = x; view.dist = dist; yaw = 0; front = false;
      if (subject) focus.copy(subject.position || subject);
      if (next === 'result' && subject?.isObject3D) { turn.set(0, 0, -1).applyQuaternion(subject.quaternion); front = focus.z + turn.z * 3.6 > 0.5; if (front) yaw = Math.atan2(turn.x, turn.z); }
    },
    update(dt, match) {
      if (mode !== 'replay' || shot.side) time += dt;
      if (subject) focus.copy(subject.position || subject);
      if (mode === 'play') play(dt, match); else if (mode === 'replay') replay(dt, match); else if (mode === 'result') result(dt); else orbit();
      cam.position.copy(pos); cam.lookAt(aim);
      if (blend < 1) {
        blend = Math.min(1, blend + dt / 0.9);
        const k = ease(blend);
        cam.position.lerpVectors(fromPos, pos, k); cam.quaternion.slerpQuaternions(fromQuat, toQuat.copy(cam.quaternion), k);
        fov = lerp(fromFov, fov, k);
      }
      fresh = false;
      trauma = Math.max(0, trauma - dt * 1.9); kick = Math.max(0, kick - dt * 3.6);
      if (trauma > 0) {
        const s = trauma * trauma, t = time * 38;
        cam.translateX(Math.sin(t * 1.13) * s * 0.16); cam.translateY(Math.sin(t * 0.97 + 2) * s * 0.13); cam.rotateZ(Math.sin(t * 0.81 + 4) * s * 0.018);
      }
      const f = fov * (1 - 0.085 * kick * kick);
      if (Math.abs(f - cam.fov) > 1e-3) { cam.fov = f; cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld();
    },
    shake(a) { if (!api.reduced) trauma = Math.min(1, Math.max(trauma, Math.sqrt(a))); },
    punch(a) { if (!api.reduced) kick = Math.min(1.2, Math.max(kick, a)); },
  };
  return api;
}
