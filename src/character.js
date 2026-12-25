// Anime players built from code: one skinned, vertex-coloured mesh per character plus its ink hull,
// a few textured patches (eyes, mouth, shirt number, strings), and a procedural animator driven by the sim.
// Model space: metres, floor at y = 0, the character faces -z, right hand at +x.
import * as THREE from 'three';
import { dressed, COURT, INK } from './const.js';
import { toon } from './toon.js';

const { Vector3: V3, Quaternion: Quat, Color, Matrix4, Euler } = THREE;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HIP_SPEED = 9, TURN = 7;          // m/s the hips may move over the feet; rad/s the lean towards the ball may swing round
const CROSS = [0.12, 0.25];              // seconds the racket takes to change sides: at least as long as TURN in sim.js, longer when there is time
const damp = (cur, to, rate, dt) => to + (cur - to) * Math.exp(-rate * dt);
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);

// Body shape in metres (sh = shoulder half width) and styling that CAST does not cover.
// head = head size, 1 if left out, cut = the pattern on the shirt, legs = what is worn below the shorts, eye = how the eyes are drawn (see paintFace)
const LOOK = {
  kai:   { num: '7',  sh: 0.186, chest: 0.166, waist: 0.122, hip: 0.118, arm: 1.04, leg: 1.0,  jaw: 1.03, top: 'tee',  cut: 'raglan', eye: { tilt: -8, tall: 0.96, brow: 10, slant: 10 } },
  mei:   { num: '11', sh: 0.138, chest: 0.120, waist: 0.088, hip: 0.116, arm: 0.8,  leg: 0.94, jaw: 0.95, top: 'vest', cut: 'scoop',  fem: 1, skirt: 1, eye: { tilt: -6, tall: 1.1, brow: 6, slant: 0, lash: 2 } },
  bruno: { num: '88', sh: 0.238, chest: 0.215, waist: 0.158, hip: 0.146, arm: 1.5,  leg: 1.25, jaw: 1.14, top: 'tank', cut: 'bolt',   eye: { tilt: -4, tall: 0.8, brow: 15, slant: 7 } },
  sora:  { num: '3',  sh: 0.160, chest: 0.142, waist: 0.108, hip: 0.112, arm: 0.88, leg: 0.93, jaw: 0.96, top: 'tee',  cut: 'slash',  longSleeve: 1, eye: { tilt: -2, tall: 0.92, lid: 0.76, brow: 7, slant: -5 } },
  reina: { num: '1',  sh: 0.152, chest: 0.130, waist: 0.091, hip: 0.126, arm: 0.82, leg: 0.99, jaw: 0.93, top: 'vest', cut: 'gilt',   fem: 1, skirt: 1, glove: 1, eye: { tilt: -17, tall: 0.95, lid: 0.86, brow: 6, slant: 9, lash: 3 } },
  tariq: { num: '14', sh: 0.190, chest: 0.162, waist: 0.114, hip: 0.112, arm: 1.0,  leg: 0.95, jaw: 1.06,  top: 'tee',  cut: 'brush',  legs: 'jogger', eye: { tilt: -8, tall: 0.88, lid: 0.8, brow: 13, slant: 4, lift: 14 } },
  mira:  { num: '5',  head: 0.94,  sh: 0.140, chest: 0.121, waist: 0.092, hip: 0.108, arm: 0.8,  leg: 0.92, jaw: 0.96, top: 'tee',  cut: 'wave',   fem: 1, legs: 'tights', eye: { tilt: -5, tall: 0.94, lid: 0.94, brow: 7, slant: -2, lash: 1 } },
};

// ---------- materials ----------
// Cel light for all a player is made of: a lit and a shaded tone and one small step of glow, smooth only along the border between them.
// The shaded tone keeps its colour instead of going grey, so skin turns warm in the shade and cloth deep.
function cel(m, key, extra) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', `float celLit = 1.0;
      vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
        float d = dot( normal, lightDirection ), w = fwidth( d ) * 0.7 + 0.004; celLit = smoothstep( -w, w, d - 0.05 );
        return vec3( mix( 0.42, mix( 0.88, 1.0, smoothstep( -w, w, d - 0.64 ) ), celLit ) );
      }`).replace('#include <opaque_fragment>', `vec3 pure = max( diffuseColor.rgb, vec3( 0.03 ) ); pure /= max( pure.r, max( pure.g, pure.b ) );
        outgoingLight *= mix( pow( pure, vec3( 0.24 ) ), vec3( 1.0 ), celLit );
        #include <opaque_fragment>`);
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'nickshot-' + key;
  return m;
}
// aFx = (ink width factor, hair position root 0..tip 1 or -1 for not hair, hair across -1..1, height on the skull as an angle for the gloss, -9 = none)
function bodyMaterial({ hair, hair2, gloss, tips = 0.7, ring = 0 }) {
  return cel(toon('#ffffff', { own: true, vertexColors: true }), 'body', s => {
    s.uniforms.uTip = { value: new Color(hair2) }; s.uniforms.uGloss = { value: new Color(gloss || new Color(hair).lerp(new Color(hair2), 0.6)) }; s.uniforms.uAt = { value: tips }; s.uniforms.uRing = { value: ring };
    s.vertexShader = 'attribute vec4 aFx; varying vec4 vFx;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx;');
    s.fragmentShader = 'uniform vec3 uTip, uGloss; uniform float uAt, uRing; varying vec4 vFx;\n' + s.fragmentShader
      // hair: every lock has a lighter tip, and a ring of gloss runs round the head, broken into one pointed piece per lock
      .replace('#include <color_fragment>', `#include <color_fragment>
        if ( vFx.y >= 0.0 ) {
          float lat = abs( vFx.z ), e = vFx.w - uRing, w = fwidth( e ) + 0.004, v = fwidth( vFx.y ) + 0.004;
          float ring = smoothstep( -w, w, e - 0.62 - 0.2 * lat ) * smoothstep( -w, w, 0.9 - 0.16 * lat * lat - e );
          float tip = smoothstep( -v, v, vFx.y - uAt - 0.13 * ( 1.0 - lat ) );
          diffuseColor.rgb = mix( mix( diffuseColor.rgb, uGloss, ring ), uTip, tip * 0.9 );
        }`)
      // thin lit edge on the upper side separates the figure from a dark court
      .replace('#include <opaque_fragment>', `float edge = 1.0 - abs( dot( normal, normalize( vViewPosition ) ) );
        outgoingLight += diffuseColor.rgb * smoothstep( 0.68, 0.74, edge ) * smoothstep( 0.1, 0.5, normal.y ) * 0.3;
        #include <opaque_fragment>`);
  });
}
// Ink hull with a near-constant width on screen, per-vertex width factor, tinted by the colour it surrounds.
const inkMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
inkMat.onBeforeCompile = s => {
  s.uniforms.uInk = { value: new Color(INK) };
  s.vertexShader = 'attribute vec4 aFx; varying float vInk;\n' + s.vertexShader.replace('#include <project_vertex>', `vInk = aFx.x;
    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    float w = clamp(-mvPosition.z / projectionMatrix[1][1] * 0.0058, 0.0042, 0.024) * aFx.x;
    mvPosition.xyz -= normalize(transformedNormal) * w; // three flips normals on BackSide materials
    gl_Position = projectionMatrix * mvPosition;`);
  s.fragmentShader = 'uniform vec3 uInk; varying float vInk;\n' + s.fragmentShader.replace('#include <color_fragment>', `if (vInk < 0.05) discard;
    diffuseColor.rgb = mix(uInk, vColor.rgb * 0.2, 0.35);`);
};
inkMat.customProgramCacheKey = () => 'nickshot-ink';

// ---------- mesh builder ----------
const colours = new Map();
const rgb = c => { if (!colours.has(c)) colours.set(c, new Color(c)); return colours.get(c); };
const shade = (c, k, to = INK) => '#' + new Color(c).lerp(new Color(to), k).getHexString();
const fn = v => typeof v === 'function' ? v : () => v;

class Builder {
  constructor(rig) { this.rig = rig; this.pos = []; this.nor = []; this.col = []; this.fx = []; this.si = []; this.sw = []; this.idx = []; }
  // grid: rings of points in the space of `bone` (null = model space). w / ink / fx may be values or functions of (ring, column, point);
  // col is per cell: (i, j) colours the faces between ring i and i + 1, column j and j + 1.
  skin(bone, grid, { col = '#fff', w = bone, ink = 1, fx, cap0 = true, cap1 = true, open = false, normal } = {}) {
    const rig = this.rig, b = rig.ix[bone], n = grid[0].length, pts = [], tag = [];
    grid.forEach((r, i) => r.forEach((p, j) => { pts.push(p); tag.push([i, j]); }));
    const tri = [], band = [], cols = open ? n - 1 : n; // band = the (ring, column) cell a triangle belongs to
    for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < cols; j++) {
      const a = i * n + j, c = i * n + (j + 1) % n;
      tri.push(a, a + n, c, c, a + n, c + n); band.push([i, j], [i, j]);
    }
    const cap = (i, flip) => {
      const c = v3(); grid[i].forEach(p => c.addScaledVector(p, 1 / n));
      const k = pts.push(c) - 1; tag.push([i, 0]);
      for (let j = 0; j < n; j++) { const a = i * n + j, e = i * n + (j + 1) % n; flip ? tri.push(k, a, e) : tri.push(k, e, a); band.push([i, j]); }
    };
    if (cap0 && !open) cap(0, true);
    if (cap1 && !open) cap(grid.length - 1, false);
    // the signed volume tells which way the rings were wound
    const mid = v3(); pts.forEach(p => mid.addScaledVector(p, 1 / pts.length));
    const A = v3(), B = v3(), C = v3(); let vol = 0;
    for (let i = 0; i < tri.length; i += 3) vol += A.subVectors(pts[tri[i]], mid).dot(B.subVectors(pts[tri[i + 1]], mid).cross(C.subVectors(pts[tri[i + 2]], mid)));
    if (vol < 0) for (let i = 0; i < tri.length; i += 3) { const t = tri[i + 1]; tri[i + 1] = tri[i + 2]; tri[i + 2] = t; }
    const nor = pts.map(() => v3());
    for (let i = 0; i < tri.length; i += 3) {
      const [a, c, d] = [tri[i], tri[i + 1], tri[i + 2]];
      A.subVectors(pts[c], pts[a]).cross(B.subVectors(pts[d], pts[a]));
      nor[a].add(A); nor[c].add(A); nor[d].add(A);
    }
    // one output vertex per (point, colour), so colour borders are crisp while the normals stay smooth across them
    const fc = fn(col), fw = fn(w), fi = fn(ink), q = bone ? rig.bq[b] : new Quat(), o = bone ? rig.bp[b] : v3(), p = v3(), made = new Map();
    const put = (k, tint) => {
      const key = k + tint; if (made.has(key)) return made.get(key);
      const pt = pts[k], [i, j] = tag[k], out = this.pos.length / 3; made.set(key, out);
      p.copy(pt).applyQuaternion(q).add(o); this.pos.push(p.x, p.y, p.z);
      p.copy(normal ? normal(pt, nor[k].clone().normalize()) : nor[k]).applyQuaternion(q).normalize(); this.nor.push(p.x, p.y, p.z);
      const c = rgb(tint); this.col.push(c.r, c.g, c.b);
      const h = fx ? fx(i, j, pt) : null; this.fx.push(fi(i, j, pt), h ? h[0] : -1, h ? h[1] : 0, h ? h[2] : -9);
      const ws = fw(i, j, pt), list = typeof ws === 'string' ? [ws, 1] : ws;
      for (let e = 0; e < 4; e++) { this.si.push(e * 2 < list.length ? rig.ix[list[e * 2]] : 0); this.sw.push(e * 2 < list.length ? list[e * 2 + 1] : 0); }
      return out;
    };
    tri.forEach((k, t) => { if (t % 3 === 0) { const [i, j] = band[t / 3 | 0], tint = fc(i, j, pts[i * n + j]); this.idx.push(put(k, tint), put(tri[t + 1], tint), put(tri[t + 2], tint)); } });
  }
  // Stack of flat ovals along y. Row: [y, half width, front, back, centre x, centre z]. Angle 0 is the front, 90 the character's right.
  stack(bone, rows, { n = 12, ang = null, e = 1, ...opt } = {}) {
    const at = ang || Array.from({ length: n }, (_, j) => j * TAU / n);
    this.skin(bone, rows.map(r => at.map(a => oval(r, a, e))), opt);
  }
  // Tapered sweep along points with radius per point. up = direction of the flat side.
  tube(bone, path, radius, { n = 6, flat = 1, up = null, ...opt } = {}) {
    const t = v3(), x = v3(), y = v3();
    this.skin(bone, path.map((p, i) => {
      t.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
      if (up) x.crossVectors(t, up); else x.crossVectors(t, Math.abs(t.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0));
      x.normalize(); y.crossVectors(x, t);
      const r = Array.isArray(radius) ? radius[i] : radius;
      return Array.from({ length: n }, (_, j) => { const a = j * TAU / n; return p.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r * flat); });
    }), opt);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.col, 3); f('aFx', this.fx, 4); f('skinWeight', this.sw, 4);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.idx);
    return g;
  }
}
function oval([y, w, f, b = f, cx = 0, cz = 0], a, e = 1) {
  const s = Math.sin(a), c = Math.cos(a), p = 2 / (2 + e - 1); // e > 1 squares the oval off
  const x = Math.sign(s) * Math.abs(s) ** p, z = Math.sign(c) * Math.abs(c) ** p;
  return v3(cx + x * w, y, cz - z * (z > 0 ? f : b));
}
// Smooth lookup in a table of rows sorted by their first column
function table(rows) {
  const n = rows[0].length;
  return y => {
    let i = 0; while (i < rows.length - 2 && (rows[0][0] < rows[1][0] ? y > rows[i + 1][0] : y < rows[i + 1][0])) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], t = clamp((y - b[0]) / (c[0] - b[0]));
    return Array.from({ length: n }, (_, k) => k === 0 ? y : 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  };
}

// ---------- skeleton ----------
class Rig {
  constructor() { this.ix = {}; this.names = []; this.par = []; this.bp = []; this.bq = []; this.lp = []; this.p = []; this.q = []; this.bones = []; }
  add(name, parent, pos, quat = new Quat()) {
    const i = this.names.length, a = parent == null ? -1 : this.ix[parent], bone = new THREE.Bone();
    this.ix[name] = i; this.names.push(name); this.par.push(a); this.bp.push(pos.clone()); this.bq.push(quat.clone());
    this.lp.push(a < 0 ? pos.clone() : pos.clone().sub(this.bp[a]).applyQuaternion(this.bq[a].clone().invert()));
    this.p.push(pos.clone()); this.q.push(quat.clone()); this.bones.push(bone); bone.name = name;
    if (a >= 0) this.bones[a].add(bone);
    return i;
  }
  // Model-space joints (p, q) to the local transforms three.js wants
  apply() {
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i], a = this.par[i];
      if (a < 0) { b.position.copy(this.p[i]); b.quaternion.copy(this.q[i]); continue; }
      tq.copy(this.q[a]).conjugate();
      b.quaternion.multiplyQuaternions(tq, this.q[i]); b.position.subVectors(this.p[i], this.p[a]).applyQuaternion(tq);
    }
  }
}
const tq = new Quat();

const ARM_BIND = 50 * RAD, ANKLE = 0.085, BALL = 0.115; // BALL = ankle to ball of the foot
function dims(id, kit, racket) {
  const own = dressed(id, kit), c = { ...own, frame: racket?.frame || own.racket, tip: racket?.tip || (own.trim === own.racket ? '#ffffff' : own.trim), grip: racket?.grip || shade(own.shorts, 0.3) }, l = LOOK[id], H = c.height, k = H / 1.74, hh = (0.268 + (H - 1.58) * 0.1) * (l.head || 1); // about six heads tall
  const chin = H - hh, sh = chin - 0.098 * k, hip = 0.5 * H, leg = hip - ANKLE;
  const under = id === 'bruno' ? '#4a1208' : '#a03468'; // tint of shaded skin
  return { c, l, id, H, under, k, hh, chin, sh, hip, hips: hip + 0.045 * k, stand: hip + 0.032 * k, thigh: leg * 0.52, shin: leg * 0.48, upper: 0.262 * k, fore: 0.258 * k, hipX: l.hip * 0.62, neck: 0.051 * k * (0.55 + 0.45 * c.bulk) * (l.fem ? 0.9 : 1), bulk: c.bulk };
}
function skeleton(d) {
  const r = new Rig(), { k } = d;
  const span = d.sh - d.hips;
  r.add('hips', null, v3(0, d.hips, 0));
  r.add('spine', 'hips', v3(0, d.hips + span * 0.22, 0));
  r.add('chest', 'spine', v3(0, d.hips + span * 0.55, 0));
  r.add('neck', 'chest', v3(0, d.sh + 0.01 * k, 0.012));
  r.add('head', 'neck', v3(0, d.chin + 0.02, 0.012));
  for (const [s, x] of [['R', 1], ['L', -1]]) {
    const q = new Quat().setFromAxisAngle(v3(0, 0, 1), x * ARM_BIND), dir = v3(0, -1, 0).applyQuaternion(q), at = v3(x * d.l.sh, d.sh, 0.005);
    r.add('arm' + s, 'chest', at, q);
    r.add('fore' + s, 'arm' + s, at.clone().addScaledVector(dir, d.upper), q);
    r.add('hand' + s, 'fore' + s, at.clone().addScaledVector(dir, d.upper + d.fore), q);
    r.add('thigh' + s, 'hips', v3(x * d.hipX, d.hip, 0));
    r.add('shin' + s, 'thigh' + s, v3(x * d.hipX, d.hip - d.thigh, 0));
    r.add('foot' + s, 'shin' + s, v3(x * d.hipX, ANKLE, 0));
    r.add('toe' + s, 'foot' + s, v3(x * d.hipX, 0.025, -BALL));
  }
  r.add('fist', 'foreR', r.bp[r.ix.handR], r.bq[r.ix.handR]); // fist turns towards the forearm, handR carries the racket
  const q = r.bq[r.ix.handL], at = r.bp[r.ix.handL], g = 1.12;
  r.add('fin1', 'handL', v3(0, -0.062 * g, 0).applyQuaternion(q).add(at), q);
  r.add('fin2', 'fin1', v3(0, -0.098 * g, 0).applyQuaternion(q).add(at), q);
  return r;
}

// ---------- body ----------
// Head half width, front and back depth by height, all in head heights (0 = chin, 1 = crown): small rounded chin, full cheek, a dip at the eyes, a high forehead
const headRow = table([
  [0.0, 0.074, 0.322, -0.232], [0.025, 0.140, 0.348, -0.15], [0.07, 0.206, 0.364, -0.02], [0.14, 0.271, 0.374, 0.10], [0.24, 0.332, 0.376, 0.235],
  [0.34, 0.370, 0.370, 0.335], [0.44, 0.389, 0.367, 0.405], [0.56, 0.396, 0.386, 0.440], [0.70, 0.387, 0.390, 0.444], [0.82, 0.342, 0.346, 0.392], [0.92, 0.245, 0.250, 0.292], [0.985, 0.10, 0.10, 0.13]]);
const HEAD_Y = -0.02, HEAD_Z = -0.012; // chin and axis relative to the head bone
function headPoint(d, u, a) {
  const [, w, f, b] = headRow(u), j = lerp(d.l.jaw, 1, smooth(0.08, 0.5, u));
  const p = oval([0, w * j, f, b], a, u > 0.3 ? 1.25 : 1.12);
  return p.multiplyScalar(d.hh).add(v3(0, HEAD_Y + u * d.hh, HEAD_Z));
}
// Front surface of the head at a given x, used to lay the eye and mouth patches on it
function facePoint(d, x, u, lift) {
  const [, w, f] = headRow(u), W = w * d.hh * lerp(d.l.jaw, 1, smooth(0.08, 0.5, u)), p = 2 / (2 + (u > 0.3 ? 0.25 : 0.12));
  const s = clamp(Math.abs(x) / W, 0, 0.98) ** (1 / p), z = Math.sqrt(Math.max(0, 1 - s * s)) ** p * f * d.hh;
  return v3(x, HEAD_Y + u * d.hh, HEAD_Z - z - lift);
}
// normals of the face are blended towards an egg so the shade falls on it as one clean shape
const eggNormal = (hh, k = 0.85) => { const mid = v3(0, HEAD_Y + 0.5 * hh, HEAD_Z); return (p, m) => { const e = p.clone().sub(mid); e.y = e.y * 0.55 + 0.14 * hh; return m.lerp(e.normalize(), k); }; };
// Half width, front and back depth of the shirt by height v: 0 = hip joint, 1 = shoulder joint. The slope from the neck to the shoulder is part of it.
const torsoRows = d => {
  const { l, k, neck } = d, z = k * (0.62 + 0.38 * d.bulk), f = l.fem, tee = l.top === 'tee', c = l.chest, s = l.sh, hem = d.hipX + (f ? 0.086 : 0.09) * l.leg * k, waist = f && !tee ? l.waist : lerp(l.waist, hem, f ? 0.2 : tee ? 0.36 : 0.28);
  const deep = Math.max(0.106 * z, 0.102 * l.leg * k + 0.006);
  return [[-0.1, hem, deep, deep * 1.1], [0.08, lerp(hem, waist, 0.32), deep * 0.94, deep * 1.02], [0.32, waist, (f ? 0.072 : 0.086) * z, 0.082 * z], [0.52, lerp(waist, c, 0.62), (f ? 0.092 : 0.097) * z, 0.084 * z],
    [0.7, c, (f ? 0.113 : 0.112) * z, 0.096 * z], [0.84, lerp(c, s, tee ? 0.4 : 0.1), (f ? 0.1 : 0.105) * z, 0.1 * z], [0.94, lerp(c, s, tee ? 0.86 : 0.2) * (tee ? 1 : f ? 0.95 : 1), 0.084 * z, 0.092 * z], [1.0, s * (tee ? 0.9 : f ? 0.78 : 0.86), 0.067 * z, 0.079 * z],
    [1.05, s * (tee ? 0.64 : 0.6), 0.058 * z, 0.07 * z], [1.1, neck * 1.5, 0.054 * k, 0.062 * k], [1.15, neck * 1.1, 0.05 * k, 0.056 * k]];
};
const SIDE = [0, 15, 30, 45, 60, 74, 90, 106, 120, 135, 150, 165, 180, 195, 210, 225, 240, 254, 270, 286, 300, 315, 330, 345].map(a => a * RAD);
const onSide = j => j === 5 || j === 6 || j === 17 || j === 18;
const SHIRT = [1.115, 1.075, 1.03, 0.985, 0.93, 0.85, 0.74, 0.62, 0.5, 0.38, 0.26, 0.14, 0.04]; // heights of the rings of a shirt
const loose = (l, v) => l.top === 'tee' ? 1.035 + (l.fem ? 0.03 : 0.045) * smooth(0.34, -0.06, v) : 1.03;
const shirtRow = (d, v, g = 1) => { const [, w, f, z] = d.torso(v); return [d.hip + v * (d.sh - d.hip), w * g, f * g, z * g, 0, 0.004]; };
const round = (rows, g = 1) => rows.map(([y, r, r2 = r]) => [y, r * g, r2 * g]);

function buildBody(b, d) {
  const { c, l, k, neck } = d, skin = c.skin, skinLow = shade(c.skin, 0.3, d.under), tee = l.top === 'tee';
  const span = d.sh - d.hip, Y = v => d.hip + v * span, V = y => (y - d.hip) / span;
  d.torso = table(torsoRows(d)); const pop = c.trim === '#ffffff' ? c.shirt : c.trim;
  const wt = (i, j, p) => {
    const v = V(p.y), a = smooth(0.12, 0.38, v), e = smooth(0.42, 0.72, v), leg = smooth(0.2, -0.1, v) * lerp(0.62, 0.1, smooth(-0.06, 0.05, p.z)), r = smooth(-0.07, 0.07, p.x); // the front hem rides on the thighs
    return leg > 0 ? ['hips', 1 - leg - a, 'thighR', leg * r, 'thighL', leg * (1 - r)].concat(a > 0 ? ['spine', a] : []) : ['hips', 1 - a, 'spine', a * (1 - e), 'chest', a * e];
  };

  // neck: leans forward a little, widens into the shoulders, darker under the jaw
  b.stack(null, [[d.sh - 0.02, 1.2, 1.1, 1.2, 0.006], [d.sh + 0.03 * k, 1.06, 1.0, 1.1, 0.004], [lerp(d.sh, d.chin, 0.62), 0.96, 0.95, 1.02, 0.002], [d.chin - 0.004, 0.95, 0.95, 1, 0.004], [d.chin + 0.05, 1, 0.86, 1.08, 0.012]].map(([y, w, f, z, cz]) => [y, w * neck, f * neck, z * neck, 0, cz]),
    { n: 14, col: i => i > 1 ? skinLow : skin, w: i => i < 1 ? 'chest' : i < 3 ? 'neck' : ['neck', 0.4, 'head', 0.6], cap0: false, cap1: false });

  // shirt: neck opening down to the hem, folded inside so the edge has thickness
  const low = l.skirt ? 0.24 : -0.06, rows = SHIRT.filter(v => v > low + 0.06).concat(low + 0.04, low).map(v => shirtRow(d, v, loose(l, v)));
  rows.push(shirtRow(d, low + 0.03, 0.8));
  const last = rows.length - 1, panel = l.cut === 'bolt' ? shade(c.shirt, 0.34) : l.cut === 'brush' ? shade(c.shirt, 0.3) : c.trim;
  b.stack(null, rows, { ang: SIDE, e: 1.15, cap0: false, cap1: false, w: wt, ink: i => l.skirt && i > last - 3 ? 0 : 1, col: (i, j) => i === last - 2 ? c.trim : i > last - 2 ? shade(c.shirt, 0.4) : (onSide(j) && i > 4) || (l.cut === 'wave' && i > 8) ? panel : c.shirt });
  // collar: a rib round the neck, or a stand-up one
  const tall = l.cut === 'gilt' ? 0.03 : l.cut === 'slash' ? 0.018 : 0.004, rib = (y, g) => [Y(1.1) + y * k, neck * 1.24 * g, 0.056 * k * g, 0.062 * k * g, 0, 0.004];
  b.stack(null, [rib(-0.004, 1.1), rib(0.006, 1.12), rib(0.008 + tall, tall > 0.01 ? 0.98 : 1.06), rib(0.012 + tall, tall > 0.01 ? 1.0 : 1.02), rib(0.004 + tall, 0.9)], { n: 18, cap0: false, cap1: false, w: 'chest', col: i => i < 1 || i > 1 || tall < 0.01 ? c.trim : c.shirt });

  const sw = (i, j, p) => { const t = smooth(0.09, -0.14, p.y - d.hip) * lerp(0.9, 0.45, smooth(-0.05, 0.08, p.z)), r = smooth(-0.05, 0.05, p.x); return ['hips', 1 - t, 'thighR', t * r, 'thighL', t * (1 - r)]; };
  const dark = shade(c.shorts, 0.45);
  if (l.skirt) { // knife pleats: a wide lit face, then a narrow one that turns under
    const n = 40, base = shirtRow(d, 0.26), sk = [[0.275, 1.05, 1.1, 0], [0.2, 1.17, 1.2, 0.012], [0.06, 1.62, 1.46, 0.034], [-0.1, 1.95, 1.72, 0.055], [-0.215, 2.12, 1.88, 0.066], [-0.27, 2.19, 1.95, 0.07], [-0.24, 1.95, 1.72, 0.06]];
    b.skin(null, sk.map(([v, gw, gd, a]) => Array.from({ length: n }, (_, j) => { const t = (j - (j % 2) * 0.42) * TAU / n, p = 1 + (j % 2 ? a : -a); return oval([Y(v), base[1] * gw * p, base[2] * gd * p, base[3] * gd * p], t); })),
      { cap0: false, cap1: false, w: sw, col: (i, j) => i === 5 ? dark : i === 4 ? (c.style === 'long' ? c.trim : c.shirt) : i < 1 ? c.trim : j % 2 ? c.shorts : shade(c.shorts, 0.24) });
  }
  b.stack(null, [[0.3, 0.9], [0.12, 0.92], [-0.02, 0.88], [-0.14, 0.7], [-0.24, 0.32]].map(([v, g]) => { const r = shirtRow(d, Math.max(v, 0)); return [Y(v), r[1] * g, r[2] * g, r[3] * g, 0, 0.004]; }), { n: 14, col: l.skirt ? dark : c.shorts, w: 'hips', ink: 0, cap0: false });
  for (const s of ['R', 'L']) { buildLeg(b, d, s, pop, dark); buildShoe(b, d, s); }
  buildArms(b, d, skin);
  buildHead(b, d, skin, skinLow);
  buildRacket(b, d);
}

function buildLeg(b, d, s, pop, dark) {
  const { c, l, k } = d, T = d.thigh, S = d.shin, lg = l.leg * k, x = s === 'R' ? 1 : -1, up = 'thigh' + s, lo = 'shin' + s, tall = c.style === 'long', tights = l.legs === 'tights', jogger = l.legs === 'jogger';
  const knee = (i, j, p) => { const t = smooth(-T + 0.06, -T - 0.06, p.y); return [up, 1 - t, lo, t]; };
  // full thigh, small knee, calf high and set back, slim ankle. The sock starts at row `cut`.
  const leg = [[-0.28 * T, 0.073, 0.075, 0.075, 0.004, 0], [-0.55 * T, 0.067, 0.069, 0.066, 0.004, -0.007], [-0.8 * T, 0.055, 0.058, 0.05, 0.001, -0.007], [-0.95 * T, 0.049, 0.056, 0.042, 0, -0.006], [-T - 0.06 * S, 0.046, 0.05, 0.043, 0, -0.001],
    [-T - 0.2 * S, 0.054, 0.045, 0.06, 0.005, 0.01], [-T - 0.34 * S, 0.055, 0.043, 0.063, 0.005, 0.011], [-T - 0.48 * S, 0.047, 0.039, 0.053, 0.002, 0.009], [-T - 0.63 * S, 0.037, 0.034, 0.041, 0, 0.006], [-T - 0.8 * S, 0.03, 0.03, 0.033, 0, 0.004], [-T - S, 0.029, 0.031, 0.033, 0, 0.002]];
  const cut = tall ? 2 : jogger ? 9 : tights ? 10 : 7, cloth = shade(c.shorts, 0.12, '#000000'), angs = 14, line = x > 0 ? 3 : 10;
  b.stack(up, leg.map(r => [r[0], r[1] * lg, r[2] * lg, r[3] * lg, r[4] * x, r[5]]), { n: angs, col: (i, j) => i >= cut ? tall ? c.shorts : '#ffffff' : tights ? j === line ? c.trim : cloth : jogger && i < 7 ? c.shorts : c.skin, w: knee, cap0: false, cap1: false });
  const cuff = (y, r, bottom, first, g = 1, high = 0.018) => b.stack(up, [[high + 0.002, 0.98], [high, 1.1], [0.003, 1.12], [-0.014, 1.11], [-0.016, 0.98]].map(([dy, q]) => [y + dy, r[1] * lg * g * q, r[2] * lg * g * q, r[3] * lg * g * q, r[4] * x, r[5]]), { n: angs, col: i => i > 1 ? bottom : first, w: knee, cap0: false, cap1: false });
  if (jogger) { // loose trousers, caught in a band on the calf
    const wide = [[-0.1 * T, 0.083], [-0.4 * T, 0.082], [-0.72 * T, 0.074], [-0.95 * T, 0.067], [-T - 0.1 * S, 0.065], [-T - 0.28 * S, 0.069], [-T - 0.44 * S, 0.066], [-T - 0.55 * S, 0.052]];
    b.stack(up, wide.map(([y, r], i) => [y, r * lg, r * 0.98 * lg, r * 1.04 * lg, 0.003 * x, i > 4 ? 0.008 : 0]), { n: angs, col: (i, j) => j === line ? c.trim : c.shorts, w: knee, cap0: false, cap1: false });
    cuff(-T - 0.57 * S, [0, 0.044, 0.041, 0.049, 0, 0.007], c.trim, c.trim, 1.02, 0.02);
  } else if (tights) cuff(leg[9][0], leg[9], c.trim, c.trim);
  else { cuff(leg[cut][0], leg[cut], tall ? c.trim : pop, tall ? c.trim : '#ffffff'); if (!tall) cuff(leg[cut][0] - 0.036 * k, leg[cut + 1], '#ffffff', pop, 1.04, 0.004); }
  if (jogger) cuff(leg[9][0], leg[9], '#ffffff', '#ffffff');
  // leg of the shorts: straight cut, a stripe down the side and a band round the hem
  const g = l.skirt || jogger ? 1 : 1.05, hem = -(l.skirt ? 0.44 : jogger ? 0.3 : tights ? 0.5 : 0.66) * T;
  const rows = [[0.05, 0.06], [0, 0.08], [-0.16 * T, 0.086], [hem + 0.05, 0.087], [hem + 0.022, 0.0885], [hem, 0.091], [hem + 0.02, 0.068]];
  const at = [0, 26, 52, 74, 106, 130, 155, 180, 205, 230, 254, 286, 308, 334].map(a => a * RAD), stripe = x > 0 ? 3 : 10;
  b.stack(up, rows.map(([y, r]) => [y, r * lg * g, r * 0.97 * lg * g, r * 1.0 * lg * g, 0.004 * x, -0.002]), { ang: at, cap0: false, cap1: false, ink: i => jogger && i > 2 ? 0 : 1,
    col: (i, j) => i === 5 || l.skirt ? dark : jogger ? j === stripe ? c.trim : c.shorts : i === 4 || j === stripe ? pop : c.shorts,
    w: (i, j, p) => { const t = smooth(0.06, -0.1, p.y); return ['hips', 1 - t, up, t]; } });
}

function buildShoe(b, d, s) {
  const { c, k, l } = d, g = k * (0.8 + 0.2 * l.leg), x = s === 'R' ? 1 : -1, n = 20;
  const white = /^#(ffffff|e9ecf5|fff)/.test(c.shoe), dark = c.shoe === '#1a1530';
  const sole = white ? c.trim : '#ffffff', accent = white ? c.racket : dark ? c.trim : c.shorts, inner = shade(accent, 0.35);
  const w = (i, j, p) => { const t = smooth(-BALL + 0.02, -BALL - 0.02, p.z); return ['foot' + s, 1 - t, 'toe' + s, t]; };
  // footprint: long oval, wider at the ball than at the heel, turned in a little at the toe, toe lifted
  const ring = (y, grow, front = -0.19, back = 0.076, spring = 0.016) => Array.from({ length: n }, (_, j) => {
    const p = oval([y, 1, (back - front) / 2, (back - front) / 2, 0, (back + front) / 2], j * TAU / n, 1.3), t = smooth(0.05, -0.1, p.z);
    p.x *= lerp(0.037, 0.05, t) * grow * (0.85 + 0.15 * d.bulk); p.x -= x * 0.012 * smooth(-0.08, -0.2, p.z);
    p.y += spring * smooth(-0.1, -0.2, p.z);
    return p.multiplyScalar(g).setY(p.y - ANKLE);
  });
  b.skin('foot' + s, [ring(0, 0.88, -0.176, 0.068), ring(0.007, 1.02, -0.192, 0.08), ring(0.021, 1.07, -0.198, 0.086), ring(0.032, 1.05, -0.194, 0.083), ring(0.035, 0.96, -0.186, 0.074)], { col: i => i < 1 ? shade(sole, 0.32) : i === 1 && sole === '#ffffff' ? accent : sole, w });
  // upper: low toe, laces on a slope, collar that dips at the ankle bone
  const top = (y, grow, front, back, dip) => ring(y, grow, front, back, 0).map(p => p.setY(p.y - dip * Math.exp(-(((p.z / g - 0.012) / 0.032) ** 2))));
  const up = [ring(0.031, 0.98, -0.188, 0.076), ring(0.046, 0.98, -0.186, 0.077, 0.013), ring(0.06, 0.93, -0.17, 0.075, 0.008), ring(0.074, 0.84, -0.134, 0.071, 0.002), ring(0.088, 0.77, -0.098, 0.067, 0), top(0.102, 0.74, -0.07, 0.063, 0.006), top(0.118, 0.78, -0.056, 0.067, 0.014), top(0.115, 0.6, -0.04, 0.05, 0.012)];
  const slash = (i, j) => { const q = j <= n / 2 ? j : n - j; return i > 0 && i < 4 && (q === 7 - i || q === 8 - i); };     // a slanted stripe on both sides
  b.skin('foot' + s, up, { cap0: false, col: (i, j) => i > 5 ? inner : i > 4 || j === n / 2 - 1 || j === n / 2 || (i < 1 && (j < 3 || j > n - 4)) || slash(i, j) ? accent : c.shoe, w });
  for (let i = 0; i < 3; i++) { // laces
    const z = -0.068 - i * 0.026, y = 0.0985 - i * 0.0105;
    b.tube('foot' + s, [-1, 0, 1].map(t => v3(t * 0.026, y - Math.abs(t) * 0.009 + (t === 0 ? 0.004 : 0), z).multiplyScalar(g).add(v3(0, -ANKLE, 0))), 0.0062 * g, { n: 5, flat: 0.7, col: white ? accent : '#ffffff', w, ink: 0.35 });
  }
}

function buildArms(b, d, skin) {
  const { c, l, k } = d, U = d.upper, F = d.fore, a = l.arm * k * 0.98, m = l.arm > 1.2 ? 1 : 0, tee = l.top === 'tee';
  for (const s of ['R', 'L']) {
    const x = s === 'R' ? 1 : -1, up = 'arm' + s, lo = 'fore' + s;
    const w = (i, j, p) => { const t = smooth(-U + 0.045, -U - 0.045, p.y), h = smooth(0.0, 0.05, p.y) * 0.5; return ['chest', h, up, (1 - t) * (1 - h), lo, t]; };
    // round shoulder, upper arm, narrow elbow, forearm that swells below it and runs into a slim wrist
    const arm = [[0.05, 0.026], [0.036, 0.045, 0.047], [0.006, 0.054 + m * 0.006, 0.057 + m * 0.004], [-0.2 * U, 0.05, 0.053], [-0.42 * U, 0.044 + m * 0.004, 0.049 + m * 0.004], [-0.68 * U, 0.04, 0.044], [-0.9 * U, 0.034, 0.036], [-U - 0.08 * F, 0.036, 0.036], [-U - 0.24 * F, 0.042, 0.039], [-U - 0.5 * F, 0.036, 0.033], [-U - 0.8 * F, 0.0265, 0.025], [-U - 0.95 * F, 0.025, 0.024]];
    const cover = s === 'R' ? l.glove ? 6 : l.longSleeve ? 3 : 99 : 99, cc = l.glove ? c.shirt : c.shorts; // racket-arm sleeve
    const ringOn = (bone, y0, rows, col) => b.stack(bone, rows.map(([y, r]) => [y0 + y, r * a, r * a * 1.03]), { n: 14, col, w: bone === lo ? lo : w, cap0: false, cap1: false });
    if (tee) for (const r of arm) if (r[0] > -0.3 * U) for (let i = 1; i < r.length; i++) r[i] *= 0.84;      // slimmer inside the sleeve, or it shows through
    if (tee) for (const r of arm.slice(0, 3)) { r[0] = -0.16 * U; r[1] = 0.02; r.length = 2; }      // the arm starts inside the sleeve: its shoulder bends differently and came through
    b.stack(up, round(arm, a), { n: 14, col: i => i >= cover ? cc : skin, w, cap1: false, ink: i => i > 5 && i < 9 ? 0.55 : 1 });
    if (cover === 6) ringOn(up, arm[6][0], [[0.014, 0.033], [0.012, 0.0405], [-0.01, 0.0405], [-0.012, 0.033]], c.trim);
    if (tee) { // sleeve: follows the shoulder, opens a little at the arm
      const L = -(l.fem ? 0.46 : l.cut === 'brush' ? 0.72 : 0.62) * U, open = l.cut === 'brush' ? 0.008 : 0, body = l.cut === 'raglan' ? c.trim : c.shirt, edge = l.cut === 'raglan' ? c.shirt : c.trim;
      b.stack(up, round([[0.06, 0.022], [0.048, 0.044], [0.014, 0.0605], [-0.2 * U, 0.061], [L + 0.05, 0.062 + open * 0.6], [L + 0.024, 0.064 + open], [L, 0.0665 + open], [L + 0.02, 0.05]], a), { n: 16, col: i => i > 5 ? shade(body, 0.45) : i > 4 ? edge : body, w, cap1: false });
    }
    ringOn(lo, -0.8 * F, [[0.03, 0.0255], [0.028, 0.034], [0.006, 0.0355], [-0.026, 0.0345], [-0.03, 0.0245]], i => i < 2 ? '#ffffff' : c.trim === '#ffffff' ? c.shoe : c.trim); // wristband hides the wrist joint
    if (m) ringOn(up, -0.5 * U, [[0.018, 0.042], [0.016, 0.0525], [-0.012, 0.0515], [-0.014, 0.042]], c.shoe);
  }
  const g = 1.14 * k * (0.7 + 0.3 * l.arm), hand = l.glove ? c.shirt : skin, P = (...p) => v3(...p).multiplyScalar(g);
  // racket fist: the forearm enters from +x, fingers wrap the handle (y axis) on the far side
  b.tube('fist', [P(0.062, 0, 0.004), P(0.036, 0.002, 0.012), P(0.006, 0.003, 0.02), P(-0.014, 0.003, 0.02)], [0.026 * g, 0.036 * g, 0.041 * g, 0.037 * g], { n: 8, flat: 0.48, up: v3(0, 0, 1), col: hand });
  for (let i = 0; i < 4; i++) {
    const y = -0.031 + i * 0.0205, r = (0.0118 - Math.abs(i - 1.6) * 0.0008) * g;
    b.tube('fist', [P(-0.006, y, 0.027), P(-0.032, y, 0.021), P(-0.043, y, 0), P(-0.031, y, -0.022), P(-0.006, y, -0.027)], [r, r * 1.05, r, r, r * 0.75], { n: 5, col: skin, ink: 0.6 });
  }
  b.tube('fist', [P(0.034, 0.024, -0.006), P(0.012, 0.04, -0.024), P(-0.02, 0.043, -0.031)], [0.0135 * g, 0.0135 * g, 0.009 * g], { n: 6, col: skin, ink: 0.7 });
  // free hand: palm faces the body, thumb forward
  b.stack('handL', [[0.022, 0.017, 0.022], [-0.004, 0.018, 0.031], [-0.034, 0.018, 0.038], [-0.062, 0.015, 0.037]].map(r => r.map(v => v * g)), { n: 8, col: skin, cap0: false });
  for (let i = 0; i < 4; i++) {
    const z = (-0.0285 + i * 0.019), L = [0.062, 0.072, 0.068, 0.054][i], r = 0.0112 * g;
    b.tube('handL', [P(0, -0.054, z), P(0.002, -0.066, z), P(0.007, -0.062 - L * 0.5, z * 1.05), P(0.014, -0.062 - L, z * 1.05)], [r, r * 1.02, r, r * 0.62], { n: 5, col: skin, ink: 0.7, w: i => i < 1 ? 'handL' : i < 2 ? 'fin1' : i < 3 ? ['fin1', 0.5, 'fin2', 0.5] : 'fin2' });
  }
  b.tube('handL', [P(0.004, -0.012, -0.024), P(0.01, -0.04, -0.047), P(0.016, -0.072, -0.052)], [0.014 * g, 0.0125 * g, 0.0085 * g], { n: 6, col: skin, ink: 0.8 });
}

function buildHead(b, d, skin, low) {
  const { hh, l } = d, us = [0.0, 0.02, 0.05, 0.09, 0.14, 0.2, 0.27, 0.35, 0.44, 0.53, 0.64, 0.77, 0.9, 0.985], n = 36, soft = eggNormal(hh);
  b.skin('head', us.map(u => Array.from({ length: n }, (_, j) => headPoint(d, u, j * TAU / n))), { col: skin, normal: soft });
  // nose: a low bridge and a small tip, seen mostly from the side
  const np = (x, u, z) => { const p = facePoint(d, x * hh, u, 0); p.z -= z * hh; return p; };
  b.skin('head', [[np(-0.024, 0.262, -0.002), np(0, 0.254, 0.014), np(0.024, 0.262, -0.002)], [np(-0.018, 0.285, 0.004), np(0, 0.288, 0.047), np(0.018, 0.285, 0.004)], [np(-0.013, 0.33, -0.002), np(0, 0.335, 0.026), np(0.013, 0.33, -0.002)], [np(-0.008, 0.41, -0.006), np(0, 0.41, 0.004), np(0.008, 0.41, -0.006)]], { col: skin, ink: 0.3, open: true, normal: (p, m) => soft(p, m.z > 0 ? m.negate() : m) });
  // ears
  for (const x of [1, -1]) {
    const o = v3(x * 0.38 * hh, HEAD_Y + 0.39 * hh, HEAD_Z + 0.05 * hh), e = (g, out) => Array.from({ length: 12 }, (_, j) => { const a = j * TAU / 12; return v3(x * (out + 0.014 * Math.sin(a)) * hh, (Math.cos(a) * 0.1 * g - 0.01 + (Math.cos(a) > 0 ? 0.012 * g : 0)) * hh, (Math.sin(a) * 0.058 * g + 0.02 + Math.cos(a) * 0.022) * hh).add(o); });
    b.skin('head', [e(0.55, -0.04), e(0.95, 0.012), e(1, 0.034), e(0.6, 0.028)], { col: i => i > 1 ? low : skin, ink: 0.7 });
  }
  if (l.jaw > 1.1) for (const x of [1, -1]) b.tube('head', [0.5, 0.38, 0.25].map((u, i) => headPoint(d, u, x * (92 - i * 6) * RAD)), [0.034 * hh, 0.044 * hh, 0.012 * hh], { n: 6, flat: 0.45, up: v3(x, 0, 0), col: shade(d.c.hair, 0.45, '#7a4a18'), ink: 0.4 }); // sideburns
}

const RL = 0.43, RW = 0.112, RH_ = 0.155; // racket: grip centre to head centre, head half width and half height
function buildRacket(b, d) {
  const { c } = d, pts = [], n = 26;
  for (let i = 0; i < n; i++) { const a = i * TAU / n, y = Math.cos(a); pts.push(v3(Math.sin(a) * RW * (y < 0 ? 1 - 0.13 * y * y : 1), RL + y * RH_, 0)); }
  // closed loop, so it is laid out ring by ring instead of with tube()
  const t = v3(), z = v3(0, 0, 1), x = v3();
  const ring = i => { t.subVectors(pts[(i + 1) % n], pts[(i + n - 1) % n]).normalize(); x.crossVectors(t, z); return Array.from({ length: 6 }, (_, j) => { const a = j * TAU / 6; return pts[i % n].clone().addScaledVector(x, Math.cos(a) * 0.0085).addScaledVector(z, Math.sin(a) * 0.0135); }); };
  b.skin('handR', Array.from({ length: n + 1 }, (_, i) => ring(i)), { col: i => i < 4 || i > n - 5 ? c.tip : c.frame, cap0: false, cap1: false });
  for (const s of [1, -1]) b.tube('handR', [v3(s * 0.006, 0.15, 0), v3(s * 0.02, 0.215, 0), v3(s * 0.056, 0.285, 0), v3(s * 0.084, 0.335, 0)], [0.0105, 0.01, 0.0095, 0.008], { n: 6, col: c.frame, up: z });
  b.tube('handR', [v3(0, 0.1, 0), v3(0, 0.19, 0)], [0.0125, 0.0115], { n: 6, col: c.frame });
  const grip = [-0.088, -0.084, -0.07, -0.068, -0.02, 0.03, 0.07, 0.105, 0.112];
  b.stack('handR', grip.map((y, i) => [y, i < 1 ? 0.012 : i < 3 ? 0.0195 : i > 7 ? 0.0125 : 0.0165, i < 1 ? 0.012 : i < 3 ? 0.0195 : i > 7 ? 0.0125 : 0.0165]), { n: 8, col: i => i < 2 ? c.frame : c.grip });
}

// ---------- hair ----------
// Locks are lens-section sweeps through a few points. Points are given either on the skull in polar form
// S(azimuth from the face, elevation, radius factor) or directly in head heights H(x, height, z).
function hairKit(b, d) {
  const { hh } = d, C = v3(0, HEAD_Y + 0.57 * hh, HEAD_Z + 0.028 * hh), R = v3(0.405, 0.45, 0.425).multiplyScalar(hh), Q = v3();
  const S = (az, el, r = 1) => { az *= RAD; el *= RAD; return v3(Math.cos(el) * Math.sin(az) * R.x, Math.sin(el) * R.y, -Math.cos(el) * Math.cos(az) * R.z).multiplyScalar(r).add(C); };
  const H = (x, y, z) => v3(x * hh, HEAD_Y + y * hh, HEAD_Z + z * hh);
  const T = v3(), X = v3(), O = v3();
  const skull = p => Q.subVectors(p, C).divide(R); // 1 long on the scalp
  const angle = p => { const r = skull(p).length(); return r > 1.62 ? -9 : Math.asin(clamp(Q.y / r, -1, 1)); };
  // Near the head all locks are lit like one round mass, so the shade is one big shape and not a stripe on each lock
  const mass = (p, m, by) => { const r = skull(p).length(); return m.lerp(Q.divide(R).normalize(), by * (1 - smooth(1.7, 2.6, r))); };
  // tip = a loose lock with a lighter end; one that is tied up has thin lines, or a combed head turns black from afar.
  // width and thickness in head heights; blunt = share of the width kept at the tip; one = how much it is lit as part of the mass
  const lock = (ctrl, width, thick, { seg = 8, blunt = 0, root = 0.6, belly = 0.4, tip = true, col = d.c.hair, w = 'head', ink = tip ? 0.8 : 0.35, twist = 0, shine = true, one = 0.62 } = {}) => {
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal'), rings = [], line = [];      // line: thinner where the lock is thin
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, p = curve.getPoint(s); curve.getTangent(s, T);
      O.set(p.x - C.x, Math.max(0, p.y - C.y), p.z - C.z).normalize();
      X.crossVectors(T, O).normalize(); if (twist) X.applyAxisAngle(T, twist * s); O.crossVectors(X, T).normalize();
      const f = s < belly ? lerp(root, 1, Math.sin(s / belly * Math.PI / 2)) : lerp(1, blunt, ((s - belly) / (1 - belly)) ** (blunt ? 2.4 : 1.3));
      line.push(ink * lerp(0.25, 1, smooth(0.1, 0.85, f)));
      const a = width * hh * Math.max(f, 0.015), t = thick * hh * Math.max(f, 0.03);
      rings.push([[-1, 0], [-0.55, 0.72], [0, 1], [0.55, 0.72], [1, 0], [0, -0.55]].map(([u, v]) => p.clone().addScaledVector(X, u * a).addScaledVector(O, v * t)));
    }
    b.skin('head', rings, { col, ink: i => line[i], w: typeof w === 'function' ? (i, j, p) => w(Math.min(1, i / seg), p) : w, cap0: false, normal: one ? (p, m) => mass(p, m, one) : undefined,
      fx: (i, j, p) => [tip ? Math.min(0.999, i / seg) : 0.4, [-1, -0.55, 0, 0.55, 1, 0][j], shine ? angle(p) : -9] });
  };
  // skull cap down to a hairline el(az)
  const cap = (line, r = 1.05, col = d.c.hair) => {
    const n = 30, m = 8, rings = [];
    for (let i = 0; i <= m; i++) rings.push(Array.from({ length: n }, (_, j) => { const az = j * 360 / n, e = line(Math.abs(wrap(az * RAD) / RAD)); return S(az, lerp(88, e, (i / m) ** 0.85), i === m ? r - 0.04 : r); }));
    b.skin('head', rings, { col, cap1: false, ink: 0.8, fx: () => [0.4, 0, -9] });
  };
  return { S, H, lock, cap, C, R };
}
const hairline = a => a < 60 ? lerp(38, 26, a / 60) : a < 95 ? lerp(26, -4, (a - 60) / 35) : a < 130 ? lerp(-4, -40, (a - 95) / 35) : -44;

// Weights along a chain of bones for lock position s
const chainW = names => s => { const u = s * (names.length - 0.2) - 0.5, i = clamp(Math.floor(u), 0, names.length - 2), t = clamp(u - i); return [names[i], 1 - t, names[i + 1], t]; };

const HAIR = {
  // Swept up and back like a flame: big clumps on the crown, smaller ones towards the neck, a few strands over the headband
  spiky(b, d, rig) {
    const { S, H, lock, cap, C } = hairKit(b, d), c = d.c, hh = d.hh, deep = shade(c.hair, 0.3, '#5a0a30');
    cap(hairline, 1.075, deep);
    // grows straight out of the scalp and then bends towards `comb`
    const spike = (az, el, comb, len, w, col) => {
      const at = S(az, el, 1.1), out = at.clone().sub(C).normalize(), dir = v3(comb[0] - 0.22, comb[1], comb[2]).normalize(), p = (o, f) => at.clone().addScaledVector(out, o * len * hh).addScaledVector(dir, f * len * hh);
      lock([S(az, el, 0.84), at, p(0.3, 0.12), p(0.42, 0.5), p(0.34, 1)], w, w * 0.52, { belly: 0.36, root: 0.8, seg: 9, col });
    };
    for (const [az, el, comb, len, w] of [[128, -34, [0.35, -0.8, 0.35], 0.24, 0.13], [160, -36, [0.12, -0.9, 0.35], 0.27, 0.14], [103, -14, [0.6, -0.5, 0.6], 0.3, 0.13], [136, -10, [0.6, -0.42, 0.62], 0.36, 0.17], [167, -8, [0.2, -0.4, 0.8], 0.36, 0.17]]) for (const s of [1, -1]) spike(az * s, el, [comb[0] * s, comb[1], comb[2]], len * (s < 0 ? 1.08 : 1), w, deep);
    for (const [az, el, comb, len, w] of [[94, 14, [0.5, 0.2, 0.8], 0.36, 0.17], [128, 14, [0.55, 0.05, 0.9], 0.46, 0.22], [80, 40, [0.5, 0.7, 0.6], 0.4, 0.19], [122, 44, [0.6, 0.5, 0.8], 0.5, 0.24]]) for (const s of [1, -1]) spike(az * s, el, [comb[0] * s, comb[1] + (s < 0 ? 0.14 : -0.06), comb[2]], len * (s < 0 ? 1.16 : 0.9), w);
    spike(168, 22, [0.1, 0.05, 1], 0.46, 0.23); spike(-166, 48, [-0.1, 0.5, 0.9], 0.54, 0.24); spike(150, 62, [0.25, 0.75, 0.7], 0.5, 0.23);
    // crown: rises over the headband and falls back
    spike(56, 50, [0.5, 0.8, 0.5], 0.36, 0.19); spike(-54, 50, [-0.4, 0.8, 0.45], 0.5, 0.2); spike(30, 60, [0.36, 0.95, 0.3], 0.38, 0.2); spike(-24, 58, [-0.1, 1, 0.24], 0.5, 0.22); spike(4, 60, [0.16, 1, 0.1], 0.44, 0.2); spike(-120, 76, [-0.15, 0.95, 0.6], 0.52, 0.23);
    // fringe: falls to the left over the band, eyes free
    for (const [az, tx, ty, w, lift] of [[-44, -0.345, 0.42, 0.085, 0.02], [-26, -0.2, 0.535, 0.1, 0.06], [-4, -0.045, 0.49, 0.105, 0.09], [18, 0.1, 0.56, 0.1, 0.07], [40, 0.32, 0.46, 0.09, 0.02]])
      lock([S(az * 0.8, 62, 0.95), S(az, 44, 1.24 + lift), H(tx * 1.02 + 0.03, ty + 0.17, -0.505 + Math.abs(tx) * 0.3), H(tx - 0.015, ty, -0.43 + Math.abs(tx) * 0.42)], w, 0.06, { belly: 0.38, root: 0.5, seg: 8 });
    for (const s of [1, -1]) lock([S(s * 72, 26, 1.0), S(s * 78, 4, 1.13), H(s * 0.4, 0.27, -0.13)], 0.07, 0.036, { seg: 6 });
    // headband with two trailing ends
    const band = [], n = 28;
    for (const [y, r] of [[0.672, 1.03], [0.667, 1.075], [0.598, 1.08], [0.593, 1.03]]) band.push(Array.from({ length: n }, (_, j) => { const p = headPoint(d, 0.62, j * TAU / n); p.x *= r; p.z = HEAD_Z + (p.z - HEAD_Z) * r; p.y = HEAD_Y + (y + 0.02 * Math.cos(j * TAU / n)) * hh; return p; }));
    b.skin('head', band, { col: c.racket, cap0: false, cap1: false });
    b.tube('head', [H(-0.04, 0.6, 0.5), H(0, 0.61, 0.53), H(0.04, 0.6, 0.5)], [0.018, 0.026, 0.018], { n: 7, col: c.racket });
    const tails = [];
    for (const s of [1, -1]) {
      const pts = [H(s * 0.02, 0.6, 0.5), H(s * 0.12, 0.36, 0.66), H(s * 0.21, 0.1, 0.74), H(s * 0.28, -0.14 - (s > 0 ? 0.12 : 0), 0.76)], names = addChain(rig, 'tail' + s, pts);
      b.tube('head', pts, [0.01, 0.016, 0.019, 0.016], { n: 6, flat: 0.2, up: v3(0, 0, 1), col: c.racket, w: i => i === 0 ? 'head' : [names[Math.min(i - 1, 2)], 0.5, names[Math.min(i, 2)], 0.5] });
      tails.push({ names, stiff: 20, drag: 6, gravity: 2.2 });
    }
    return tails;
  },
  // Full fringe, centre parting at the back, two long tails in an S
  twintails(b, d, rig) {
    const { S, H, lock, cap } = hairKit(b, d), c = d.c, out = [];
    cap(hairline, 1.07, shade(c.hair, 0.2, '#0a3a5a'));
    for (const s of [1, -1]) {
      const tie = H(s * 0.4, 0.8, 0.2);
      // strands combed from the centre parting to the tie
      for (const [a, e] of [[179, 84], [178, 50], [178, 18], [177, -14], [172, -42], [138, -44], [108, -14]]) lock([S(s * a, e, 1.03), S(s * lerp(a, 128, 0.5), lerp(e, 26, 0.5) + (e > 60 ? 8 : 0), 1.15), tie.clone()], 0.125, 0.05, { root: 0.75, seg: 6, blunt: 0.4, belly: 0.4, tip: false });
      lock([S(s * 4, 82, 1.03), S(s * 60, 60, 1.13), tie.clone()], 0.15, 0.055, { root: 0.7, seg: 6, blunt: 0.4, tip: false });
      const path = [tie, H(s * 0.76, 0.94, 0.3), H(s * 1.06, 0.5, 0.4), H(s * 1.0, -0.12, 0.46), H(s * 0.84, -0.74, 0.44), H(s * 1.12, -1.36, 0.5)], names = addChain(rig, 'tw' + s, path), w = chainW(names);
      for (const [dx, dz, len, wd, tw] of [[0, 0, 1, 0.215, 0], [0.08, 0.09, 0.86, 0.16, 0.5], [-0.1, 0.07, 0.92, 0.16, -0.4], [0.03, -0.12, 0.8, 0.15, 0.3], [0.15, -0.02, 0.6, 0.13, 0.8]])
        lock(path.slice(0, len > 0.7 ? 6 : 5).map((p, i) => p.clone().add(v3(s * dx * Math.min(i, 3) * 0.42, i === 5 ? (1 - len) * 1.5 : 0, dz * Math.min(i, 3) * 0.42).multiplyScalar(d.hh))), wd, wd * 0.55, { seg: 12, root: 0.3, belly: 0.52, twist: tw * s, w });
      out.push({ names, stiff: 19, drag: 8, gravity: 1 });
      // ribbon: two loops and two ends
      for (const [x, y, z, r] of [[0.03, 0.2, 0.1, 0.034], [0.07, -0.15, 0.17, 0.034]]) b.tube('head', [tie, tie.clone().add(v3(s * x * 0.5, y * 0.7, z * 0.6).multiplyScalar(d.hh)), tie.clone().add(v3(s * x, y, z).multiplyScalar(d.hh))], [0.01, r * 0.85, r], { n: 6, flat: 0.35, up: v3(s, 0, 0), col: c.racket });
      b.tube('head', [tie.clone().add(v3(-s * 0.02, -0.01, 0)), tie.clone().add(v3(s * 0.022, 0.004, 0.006))], [0.032, 0.032], { n: 9, col: c.racket });
      // face-framing side lock
      lock([S(s * 50, 44, 1.0), S(s * 66, 14, 1.17), H(s * 0.415, 0.22, -0.2), H(s * 0.35, -0.1, -0.25)], 0.095, 0.045, { belly: 0.42, seg: 8 });
    }
    for (const [x, y, w] of [[-0.32, 0.47, 0.085], [-0.19, 0.535, 0.1], [-0.055, 0.5, 0.1], [0.08, 0.54, 0.1], [0.205, 0.505, 0.1], [0.325, 0.47, 0.085]])
      lock([S(x * 90, 70, 1.0), S(x * 130, 42, 1.2), H(x * 1.02, y + 0.14, -0.48 + x * x * 0.9), H(x * 0.95 - 0.015, y, -0.425 + x * x * 1.0)], w, 0.05, { belly: 0.5, root: 0.7, seg: 7 });
    return out;
  },
  // Short sides, and wide strands that rise off the forehead, roll forward and sweep back to the crown
  pompadour(b, d) {
    const { S, H, lock, cap } = hairKit(b, d), c = d.c, side = shade(c.hair, 0.5, '#6a3c14');
    cap(a => a < 50 ? lerp(40, 33, a / 50) : a < 76 ? lerp(33, 2, (a - 50) / 26) : a < 130 ? lerp(2, -36, (a - 76) / 54) : -41, 1.055, side);
    b.tube('head', [H(0.0, 0.84, -0.3), H(0.0, 1.0, -0.22), H(0.0, 1.0, 0.05), H(0.0, 0.84, 0.34)], [0.12, 0.27, 0.26, 0.12].map(r => r * d.hh), { n: 10, col: shade(c.hair, 0.3, '#8a5a18'), ink: 0, fx: () => [0.4, 0, -9] }); // fills the space under the roll
    // sides combed back
    for (const s of [1, -1]) for (const [e0, e1, y, w] of [[36, 36, 0.72, 0.11], [20, 17, 0.55, 0.1]]) lock([S(s * 52, e0 - 2, 0.9), S(s * 84, e1 + 6, 1.08), S(s * 130, e1, 1.12), H(s * 0.1, y, 0.52)], w, 0.045, { seg: 9, root: 0.2, belly: 0.5, tip: false });
    // ducktail
    for (const [x, y, w] of [[0.13, 0.26, 0.12], [-0.13, 0.28, 0.12], [0, 0.17, 0.13]]) lock([S(180 - x * 160, 60, 0.94), H(x * 1.5, 0.72, 0.5), H(x * 1.15, 0.46, 0.53), H(x * 0.6, y, 0.56)], w, 0.055, { seg: 8, root: 0.7, belly: 0.5, tip: false });
    // the roll, leaning a little to the left
    for (const [x, w, h, z, back] of [[0.33, 0.12, 0.86, 0.1, 0.72], [-0.3, 0.17, 0.97, 0.02, 0.78], [0.2, 0.16, 0.95, 0.04, 0.84], [-0.13, 0.19, 1.04, -0.03, 0.9], [0.05, 0.18, 1.02, -0.02, 0.95]])
      lock([S(x * 120 + 12, 44, 0.84), H(x + 0.07, 0.92, -0.53 + z), H(x * 1.04 - 0.01, 1.1 * h, -0.62 + z), H(x * 0.98 - 0.12, 1.27 * h, -0.42 + z * 0.5), H(x * 0.84 - 0.14, 1.25 * h, 0.02), H(x * 0.6 - 0.05, back + 0.04, 0.42), H(x * 0.45, back - 0.2, 0.62)], w, 0.095, { seg: 14, root: 0.5, belly: 0.42, one: 0.55 });
    lock([S(-24, 42, 0.9), H(-0.17, 0.88, -0.55), H(-0.23, 0.72, -0.54), H(-0.17, 0.57, -0.45)], 0.05, 0.03, { seg: 8 }); // one loose strand
    return [];
  },
  // Chin-length and smooth, longer at the front, swept over from a parting on the right
  bob(b, d, rig) {
    const { S, H, lock, cap } = hairKit(b, d), out = [], c = d.c;
    cap(hairline, 1.06, shade(c.hair, 0.3, '#6a78b8'));
    const names = [];
    for (const [i, az] of [[0, 90], [1, 180], [2, -90]]) { const p = [S(az, -6, 1.1), S(az, -46, 1.35)]; names[i] = addChain(rig, 'bob' + i, p)[0]; out.push({ names: [names[i]], stiff: 60, drag: 6, gravity: 0 }); }
    const w = az => s => { const t = smooth(0.35, 0.95, s) * 0.85, a = Math.abs(az), i = az > 0 ? 0 : 2, m = clamp((a - 90) / 90); return ['head', 1 - t, names[i], t * (1 - m), names[1], t * m]; };
    for (const [az, y, wd] of [[180, 0.1, 0.185], [150, 0.07, 0.18], [-150, 0.07, 0.18], [120, 0.02, 0.17], [-120, 0.02, 0.17], [92, -0.06, 0.15], [-92, -0.06, 0.15]]) {
      const a = az * RAD, X = Math.sin(a), Z = -Math.cos(a), P = (q, yy) => H(X * 0.43 * q, yy, Z * 0.46 * q + 0.03);
      lock([S(az * 0.98, 82, 1.03), S(az, 42, 1.16), P(1.14, 0.5), P(1.2, 0.27), P(0.98, y)], wd, 0.07, { seg: 10, blunt: 0.12, belly: 0.6, root: 0.35, w: w(az), one: 0.75 });
    }
    // front panels, pointed, along the jaw
    for (const s of [1, -1]) { lock([S(s * 38, 58, 1.0), S(s * 58, 26, 1.17), H(s * 0.43, 0.32, -0.22), H(s * 0.33, -0.1, -0.31)], 0.115, 0.05, { seg: 9, belly: 0.5, w: w(s * 90), one: 0.75 }); lock([S(s * 66, 44, 1.02), S(s * 78, 12, 1.17), H(s * 0.47, 0.2, -0.06), H(s * 0.4, -0.12, -0.14)], 0.12, 0.05, { seg: 9, belly: 0.5, w: w(s * 90), one: 0.75 }); }
    // fringe: long strands swept across from the parting
    for (const [a0, tx, ty, wd] of [[42, 0.335, 0.4, 0.085], [36, 0.22, 0.52, 0.095], [30, 0.075, 0.53, 0.115], [24, -0.09, 0.505, 0.125], [16, -0.27, 0.42, 0.125]])
      lock([S(a0, 76, 1.0), S(lerp(a0, tx * 110, 0.6), 44, 1.2), H(tx * 0.98 + 0.05, ty + 0.15, -0.485 + tx * tx * 0.9), H(tx - 0.035, ty, -0.43 + tx * tx)], wd, 0.05, { belly: 0.46, root: 0.7, seg: 8, one: 0.75 });
    return out;
  },
  // Straight and long, parted in the middle, cheek-length sides, gold circlet
  long(b, d, rig) {
    const { S, H, lock, cap } = hairKit(b, d), c = d.c, out = [], sets = [];
    cap(hairline, 1.06, c.hair);
    for (const [i, x] of [[0, 0.3], [1, 0], [2, -0.3]]) {
      const names = addChain(rig, 'lg' + i, [H(x, 0.3, 0.46), H(x * 1.15, -0.2, 0.54), H(x * 1.25, -0.8, 0.57), H(x * 1.3, -1.4, 0.58), H(x * 1.3, -2.1, 0.6)]);
      sets.push(names); out.push({ names, stiff: 16, drag: 8, gravity: 4 });
    }
    // free from the nape down; sideways the three chains share each lock
    const w = x => (s, p) => {
      const u = (0.3 - ((p.y - HEAD_Y) / d.hh)) / 0.6, t = clamp(u * 2 + 0.3), i = clamp(Math.floor(u - 0.5), 0, 2), f = clamp(u - 0.5 - i), m = clamp(Math.abs(x) / 0.3), side = sets[x > 0 ? 0 : 2];
      return t < 1 ? ['head', 1 - t, side[0], t * m, sets[1][0], t * (1 - m)] : [side[i], (1 - f) * m, side[i + 1], f * m, sets[1][i], (1 - f) * (1 - m), sets[1][i + 1], f * (1 - m)];
    };
    for (const [az, x, y, wd] of [[180, 0, -2.05, 0.19], [158, 0.19, -1.9, 0.185], [-158, -0.19, -1.98, 0.185], [136, 0.36, -1.7, 0.17], [-136, -0.36, -1.64, 0.17], [114, 0.47, -1.35, 0.14], [-114, -0.47, -1.3, 0.14]]) {
      const z = 0.55 - Math.abs(x) * 0.42;
      lock([S(az, 82, 1.03), S(az, 42, 1.17), H(x * 1.05, 0.34, z), H(x * 1.18, -0.3, z + 0.04), H(x * 1.28, -1.0, z + 0.05), H(x * 1.12, y, z + 0.03)], wd, 0.08, { seg: 13, root: 0.3, belly: 0.64, w: w(x), one: 0.75 });
    }
    for (const s of [1, -1]) { // front: long strands beside the face, then two that part over the forehead
      lock([S(s * 22, 76, 1.0), S(s * 54, 38, 1.17), H(s * 0.44, 0.42, -0.24), H(s * 0.42, -0.02, -0.27), H(s * 0.47, -0.66, -0.24)], 0.105, 0.045, { seg: 10, belly: 0.5, root: 0.5 });
      lock([S(s * 78, 42, 1.03), S(s * 90, 8, 1.17), H(s * 0.48, 0.08, 0.02), H(s * 0.51, -0.42, 0.06)], 0.135, 0.055, { seg: 9, belly: 0.5 });
      lock([S(s * 4, 78, 1.0), S(s * 16, 50, 1.2), H(s * 0.2, 0.69, -0.47), H(s * 0.34, 0.44, -0.35)], 0.115, 0.05, { seg: 8, belly: 0.42, root: 0.6 });
      lock([S(s * 2, 78, 1.0), S(s * 7, 48, 1.21), H(s * 0.075, 0.67, -0.495), H(s * 0.17, 0.51, -0.43)], 0.085, 0.045, { seg: 8, belly: 0.4, root: 0.6 });
    }
    // gold circlet with three points
    b.tube('head', Array.from({ length: 13 }, (_, i) => S(-90 + i * 15, 44 + 10 * Math.cos((i - 6) * 0.24), 1.21)), 0.0095, { n: 6, col: c.trim });
    for (const [az, h, r] of [[0, 0.2, 0.027], [20, 0.12, 0.02], [-20, 0.12, 0.02]]) b.tube('head', [S(az, 52, 1.2), S(az, 60, 1.23 + h * 0.5), S(az, 66, 1.24 + h)], [r * 0.7, r, 0.002], { n: 6, flat: 0.5, col: c.trim });
    return out;
  },
  // Short sides, the top swept back in waves into a knot, a tail with dyed ends falling out of it, one curl over the brow
  topknot(b, d, rig) {
    const { S, H, lock, cap } = hairKit(b, d), c = d.c, hh = d.hh, deep = shade(c.hair, 0.4, '#1a0a1a'), knot = H(0, 1.12, 0.3);
    cap(a => a < 60 ? lerp(33, 24, a / 60) : a < 95 ? lerp(24, -6, (a - 60) / 35) : hairline(a), 1.07, deep);
    for (const s of [1, -1]) lock([S(s * 66, 26, 0.95), S(s * 80, 6, 1.06), H(s * 0.4, 0.33, -0.09)], 0.075, 0.03, { seg: 6, col: deep, tip: false, shine: false });
    // the top: rises off the forehead, waves once and runs back
    for (const [az, el, wd, up] of [[180, 26, 0.16, 0], [140, 28, 0.15, 0], [-140, 28, 0.15, 0], [104, 34, 0.14, 0.02], [-104, 34, 0.14, 0.02], [76, 36, 0.13, 0.05], [-76, 36, 0.13, 0.05], [52, 34, 0.13, 0.12], [-50, 35, 0.14, 0.14], [28, 34, 0.14, 0.18], [-26, 36, 0.145, 0.22], [2, 37, 0.14, 0.2]])
      lock([S(az, el, 0.93), S(az * 0.97, el + 13, 1.17 + up), S(az * 0.95, el + 34, 1.13 + up), S(az, 76, 1.2 + up * 0.5), knot.clone()], wd, 0.06, { seg: 11, belly: 0.4, root: 0.6, blunt: 0.35, tip: false });
    // the knot: strands wound round a core
    const at = (a, r, y) => v3(Math.sin(a) * r * hh, y * hh, Math.cos(a) * r * hh * 0.92).add(knot);
    b.stack('head', [[-0.1, 0.09], [-0.03, 0.175], [0.07, 0.2], [0.17, 0.15], [0.22, 0.04]].map(([y, r]) => [knot.y + y * hh, r * hh, r * hh, r * hh, 0, knot.z]), { n: 12, col: deep, fx: () => [0.4, 0, -9] });
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4; lock([at(a, 0.14, -0.08), at(a + 0.6, 0.215, 0.0), at(a + 1.2, 0.21, 0.11), at(a + 1.8, 0.1, 0.22)], 0.09, 0.05, { seg: 8, root: 0.5, belly: 0.45, shine: false, tip: false, one: 0 }); }
    b.tube('head', [knot.clone().add(v3(0, -0.1 * hh, 0)), knot.clone().add(v3(0, -0.045 * hh, 0.004))], [0.034, 0.034], { n: 12, col: c.racket });
    lock([at(-1.1, 0.1, 0.1), at(-1.1, 0.3, 0.24), at(-1.3, 0.46, 0.2)], 0.06, 0.035, { seg: 7, root: 0.6, belly: 0.4, shine: false, one: 0 });
    // tail
    const path = [H(0, 1.14, 0.42), H(0.02, 0.98, 0.72), H(0.05, 0.62, 0.84), H(0.02, 0.24, 0.8), H(0.1, -0.12, 0.9)], names = addChain(rig, 'kn', path), w = chainW(names);
    for (const [dx, dz, len, wd, tw] of [[0, 0, 1, 0.16, 0], [0.1, 0.02, 0.8, 0.12, 0.5], [-0.11, 0.03, 0.88, 0.125, -0.5], [0.02, 0.12, 0.7, 0.11, 0.2]])
      lock(path.map((p, i) => p.clone().add(v3(dx * i * 0.4, i === 4 ? (1 - len) * 1.1 : 0, dz * i * 0.4).multiplyScalar(hh))), wd, wd * 0.5, { seg: 10, root: 0.5, belly: 0.4, twist: tw, shine: false, one: 0, w });
    // the curl, and an earring
    lock([S(-6, 58, 1.0), S(-12, 47, 1.36), H(-0.16, 0.74, -0.53), H(-0.21, 0.6, -0.475), H(-0.14, 0.5, -0.45)], 0.055, 0.03, { seg: 11, belly: 0.4, root: 0.5 });
    b.tube('head', Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 8; return H(-0.425, 0.235 + 0.042 * Math.cos(a), 0.045 + 0.038 * Math.sin(a)); }), 0.0045, { n: 5, col: '#ffcf4a', ink: 0.5 });
    return [{ names, stiff: 25, drag: 8, gravity: 3 }];
  },
  // Short soft fringe, hair drawn back tight, one thick plait down the spine
  braid(b, d, rig) {
    const { S, H, lock, cap } = hairKit(b, d), c = d.c, hh = d.hh, deep = shade(c.hair, 0.28, '#7a1a3a'), nape = H(0, 0.3, 0.5);
    cap(hairline, 1.05, deep);
    for (const [az, el, wd] of [[180, 82, 0.15], [150, 74, 0.15], [-150, 74, 0.15], [112, 62, 0.15], [-112, 62, 0.15], [92, 34, 0.14], [-92, 34, 0.14], [96, 4, 0.13], [-96, 4, 0.13], [112, -26, 0.12], [-112, -26, 0.12]])
      lock([S(az, el, 1.03), S(lerp(az, az > 0 ? 180 : -180, 0.45), lerp(el, 0, 0.4) + 8, 1.15), nape.clone()], wd, 0.05, { seg: 8, root: 0.7, belly: 0.45, blunt: 0.3, tip: false, one: 0.75 });
    // plait: pairs of plump strands crossing over a chain of bones
    const path = [nape, H(0, 0.02, 0.66), H(0, -0.5, 0.72), H(0, -1.05, 0.73), H(0, -1.62, 0.76)], names = addChain(rig, 'br', path), curve = new THREE.CatmullRomCurve3(path, false, 'centripetal'), w = chainW(names), rows = 9;
    for (let i = 0; i < rows; i++) for (const s of i % 2 ? [1, -1] : [-1, 1]) {
      const u = i / rows * 0.84, r = lerp(0.15, 0.085, i / rows), a = curve.getPointAt(u), z = curve.getPointAt(Math.min(1, u + 0.16)), q = (p, x, o) => p.clone().add(v3(s * x * hh, 0, o * hh));
      lock([q(a, r * 0.95, -0.02), q(a.clone().lerp(z, 0.35), r * 0.92, 0.07), q(a.clone().lerp(z, 0.72), r * 0.2, 0.075), q(z, -r * 0.3, 0.0)], r * 0.8, r * 0.55, { seg: 6, root: 0.45, belly: 0.4, blunt: 0.25, tip: false, ink: 0.7, shine: false, one: 0, w: t => w(clamp(u + t * 0.16)) });
    }
    const end = curve.getPointAt(0.93), low = curve.getPointAt(1); b.tube('head', [curve.getPointAt(0.895), curve.getPointAt(0.935)], [0.021, 0.021], { n: 9, col: c.racket, w: names.at(-1) });
    for (const [x, z, y] of [[0, 0.02, -0.2], [0.09, 0.0, -0.12], [-0.09, 0.0, -0.14]]) lock([end.clone(), end.clone().lerp(low, 0.6).add(v3(x * 0.7 * hh, 0, z * hh)), low.clone().add(v3(x * hh, y * hh, z * hh))], 0.075, 0.045, { seg: 6, root: 0.4, belly: 0.5, shine: false, one: 0, w: names.at(-1) });
    // fringe swept to the right, short strands at the ears, two clips
    for (const [a0, tx, ty, wd] of [[-34, -0.33, 0.47, 0.08], [-30, -0.215, 0.57, 0.095], [-24, -0.07, 0.6, 0.11], [-16, 0.085, 0.58, 0.115], [-4, 0.25, 0.49, 0.115]])
      lock([S(a0, 74, 1.0), S(lerp(a0, tx * 110, 0.6), 46, 1.19), H(tx - 0.05, ty + 0.15, -0.48 + tx * tx * 0.9), H(tx + 0.04, ty, -0.425 + tx * tx)], wd, 0.048, { belly: 0.46, root: 0.65, seg: 8, one: 0.75 });
    for (const s of [1, -1]) lock([S(s * 62, 34, 1.0), S(s * 74, 10, 1.15), H(s * 0.41, 0.28, -0.16), H(s * 0.35, 0.03, -0.21)], 0.075, 0.036, { seg: 8, belly: 0.4 });
    for (const [y, x] of [[0.7, 0.36], [0.63, 0.385]]) b.tube('head', [H(-x, y, -0.33), H(-x - 0.055, y + 0.02, -0.2)], [0.0085, 0.0085], { n: 6, col: c.racket });
    return [{ names, stiff: 23, drag: 8, gravity: 5 }];
  },
};
// Bones along a polyline given in head space. The last point only marks the end of the last bone.
function addChain(rig, key, pts) {
  const h = rig.bp[rig.ix.head], names = [];
  for (let i = 0; i < pts.length - 1; i++) { rig.add(key + i, i ? key + (i - 1) : 'head', pts[i].clone().add(h)); names.push(key + i); }
  (rig.tips ||= {})[names.at(-1)] = pts.at(-1).clone().add(h);
  return names;
}

// ---------- painted parts ----------
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const texture = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// Atlas cells. Eyes: 2 x 3 cells of 512 x 256 (both eyes and brows). Mouths: 5 cells of 204 below them.
const EYES = { open: 0, half: 1, shut: 2, fierce: 3, happy: 4, sad: 5 }, MOUTHS = { neutral: 0, grin: 1, shout: 2, focused: 3, sad: 4 };

function paintFace(d) {
  const { c, l } = d, cv = canvas(1024, 1024), g = cv.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const pale = c.style === 'bob', ink = shade(pale ? '#3a3560' : '#2a1626', 0.35), brow = pale ? '#7d86bd' : shade(c.hair, 0.5, c.style === 'pompadour' ? '#6a3a10' : '#2a1020');
  const { fem, eye: E } = l, white = '#fdfcff', skinDeep = shade(c.skin, 0.42, d.under);
  // shadow the fringe throws on the forehead: [height, depth of the points]
  const [fy, fz] = { spiky: [58, 20], twintails: [104, 22], bob: [96, 22], long: [52, 30], braid: [78, 20] }[c.style] || [];
  const shadow = () => {
    if (!fy) return;      // bare forehead
    g.fillStyle = skinDeep; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(-10, -10);
    for (let i = 0; i <= 12; i++) g.lineTo(i * 43, fy - (i % 2 ? fz : 0) + ((i - 6) / 6) ** 2 * (c.style === 'long' ? 46 : 14)); g.lineTo(522, -10); g.fill(); g.globalAlpha = 1;
  };
  const eye = (kind, side) => { // drawn as the eye on the viewer's left, mirrored for the other one
    g.save(); g.translate(256 + side * 118, 150); if (side > 0) g.scale(-1, 1);
    const fierce = kind === 'fierce', sad = kind === 'sad', lid = kind === 'half' ? 0.36 : fierce ? 0.66 : sad ? 0.8 : E.lid || 1;
    const top = -76 * lid * E.tall, bottom = 60 * E.tall, inY = fierce ? 14 : sad ? -8 : 12, outY = (fierce ? -24 : sad ? 12 : -4) + E.tilt * (fierce ? 0.6 : 1);
    const upper = () => { g.moveTo(58, inY); g.bezierCurveTo(46, fierce ? inY - 26 : top * 0.78, 4, top * 1.13, -28, top * 1.02 + (fierce ? 6 : 0)); g.bezierCurveTo(-48, top * 0.92, -60, outY - 16, -66, outY); };
    if (kind === 'shut' || kind === 'happy') { // one arc, thicker in the middle
      const up = kind === 'happy' ? -1 : 1, y = kind === 'happy' ? 18 : 26, arc = q => { g.moveTo(60, y); g.quadraticCurveTo(-4, y + up * (46 + q), -70, y - 4); };
      g.beginPath(); arc(0); g.quadraticCurveTo(-4, y + up * 24, 60, y); g.closePath(); g.fillStyle = g.strokeStyle = ink; g.lineWidth = 5; g.fill(); g.stroke();
      if (E.lash) for (let i = 0; i < E.lash; i++) { g.beginPath(); g.moveTo(-60 + i * 17, y - 4 + up * (4 + i * 10)); g.lineTo(-82 + i * 14, y - 14 + up * (i * 12 + (up > 0 ? 14 : -4))); g.lineWidth = 6; g.stroke(); }
    } else {
      g.beginPath(); upper(); g.bezierCurveTo(-64, 26, -46, bottom, -8, bottom); g.bezierCurveTo(30, bottom, 54, 42, 58, inY); g.closePath();
      g.save(); g.fillStyle = white; g.fill(); g.clip();
      // iris: tall, tucked under the lid; dark above, clear below, in hard steps
      const ix = fierce ? 3 : -3, rx = (fierce ? 33 : fem ? 42 : 40) * (E.tall < 0.9 ? 0.94 : 1), ry = (fierce ? 50 : 64) * E.tall, iy = (fierce ? 0 : -8) * E.tall, at = (dy, w, h, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(ix, iy + dy, w, h, 0, 0, TAU); g.fill(); };
      at(0, rx, ry, shade(c.eye, 0.66)); g.save(); g.beginPath(); g.ellipse(ix, iy, rx - 6, ry - 6, 0, 0, TAU); g.clip();
      at(0, rx, ry, c.eye); at(-ry * 0.62, rx * 1.25, ry * 0.86, shade(c.eye, 0.5)); at(ry * 0.92, rx * 0.95, ry * 0.52, shade(c.eye, 0.42, '#ffffff')); g.restore();
      at(-ry * 0.04, rx * 0.4, ry * 0.42, shade(c.eye, 0.88));
      g.fillStyle = 'rgba(52,34,104,0.26)'; g.beginPath(); g.save(); g.translate(0, fierce ? 12 : 16); upper(); g.restore(); g.lineTo(-90, -140); g.lineTo(90, -140); g.closePath(); g.fill(); // the lid's shadow
      g.fillStyle = '#fff'; const hx = side < 0 ? -1 : 1, hy = Math.max(iy - ry * 0.4, top * 0.86 + 24); // light from the same side in both eyes
      g.beginPath(); g.ellipse(ix + hx * rx * 0.4, hy, 11, 14, hx * 0.35, 0, TAU); g.fill(); g.beginPath(); g.arc(ix - hx * rx * 0.42, iy + ry * 0.42, 6, 0, TAU); g.fill();
      g.restore();
      // upper lash: thin at the nose, heavy outside, ending in a wing
      const wing = fem ? 24 : 13, rise = fem ? 15 : 5;
      g.beginPath(); upper(); g.lineTo(-66 - wing, outY - rise); g.bezierCurveTo(-60, outY - 22, -52, top * 1.1 - 11, -28, top * 1.02 - (fem ? 15 : 13)); g.bezierCurveTo(6, top * 1.13 - 13, 48, (fierce ? inY - 26 : top * 0.78) - 8, 62, inY + 2); g.closePath(); g.fillStyle = ink; g.fill();
      for (let i = 1; i < (E.lash || 0); i++) { const x = -60 + i * 15, y = lerp(outY - 12, top - 6, i / 2.4); g.beginPath(); g.moveTo(x - 7, y + 6); g.lineTo(x - 27 + i * 3, y - 21); g.lineTo(x + 7, y - 5); g.fill(); }
      // lower lid: only its outer part is drawn
      g.beginPath(); g.moveTo(-61, 20); g.quadraticCurveTo(-48, bottom * 0.9, -12, bottom + 2); g.lineWidth = 4.5; g.strokeStyle = ink; g.stroke();
      if (!fierce && kind !== 'half') { g.beginPath(); g.moveTo(38, top * 0.94 - 17); g.quadraticCurveTo(-4, top * 1.2 - 24, -48, top * 0.86 - 18); g.lineWidth = 3; g.strokeStyle = skinDeep; g.stroke(); } // fold
    }
    // brow: blunt at the nose, pointed outside
    const lift = side > 0 && E.lift && !fierce && !sad ? E.lift : 0, by = Math.min(-88, top * 1.1 - 22) - lift - (kind === 'happy' ? 6 : 0), th = E.brow * (fierce ? 1.15 : 1), sl = fierce ? 38 : sad ? -20 : E.slant;
    g.beginPath(); g.moveTo(52, by + sl - th * 0.4); g.quadraticCurveTo(-14, by - 14 - th * 0.7 + (fierce ? 10 : 0), -76, by + (fierce ? -10 : sad ? 16 : 8)); g.quadraticCurveTo(-16, by - 10 + th * 0.9 + (fierce ? 10 : 0), 49, by + sl + th * 1.1); g.closePath(); g.fillStyle = g.strokeStyle = brow; g.lineWidth = 3; g.fill(); g.stroke();
    if (kind !== 'fierce') { g.globalAlpha = fem ? 0.42 : 0.24; g.fillStyle = '#ff6070'; g.beginPath(); g.ellipse(-26, 86, 30, 9, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } // cheek
    g.restore();
  };
  // each cell keeps a clear margin, or its neighbour shows as a thin line across the face
  for (const [k, i] of Object.entries(EYES)) { g.save(); g.translate((i % 2) * 512, Math.floor(i / 2) * 256); g.beginPath(); g.rect(0, 0, 512, 247); g.clip(); shadow(); eye(k, -1); eye(k, 1); g.restore(); }
  const inner = '#7e1a38', tongue = '#ff7d86', line = shade(c.skin, 0.8, '#4a0c24');
  // an open mouth: teeth along the top, tongue at the bottom, then the outline
  const open = (draw, teeth, [tx, ty, tw]) => { const p = new Path2D(); draw(p); g.fillStyle = inner; g.fill(p); g.save(); g.clip(p); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-60, -50); g.lineTo(60, -50); g.lineTo(60, teeth - 8); g.quadraticCurveTo(0, teeth + 8, -60, teeth - 8); g.fill(); g.fillStyle = tongue; g.beginPath(); g.ellipse(tx, ty, tw, 15, 0, 0, TAU); g.fill(); g.restore(); g.stroke(p); };
  const under = (y, w) => { g.save(); g.lineWidth = 5; g.globalAlpha = 0.3; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 4, w, y); g.stroke(); g.restore(); }; // shade of the lower lip
  const mouth = {
    neutral() { g.beginPath(); g.moveTo(-23, -1); g.quadraticCurveTo(-4, fem ? 9 : 6, 25, -3); g.stroke(); under(fem ? 20 : 18, 9); },
    grin() { open(p => { p.moveTo(-45, -12); p.quadraticCurveTo(0, 3, 47, -15); p.quadraticCurveTo(38, 32, 3, 35); p.quadraticCurveTo(-32, 33, -45, -12); p.closePath(); }, 6, [4, 36, 27]); under(48, 10); },
    shout() { open(p => { p.moveTo(-38, -20); p.quadraticCurveTo(0, -31, 38, -20); p.bezierCurveTo(46, 26, 28, 48, 0, 48); p.bezierCurveTo(-28, 48, -46, 26, -38, -20); p.closePath(); }, -8, [0, 42, 28]); },
    focused() { g.beginPath(); g.moveTo(-24, 3); g.quadraticCurveTo(-2, -5, 25, 1); g.stroke(); under(16, 10); },
    sad() { g.beginPath(); g.moveTo(-26, 10); g.bezierCurveTo(-13, -9, 12, -9, 27, 9); g.stroke(); under(22, 8); },
  };
  for (const [k, i] of Object.entries(MOUTHS)) {
    g.save(); g.beginPath(); g.rect(i * 204 + 4, 772, 196, 246); g.clip(); g.translate(i * 204 + 102, 768 + 122); g.strokeStyle = line; g.lineWidth = k === 'grin' || k === 'shout' ? 5.5 : 6.5; g.scale(1.12, 1.12); mouth[k](); g.restore();
    g.fillStyle = skinDeep; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(i * 204 + 88, 816); g.quadraticCurveTo(i * 204 + 102, 830, i * 204 + 117, 815); g.quadraticCurveTo(i * 204 + 104, 821, i * 204 + 88, 816); g.fill(); g.globalAlpha = 1; // under the nose
    if (c.style === 'topknot') { g.save(); g.translate(i * 204 + 102, k === 'shout' ? 976 : 970); g.fillStyle = brow; g.beginPath(); g.moveTo(-17, -8); g.quadraticCurveTo(0, -2, 17, -8); g.quadraticCurveTo(20, 16, 0, 36); g.quadraticCurveTo(-20, 16, -17, -8); g.fill(); g.restore(); } // chin beard
  }
  return texture(cv);
}

// The print on the shirt, laid over its back (left half) and front (right half). Millimetres: 0 = middle, y down from the shoulders.
const PRINT = [1.095, 0.3];                           // the part of the shirt it covers, as heights v
function paintShirt(d) {
  const { c, l } = d, cv = canvas(1024, 512), g = cv.getContext('2d'), W = d.print * 1000, high = (PRINT[0] - PRINT[1]) * (d.sh - d.hip) * 1000, light = new Color(c.shirt).getHSL({}).l > 0.6;
  const pale = x => new Color(x).getHSL({}).l > 0.6, brushed = l.cut === 'brush', num = brushed ? c.shorts : c.trim, skinShade = shade(c.skin, 0.12, d.under), edge = brushed ? pale(c.trim) ? c.trim : pale(c.shirt) ? c.shirt : c.trim : light ? '#ffffff' : INK, low = shade(c.shirt, light ? 0.2 : 0.42);
  const poly = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const path = (w, col, draw) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); draw(); g.stroke(); };
  const text = (s, y, px, squeeze = 1, col = num, rim = edge, slant = -0.1) => { g.save(); g.translate(0, y); g.transform(squeeze, 0, slant, 1, 0, 0); g.font = `900 ${px}px "Arial Black", Impact, system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * 0.16; g.strokeStyle = rim; g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  // creases: long tapered shapes that start under the arms and at the waist
  const folds = () => { g.fillStyle = low; g.globalAlpha = 0.55; for (const s of [1, -1]) for (const [x0, y0, x1, y1, w, bend] of [[W * 0.98, high * 0.34, W * 0.36, high * 0.5, 9, 12], [W * 0.98, high * 0.76, W * 0.42, high * 0.7, 8, -9], [W * 0.98, high * 0.9, W * 0.2, high * 0.97, 10, 9]]) { if (s < 0 && y0 > high * 0.7 && y0 < high * 0.8) continue; g.beginPath(); g.moveTo(s * x0, y0 - w / 2); g.quadraticCurveTo(s * (x0 + x1) / 2, (y0 + y1) / 2 + bend, s * x1, y1); g.quadraticCurveTo(s * (x0 + x1) / 2, (y0 + y1) / 2 + bend + w, s * x0, y0 + w / 2); g.fill(); } g.globalAlpha = 1; };
  const sideText = back => { const two = l.num.length > 1; if (back) { l.cut === 'scoop' ? text(c.name.toUpperCase(), 0.2 * high, 0.115 * high, 1, c.shirt, c.trim) : text(c.name.toUpperCase(), 0.26 * high, 0.115 * high, Math.min(1, 5 / c.name.length)); text(l.num, 0.72 * high, 0.46 * high, two ? 0.66 : 0.9); } else text(l.num, 0.54 * high, 0.24 * high, two ? 0.68 : 0.9); };
  const cuts = {
    raglan(back) { g.fillStyle = c.trim; for (const s of [1, -1]) { poly(s * W * 0.3, -5, s * W * 1.1, -5, s * W * 1.1, high * 0.3); path(3.4, shade(c.trim, 0.45), () => { g.moveTo(s * W * 0.3, -5); g.lineTo(s * W * 1.1, high * 0.3); }); } if (!back) { g.fillStyle = c.racket; for (const y of [0.62, 0.69]) poly(-W, y * high, W, (y - 0.09) * high, W, (y - 0.055) * high, -W, (y + 0.035) * high); } },
    scoop(back) { g.fillStyle = c.trim; g.beginPath(); g.moveTo(-W * 1.1, -5); g.lineTo(W * 1.1, -5); g.lineTo(W * 1.1, high * 0.13); g.quadraticCurveTo(0, high * (back ? 0.32 : 0.34), -W * 1.1, high * 0.13); g.fill(); path(4, '#ffffff', () => { g.moveTo(W * 1.1, high * 0.17); g.quadraticCurveTo(0, high * (back ? 0.36 : 0.38), -W * 1.1, high * 0.17); }); },
    bolt(back) { const s = back ? 1 : -1, q = [1.15, -0.06, 0.5, -0.06, -0.1, 0.5, 0.16, 0.5, -1.1, 1.08, -0.42, 1.08, 0.62, 0.36, 0.3, 0.36].map((v, i) => i % 2 ? v * high : v * s * W); g.fillStyle = c.shoe; g.strokeStyle = shade(c.shirt, 0.6); g.lineWidth = 5; g.lineJoin = 'miter'; poly(...q); g.stroke(); },      // one bolt from the shoulder to the hip
    slash(back) { const s = back ? 1 : -1; g.fillStyle = c.trim; poly(s * W * 1.1, -8, s * W * 0.62, -8, -s * W * 1.1, high * 0.92, -s * W * 1.1, high * 1.12); g.fillStyle = shade(c.shirt, 0.45); poly(s * W * 0.52, -8, s * W * 0.4, -8, -s * W * 1.1, high * 0.76, -s * W * 1.1, high * 0.83); },
    gilt(back) { for (const s of [1, -1]) { path(5, c.trim, () => { g.moveTo(s * W * 0.74, -5); g.bezierCurveTo(s * W * 0.7, high * 0.34, s * W * 0.34, high * 0.5, s * W * 0.42, high * 1.05); }); g.fillStyle = c.shorts; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(s * W * 0.8, -5); g.bezierCurveTo(s * W * 0.76, high * 0.34, s * W * 0.4, high * 0.5, s * W * 0.48, high * 1.05); g.lineTo(s * W * 1.2, high * 1.05); g.lineTo(s * W * 1.2, -5); g.fill(); g.globalAlpha = 1; } if (!back) { g.fillStyle = c.trim; poly(0, high * 0.2, -22, high * 0.08, -11, high * 0.13, 0, high * 0.04, 11, high * 0.13, 22, high * 0.08); } },
    brush(back) { // one broad stroke from the shoulder to the hip, dry at the end, and a few drops
      const s = back ? 1 : -1; g.save(); g.scale(s, 1); g.fillStyle = c.trim; g.beginPath(); g.moveTo(-W * 1.1, -6); g.lineTo(-W * 0.3, -6); g.bezierCurveTo(W * 0.05, high * 0.24, W * 0.5, high * 0.42, W * 1.1, high * 0.6);
      for (let i = 0; i < 6; i++) { g.lineTo(W * (1.1 - (i % 2) * 0.24), high * (0.64 + i * 0.055)); } g.bezierCurveTo(W * 0.2, high * 0.78, -W * 0.5, high * 0.46, -W * 1.1, high * 0.2); g.fill();
      g.fillStyle = c.racket; for (const [x, y, r] of [[-0.62, 0.62, 9], [-0.36, 0.8, 5.5], [-0.78, 0.78, 4.5], [0.62, 0.16, 7], [0.82, 0.3, 4.5]]) { g.beginPath(); g.arc(W * x, high * y, r, 0, TAU); g.fill(); } g.restore();
      if (back) return; const n = d.neck * 1000 * 1.1; g.fillStyle = skinShade; g.beginPath(); g.moveTo(-n, -6); g.lineTo(0, high * 0.2); g.lineTo(n, -6); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; for (const x of [1, -1]) { g.fillStyle = c.trim; poly(x * n * 0.75, -6, x * n * 2.1, -6, x * n * 1.75, high * 0.17, x * n * 1.05, high * 0.13, x * 1, high * 0.21); g.stroke(); } },      // open collar
    wave() { // a swell with a white crest round the lower half
      const crest = (y, h, n, col, off) => { const w = W * 2.4 / n; g.fillStyle = col; g.beginPath(); g.moveTo(-W * 1.2, high * 1.1); g.lineTo(-W * 1.2, y); for (let i = 0; i < n; i++) { const x = -W * 1.2 + (i + off) * w; g.bezierCurveTo(x + w * 0.42, y + h * 0.5, x + w * 0.52, y - h * 0.9, x + w * 0.98, y - h); g.bezierCurveTo(x + w * 0.72, y - h * 0.3, x + w * 0.86, y + h * 0.1, x + w, y); } g.lineTo(W * 1.2, high * 1.1); g.fill(); };
      crest(high * 0.8, 34, 4, '#ffffff', 0); crest(high * 0.845, 32, 4, c.trim, 0); },
  };
  for (const back of [true, false]) { g.save(); g.beginPath(); g.rect(back ? 0 : 512, 0, 512, 512); g.clip(); g.translate(back ? 256 : 768, 0); g.scale(256 / W, 512 / high); if (l.cut !== 'gilt') folds(); cuts[l.cut](back); if (l.cut === 'gilt') folds(); sideText(back); g.restore(); }
  return texture(cv);
}

function paintStrings(d) {
  const cv = canvas(256, 384), g = cv.getContext('2d'), light = ['#ffffff', '#7cf0ff', '#dfe6f5', '#a9dcff'].includes(d.c.frame);
  g.strokeStyle = light ? '#ffe14d' : '#ffffff'; g.lineWidth = 3.4;
  for (let x = 8; x < 256; x += 17) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); }
  for (let y = 8; y < 384; y += 17) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  return texture(cv);
}

// ---------- pose channels ----------
// A pose is a flat array in root space. Angles: yaw + turns right, pitch + leans forward, roll + leans right.
// Hands are offsets from the resting shoulder in arm lengths; feet are [x, y, z, yaw, pitch] on the floor under the ankle.
const PX = 0, PY = 1, PZ = 2, PYAW = 3, PPIT = 4, PROL = 5, CYAW = 6, CPIT = 7, CROL = 8, HYAW = 9, HPIT = 10, HROL = 11,
  RH = 12, RD = 15, RN = 18, RE = 21, LH = 24, LE = 27, WPIT = 30, WTWI = 31, CURL = 32, KR = 33, KL = 34, LOOKW = 35, FR = 36, FL = 41, N = 46;
// Readable pose to channels. p: hips [x, drop, z]; hips / chest / head: degrees [yaw, pitch, roll]; wrist: degrees [bend, twist, finger curl]
function makePose(d, o) {
  const T = new Float32Array(N), { k } = d, deg = (at, a, n = 3) => { for (let i = 0; i < n; i++) T[at + i] = (a[i] || 0) * RAD; }, vec = (at, a, g = 1) => { for (let i = 0; i < 3; i++) T[at + i] = a[i] * g; };
  const { p = [0, 0, 0], hips = [0, 0, 0], chest = [0, 0, 0], head = [0, 0, 0], rh, rd, rn = [0, 0, -1], re = [0.6, -0.6, 0.5], lh, le = [-0.6, -0.6, 0.5], wrist = [10, 0, 25], fr = [0.1, 0, 0, 12, 0], fl = [-0.1, 0, 0, -12, 0], kr = 0.28, kl = 0.28 } = o;
  vec(PX, p, k); T[PY] += d.stand; deg(PYAW, hips); deg(CYAW, chest); deg(HYAW, head);
  vec(RH, rh); vec(RD, rd); vec(RN, rn); vec(RE, re); vec(LH, lh); vec(LE, le); deg(WPIT, wrist); T[KR] = kr; T[KL] = kl; T[LOOKW] = o.look ?? 0;
  for (const [at, f] of [[FR, fr], [FL, fl]]) { vec(at, f, k); T[at + 3] = (f[3] || 0) * RAD; T[at + 4] = (f[4] || 0) * RAD; }
  return T;
}
const READY = { p: [0, -0.085, 0.02], hips: [0, 16, 0], chest: [0, 14, 0], rh: [0.3, -0.6, -0.42], rd: [0.22, 0.86, -0.46], rn: [1, 0, 0.3], re: [0.9, -0.5, 0.4], lh: [0.02, -0.5, -0.6], le: [-0.9, -0.4, 0.4], wrist: [15, 0, 40], look: 1 };
const RUN = { p: [0, -0.05, 0], hips: [0, 14, 0], chest: [0, 8, 0], rh: [0.16, -0.6, -0.22], rd: [0.1, 0.74, -0.66], rn: [1, 0, 0], re: [0.4, -0.5, 0.8], lh: [-0.12, -0.58, -0.2], le: [-0.4, -0.5, 0.8], wrist: [15, 0, 60], look: 1 };
const SERVE = { p: [0, -0.05, 0.02], hips: [28, 8, 0], chest: [14, 10, 0], rh: [0.5, -0.34, 0.12], rd: [0.3, 0.86, 0.4], rn: [0, 0, -1], re: [0.6, -0.6, 0.6], lh: [0, -0.55, -0.6], wrist: [-35, -85, 15], look: 1 };
const DOWN = { p: [0, -0.42, 0.05], hips: [20, 42, 0], chest: [0, 18, 0], rh: [0.62, -0.42, 0.2], rd: [0.55, 0.62, 0.56], rn: [0, 0, 1], re: [0.6, 0.2, 0.8], lh: [0.1, -0.93, -0.3], le: [-0.9, 0.2, 0.3], wrist: [-50, 0, 10], look: 1 };

// Menu and end-of-point poses. `move` adds life on top: m(T, time) writes small offsets.
const osc = (t, hz, ph = 0) => Math.sin((t * hz + ph) * TAU);
const breathe = (T, t, a = 1) => { T[PY] += osc(t, 0.42) * 0.005 * a; T[CPIT] += osc(t, 0.42, 0.2) * 0.022 * a; T[RH + 1] += osc(t, 0.42, 0.3) * 0.016 * a; T[LH + 1] += osc(t, 0.42, 0.3) * 0.016 * a; T[HROL] += osc(t, 0.21) * 0.03 * a; };
const hop = (t, hz) => { const u = (t * hz) % 1; return u < 0.55 ? Math.sin(u / 0.55 * Math.PI) : 0; };
const shoulder = { rh: [0.34, -0.4, -0.42], rd: [0.02, 0.62, 0.78], rn: [1, 0, 0], re: [0.7, -0.8, 0.1] }, onHip = { lh: [-0.2, -0.73, -0.02], le: [-1, 0.1, 0.35], wrist: [35, 60, 45] };
const slump = { p: [0, -0.04, 0.02], hips: [0, 10, 0], chest: [0, 30, 0], head: [0, 34, 0], rh: [0.12, -0.96, -0.1], rd: [0.1, -0.86, -0.5], rn: [1, 0, 0], lh: [-0.1, -0.96, -0.12], wrist: [10, 0, 20], face: ['sad', 'sad'] };
const flex = { rh: [0.62, 0.42, -0.06], rd: [-0.25, 0.95, 0.1], re: [0.5, -0.9, 0.1], lh: [-0.62, 0.42, -0.06], le: [-0.5, -0.9, 0.1], wrist: [40, 0, 110] };
const lazy = { lh: [-0.26, -0.7, 0.04], le: [-1, 0.1, 0.4], wrist: [35, 60, 45] };
const MENU = {
  kai: {
    idle: { ...shoulder, ...onHip, hips: [-10, 0, 4], chest: [-6, -4, -5], head: [4, 0, 5], p: [0.02, -0.012, 0], fr: [0.13, 0, -0.02, 20], fl: [-0.13, 0, 0.04, -24], face: ['open', 'grin'] },
    select: { p: [0, -0.07, 0], hips: [22, 6, 0], chest: [14, 4, 0], head: [8, 2, -4], rh: [0.62, 0.1, 0.36], rd: [0.35, 0.86, 0.36], re: [0.6, -0.6, 0.6], lh: [-0.02, -0.12, -0.66], le: [-0.6, -0.8, 0], wrist: [20, 0, 118], fr: [0.17, 0, 0.14, 50], fl: [-0.15, 0, -0.14, -6], face: ['open', 'grin'], beat: 1.5 },
    win: { p: [0, -0.06, 0], hips: [10, 0, 0], chest: [6, -10, -6], head: [0, -10, 0], rh: [0.5, 0.72, -0.12], rd: [0.2, 0.96, -0.1], re: [0.9, -0.3, 0.2], lh: [-0.1, 0.02, -0.55], le: [-0.6, -0.9, 0.1], wrist: [20, 0, 118], fr: [0.17, 0, 0.02, 26], fl: [-0.17, 0, -0.04, -20], face: ['happy', 'shout'], jump: 0.2, pump: 1 },
    lose: { ...slump, p: [0, -0.42, 0.02], hips: [0, 14, 0], fr: [0.11, 0, -0.27, 6], fl: [-0.1, 0.02, 0.32, 0, -72], lh: [0.05, -0.62, -0.58], rh: [0.3, -0.86, -0.3], rd: [0.5, -0.25, -0.8] },
  },
  mei: {
    idle: { p: [-0.02, -0.01, 0], hips: [8, 0, -5], chest: [6, -5, 6], head: [-4, 0, -9], rh: [0.42, -0.46, -0.38], rd: [0.3, 0.93, -0.1], re: [0.8, -0.7, 0.2], lh: [-0.42, 0.24, -0.42], le: [-0.6, -0.9, 0.1], wrist: [-10, 90, 6], fr: [0.07, 0, -0.03, 8], fl: [-0.1, 0, 0.03, -22], face: ['open', 'grin'], wave: 1 },
    select: { p: [0, -0.03, 0], hips: [12, 2, 5], chest: [6, -4, -7], head: [6, 0, 8], rh: [0.5, 0.66, 0], rd: [0.3, 0.94, 0.1], re: [0.9, -0.4, 0.1], lh: [-0.36, -0.7, 0], le: [-1, 0.1, 0.3], wrist: [35, 60, 45], fr: [0.08, 0, 0, 10], fl: [-0.13, 0, 0.06, -22, -40], face: ['happy', 'grin'], beat: 1.9, jump: 0.05 },
    win: { p: [0, -0.04, 0], chest: [0, -12, 0], head: [0, -8, 0], rh: [0.42, 0.86, -0.08], rd: [0.25, 0.96, 0], re: [0.9, -0.3, 0.1], lh: [-0.42, 0.86, -0.08], le: [-0.9, -0.3, 0.1], wrist: [0, 60, 0], fr: [0.09, 0, 0, 10], fl: [-0.09, 0, 0, -10], face: ['happy', 'shout'], jump: 0.3, tuck: 0.2 },
    lose: { ...slump, p: [0, -0.16, 0.12], hips: [0, 40, 0], chest: [0, 22, 0], head: [0, 26, 0], rh: [0.2, -0.86, -0.34], rd: [0.3, -0.7, -0.6], lh: [-0.02, -0.86, -0.36], wrist: [-30, 0, 30], fr: [0.14, 0, -0.02, 14], fl: [-0.14, 0, -0.02, -14] },
  },
  bruno: {
    idle: { ...shoulder, ...onHip, lh: [-0.3, -0.64, 0.02], hips: [6, 0, 0], chest: [0, -6, 0], head: [0, -4, 0], fr: [0.19, 0, 0, 24], fl: [-0.19, 0, 0, -24], face: ['open', 'grin'] },
    select: { ...flex, p: [0, -0.05, 0], hips: [8, 0, 0], chest: [6, -8, 0], head: [12, 4, 0], fr: [0.22, 0, 0, 30], fl: [-0.22, 0, 0, -30], face: ['fierce', 'grin'], beat: 1.1, squeeze: 1 },
    win: { ...flex, p: [0, -0.07, 0], chest: [0, -12, 0], head: [0, -10, 0], fr: [0.23, 0, 0, 30], fl: [-0.23, 0, 0, -30], face: ['happy', 'shout'], beat: 1.2, squeeze: 1.6, jump: 0.05 },
    lose: { ...slump, chest: [0, 24, 0], head: [0, 30, 0], rh: [0.2, -0.95, -0.1], lh: [0.12, 0.44, -0.34], le: [-0.9, 0.3, -0.2], wrist: [70, 0, 40], fr: [0.17, 0, 0, 16], fl: [-0.17, 0, 0, -16] },
  },
  sora: {
    idle: { p: [0.02, -0.008, 0], hips: [12, 0, 4], chest: [6, 2, -4], head: [-8, 2, -5], rh: [0.26, -0.92, -0.1], rd: [0.45, -0.72, -0.52], rn: [1, 0, 0.6], lh: [0.06, -0.62, -0.52], le: [-0.9, -0.3, 0.3], wrist: [30, 0, 60], fr: [0.09, 0, 0, 14], fl: [-0.12, 0, -0.05, -10], face: ['open', 'neutral'] },
    select: { p: [0, -0.02, 0], hips: [16, 0, -4], chest: [8, -2, 4], head: [6, 2, 7], rh: [0.68, -0.3, 0.02], rd: [0.4, 0.92, 0.05], re: [0.9, -0.6, 0.2], lh: [-0.12, -0.92, 0.06], wrist: [10, 0, 30], fr: [0.1, 0, -0.06, 10], fl: [-0.1, 0, 0.05, -24], face: ['open', 'grin'], beat: 0.8, spin: 1 },
    win: { p: [0, -0.02, 0], hips: [14, 0, 3], chest: [8, -4, -4], head: [-8, 0, -6], rh: [0.36, 0.84, -0.18], rd: [0.1, 0.99, 0], re: [0.9, -0.3, 0], lh: [-0.14, -0.9, 0.02], wrist: [10, 0, 50], fr: [0.1, 0, 0, 14], fl: [-0.12, 0, -0.05, -14], face: ['happy', 'grin'], beat: 0.9 },
    lose: { ...slump, chest: [0, -6, 0], head: [16, -24, 0], hips: [0, 0, 0], lh: [0.2, 0.32, -0.42], le: [-0.9, -0.3, 0], wrist: [50, 0, 30], face: ['shut', 'sad'] },
  },
  tariq: {
    idle: { p: [-0.03, -0.008, 0], hips: [-12, 0, -6], chest: [-8, -5, 9], head: [8, -2, 7], rh: [0.6, -0.52, -0.2], rd: [0.5, 0.86, 0.1], rn: [0.2, 0, -1], re: [0.9, -0.5, 0.3], ...lazy, fr: [0.15, 0, -0.06, 34], fl: [-0.07, 0, 0.02, -14], face: ['open', 'grin'] },
    select: { p: [-0.02, -0.03, 0], hips: [20, 0, -6], chest: [10, -7, 10], head: [-4, -3, 9], rh: [0.66, 0.3, -0.16], rd: [0.34, 0.92, 0.1], rn: [0.1, 0.1, -1], re: [0.8, -0.7, 0.2], lh: [-0.6, -0.3, -0.5], le: [-0.6, -0.8, 0.2], wrist: [-34, 70, 14], fr: [0.17, 0, -0.08, 40], fl: [-0.08, 0, 0.06, -12], face: ['open', 'grin'], beat: 0.9, spin: 0.7 },
    win: { p: [0, -0.05, 0], hips: [24, 6, 0], chest: [10, 16, 6], head: [-10, 6, 6], rh: [0.94, 0.3, 0.02], rd: [0.6, 0.78, 0.1], re: [0.4, -0.9, 0.2], lh: [-0.94, 0.3, 0.02], le: [-0.4, -0.9, 0.2], wrist: [-30, 90, 8], fr: [0.12, 0, -0.18, 20], fl: [-0.12, 0, 0.2, -30, -30], face: ['happy', 'grin'], beat: 0.7 },
    lose: { ...slump, p: [0.02, -0.04, 0], hips: [-10, 0, 5], chest: [0, -14, 0], head: [-8, -30, 0], rh: [0.2, -0.92, -0.12], rd: [0.3, -0.86, -0.4], lh: [0.02, 0.56, -0.2], le: [-1, 0.2, -0.2], wrist: [60, 0, 20], fr: [0.14, 0, 0, 24], fl: [-0.1, 0, 0, -14], face: ['shut', 'sad'] },
  },
  mira: {
    idle: { p: [0, -0.008, 0], hips: [6, 0, 0], chest: [4, -2, 0], head: [-4, 2, 3], rh: [0.2, -0.7, -0.4], rd: [-0.9, 0.12, -0.34], rn: [0.2, 0.5, -1], re: [0.9, -0.5, 0.3], lh: [-0.14, -0.6, -0.52], le: [-0.9, -0.4, 0.3], wrist: [30, 20, 70], fr: [0.08, 0, 0, 14], fl: [-0.08, 0, 0, -14], face: ['open', 'neutral'] },
    select: { p: [0, -0.07, 0], hips: [16, 8, 0], chest: [6, 6, 0], head: [2, -2, 3], rh: [0.62, -0.28, -0.34], rd: [0.42, 0.88, -0.1], rn: [0.2, 0, -1], re: [0.9, -0.5, 0.3], lh: [-0.1, -0.42, -0.62], le: [-0.9, -0.5, 0.2], wrist: [6, 20, 40], fr: [0.17, 0, 0, 20], fl: [-0.17, 0, 0, -20], face: ['open', 'grin'], beat: 2.2, jump: 0.035 },
    win: { p: [0, -0.02, 0], hips: [8, 0, 0], chest: [4, -8, 0], head: [0, -6, 4], rh: [0.2, -0.86, -0.2], rd: [0.4, -0.8, -0.4], rn: [1, 0, 0.4], lh: [-0.2, 0.9, -0.12], le: [-0.9, -0.3, 0.1], wrist: [0, 60, 100], fr: [0.08, 0, 0, 12], fl: [-0.08, 0, 0, -12], face: ['happy', 'grin'], jump: 0.1, beat: 1 },
    lose: { ...slump, p: [0, -0.1, 0.06], hips: [0, 24, 0], chest: [0, 16, 0], head: [0, 12, 0], rh: [0.16, -0.9, -0.26], lh: [-0.06, -0.88, -0.3], wrist: [-20, 0, 30], fr: [0.12, 0, 0, 12], fl: [-0.12, 0, 0, -12], face: ['shut', 'neutral'] },
  },
  reina: {
    idle: { ...onHip, p: [0.03, -0.006, 0], hips: [-14, 0, 8], chest: [-8, -7, -11], head: [12, -4, 6], lh: [-0.3, -0.72, -0.02], rh: [0.36, -0.86, 0.02], rd: [0.5, -0.78, -0.36], rn: [1, 0, 0.6], fr: [0.05, 0, -0.08, 6], fl: [-0.12, 0, 0.04, -28], face: ['open', 'neutral'] },
    select: { p: [0.02, -0.02, 0], hips: [-34, 0, 4], chest: [-12, -4, -6], head: [26, 0, 4], rh: [-0.16, 0.06, -0.92], rd: [-0.08, 0.3, -0.95], rn: [1, 0, 0], re: [0.8, -0.6, 0], lh: [-0.3, -0.7, 0], le: [-1, 0.1, 0.3], wrist: [35, 60, 45], fr: [0.05, 0, -0.16, 0], fl: [-0.1, 0, 0.1, -40], face: ['fierce', 'grin'], beat: 0.6 },
    win: { ...shoulder, p: [0.03, -0.01, 0], hips: [-14, 0, 7], chest: [-6, -10, -9], head: [10, -10, 8], lh: [-0.42, 0.34, -0.2], le: [-0.8, -0.6, 0], wrist: [30, 0, 20], fr: [0.05, 0, -0.08, 6], fl: [-0.12, 0, 0.04, -28], face: ['happy', 'grin'], beat: 0.7 },
    lose: { ...slump, p: [0, -0.02, 0], hips: [24, 2, 0], chest: [10, 6, 0], head: [38, 12, 0], lh: [0.3, -0.42, -0.4], le: [-0.9, -0.4, 0.2], wrist: [30, 0, 120], rh: [0.2, -0.94, -0.06], face: ['shut', 'sad'] },
  },
};
// Reactions between points: which one comes up is decided in react.js. One pose for all seven, and WAY for what each of them makes of it.
// Seen from behind, a hand in front of the chest does not show. So arms are held clear of the body, or the whole body turns: swivel = the way it then faces, in degrees from the front wall; the referee sits behind the back wall.
// nod = depth of the nods, tap = the free hand taps the strings, pump = a fist, shrug = the forearms go up once, rub = the hand goes over the hair, wide = turned so far when the wall is on the racket side, pant = heavy breathing, knees = both hands on the knees, or 2 = only one
const down = { rh: [0.2, -0.93, -0.06], rd: [0.32, -0.82, -0.46], rn: [1, 0, 0.3] };      // the racket hangs beside the leg
const REACT = {
  head: { ...down, p: [0, -0.03, 0.01], hips: [0, 6, 0], chest: [0, 8, 5], head: [6, 20, 8], lh: [0.12, 0.62, 0], le: [-1, 0.15, 0.2], wrist: [70, 0, 30], face: ['shut', 'sad'], rub: 1 },
  strings: { p: [0, -0.03, 0], hips: [6, 4, 0], chest: [8, 6, 0], head: [34, 14, 10], rh: [0.46, -0.28, -0.42], rd: [0.1, 0.98, -0.12], rn: [0.6, 0, 0.8], re: [0.9, -0.6, 0.3], ...onHip, face: ['open', 'sad'], twirl: 1 },
  clap: { p: [0, -0.02, 0], hips: [0, 2, 0], chest: [0, 4, 0], head: [-14, 2, 0], rh: [0.02, -0.34, -0.62], rd: [-0.12, 0.93, -0.3], rn: [0.2, 0.1, 1], re: [0.9, -0.6, 0.3], lh: [0.24, 0.1, -0.62], le: [-0.9, -0.5, 0.2], wrist: [-6, 0, 10], face: ['open', 'neutral'], swivel: 62, tap: 1, nod: 0.12 },
  salute: { p: [0, -0.02, 0], hips: [6, 4, 0], chest: [8, 6, 0], head: [0, 8, 0], rh: [0.72, -0.4, -0.36], rd: [0.62, 0.4, -0.66], rn: [0, 1, 0.4], re: [0.8, -0.6, 0.3], lh: [-0.14, -0.94, 0.02], face: ['open', 'neutral'], nod: 0.34, wide: 50 },
  fist: { ...down, p: [0, -0.05, 0], hips: [-6, 6, 0], chest: [-6, 6, -4], head: [0, 6, 0], lh: [-0.44, -0.06, -0.3], le: [-0.8, -0.8, 0.3], wrist: [10, 0, 118], face: ['fierce', 'grin'], pump: 0.7 },
  nod: { ...down, p: [0.02, -0.015, 0], hips: [0, 0, 4], chest: [0, 0, -5], head: [0, 2, 0], ...onHip, face: ['open', 'grin'], nod: 0.3 },
  shrug: { p: [0, -0.02, 0], hips: [0, 2, 0], chest: [0, 0, 0], head: [0, 2, 14], rh: [0.62, -0.36, -0.3], rd: [0.86, 0.42, -0.24], rn: [0, 0.6, -1], re: [0.3, -1, 0.5], lh: [-0.62, -0.36, -0.3], le: [-0.3, -1, 0.5], wrist: [-50, 110, 8], face: ['half', 'neutral'], shrug: 1, wide: 40 },
  hand: { ...down, p: [0, -0.01, 0], hips: [4, 0, -3], chest: [6, -4, 0], head: [30, -6, 0], lh: [-0.48, 0.8, -0.02], le: [-0.9, -0.3, 0.2], wrist: [-10, 60, 4], face: ['open', 'neutral'], swivel: 40 },
  ask: { p: [0, -0.03, 0.02], hips: [0, 6, 0], chest: [0, 4, 0], head: [24, -8, 0], rh: [0.8, -0.3, -0.34], rd: [0.84, 0.3, -0.44], rn: [0, 0.7, -0.7], re: [0.4, -0.9, 0.3], lh: [-0.8, -0.3, -0.34], le: [-0.4, -0.9, 0.3], wrist: [-40, 110, 6], face: ['fierce', 'shout'], swivel: 150, shrug: 0.6 },
  knees: { p: [0, -0.15, 0.1], hips: [0, 44, 0], chest: [0, 12, 0], head: [0, 34, 0], rh: [0.3, -0.8, -0.4], rd: [0.36, -0.6, -0.72], rn: [1, 0, 0.3], re: [0.9, 0.1, 0.4], lh: [-0.3, -0.8, -0.4], le: [-0.9, 0.1, 0.4], wrist: [-60, 0, 50], fr: [0.2, 0, -0.02, 22], fl: [-0.2, 0, -0.02, -22], face: ['shut', 'sad'], swivel: 45, pant: 1, knees: 1 },
};
// Added to every reaction: p, hips, chest, head as in a pose, fr and fl = how this player stands, much = size of the movements, quick = their speed. By name: what differs in that one
const WAY = {
  kai: { chest: [0, 3, 0], much: 1.25, quick: 1.2, fr: [0.15, 0, 0.02, 24], fl: [-0.15, 0, -0.03, -20],
    fist: { lh: [-0.42, 0.08, -0.4], pump: 1 }, head: { p: [0, -0.06, 0.02], hips: [0, 12, 0], head: [0, 30, 8] }, ask: { hips: [0, 14, 0], p: [0, -0.06, 0.03] } },
  mei: { head: [0, 0, -6], much: 1.1, quick: 1.35, fr: [0.08, 0, 0, 8], fl: [-0.12, 0, 0.05, -24, -34],
    fist: { lh: [-0.5, 0.12, -0.24], jump: 0.05 }, shrug: { head: [0, 2, -20] }, knees: { hips: [0, 38, 0], head: [0, 8, -8] } },
  bruno: { p: [0, -0.05, 0], chest: [0, 6, 0], much: 1.1, quick: 0.75, fr: [0.21, 0, 0, 28], fl: [-0.21, 0, 0, -28],
    fist: { lh: [-0.66, 0.16, -0.1], le: [-0.6, -0.9, 0.1], squeeze: 1.2, pump: 0 }, ask: { rh: [0.86, -0.18, -0.2], lh: [-0.86, -0.18, -0.2] } },
  sora: { chest: [0, -4, 0], much: 0.5, quick: 0.8, fr: [0.09, 0, 0, 14], fl: [-0.11, 0, -0.04, -10],
    head: { lh: [0.3, 0.42, 0.16], head: [0, 12, 5], face: ['shut', 'neutral'] }, fist: { lh: [-0.48, -0.2, -0.26], face: ['open', 'grin'] }, shrug: { ...down, head: [0, 0, 8] }, ask: { ...down, lh: [-0.78, -0.26, -0.3], face: ['half', 'neutral'], swivel: 130 } },
  tariq: { p: [-0.03, 0, 0], hips: [0, 0, -6], chest: [0, -6, 9], head: [0, 0, 5], much: 1.3, quick: 0.9, fr: [0.16, 0, -0.07, 38], fl: [-0.08, 0, 0.04, -14],
    salute: { hips: [10, 22, 0], chest: [8, 14, 0], rh: [0.9, -0.2, -0.1], lh: [-0.1, -0.5, -0.55], wrist: [20, 0, 20] }, ask: { rh: [0.86, 0.1, -0.2], lh: [-0.86, 0.1, -0.2], chest: [0, -12, 0] }, clap: { rh: [0.06, -0.1, -0.7], lh: [0.24, 0.34, -0.62] }, strings: { rh: [0.6, -0.16, -0.4] } },
  mira: { much: 0.6, quick: 1.1, fr: [0.08, 0, 0, 12], fl: [-0.08, 0, 0, -12],
    fist: { lh: [-0.44, -0.12, -0.28], face: ['happy', 'grin'] }, hand: { lh: [-0.56, 0.5, -0.2] }, shrug: { rh: [0.5, -0.5, -0.34], lh: [-0.5, -0.5, -0.34] }, ask: { rh: [0.66, -0.46, -0.34], lh: [-0.66, -0.46, -0.34], face: ['sad', 'neutral'], swivel: 140 }, knees: { hips: [0, 50, 0], head: [0, 44, 0], fr: [0.15, 0, 0, 14], fl: [-0.15, 0, 0, -14] } },
  reina: { p: [0.02, 0, 0], hips: [0, -2, 6], chest: [0, -6, -8], head: [0, -12, 4], much: 0.7, quick: 0.8, fr: [0.06, 0, -0.08, 8], fl: [-0.12, 0, 0.04, -28],
    head: { lh: [0.2, 0.5, -0.24], head: [16, 4, 8] }, fist: { lh: [-0.44, -0.16, -0.3], face: ['shut', 'grin'], pump: 0.4 }, clap: { rh: [0.06, -0.44, -0.6], lh: [0.24, 0, -0.62], face: ['half', 'neutral'] }, shrug: { ...down, lh: [-0.62, -0.26, -0.3], face: ['shut', 'neutral'] }, knees: { hips: [0, 30, 0], ...onHip, knees: 2 } },
};
function reaction(id, name) {
  const w = WAY[id], own = w[name] || {}, o = { ...REACT[name], ...own }, sum = k => [0, 1, 2].map(i => (o[k]?.[i] || 0) + (own[k] ? 0 : w[k]?.[i] || 0));
  return { ...o, p: sum('p'), hips: sum('hips'), chest: sum('chest'), head: sum('head'), fr: o.fr || w.fr, fl: o.fl || w.fl, much: w.much, quick: w.quick };
}
const CUTIN = { p: [0, -0.1, 0.04], hips: [46, 12, 0], chest: [20, 8, 4], head: [6, 8, -9], rh: [0.6, 0.26, 0.3], rd: [0.1, 0.92, -0.36], rn: [-0.35, 0.3, -0.9], re: [0.5, -0.5, 0.8], lh: [0.2, -0.34, -0.8], le: [-0.6, -0.8, 0], wrist: [-10, 40, 40], fr: [0.2, 0, 0.18, 60], fl: [-0.16, 0, -0.2, 0], face: ['fierce', 'shout'] };
const CUTIN_MOUTH = { mei: 'grin', sora: 'focused', reina: 'neutral', tariq: 'grin', mira: 'focused' };

// ---------- swing tracks ----------
// Rows at KT seconds from contact: hips yaw, chest yaw, pitch, roll (degrees) | right hand | racket direction | left hand.
// Frame: -z is the hitting direction. Hand and racket in the contact row are replaced by the solved contact.
const KT = [-0.62, -0.26, -0.1, 0, 0.07, 0.19, 0.45], ROW = 13, CONTACT = 3;
const TRACK = {
  fore: [[34, 26, 8, 2, 0.42, -0.1, 0.12, 0.2, 0.93, 0.2, 0.1, -0.35, -0.72], [64, 50, -4, 8, 0.62, 0.36, 0.52, 0.42, 0.74, 0.52, 0.4, 0.02, -0.84], [46, 28, 10, 9, 0.7, -0.12, 0.52, 0.5, 0.12, 0.86, 0.05, 0.05, -0.8],
    [14, -6, 16, 9, 0, 0, 0, 0, 0, 0, -0.4, -0.05, -0.4], [-4, -26, 14, 2, 0.34, -0.3, -0.7, 0.05, 0.25, -0.97, -0.6, -0.02, 0], [-20, -52, 4, -8, -0.42, 0.3, -0.62, -0.78, 0.62, 0.1, -0.72, 0.06, 0.34], [-8, -26, 8, 0, -0.36, 0, -0.5, -0.55, 0.8, 0.22, -0.5, -0.35, 0.1]],
  back: [[-38, -24, 10, -2, -0.36, -0.2, 0.06, -0.1, 0.94, 0.3, -0.5, -0.4, -0.16], [-62, -56, 4, -6, -0.56, 0.22, 0.56, -0.42, 0.74, 0.52, -0.5, -0.06, 0.34], [-48, -34, 13, -7, -0.7, -0.14, 0.4, -0.5, 0.08, 0.86, -0.3, -0.12, 0.6],
    [-22, -6, 16, -8, 0, 0, 0, 0, 0, 0, -0.28, 0.06, 0.78], [-10, 14, 13, -2, -0.12, -0.24, -0.86, 0.1, 0.3, -0.95, -0.25, 0.2, 0.84], [6, 42, 2, 6, 0.62, 0.4, -0.52, 0.72, 0.7, 0.1, -0.42, 0.26, 0.74], [4, 20, 8, 0, 0.55, 0.05, -0.45, 0.4, 0.9, 0.1, -0.5, -0.3, 0.1]],
  over: [[34, 20, 0, 0, 0.4, 0.2, 0.2, 0.05, 0.95, 0.3, 0.05, 0.3, -0.7], [48, 38, -14, -8, 0.42, 0.55, 0.36, -0.2, 0.2, 0.96, 0.1, 0.86, -0.36], [28, 14, -14, -14, 0.36, 0.66, 0.26, 0, -0.62, 0.78, -0.05, 0.6, -0.55],
    [4, -10, 6, -14, 0, 0, 0, 0, 0, 0, -0.2, -0.1, -0.55], [-8, -26, 22, -6, 0.1, 0.5, -0.8, 0, 0.1, -0.99, -0.35, -0.35, -0.3], [-18, -38, 34, 2, -0.3, -0.4, -0.74, -0.35, -0.85, -0.38, -0.55, -0.3, 0.3], [-8, -22, 20, 0, -0.4, -0.55, -0.4, -0.6, -0.5, 0.3, -0.4, -0.5, 0]],
};
// A volley: the racket waits up beside the head, then a short punch at chest height that stops in front of the body
const PUNCH = {
  fore: [[20, 14, 2, 0, 0.44, 0.06, -0.08, 0.05, 0.98, -0.05, -0.12, -0.12, -0.6], [34, 32, -3, 5, 0.52, 0.3, 0.2, 0.16, 0.95, 0.26, 0.24, 0.12, -0.84], [22, 14, 4, 5, 0.64, 0.12, 0.2, 0.34, 0.62, 0.7, 0.02, 0.06, -0.74],
    [8, -6, 9, 4, 0, 0, 0, 0, 0, 0, -0.36, -0.05, -0.4], [0, -16, 9, 1, 0.36, -0.06, -0.72, 0.08, 0.46, -0.88, -0.5, -0.06, -0.12], [-4, -22, 5, -2, 0.12, 0, -0.78, -0.24, 0.72, -0.65, -0.5, -0.12, 0], [0, -8, 4, 0, 0.26, -0.06, -0.5, -0.05, 0.95, -0.3, -0.36, -0.22, -0.3]],
  back: [[-22, -14, 3, 0, -0.3, -0.15, -0.5, -0.45, 0.88, -0.2, -0.42, -0.14, -0.4], [-40, -40, 0, -4, -0.62, 0.1, -0.2, -0.6, 0.78, 0, -0.5, 0.02, 0.1], [-28, -22, 6, -5, -0.6, 0.06, 0.2, -0.38, 0.58, 0.72, -0.36, -0.06, 0.4],
    [-12, 0, 10, -4, 0, 0, 0, 0, 0, 0, -0.36, 0, 0.6], [-4, 8, 9, -1, -0.12, -0.04, -0.84, 0.06, 0.46, -0.88, -0.4, 0.06, 0.62], [2, 20, 5, 2, 0.26, 0.08, -0.74, 0.36, 0.7, -0.62, -0.44, 0.02, 0.5], [0, 8, 4, 0, 0.3, -0.04, -0.48, 0.12, 0.95, -0.28, -0.42, -0.2, 0]],
};
// Touch shots: a shorter take-back with the racket face open, then a lift (lob) or a short stop (drop)
const SOFT = { fore: [0.62, 0.02, 0.36, 0.42, 0.72, 0.55], back: [-0.5, 0.02, 0.4, -0.2, 0.78, 0.6] };
const LIFT = { fore: [0.12, 0.6, -0.7, 0.05, 0.9, -0.42], back: [0.24, 0.6, -0.66, 0.1, 0.92, -0.38] }, STOP = { fore: [0.36, -0.3, -0.72, 0.3, 0.5, -0.8], back: [-0.02, -0.2, -0.85, 0.05, 0.5, -0.86] };

// How each player ends a full swing: hand, racket, free hand at 0.19 s after contact and, held there, at 0.45 s | hips, chest yaw, pitch, roll.
// hop = height of a jump out of the shot, kick = the back foot flicks up, sink = down into the knees (all metres).
const FINISH = {
  kai:   { hop: 0.14, fore: [-0.5, 0.56, -0.3, -0.1, 0.42, 0.9, -0.85, 0.05, 0.45, -30, -66, -2, -10], back: [0.74, 0.62, -0.12, 0.34, 0.66, 0.66, -0.5, 0.1, 0.8, 14, 58, -4, 10] },                        // round the shoulder, off the ground
  mei:   { hop: 0.06, kick: 0.34, fore: [-0.12, 0.9, -0.36, -0.42, 0.9, -0.1, -0.86, 0.02, -0.1, -18, -34, -6, 12], back: [0.42, 0.86, -0.22, 0.5, 0.86, 0, -0.8, 0.16, 0.3, 10, 34, -6, -12] },                  // up on one leg, racket high
  bruno: { sink: 0.1, fore: [-0.5, 0.2, -0.6, -0.72, 0.42, 0.55, 0.02, 0.12, -0.72, -30, -58, 14, -4], back: [0.72, 0.1, -0.5, 0.86, 0.34, 0.38, -0.1, 0.42, -0.5, 14, 50, 14, 4] },                           // both arms through the ball, low and wide
  sora:  { fore: [0.16, -0.02, -0.86, 0.06, 0.42, -0.9, 0.12, -0.78, 0.34, 2, -8, 2, 0], back: [0.02, -0.02, -0.88, 0.12, 0.4, -0.9, 0.1, -0.78, 0.36, -6, 2, 2, 0] },                                       // stops dead on the line of the shot, free hand behind the back
  tariq: { hop: 0.05, kick: 0.2, fore: [-0.02, 0.74, 0.34, 0.5, 0.36, 0.78, -0.9, 0.24, 0.1, -34, -44, -8, 14], back: [0.52, 0.8, 0.2, -0.3, 0.72, 0.62, -0.84, 0.3, 0.2, 20, 46, -8, -14] },                      // the wrist whips the racket over the head, free arm flung wide
  mira:  { sink: 0.05, fore: [-0.24, 0.24, -0.72, -0.5, 0.84, 0.1, -0.34, -0.16, -0.62, -16, -30, 10, 0], back: [0.44, 0.26, -0.66, 0.56, 0.82, 0.04, -0.4, -0.2, -0.56, 8, 26, 10, 0] },                      // short and compact, both hands back in front: ready for the next one
  reina: { fore: [-0.3, -0.56, -0.42, -0.82, -0.5, 0.28, -0.32, -0.7, -0.02, -22, -34, -5, 4], back: [0.84, -0.3, 0, 0.84, -0.42, 0.34, -0.32, -0.7, -0.02, 10, 34, -5, -4] },                               // cut down and away, like a sword going home
};
// What the rival shows before the shot, so that it can be read: hips, chest yaw, pitch, roll | hand | racket | free hand, and how deep it crouches (m)
const TELL = {
  drive: { sink: 0, fore: [70, 58, -4, 6, 0.5, 0.72, 0.36, -0.1, 0.8, 0.6, 0.25, 0.1, -0.92], back: [-68, -62, 4, -6, -0.46, 0.64, 0.42, 0.16, 0.8, 0.56, -0.6, -0.1, 0.2] },      // racket high behind the head
  drop:  { sink: 0.17, fore: [22, 12, 20, 6, 0.84, -0.34, -0.1, 0.9, 0.12, -0.42, -0.92, 0.12, -0.1], back: [-22, -12, 20, -6, -0.62, -0.3, -0.36, -0.9, 0.16, -0.4, -0.86, 0.1, 0.36] },      // low and still, racket level at the waist, free arm wide
  boast: { sink: 0.06, fore: [112, 52, 8, 4, 0.6, 0.3, 0.5, 0.4, 0.74, 0.52, 0.4, 0.02, -0.84], back: [-112, -56, 8, -4, -0.54, 0.2, 0.56, -0.4, 0.74, 0.52, -0.5, -0.06, 0.34] },      // back turned
};
const SPLITS = 0.27;                                  // height of the hips in the splits, metres
// Trick shots, with the racket arm behind the body. rows: as in TRACK. at = the ball seen from the hips (x, z in metres), hips = how high they are,
// to = direction from the hand to the ball, elbow, wide = half the distance between the feet, lean.
const TRICK = {
  back: { at: [-0.4, 0.1], hips: 0.82, to: [-0.86, -0.3, -0.4], elbow: [0.9, 0.1, 0.7], wide: 0.25, lean: 0.12,      // behind the back, for a ball on the backhand side
    rows: [[6, 6, 8, 0, 0.42, -0.6, 0.12, 0.3, -0.3, 0.9, -0.5, -0.3, -0.5], [-2, 6, 12, 0, 0.5, -0.6, 0.46, -0.1, -0.4, 0.9, -0.75, 0.1, -0.5], [-14, 4, 14, 0, 0.16, -0.66, 0.62, -0.7, -0.4, 0.58, -0.82, 0.32, -0.36],
      [-18, 2, 14, 0, 0, 0, 0, 0, 0, 0, -0.8, 0.46, -0.3], [-18, 0, 12, 0, -0.3, -0.56, 0.62, -0.9, 0, -0.44, -0.78, 0.52, -0.24], [-12, 4, 8, 0, 0.1, -0.68, 0.6, -0.8, 0.3, 0.5, -0.7, 0.4, -0.2], [0, 4, 8, 0, 0.5, -0.6, 0.24, 0.2, 0.2, 0.96, -0.5, -0.2, -0.3]] },
  legs: { at: [0.02, -0.24], hips: 0.62, to: [-0.1, -0.5, -0.86], elbow: [0.9, 0.3, 0.6], wide: 0.4, lean: 0.2,       // through the legs, for a low one
    rows: [[6, 10, 12, 0, 0.42, -0.6, 0.2, 0.3, -0.4, 0.86, -0.5, -0.2, -0.5], [4, 26, 22, 0, 0.36, -0.66, 0.6, 0.1, -0.5, 0.86, -0.8, 0.1, -0.4], [2, 28, 28, 0, 0.1, -0.7, 0.66, 0, -0.9, 0.42, -0.86, 0.2, -0.3],
      [0, 28, 30, 0, 0, 0, 0, 0, 0, 0, -0.86, 0.26, -0.2], [0, 26, 28, 0, -0.16, -0.86, 0.4, -0.05, -0.06, -1, -0.84, 0.3, -0.16], [2, 22, 16, 0, 0.14, -0.74, 0.6, 0, -0.7, 0.6, -0.7, 0.2, -0.2], [2, 8, 10, 0, 0.5, -0.6, 0.26, 0.2, 0, 0.98, -0.5, -0.2, -0.3]] },
};

// ---------- solver: pose channels to bones ----------
const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new Matrix4(), _q = new Quat(), _r = new Quat(), _eu = new Euler();
const turn = (q, yaw, pitch, roll) => q.setFromEuler(_eu.set(-pitch, -yaw, -roll, 'YXZ'));
const basis = (q, y, z) => { _x.crossVectors(y, z).normalize(); _z.crossVectors(_x, y); return q.setFromRotationMatrix(_m.makeBasis(_x, y, _z)); };

const EDGE = [[0.1, 0], [0.18, 0], [0.26, 0], ...[0.31, 0.38, 0.45, 0.52].flatMap(y => [-1, 0, 1].map(x => [y, x * (y === 0.38 || y === 0.45 ? RW : RW * 0.75)])), [RL + RH_, 0]];      // points along the shaft and round the head of the racket: metres from the hand, and sideways
class Poser {
  constructor(rig, d) {
    this.rig = rig; this.d = d; this.look = { yaw: 0, pitch: 0 };
    this.arm = d.upper + d.fore; this.leg = d.thigh + d.shin;
    this.at = v3(); this.way = v3(); this.palm = v3(); this.wide = v3(); this.girth = Array.from({ length: 11 }, (_, i) => d.torso(i / 10)); this.was = [0, 1, 2, 3].map(() => v3()); this.root = null; this.late = this.seen = false;      // where hands and feet were in the last frame, in the world
    this.side = ['R', 'L'].map(s => ({ arm: rig.ix['arm' + s], fore: rig.ix['fore' + s], hand: rig.ix['hand' + s], thigh: rig.ix['thigh' + s], shin: rig.ix['shin' + s], foot: rig.ix['foot' + s], toe: rig.ix['toe' + s] }));
  }
  // Around a reaction no hand and no foot goes further than `most` metres in one frame. late = something had to be held back
  // from, reach = shoulder or hip and the length of the limb: what a limb is dragged along by the body counts too
  hold(v, i, most, from, reach) {
    const { position, rotation } = this.root, a = -rotation.y; _y.copy(this.was[i]).sub(position); turnXZ(_y, -a);
    const drag = _y.distanceTo(from) - reach; if (drag > 0) { _y.lerp(from, drag / (drag + reach)); most = Math.max(0, most - drag); }
    const far = _x.subVectors(v, _y).length(); if (far > most) { v.copy(_y).addScaledVector(_x, most / far); this.late = true; }
  }
  // Is this point in the own head or body? r = room to keep around it. Leaves the shortest way out in _z and gives its length
  inside(v, r) {
    const { p, q, ix } = this.rig, { hh } = this.d; let far = 0;
    const out = (bone, w, front, back, h) => { // _x: the point seen from the middle of that part
      _x.applyQuaternion(_q.copy(q[bone]).conjugate()); if (!h) _x.y = 0; const z = (_x.z < 0 ? front : back) + r, f = Math.hypot(_x.x / (w + r), h ? _x.y / (h + r) : 0, _x.z / z);
      if (f < 1) { if (f < 0.05) _x.x = 0.05 * w; _x.multiplyScalar(1 / Math.max(f, 0.05) - 1).applyQuaternion(q[bone]); const l = _x.length(); if (l > far) { far = l; _z.copy(_x); } }
    };
    _x.subVectors(v, p[ix.head]); _x.sub(_y.set(0, HEAD_Y + 0.5 * hh, HEAD_Z).applyQuaternion(q[ix.head])); out(ix.head, 0.39 * hh, 0.4 * hh, 0.43 * hh, 0.5 * hh);
    _b.subVectors(p[ix.neck], p[ix.hips]); const u = _a.subVectors(v, p[ix.hips]).dot(_b) / _b.lengthSq(), at = u * 10 | 0;
    if (u > 0 && at < 10) { const a = this.girth[at], b = this.girth[at + 1], k = u * 10 - at; _x.copy(_a).addScaledVector(_b, -u); out(u > 0.5 ? ix.chest : ix.spine, lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), 0); }
    return far;
  }
  // The same for the walls of the court
  beyond(v) {
    const { position: o, rotation: { y } } = this.root; turnXZ(_z.copy(v), -y); const x = _z.x + o.x, z = _z.z + o.z;
    return turnXZ(_z.set(clamp(x, 0.02 - COURT.HW, COURT.HW - 0.02) - x, 0, clamp(z, 0.02, COURT.L - 0.02) - z), y).length();
  }
  // The racket and the free hand go round the own head and body on their way into a reaction and out of it, and stay inside the walls
  clear(T) {
    const { p, q } = this.rig, palm = this.palm.set(0, -0.07, 0).applyQuaternion(q[this.side[1].hand]), side = this.wide.set(1, 0, 0).applyQuaternion(q[this.side[0].hand]); _d.set(T[RD], T[RD + 1], T[RD + 2]).normalize();      // how hand and strings were turned in the last frame is near enough
    for (let s = 0; s < 2; s++) {
      const h = s ? LH : RH, S = p[this.side[s].arm], H = this.at.set(T[h], T[h + 1], T[h + 2]).multiplyScalar(this.arm).add(S);
      for (let n = 0; n < 8; n++) {
        let far = 0; for (let i = 0; i < (s ? 2 : EDGE.length); i++) { _c.copy(H); if (s) _c.addScaledVector(palm, i); else _c.addScaledVector(_d, EDGE[i][0]).addScaledVector(side, EDGE[i][1]); let l = this.inside(_c, s ? 0.025 : 0.015); if (l > far) { far = l; this.way.copy(_z); } l = this.beyond(_c); if (l > far) { far = l; this.way.copy(_z); } }
        if (far < 0.002) break; H.add(this.way); if (n > 2) H.addScaledVector(_y.set(0, 0, -1).applyQuaternion(q[this.rig.ix.chest]), 0.03);      // caught between head and shoulder: out to the front
      }
      H.sub(S).multiplyScalar(1 / this.arm).clampLength(0.1, 0.995); T[h] = H.x; T[h + 1] = H.y; T[h + 2] = H.z;
    }
  }
  keep(i, p) { turnXZ(this.was[i].copy(p), -this.root.rotation.y).add(this.root.position); }
  joint(i) { const r = this.rig, a = r.par[i]; return r.p[i].copy(r.lp[i]).applyQuaternion(r.q[a]).add(r.p[a]); }
  torso(T) {
    const { ix, p, q } = this.rig;
    p[ix.hips].set(T[PX], T[PY], T[PZ]); turn(q[ix.hips], T[PYAW], T[PPIT], T[PROL]);
    this.joint(ix.spine); q[ix.spine].copy(q[ix.hips]).multiply(turn(_q, T[CYAW] * 0.45, T[CPIT] * 0.45, T[CROL] * 0.45));
    this.joint(ix.chest); q[ix.chest].copy(q[ix.hips]).multiply(turn(_q, T[CYAW], T[CPIT], T[CROL]));
    this.joint(ix.neck); this.joint(this.side[0].arm); this.joint(this.side[1].arm);
  }
  // Two-bone reach. sign +1: the joint's +z side bends outwards (elbow), -1: its front does (knee).
  limb(A, B, C, target, pole, l1, l2, sign) {
    const { p, q } = this.rig, L = clamp(_a.subVectors(target, p[A]).length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.9995);
    _a.normalize(); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize();
    const cos = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sin = Math.sqrt(1 - cos * cos);
    p[B].copy(p[A]).addScaledVector(_a, l1 * cos).addScaledVector(_b, l1 * sin); p[C].copy(p[A]).addScaledVector(_a, L);
    _b.multiplyScalar(sign);
    basis(q[A], _y.subVectors(p[A], p[B]).normalize(), _b); basis(q[B], _y.subVectors(p[B], p[C]).normalize(), _b);
  }
  ankle(out, T, at, pitch) { // ankle position when the shoe is tipped about its ball (heel up, negative) or its heel (toe up)
    const h = pitch < 0 ? BALL : -0.07, y = ANKLE * Math.cos(pitch) - h * Math.sin(pitch), z = ANKLE * Math.sin(pitch) + h * Math.cos(pitch) - h, a = T[at + 3];
    return out.set(T[at] - z * Math.sin(a), T[at + 1] + y, T[at + 2] + z * Math.cos(a));
  }
  legs(T, most = 0) {
    const { p, q, ix } = this.rig, { d } = this, reach = this.leg * 0.998;
    for (let s = 0; s < 2; s++) {
      const b = this.side[s], at = s ? FL : FR, x = s ? -1 : 1, hip = this.joint(b.thigh);
      let pitch = T[at + 4]; this.ankle(_c, T, at, pitch);
      if (_c.distanceTo(hip) > reach) { // too far: lift the heel just enough, then let the foot drag
        let lo = Math.min(pitch, -1.25), hi = Math.max(pitch, -1.25); const from = pitch;
        for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (this.ankle(_c, T, at, m).distanceTo(hip) > reach) hi = m; else lo = m; }
        pitch = Math.min(from, lo); this.ankle(_c, T, at, pitch);
      }
      if (most) this.hold(_c, 2 + s, most, hip, reach);
      const yaw = T[at + 3], out = s ? T[KL] : T[KR];
      _d.set(0, 0, -1).applyQuaternion(q[ix.hips]); _x.set(1, 0, 0).applyQuaternion(q[ix.hips]);
      _d.addScaledVector(_x, x * out).add(_y.set(Math.sin(yaw) * 0.8, 0.12, -Math.cos(yaw) * 0.8));
      this.limb(b.thigh, b.shin, b.foot, _c, _d, d.thigh, d.shin, -1);
      turn(q[b.foot], yaw, -pitch, 0); this.joint(b.toe);
      q[b.toe].copy(q[b.foot]).multiply(turn(_q, 0, pitch < 0 ? pitch * 0.9 * (1 - smooth(0.02, 0.12, T[at + 1])) : 0, 0));
    }
  }
  arms(T, most = 0) {
    const { rig, d, arm } = this, { p, q, ix } = rig;
    for (let s = 0; s < 2; s++) {
      const b = this.side[s], h = s ? LH : RH, e = s ? LE : RE;
      _c.set(T[h], T[h + 1], T[h + 2]).multiplyScalar(arm); _d.copy(p[b.arm]).add(_c); if (most) { this.hold(_d, s, most, p[b.arm], arm); _c.subVectors(_d, p[b.arm]); }
      p[b.arm].addScaledVector(_c, 0.07); // the shoulder follows the hand a little
      this.limb(b.arm, b.fore, b.hand, _d, _c.set(T[e], T[e + 1], T[e + 2]), d.upper, d.fore, 1);
    }
    const R = this.side[0].hand, F = ix.fist;
    _d.set(T[RD], T[RD + 1], T[RD + 2]).normalize(); _c.set(T[RN], T[RN + 1], T[RN + 2]);
    if (_a.crossVectors(_d, _c).lengthSq() < 1e-3) _c.set(0.1, 0.2, 1);
    basis(q[R], _d, _c);
    p[F].copy(p[R]); _c.subVectors(p[this.side[0].fore], p[R]); // fist: x axis towards the forearm
    _z.crossVectors(_c, _d); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1);
    basis(q[F], _d, _c.copy(_z));
    const L = this.side[1]; q[L.hand].copy(q[L.fore]).multiply(turn(_q, -T[WTWI], 0, 0)).multiply(turn(_r, 0, 0, -T[WPIT]));
    this.joint(ix.fin1); q[ix.fin1].copy(q[L.hand]).multiply(turn(_q, 0, 0, -T[CURL] * 0.8));
    this.joint(ix.fin2); q[ix.fin2].copy(q[ix.fin1]).multiply(turn(_q, 0, 0, -T[CURL]));
  }
  head(T, target, dt) {
    const { p, q, ix } = this.rig, look = this.look;
    if (target && T[LOOKW] > 0) {
      _a.subVectors(target, p[ix.neck]).applyQuaternion(_q.copy(q[ix.chest]).conjugate());
      const yaw = clamp(Math.atan2(_a.x, -_a.z), -1.25, 1.25), pitch = clamp(Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), -0.7, 0.85);
      look.yaw = damp(look.yaw, yaw, 14, dt); look.pitch = damp(look.pitch, pitch, 14, dt);
    }
    turn(_r, T[HYAW], T[HPIT], T[HROL]);
    _q.copy(q[ix.chest]).multiply(turn(q[ix.head], look.yaw, -look.pitch, 0));
    q[ix.head].copy(_r).slerp(_q, T[LOOKW]); q[ix.neck].copy(q[ix.chest]).slerp(q[ix.head], 0.5);
    this.joint(ix.head);
  }
}

// ---------- hair and ribbons: damped springs on bone chains, simulated in world space ----------
class Springs {
  constructor(rig, chains, d) {
    this.rig = rig; this.d = d; this.fresh = true;
    this.chains = chains.map(c => {
      const ids = c.names.map(n => rig.ix[n]);
      return { ...c, ids, rest: ids.map((id, i) => (i + 1 < ids.length ? rig.bp[ids[i + 1]] : rig.tips[c.names[i]]).clone().sub(rig.bp[id])), x: ids.map(() => v3()), v: ids.map(() => v3()), was: v3() };
    });
  }
  update(world, dt) {
    const { rig } = this, { p, q, ix } = rig, rot = _r.setFromRotationMatrix(_m.extractRotation(world)), back = Springs.back.copy(rot).conjugate(), wide = 0.125 * this.d.k * this.d.bulk;
    const wind = Springs.wind, top = Springs.top.copy(p[ix.neck]).applyMatrix4(world), low = Springs.low.copy(p[ix.hips]).applyMatrix4(world);
    for (const c of this.chains) for (let i = 0; i < c.ids.length; i++) {
      const id = c.ids[i], a = rig.par[id], x = c.x[i], v = c.v[i], len = c.rest[i].length();
      p[id].copy(rig.lp[id]).applyQuaternion(q[a]).add(p[a]);
      const from = _a.copy(p[id]).applyMatrix4(world), goal = _b.copy(c.rest[i]).applyQuaternion(q[a]).applyQuaternion(rot).add(from);
      if (i === 0) { if (this.fresh || !(dt > 0)) wind.set(0, 0, 0); else wind.subVectors(from, c.was).multiplyScalar(0.8 / dt).clampLength(0, 6); c.was.copy(from); } // most of the air moves along with the head
      if (this.fresh) { x.copy(goal); v.set(0, 0, 0); }
      else if (dt > 0) {
        const old = _d.copy(x), k = c.stiff * c.stiff;
        v.addScaledVector(_c.subVectors(goal, x), k * dt); v.y -= c.gravity * dt; v.sub(wind).multiplyScalar(Math.exp(-c.drag * dt)).add(wind); x.addScaledVector(v, dt);
        // keep out of the back
        const t = clamp(_c.subVectors(x, low).dot(_y.subVectors(top, low)) / _y.lengthSq()); _c.copy(low).addScaledVector(_y, t); _x.subVectors(x, _c);
        const r = _x.length(); if (r < wide && r > 1e-4) x.addScaledVector(_x, (wide - r) / r);
        const far = _c.subVectors(x, goal).length() / (len * (i ? 0.6 : 0.9)); if (far > 1) x.copy(goal).addScaledVector(_c, 1 / far);
        x.sub(from).setLength(len).add(from); v.subVectors(x, old).divideScalar(dt).clampLength(0, 9);
      }
      _c.subVectors(x, from).applyQuaternion(back).normalize(); _d.copy(c.rest[i]).applyQuaternion(q[a]).normalize();
      q[id].setFromUnitVectors(_d, _c).multiply(q[a]);
    }
    this.fresh = false;
  }
}
Springs.back = new Quat(); Springs.top = v3(); Springs.low = v3(); Springs.wind = v3();

// ---------- animator ----------
const LOCO = 0, SWING = 1, DIVE = 2, RISE = 3, SERVING = 4, POSE = 5;
const ANGLES = [PYAW, CYAW, HYAW, FR + 3, FL + 3], VECTORS = [PX, RH, RD, RN, RE, LH, LE], put = (P, at, x, y, z) => { P[at] = x; P[at + 1] = y; P[at + 2] = z; }, frac = x => x - Math.floor(x);
const turnXZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v.x * c - v.z * s; v.z = v.x * s + v.z * c; v.x = x; return v; }; // heading +a

class Animator {
  constructor(rig, d, chains, root, body) {
    this.d = d; this.root = root; this.body = body; this.rig = rig; this.poser = new Poser(rig, d); this.poser.root = root; this.springs = new Springs(rig, chains, d);
    const mk = o => makePose(d, o);
    this.set = { ready: mk(READY), run: mk(RUN), serve: mk(SERVE), down: mk(DOWN), cutin: mk(CUTIN) };
    this.acts = { ...MENU[d.id] }; for (const k of Object.keys(REACT)) this.acts[k] = reaction(d.id, k);
    for (const k of Object.keys(this.acts)) this.set[k] = mk(this.acts[k]);
    this.T = new Float32Array(N); this.out = new Float32Array(N); this.off = new Float32Array(N); this.C = new Float32Array(N); this.K = new Float32Array(KT.length * ROW); this.S = new Float32Array(ROW);
    this.feet = [0, 1].map(() => ({ p: v3(), yaw: 0, pitch: 0, from: v3(), fromYaw: 0, fromPitch: 0, to: v3(), toYaw: 0, t: 1, dur: 1, lift: 0, down: true }));
    this.P = v3(); this.hc = v3(); this.rc = v3(); this.hips = v3(); this.ball = v3(); this.drift = v3(); this.diveAt = v3(); this.diveHit = v3(); this.aim = v3(); this.w = v3(); this.lastAt = v3(); this.tell = new Float32Array(1 + ROW); this.slid = v3(); this.hipW = v3(); this.racket = v3(); this.racketW = v3(); this.arc = [0, 0];
    this.time = 0; this.face = { eye: 'open', mouth: 'neutral' }; this.reset();
  }
  reset() {
    this.clip = -1; this.key = null; this.blend = this.span = 1; this.phase = 0; this.pyaw = 0; this.dip = this.dipV = 0; this.ax = this.az = 0; this.vx = this.vz = 0; this.held = this.turned = this.spun = this.cross = this.dives = 0; this.lastT = 9; this.lastSide = '';
    this.swingId = 0; this.stepped = 0; this.diveT = 0; this.wasDive = false; this.ballV = 0; this.hopT = 1; this.menu = null; this.fresh = true; this.drift.set(0, 0, 0); this.slid.set(0, 0, 0); this.away = 0; this.awayId = -1; this.wasSplit = false; this.trick = null; this.air = this.kick = this.acting = this.swivel = this.twist = this.winding = this.facing = 0; this.still = this.poser.seen = false; this.springs.fresh = true; this.gait = false; this.blinkAt = 1.5;
  }
  // Inertial blend: remember the jump between the shown pose and the new clip, then fade that jump out.
  begin(clip, key, span) {
    if (this.clip === clip && this.key === key) return;
    this.clip = clip; this.key = key; this.jump = !this.fresh; this.nextSpan = span;
  }
  settle(dt) {
    const { T, out, off } = this;
    const v = this.jump ? out : off; // offsets keep their direction in the world while the root turns
    for (let i = 0; i < VECTORS.length; i++) { const at = VECTORS[i]; turnXZ(_a.set(v[at], 0, v[at + 2]), -this.spun); v[at] = _a.x; v[at + 2] = _a.z; }
    v[PYAW] -= this.spun; this.spun = 0;
    if (this.jump) { for (let i = 0; i < N; i++) off[i] = out[i] - T[i]; for (let i = 0; i < ANGLES.length; i++) off[ANGLES[i]] = wrap(off[ANGLES[i]]); if (this.acting) for (let s = 0; s < 2; s++) { const at = s ? LH : RH; turnXZ(_a.set(off[at], 0, off[at + 2]), -T[PYAW] - off[PYAW] / 2); this.arc[s] = 0.9 * smooth(0.3, 1, Math.abs(_a.x)); } this.blend = 0; this.span = this.nextSpan; this.jump = false; }
    this.blend = Math.min(this.span, this.blend + dt);
    const x = this.blend / this.span, k = 1 - x * x * x * (10 - 15 * x + 6 * x * x);
    for (let i = 0; i < N; i++) out[i] = T[i] + off[i] * k;
    // a hand that changes sides on its way into a reaction or out of it goes round the front of the body, as in CROSS
    if (this.acting && x < 1 && this.clip !== SWING) for (let s = 0; s < 2; s++) if (this.arc[s]) { const at = s ? LH : RH; turnXZ(_a.set(0, 0, -this.arc[s] * Math.sin(Math.PI * x)), out[PYAW]); out[at] += _a.x; out[at + 2] += _a.z; }
  }

  // The hips never leave the feet faster than a person can throw them, whatever the clips ask for.
  steady(dt) {
    if (this.fresh) return;
    const { out } = this; _a.set(out[PX], 0, out[PZ]); turnXZ(_a, this.yaw); _a.sub(this.hipW).clampLength(0, HIP_SPEED * dt).add(this.hipW); turnXZ(_a, -this.yaw);
    out[PX] = _a.x; out[PZ] = _a.z;
  }

  // Between swings the racket never turns faster than a wrist can. Without this it flips over when a blend passes through its opposite direction.
  wrist(dt) {
    const { out, racket } = this, to = _a.set(out[RD], out[RD + 1], out[RD + 2]).normalize(), slow = this.acting && this.clip !== SWING && this.clip !== DIVE, most = (slow ? 8 : 25) * dt; if (slow) turnXZ(racket.copy(this.racketW), -this.yaw);      // into a reaction and out of it the arm is not in a hurry
    if ((this.clip === LOCO || slow) && !this.fresh && racket.angleTo(to) > most) {
      _b.crossVectors(racket, to); if (_b.lengthSq() < 1e-4) _b.set(1, 0, 0);
      to.copy(racket).applyAxisAngle(_b.normalize(), most); put(out, RD, to.x, to.y, to.z);
    }
  }

  // ---------- menus ----------
  pose(name, dt) {
    if (!this.menu) { this.reset(); this.menu = ''; this.poseTime = 0; }
    const spec = name === 'cutin' ? CUTIN : MENU[this.d.id][name];
    if (this.menu !== name) { this.menu = name; this.poseTime = 0; }
    this.time += dt; this.poseTime += dt;
    this.begin(POSE, name, 0.4);
    this.posed(name, spec, this.poseTime); this.settle(dt); this.fresh = false;
    this.body.scale.set(1, 1, 1);
    this.finish(dt, null);
  }
  posed(name, spec, t) {
    const { T, d } = this; T.set(this.set[name]);
    breathe(T, this.time, name === 'lose' ? 2 : 1);
    let up = 0; if (this.still) { this.face.eye = spec.face[0]; this.face.mouth = spec.face[1]; return 0; }
    if (spec.beat) { const b = Math.abs(osc(t, spec.beat / 2)); T[PY] -= 0.022 * d.k * (1 - b); T[PROL] += osc(t, spec.beat / 2) * 0.05; T[CROL] -= osc(t, spec.beat / 2) * 0.06; }
    if (spec.jump) up = hop(t, 1.35) * spec.jump * d.k;
    if (spec.wave) { T[LH] += osc(t, 1.6) * 0.09; T[WPIT] += osc(t, 1.6, 0.1) * 0.4; }
    if (spec.pump) { T[LH + 1] += osc(t, 2.7) * 0.12 * spec.pump; T[LH + 2] += osc(t, 2.7, 0.2) * 0.08 * spec.pump; }
    if (spec.squeeze) { const s = osc(t, 0.8) * 0.05 * spec.squeeze; T[RH] -= s; T[LH] += s; T[RH + 1] += s; T[LH + 1] += s; }
    if (spec.spin) { const a = t * 5 * spec.spin; T[RN] = Math.cos(a); T[RN + 2] = Math.sin(a); }
    if (up) { T[PY] += up; T[FR + 1] += up; T[FL + 1] += up * (1 + (spec.tuck || 0)); T[FR + 4] -= up * 3; T[FL + 4] -= up * 4; T[FL + 2] += up * (spec.tuck || 0) * 2; }
    this.face.eye = spec.face[0]; this.face.mouth = name === 'cutin' ? CUTIN_MOUTH[d.id] || 'shout' : spec.face[1];
    return up;
  }

  // ---------- match ----------
  update(dt, pl, ball) {
    const { root, T, out, d, feet } = this;
    if (this.menu !== null || Math.hypot(pl.x - root.position.x, pl.z - root.position.z) > 1.2) this.reset();
    this.time += dt; this.air = this.kick = 0; this.shows = pl.tell || 0;
    const sw = this.swingOf(pl, dt);
    if (this.fresh) this.yaw = pl.face;
    this.spun = wrap(pl.face - this.yaw) * (1 - Math.exp(-16 * dt)); this.yaw += this.spun;
    if (sw && sw.t > 0.02 && !this.fresh) { this.slid.x += pl.x - root.position.x; this.slid.z += pl.z - root.position.z;      // after contact the pose travels with the body, and in the splits so do the feet
      if (this.wasSplit && this.clip === SWING) for (const f of feet) for (const v of [f.p, f.from, f.to]) { v.x += pl.x - root.position.x; v.z += pl.z - root.position.z; }
    } else this.slid.set(0, 0, 0);
    root.position.set(pl.x, 0, pl.z); root.rotation.set(0, -this.yaw, 0);
    if (dt > 0) { const k = 1 - Math.exp(-12 * dt); this.ax += ((pl.vx - this.vx) / dt - this.ax) * k; this.az += ((pl.vz - this.vz) / dt - this.az) * k; this.vx = pl.vx; this.vz = pl.vz; }
    this.speed = Math.hypot(pl.vx, pl.vz);
    if (this.fresh) for (let s = 0; s < 2; s++) { this.home(feet[s], s); feet[s].p.copy(feet[s].to); feet[s].yaw = feet[s].toYaw; feet[s].t = 1; feet[s].down = true; }

    const st = pl.state, act = this.acts[pl.react] ? pl.react : '';      // act: a reaction between points, else a finished point is won or lost
    this.loco(dt);
    const over = st === 'win' || st === 'lose' || !!act; this.acting = over ? 0.45 : Math.max(0, this.acting - dt); this.still = this.calm && !!act;      // acting: hands, feet and racket have a top speed
    const down = this.wasDive && this.clip === DIVE;
    if (st === 'splits') this.wasSplit = true; else if (this.clip === LOCO || (sw && sw.t < -0.1)) this.wasSplit = false;      // a swing held for a late swipe stays down
    // the point is over: finish the swing, land the dive and stop running before the reaction starts
    if (over && this.speed < (act ? 1.2 : 0.3) && (this.clip === POSE || (down ? this.diveT > 0.4 || (act && this.diveT < -0.15) : !(sw && sw.t > 0)))) this.begin(POSE, act || st, this.wasDive && this.diveT > 0 ? 0.8 : act ? 0.32 : 0.38);      // a dive that a call stops before the take-off is left out
    else if (st === 'dive' || (down && this.diveT < 0.4 && st !== 'recover')) this.begin(DIVE, down && sw && sw.t < this.diveT - 0.12 ? ++this.dives : this.dives, sw && sw.t < -0.12 ? 0.17 : 0.34); // a late dive starts from standing
    else if ((this.wasDive || this.wasSplit) && (st === 'recover' || (over && this.wasDive))) this.begin(RISE, 0, 0.45);
    else if (sw && sw.t > -0.62 && !(this.wasDive && sw.t > 0)) this.begin(SWING, this.wasSplit ? -this.swingId : this.swingId, this.cross ? this.crossing : clamp(act ? 1 : -sw.t * 0.55, 0.1, 0.26));
    else if (st === 'serve') this.begin(SERVING, 0, 0.3);
    else this.begin(LOCO, 0, this.wasDive || this.wasSplit || (this.acting && this.clip === POSE && this.blend < this.span) ? 0.5 : 0.3);      // the last: still getting up when the reaction ends
    if (this.clip === DIVE) { if (!this.wasDive) { this.wasDive = true; this.aimed = !!sw; this.diveT = sw && sw.t < 0 ? sw.t : 0; } } else if (this.clip !== RISE && !(sw && sw.t > 0)) this.wasDive = false;

    this.world(this.ball.copy(ball)); // ball in root space for the head
    let near = 0;                      // 1 while the pose must stay exactly on the contact
    if (this.clip === SWING) near = this.swing(sw, dt);
    else if (this.clip === DIVE) near = this.dive(sw, dt);
    else {
      this.drift.multiplyScalar(Math.exp(-4.5 * dt));
      if (this.clip === POSE) this.match(act || st, dt); else {
        if (this.clip === RISE) this.mix(this.set.down, 1, 0, FR);
        if (this.clip === SERVING) this.serving(ball);
        this.w.copy(this.drift); turnXZ(this.w, -this.yaw); T[PX] += this.w.x; T[PZ] += this.w.z;
        this.walk(dt);
      }
    }
    this.spring(dt, ball, near);
    if (this.jump && this.twist) this.spin(out, -this.twist);
    this.settle(dt); this.wind(dt); this.steady(dt); this.wrist(dt);
    if (this.cross && sw && this.clip === SWING) {   // the racket passes in front of the body and is only then held to the ball
      const u = 1 - this.cross / this.crossing; near *= Math.max(smooth(0.4, 1, u), smooth(-0.045, -0.005, sw.t));
      this.w.set(0, 0, -0.8 * Math.sin(Math.PI * u)); turnXZ(this.w, out[PYAW]); out[RH] += this.w.x; out[RH + 2] += this.w.z;
    }
    if (over && this.blend < this.span) near = 0;      // a swing at the air as the rally ends: there is no ball to hold the racket to
    if (near && !this.miss) this.pin(near, sw ? sw.t : 9, dt);
    turnXZ(this.hipW.set(out[PX], 0, out[PZ]), this.yaw); this.racket.set(out[RD], out[RD + 1], out[RD + 2]).normalize(); turnXZ(this.racketW.copy(this.racket), this.yaw);
    this.plantFeet(out);
    this.mood(st, sw);
    this.fresh = false;
    this.finish(dt, this.ball);
  }
  // Ignores a swing the sim has left hanging. A new id starts a new blend: new swing, other side, clock moved, or contact moved.
  swingOf(pl, dt) {
    const sw = pl.swing, at = this.lastAt;
    if (!sw) { this.lastT = 9; this.held = this.cross = 0; this.trick = null; return null; }
    if (this.clip === SWING && this.lastT < 0 && sw.t < 0 && sw.side !== this.lastSide) this.cross = this.crossing = clamp(-sw.t * 0.95, ...CROSS);      // changing hands in mid swing
    else this.cross = Math.max(0, this.cross - dt);
    if (sw.t < this.lastT - 0.12 || sw.side !== this.lastSide) this.lastT = 9;
    if (this.lastT === 9 || sw.t - this.lastT > dt * 2.5 + 0.001 || (sw.x - at.x) ** 2 + (sw.y - at.y) ** 2 + (sw.z - at.z) ** 2 > 0.12) { this.lastSide = sw.side; this.swingId++; this.stepped = 0; this.held = 0; this.trick = (sw.t < -0.2 || this.trick) && TRICK[sw.trick] || null; }      // a trick that has begun is kept when the swing is let go
    at.set(sw.x, sw.y, sw.z);
    this.miss = Math.hypot(sw.x - pl.x, sw.z - pl.z) > 3.3; // nobody reaches that
    if (this.lastT === 9) { this.aim.copy(sw); this.reach = sw.reach; } // the sim may correct the contact on the hit frame: the arm follows at once, the body eases
    const k = this.miss && sw.t > -0.12 ? 0 : 1 - Math.exp(-14 * dt); this.aim.lerp(_a.copy(sw), k); this.reach += (sw.reach - this.reach) * k;
    this.held = sw.t === this.lastT ? this.held + dt : 0; this.lastT = sw.t;
    return this.held > 1 ? null : sw;
  }
  world(v) { v.x -= this.root.position.x; v.z -= this.root.position.z; return turnXZ(v, -this.yaw); }
  mix(from, w, a = 0, b = N) { const { T } = this; for (let i = a; i < b; i++) T[i] += (from[i] - T[i]) * w; }

  // Running and waiting: upper body, lean and hip turn
  loco(dt) {
    const { T, set, d } = this, run = smooth(0.4, 2.6, this.speed), v = this.w.set(this.vx, 0, this.vz); turnXZ(v, -this.yaw);
    T.set(set.ready); this.mix(set.run, run);
    const a = Math.atan2(v.x, -v.z), back = Math.abs(a) > 1.95, want = run * smooth(1.6, 3.2, this.speed) * (back ? wrap(a - Math.PI) * 0.6 : clamp(a, -1.35, 1.35) * 0.85);
    this.pyaw = damp(this.pyaw, want, 12, dt); T[PYAW] = this.pyaw; T[CYAW] = -this.pyaw * 0.62;
    const swing = Math.cos((this.phase + 0.02) * TAU) * run, mid = this.beta || 0.5;
    T[PY] += -0.034 * d.k * run * Math.cos(2 * TAU * (this.phase - mid / 2)) - 0.02 * run;
    T[PYAW] -= swing * 0.16; T[CYAW] += swing * 0.42; T[RH + 2] += swing * 0.34; T[LH + 2] -= swing * 0.52; T[LH + 1] += Math.abs(swing) * 0.1; T[RH + 1] += Math.abs(swing) * 0.05;
    // lean into speed and acceleration
    const acc = _a.set(this.ax, 0, this.az); turnXZ(acc, -this.yaw); const lx = clamp(v.x * 0.03 + acc.x * 0.011, -0.42, 0.42), lz = clamp(-v.z * 0.03 - acc.z * 0.011, -0.36, 0.42), c = Math.cos(T[PYAW]), s = Math.sin(T[PYAW]);
    T[PPIT] += lz * c + lx * s; T[PROL] += lx * c - lz * s;
    const wait = 1 - run; T[PY] += wait * 0.014 * Math.abs(osc(this.time, 1.15)); T[RH + 1] += wait * osc(this.time, 2.3) * 0.012; T[LH + 1] += wait * osc(this.time, 2.3, 0.1) * 0.014; T[PROL] += wait * osc(this.time, 1.15) * 0.022;
  }
  serving(ball) {
    const { T, poser, rig } = this; T.set(this.set.serve);
    // the free hand carries the ball
    poser.torso(T); const S = rig.p[poser.side[1].arm]; _a.copy(this.ball).sub(S); _a.y -= 0.05;
    if (_a.length() < poser.arm * 1.15) { _a.multiplyScalar(1 / poser.arm).clampLength(0, 0.96); T[LH] = _a.x; T[LH + 1] = _a.y; T[LH + 2] = _a.z; }
  }
  // What moves in a reaction, and which way the body turns
  react(spec, t) {
    const { T, poser, rig, d } = this, a = this.calm ? 0 : spec.much, s = t * spec.quick, once = Math.sin(Math.PI * clamp(s / 0.7));
    if (spec.nod) T[HPIT] += spec.nod * (a ? Math.max(0, osc(s, 1.9, -0.25)) * Math.min(1, a + 0.3) : 0.5);
    if (spec.tap) { const u = 0.5 - 0.5 * osc(s, 3.4); T[LH + 2] -= 0.02; T[LH] -= 0.16 * u * a; T[LH + 1] -= 0.05 * u * a; }
    if (spec.rub) { T[LH + 2] += osc(s, 1.6) * 0.07 * a; T[HROL] += osc(s, 1.6) * 0.05 * a; }
    if (spec.shrug) { const u = once * 0.16 * spec.shrug * a; T[RH + 1] += u; T[LH + 1] += u; T[PY] += u * 0.06; }
    if (spec.twirl) { const u = Math.sin(s * 5) * 0.45 * a, x = T[RN], z = T[RN + 2]; T[RN] = x * Math.cos(u) - z * Math.sin(u); T[RN + 2] = x * Math.sin(u) + z * Math.cos(u); }
    if (spec.pant) { const u = osc(s, 1.5) * a; T[CPIT] += u * 0.05; T[PY] += u * 0.008; T[HPIT] -= u * 0.06; }
    if (spec.knees) { // each hand on its own knee, whatever the build
      poser.torso(T); poser.legs(T);
      for (let i = 0; i < 2; i++) { const b = poser.side[i], h = i ? LH : RH; if (i && spec.knees > 1) continue; _a.copy(rig.p[b.shin]).sub(rig.p[b.arm]); _a.x += (i ? -1 : 1) * 0.02; _a.y += 0.05 * d.k; _a.z -= 0.05 * d.k; _a.multiplyScalar(1 / poser.arm).clampLength(0, 0.985); T[h] = _a.x; T[h + 1] = _a.y; T[h + 2] = _a.z; }
    }
  }
  // A turn of the whole body on the spot is kept apart from the blend of two poses, or arms would cross the body half way. twist = how far it is turned now, seen from the root
  spin(P, a) { for (let i = 0; i < VECTORS.length; i++) { const at = VECTORS[i]; turnXZ(_a.set(P[at], 0, P[at + 2]), a); P[at] = _a.x; P[at + 2] = _a.z; } P[PYAW] += a; P[HYAW] += a; }
  wind(dt) {
    const to = this.clip === POSE ? this.swivel : 0; if (!to && !this.twist) { this.winding = 0; return; }
    if (this.winding !== (to || -1)) { this.winding = to || -1; this.windT = 0; this.windFrom = this.twist; this.windBy = 0; }
    this.windT += dt;
    if (to) { this.windBy += wrap(wrap(to - this.yaw) - this.windFrom - this.windBy); this.twist = this.windFrom + this.windBy * smooth(0, Math.max(0.34, this.span * 0.9), this.windT); }
    else { // Out of it the body turns the shorter way to where the player goes, so it waits for the first steps. By way of the front wall it became a full turn on the spot
      const go = this.speed > 1.5, by = wrap((go ? Math.atan2(this.vx, -this.vz) * 0.85 : this.yaw) - this.facing);      // 1.5 and 0.85: how a runner turns in sim.js
      if (go || this.windT > 0.2) this.facing += clamp(by * (1 - Math.exp(-14 * dt)), -8 * dt, 8 * dt);
      this.twist = wrap(this.facing - this.yaw); if (Math.abs(this.twist) < 0.02 && Math.abs(by) < 0.02) this.twist = 0;
    }
    this.facing = this.yaw + this.twist;
    if (this.twist) this.spin(this.out, this.twist);
  }
  match(st, dt) { // win, lose and the reactions, with the feet in root space
    const spec = this.acts[st], first = this.jump; if (first) { this.poseTime = 0; this.gait = false; const { x } = this.root.position, wide = x > 1.5 && spec.wide; this.swivel = (wide || Math.min(spec.swivel || 0, x < -1.9 ? 115 : 180)) * RAD * (wide || Math.abs(x) > 1.9 ? -Math.sign(x) : Math.sign(wrap(this.yaw + this.out[PYAW] + this.twist)) || 1); }      // to the side they already face, but never to a wall close by, nor with the racket arm out into it
    this.poseTime += dt;
    this.posed(st, spec, this.poseTime); if (REACT[st]) this.react(spec, this.poseTime);
    const head = this.swivel ? this.yaw + wrap(this.swivel - this.yaw) * 0.92 : this.yaw;
    for (let s = 0; s < 2; s++) { // step into the pose, then follow it
      const f = this.feet[s], at = s ? FL : FR, { T } = this;
      turnXZ(f.to.set(T[at], 0, T[at + 2]), head).add(this.root.position); f.toYaw = T[at + 3] + head;
      if (first) this.step(s, 0.2 + s * 0.12, 0.07);
      if (f.t < 1) this.glide(f, dt); else { f.p.copy(f.to); f.p.y = T[at + 1]; f.yaw = f.toYaw; f.pitch = damp(f.pitch, T[at + 4], 18, dt); f.down = f.p.y < 0.02; }
    }
  }
  // Vertical spring for landings, and the split step when the other player strikes
  spring(dt, ball, near) {
    const { T, d } = this;
    this.dipV += (-this.dip * 420 - this.dipV * 22) * Math.min(dt, 0.033); this.dip += this.dipV * dt;
    if (this.ballV > -1 && ball.vz < -4 && this.clip === LOCO && this.speed < 2) { this.hopT = 0; for (let s = 0; s < 2; s++) this.step(s, 0.2, 0.075, 0.27); }
    this.ballV = ball.vz ?? 0;
    if (this.hopT < 1) { this.hopT += dt / 0.2; T[PY] += 0.07 * d.k * Math.sin(Math.min(1, this.hopT) * Math.PI); if (this.hopT >= 1) this.dipV = -1.1; }
    T[PY] += this.dip * (1 - near);
    const s = clamp(this.dip * 0.9, -0.07, 0.05) * (1 - near); this.body.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
  }

  // ---------- feet, kept in world space so a planted foot never slides ----------
  home(f, s, wide = 0.205) { // resting place of a foot
    const x = s ? -1 : 1, a = this.yaw + (this.fresh ? 0 : this.pyaw); this.w.set(x * wide * this.d.k, 0, x * 0.04); turnXZ(this.w, a);
    f.to.copy(this.root.position).add(this.w).add(this.drift); f.to.y = 0; f.toYaw = a + x * 0.35; this.keepIn(f.to);
  }
  keepIn(v) { if (Math.abs(this.root.position.x) < COURT.HW) { v.x = clamp(v.x, -COURT.HW + 0.14, COURT.HW - 0.14); if (this.root.position.z > 0.3) v.z = clamp(v.z, 0.18, COURT.L - 0.14); } } // shoes stay off the glass
  step(s, dur, lift, wide) { const f = this.feet[s]; if (wide) this.home(f, s, wide); f.from.copy(f.p); f.fromYaw = f.yaw; f.fromPitch = f.pitch; f.t = 0; f.dur = dur; f.lift = lift; f.down = false; }
  glide(f, dt) { // advance a timed step
    f.t = Math.min(1, f.t + dt / f.dur); const e = f.t * f.t * (3 - 2 * f.t), air = Math.sin(f.t * Math.PI);
    f.p.lerpVectors(f.from, f.to, e); f.p.y = lerp(f.from.y, 0, e) + f.lift * air; f.yaw = f.fromYaw + wrap(f.toYaw - f.fromYaw) * e; f.pitch = f.fromPitch * (1 - e) - 0.7 * air * (1 - f.t) + 0.3 * air * f.t;
    if (f.t === 1) { f.down = true; f.p.y = 0; f.pitch = 0; }
  }
  walk(dt) {
    const { feet, speed, d } = this;
    if (speed > 0.6 && this.hopT >= 1 && this.clip === LOCO || (this.clip === SWING && speed > 0.6)) {
      const rate = 2.7 + 0.42 * speed, cycle = 2 / rate, beta = this.beta = lerp(0.6, 0.36, smooth(1, 5, speed)), run = smooth(0.8, 4.5, speed);
      if (!this.gait) { this.gait = true; const v = this.w.set(this.vx, 0, this.vz); turnXZ(v, -this.yaw); this.phase = (v.x > 0 ? beta : beta + 0.5) % 1; } // the leading foot goes first
      this.phase = frac(this.phase + dt / cycle);
      const head = this.yaw + this.pyaw, vx = this.vx, vz = this.vz, along = Math.abs((vx * Math.sin(head) - vz * Math.cos(head)) / speed);
      for (let s = 0; s < 2; s++) {
        const f = feet[s], x = s ? -1 : 1, ph = frac(this.phase + s * 0.5);
        if (ph < beta) { if (!f.down) { f.down = true; f.p.y = 0; f.t = 1; } f.pitch = damp(f.pitch, -0.95 * run * smooth(0.45, 1, ph / beta), 30, dt); continue; }
        if (f.down || f.t < 1) { f.down = false; f.t = 1; f.from.copy(f.p); f.fromYaw = f.yaw; f.fromPitch = f.pitch; }
        const u = (ph - beta) / (1 - beta), left = (1 - u) * (1 - beta) * cycle + beta * cycle * 0.5, e = u * u * (3 - 2 * u), wide = x * lerp(0.2, 0.085, along) * d.k;
        f.to.set(this.root.position.x + vx * left + Math.cos(head) * wide, 0, this.root.position.z + vz * left + Math.sin(head) * wide).add(this.drift); this.keepIn(f.to);
        _c.copy(f.p); f.p.lerpVectors(f.from, f.to, e); _c.lerp(f.p, Math.min(1, 16 * dt / Math.max(1e-6, _c.distanceTo(f.p)))); f.p.copy(_c); // a foot in the air moves at most 16 m/s
        f.p.y = f.from.y * (1 - e) + (0.05 + 0.27 * run) * d.k * Math.sin(Math.PI * u ** 0.85);
        f.yaw = f.fromYaw + wrap(head + x * 0.1 - f.fromYaw) * e; f.pitch = u < 0.45 ? lerp(f.fromPitch, -1.15 * run - 0.2, smooth(0, 0.45, u)) : lerp(-1.15 * run - 0.2, 0.32 * run, smooth(0.45, 0.95, u));
      }
      return;
    }
    this.gait = false;
    for (let s = 0; s < 2; s++) {
      const f = feet[s], other = feet[1 - s];
      if (this.hopT >= 1 || f.t >= 1) { _c.copy(f.to); this.home(f, s, this.hopT < 1 ? 0.27 : 0.205); if (f.t < 1 && _c.distanceTo(f.to) > 0.15) this.step(s, 0.16, 0.02); } // a dropped swing: a new step from where the foot is now
      if (!f.down && f.t >= 1) this.step(s, 0.16, 0.02);
      if (f.t < 1) this.glide(f, dt);
      else if (other.t >= 1 && (f.p.distanceTo(f.to) > 0.13 || Math.abs(wrap(f.toYaw - f.yaw)) > 0.55)) this.step(s, 0.16, 0.05);
      else f.pitch = damp(f.pitch, 0, 14, dt);
    }
  }
  plantFeet(out) { // world feet into the pose
    for (let s = 0; s < 2; s++) { const f = this.feet[s], at = s ? FL : FR; this.world(this.w.copy(f.p)); out[at] = this.w.x; out[at + 1] = this.w.y; out[at + 2] = this.w.z; out[at + 3] = f.yaw - this.yaw; out[at + 4] = f.pitch; out[at + 1] += this.air; if (s && this.kick) { out[at + 1] += this.kick; out[at + 2] += this.kick * 0.7; out[at + 4] -= this.kick * 4.5; } }
  }

  // ---------- swing ----------
  // Fills this.hc (hand) and this.rc (racket direction) so that hand + racket ends on the contact point P, given the shoulder.
  reachFor(P, S, reach, over, side) {
    const { arm } = this.poser, u = _a.subVectors(P, S), D = clamp(u.length(), 0.12, arm * 0.993 + RL); u.normalize();
    const a = clamp(Math.max(arm * lerp(0.86, 0.985, reach), D - RL + 0.002, RL - D + 0.002), 0.05, Math.min(arm * 0.995, D + RL - 0.002));
    const cos = clamp((a * a + D * D - RL * RL) / (2 * a * D), -1, 1), sin = Math.sqrt(1 - cos * cos);
    // the wrist drops below the line for normal balls and trails behind it overhead
    const b = _b.set(side * 0.25 * over, -(1 - over), 0.8 * over + 0.12); b.addScaledVector(u, -b.dot(u)).normalize();
    this.hc.copy(S).addScaledVector(u, a * cos).addScaledVector(b, a * sin);
    this.rc.subVectors(P, this.hc).normalize();
  }
  // Racket head centre of pose P for shoulder S
  racketHead(P, S, v) { const { arm } = this.poser; return v.set(P[RD], P[RD + 1], P[RD + 2]).setLength(RL / arm).add(_x.set(P[RH], P[RH + 1], P[RH + 2])).multiplyScalar(arm).add(S); }
  // A blend that is still running would pull the racket off the ball, so move the hand by what is missing.
  pin(w, t, dt) {
    const { T, out, poser, rig } = this, { arm } = poser, S = rig.p[poser.side[0].arm];
    poser.torso(T); this.racketHead(T, S, _a); poser.torso(out); this.racketHead(out, S, _b);
    _c.set(out[RH], out[RH + 1], out[RH + 2]).addScaledVector(_b.subVectors(_a, _b), w / arm).clampLength(0.1, 0.995);
    _b.copy(_a).sub(S).addScaledVector(_c, -arm).normalize();
    out[RH] = _c.x; out[RH + 1] = _c.y; out[RH + 2] = _c.z; out[RD] = lerp(out[RD], _b.x, w); out[RD + 1] = lerp(out[RD + 1], _b.y, w); out[RD + 2] = lerp(out[RD + 2], _b.z, w);
    if (t < -0.02 || t > 0.1) return;
    _a.sub(this.racketHead(out, S, _b)).multiplyScalar(w).clampLength(0, Math.min(0.35, 0.5 * HIP_SPEED * dt)); out[PX] += _a.x; out[PY] += _a.y; out[PZ] += _a.z; // out of reach: the body gives the rest
  }
  // Move the upper body by w from the run towards the swing. The turn keeps its direction, even when the body comes round from facing away.
  lead(w) {
    const { T, C } = this; let turn = wrap(C[PYAW] - T[PYAW]);
    if (!this.jump && Math.abs(turn - this.turned) > Math.PI) turn += TAU * Math.sign(this.turned);
    this.turned = turn; T[PYAW] += turn * w;
    for (let i = PPIT; i <= CROL; i++) T[i] += (C[i] - T[i]) * w;
  }
  // Extra lean of the hips towards heading `to`, on top of the sampled body row
  bodyRow(T, r, at, rel, to, lunge, lean, side) {
    T[PYAW] = r[at] * RAD + rel; T[PYAW] += wrap(to - side * 0.3 - T[PYAW]) * 0.6 * lunge; T[CYAW] = r[at + 1] * RAD * (1 - 0.35 * lunge); T[CPIT] = r[at + 2] * RAD; T[CROL] = r[at + 3] * RAD;
    const a = to - T[PYAW]; T[PPIT] = 0.1 + lean * Math.cos(a); T[PROL] = lean * Math.sin(a);
  }
  swing(sw, dt) {
    const { T, C, K, S, P, d, poser, rig, trick } = this, t = sw.t, side = sw.side === 'fore' ? 1 : -1, base = trick ? trick.rows : TRACK[sw.side], { arm } = poser, R = arm + RL;
    const { aim, slid } = this, wx = aim.x + slid.x - this.root.position.x, wz = aim.z + slid.z - this.root.position.z, dist = Math.hypot(wx, wz), head = Math.atan2(wx, -wz);
    this.world(P.copy(aim).add(slid));
    const punch = trick || !sw.air ? 0 : 0.9, split = this.wasSplit ? 1 : 0, over = trick ? 0 : Math.max(smooth(d.sh + 0.08, d.sh + 0.4, P.y), sw.kind === 'smash' ? 0.8 : 0), lunge = trick ? 0 : smooth(0.08, 0.5, this.reach) * (1 - over * 0.6), low = smooth(0.85, 0.2, P.y) * (1 - over);
    // hitting frame: straight at the front wall, turned part of the way when the ball is well ahead or behind
    const psi = trick ? 0 : clamp(wrap(head - side * 1.13), -0.9, 0.9) * 0.8 * smooth(0.25, 0.6, dist) * smooth(-0.32, -0.1, t), rel = wrap(psi - this.yaw), to = trick ? rel : wrap(head - this.yaw), lx = Math.sin(to), lz = -Math.cos(to);
    for (let i = 0; i < KT.length; i++) for (let j = 0; j < ROW; j++) K[i * ROW + j] = lerp(punch ? lerp(base[i][j], PUNCH[sw.side][i][j], punch) : base[i][j], TRACK.over[i][j], punch && side < 0 && i < CONTACT ? smooth(0.7, 1, over) : over);
    const short = sw.kind === 'drop' || (sw.kind === 'volley' && sw.deep === false), soft = trick ? 0 : (short || sw.kind === 'lob' ? 1 : 0) * (1 - over), plain = trick ? 0 : (1 - over) * (1 - 0.75 * lunge) * (1 - 0.85 * punch);
    if (soft) { const a = SOFT[sw.side], b = (sw.kind === 'lob' ? LIFT : STOP)[sw.side]; for (let j = 0; j < 6; j++) { K[ROW + 4 + j] = lerp(K[ROW + 4 + j], a[j], 0.7 * soft * (1 - punch)); K[5 * ROW + 4 + j] = lerp(K[5 * ROW + 4 + j], b[j], soft); K[6 * ROW + 4 + j] = lerp(K[6 * ROW + 4 + j], b[j], 0.5 * soft); } }
    const { tell } = this, show = TELL[short ? 'drop' : sw.kind === 'boast' ? 'boast' : 'drive'], goal = show[sw.side], hint = this.shows * plain, quick = this.away === undefined || this.awayId !== this.swingId && t < -0.4 ? 1 : 1 - Math.exp(-13 * dt);
    tell[ROW] += (show.sink - tell[ROW]) * quick; for (let j = 0; j < ROW; j++) { tell[j] += (goal[j] - tell[j]) * quick; if (hint) { K[j] = lerp(K[j], tell[j], 0.6 * hint); K[ROW + j] = lerp(K[ROW + j], tell[j], hint); K[2 * ROW + j] = lerp(K[2 * ROW + j], tell[j], 0.15 * hint); } }
    const fin = FINISH[d.id], fine = sw.fine ?? 0.8, end = fin[sw.side], ew = plain * (1 - soft) * lerp(0.35, 1, fine);   // the better the timing, the more of it you see
    if (ew) for (let j = 0; j < ROW; j++) { const v = end[(j + 9) % ROW]; K[5 * ROW + j] = lerp(K[5 * ROW + j], v, ew); K[6 * ROW + j] = lerp(K[6 * ROW + j], v, 0.8 * ew); }
    for (let i = 0; i < KT.length; i++) for (let j = 4; j < ROW; j += 3) { const v = this.w.set(K[i * ROW + j], 0, K[i * ROW + j + 2]); turnXZ(v, rel); K[i * ROW + j] = v.x; K[i * ROW + j + 2] = v.z; }
    for (let i = 2; i < 6; i++) { const at = i * ROW + 10, w = 0.85 * lunge; K[at] = lerp(K[at], -lx * 0.8, w); K[at + 1] = lerp(K[at + 1], 0.22, w); K[at + 2] = lerp(K[at + 2], -lz * 0.8, w); } // free arm thrown back as a counterweight

    // where the hips have to be at contact
    const lean = trick ? trick.lean : (0.06 + 0.4 * lunge + 0.34 * low - 0.06 * over) * (1 - 0.35 * split), reach = Math.max(this.reach, lunge);
    this.bodyRow(C, K, CONTACT * ROW, rel, to, lunge, lean, side); C[PX] = C[PZ] = 0; C[PY] = d.stand; poser.torso(C);
    const sh = rig.p[poser.side[0].arm], drop = clamp((sh.y - P.y - 0.62 * R) * 0.95, lerp(0.09, 0.3, lunge) * d.k, d.stand * 0.52), raise = Math.max(0, P.y - sh.y - 0.9 * R);
    const hips = this.hips.set(0, Math.max(d.stand * 0.42, d.stand - drop * (1 - over * 0.8)) + raise, 0), sy = sh.y + hips.y - d.stand, Dw = R * lerp(0.87, 0.965, reach), want = Math.sqrt(Math.max(0.04, Dw * Dw - (P.y - sy) ** 2));
    // A ball close to the shoulder has no clear direction: lean towards the racket side, and turn that lean only gradually.
    const hx = P.x - sh.x, hz = P.z - sh.z, len = Math.hypot(hx, hz), near = 0.4 * smooth(0.45, 0.1, len), out = side * 1.13 - this.yaw;
    const aimed = Math.atan2(hx + Math.sin(out) * near, -(hz - Math.cos(out) * near)) + this.yaw;
    if (this.awayId !== this.swingId) { this.awayId = this.swingId; this.away = aimed; } else this.away += clamp(wrap(aimed - this.away), -TURN * dt, TURN * dt);
    const move = clamp(len - want, -0.55, 1.9), dir = this.away - this.yaw; hips.x = Math.sin(dir) * move; hips.z = -Math.cos(dir) * move;
    if (split) hips.y = Math.max(SPLITS * d.k, P.y - sh.y + d.stand - 0.7 * R);      // a high ball lifts them out of it
    if (trick) { this.w.set(trick.at[0], 0, trick.at[1]); turnXZ(this.w, rel); hips.set(P.x - this.w.x, trick.hips * d.stand, P.z - this.w.z).setY(0).clampLength(0, 1.1).setY(trick.hips * d.stand); }
    this.world(P.copy(sw).add(slid)); _d.set(sh.x + hips.x, sh.y + hips.y - d.stand, sh.z + hips.z);
    if (trick) { this.rc.set(...trick.to).normalize(); turnXZ(this.rc, rel); this.hc.copy(P).addScaledVector(this.rc, -RL); _c.subVectors(this.hc, _d); const far = _c.length() - arm * 0.99; if (far > 0) { _c.setLength(far); hips.add(_c); _d.add(_c); } }      // the body gives what the arm lacks
    else this.reachFor(P, split ? _d.setY(sh.y + hips.y - d.stand) : _d.setY(sy), reach, over, side);
    const row = CONTACT * ROW + 4; K[row] = (this.hc.x - _d.x) / arm; K[row + 1] = (this.hc.y - _d.y) / arm; K[row + 2] = (this.hc.z - _d.z) / arm; K[row + 3] = this.rc.x; K[row + 4] = this.rc.y; K[row + 5] = this.rc.z;

    this.sample(t);
    // the upper body takes over from the run during the take-back
    const wb = Math.max(hint * smooth(-0.62, -0.42, t) * 0.85, smooth(-0.5, -0.2, t) * 0.75 + 0.25 * smooth(-0.2, -0.06, t)), lw = smooth(-0.32, -0.05, t) * (1 - 0.6 * smooth(0.14, 0.45, t));
    this.bodyRow(C, S, 0, rel, to, lunge * lw, lean * lw, side);
    this.lead(wb);
    const ws = smooth(-0.34, -0.03, t) * (1 - 0.8 * (1 - split) * smooth(0.16, 0.45, t)), wy = split ? smooth(-0.26, -0.01, t) : raise > 0 ? smooth(-0.22, -0.01, t) * (1 - smooth(0.05, 0.3, t)) : ws;
    T[PX] = hips.x * ws; T[PZ] = hips.z * ws; T[PY] = lerp(T[PY], hips.y, wy) - d.k * (tell[ROW] * hint * smooth(-0.6, -0.36, t) * smooth(-0.03, -0.18, t) + (fin.sink || 0) * ew * smooth(0.02, 0.16, t)); this.drift.set(T[PX], 0, T[PZ]); turnXZ(this.drift, this.yaw);
    for (let i = 0; i < 3; i++) { T[RH + i] = S[4 + i]; T[RD + i] = S[7 + i]; T[LH + i] = S[10 + i]; }
    if (trick) { poser.torso(T); const l = Math.hypot(S[7], S[8], S[9]), tip = rig.p[poser.side[0].arm].y + arm * S[5] + (RL + RH_) * S[8] / l; if (tip < 0.03) T[RH + 1] += (0.03 - tip) / arm * smooth(0, 0.05, Math.abs(t)); }      // the racket stays above the floor
    // racket face looks along the swing: turn axis x racket
    const ax = _x.set(-over, side * (1 - over), 0.12); _y.set(S[7], S[8], S[9]); _z.crossVectors(ax, _y); T[RN] = _z.x; T[RN + 1] = _z.y + soft * 0.5; T[RN + 2] = _z.z;
    const leap = (t - 0.02) / 0.3, lift = (t - 0.04) / 0.42, still = plain * (1 - soft) * smooth(0.6, 1, fine);
    if (leap > 0 && leap < 1 && fin.hop) { this.air = fin.hop * d.k * still * Math.sin(Math.PI * leap); T[PY] += this.air; }
    if (lift > 0 && lift < 1 && fin.kick) this.kick = fin.kick * d.k * still * (1 - smooth(1.5, 3.5, this.speed)) * Math.sin(Math.PI * lift);
    if (trick) { T[RE] = trick.elbow[0]; T[RE + 1] = trick.elbow[1]; T[RE + 2] = trick.elbow[2]; } else if (side > 0) { T[RE] = lerp(0.5, 0.9, over); T[RE + 1] = lerp(-0.65, -0.1, over); T[RE + 2] = lerp(0.6, 0.3, over); } else { T[RE] = 0.3; T[RE + 1] = -0.8; T[RE + 2] = lerp(-0.3, 0.2, over); }
    turnXZ(this.w.set(T[RE], 0, T[RE + 2]), rel); T[RE] = this.w.x; T[RE + 2] = this.w.z;
    T[LE] = -0.5; T[LE + 1] = -0.7; T[LE + 2] = 0.3; T[WPIT] = 0.1; T[WTWI] = side > 0 ? -0.8 : lerp(-0.6, -2.3, smooth(-0.2, -0.02, t)); T[CURL] = lerp(0.3, 0.12, lunge); T[KR] = 0.1; T[KL] = 0.25; T[LOOKW] = 1;
    if (sw.kind === 'serve' && t < -0.2) { this.serveHand(1 - smooth(-0.38, -0.2, t)); }

    // footwork: the right foot leads into the ball, the left one stays behind and stretches
    if (t > -0.36 && (t < 0.24 || this.speed < 0.8 || split)) this.lungeFeet(t, dt, lunge, low, over, hips, to, side, split); else this.walk(dt);
    return smooth(-0.16, -0.05, t) * (1 - smooth(0.1, 0.3, t));
  }
  serveHand(w) {
    const { T, poser, rig } = this; poser.torso(T); _a.copy(this.ball).sub(rig.p[poser.side[1].arm]); _a.y -= 0.05; _a.multiplyScalar(1 / poser.arm).clampLength(0, 0.96);
    T[LH] = lerp(T[LH], _a.x, w); T[LH + 1] = lerp(T[LH + 1], _a.y, w); T[LH + 2] = lerp(T[LH + 2], _a.z, w); T[WPIT] = lerp(T[WPIT], -0.6, w); T[WTWI] = lerp(T[WTWI], -1.5, w);
  }
  slope(k, j) {
    if (k === 0 || k === KT.length - 1) return 0;
    const { K } = this, at = k * ROW + j;
    return ((K[at] - K[at - ROW]) / (KT[k] - KT[k - 1]) + (K[at + ROW] - K[at]) / (KT[k + 1] - KT[k])) / 2;
  }
  // Cubic through the rows of K at uneven times; passes exactly through each row
  sample(t) {
    const { K, S } = this, n = KT.length; t = clamp(t, KT[0], KT[n - 1]);
    let i = 0; while (i < n - 2 && t > KT[i + 1]) i++;
    const h = KT[i + 1] - KT[i], u = (t - KT[i]) / h, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, e = u3 - u2;
    for (let j = 0; j < ROW; j++) { const p0 = K[i * ROW + j], p1 = K[(i + 1) * ROW + j]; S[j] = a * p0 + b * h * this.slope(i, j) + c * p1 + e * h * this.slope(i + 1, j); }
  }
  lungeFeet(t, dt, lunge, low, over, hips, to, side, split) {
    const { feet, d, trick } = this, half = trick ? trick.wide * d.k : (0.28 + 0.38 * lunge + 0.1 * low - 0.09 * over + 0.6 * split) * d.k, a = to + this.yaw + (trick ? Math.PI / 2 : 0), lx = Math.sin(a), lz = -Math.cos(a);
    // the leading leg must reach the floor with a flat shoe; the trailing one may roll onto its toes
    const flat = Math.sqrt(Math.max(0.02, (this.poser.leg * 0.95) ** 2 - (hips.y - 0.045 * d.k - ANKLE) ** 2)) - 0.03;
    this.gait = false; this.w.set(hips.x, 0, hips.z); turnXZ(this.w, this.yaw).add(this.root.position);
    if (t < 0.02) for (let s = 0; s < 2; s++) { // s 0: right, leading
      const f = feet[s], g = s ? -Math.min(half * 1.05, flat + 0.2 + 0.1 * lunge) : Math.min(half * 1.05, flat), off = (s ? -0.07 : 0.05) * side * d.k;
      if (f.t >= 1 || (f.t < 0.6 && this.stepped & (1 << s))) { f.to.set(this.w.x + lx * g - lz * off, 0, this.w.z + lz * g + lx * off); this.keepIn(f.to); } // no new target just before landing
      f.toYaw = trick ? a - Math.PI / 2 + (s ? -0.4 : 0.4) : s ? a - side * 1.05 : a - side * 0.12;
      if (this.stepped & (1 << s) || t < (s ? -0.36 : -0.3)) continue;
      this.stepped |= 1 << s; this.step(s, clamp(-t - (s ? 0.12 : 0.03), 0.1, 0.24), (s ? 0.05 : 0.09) * d.k);
    }
    for (let s = 0; s < 2; s++) {
      const f = feet[s]; if (f.t >= 1 && !f.down) { this.step(s, clamp(-t - 0.05, 0.12, 0.26), 0.02); if (t < -0.2) this.stepped |= 1 << s; }   // caught in the air by the swing: take the time that is left
      if (f.t < 1) { this.glide(f, dt); if (f.t === 1 && s === 0) this.dipV -= 0.5 + lunge; }
      else f.pitch = damp(f.pitch, s ? -0.9 * lunge - 0.5 * split : 0.5 * split, 16, dt);
    }
  }

  // ---------- dive ----------
  lay(to, pitch) { const { C } = this; C[PYAW] = to; C[PPIT] = pitch; C[PROL] = 0; C[CYAW] = -0.42; C[CPIT] = -0.3; C[CROL] = 0; C[PX] = C[PY] = C[PZ] = 0; this.poser.torso(C); }
  dive(sw, dt) {
    const { T, C, P, d, poser, rig, feet } = this, { arm } = poser, R = arm + RL;
    if (sw && (sw.t > 0 || this.held < 0.25) && sw.t < 0.44) { this.diveT = sw.t; if (sw.t < 0.02) this.diveAt.copy(this.miss ? this.aim : sw); } else this.diveT += dt;
    if (sw) this.aimed = true;
    else if (!this.aimed) this.diveAt.set(this.root.position.x + Math.sin(this.yaw) * 1.8, 0.35, this.root.position.z - Math.cos(this.yaw) * 1.8);
    const t = this.diveT; this.world(P.copy(this.diveAt));
    if (t >= 0.02 || (t > 0 && this.miss)) P.copy(this.diveHit); else this.diveHit.copy(P); // after contact the pose slides along with the body
    const to = Math.atan2(P.x, -P.z), lx = Math.sin(to), lz = -Math.cos(to), land = smooth(0.0, 0.17, t);
    // hips from the contact backwards: racket, arm, chest, hips in one line
    const hit = lerp(76, 38, smooth(0.45, 1.5, P.y)) * RAD; this.lay(to, hit);
    const sh = rig.p[poser.side[0].arm], sy = Math.max(sh.y + 0.24 * d.k, P.y * 0.82 + 0.1), D = R * 0.965, h = Math.sqrt(Math.max(0.04, D * D - (P.y - sy) ** 2));
    const hips = this.hips.set(P.x - lx * h - sh.x, 0, P.z - lz * h - sh.z).clampLength(0, 1.9); hips.y = sy - sh.y; // further away is a miss
    const shy = _d.copy(sh).add(hips);
    this.reachFor(P, shy, 1, 0, 1);
    const hx = (this.hc.x - shy.x) / arm, hy = (this.hc.y - shy.y) / arm, hz = (this.hc.z - shy.z) / arm;
    this.lay(to, lerp(hit, 88 * RAD, land));
    const fly = smooth(-0.3, -0.02, t), wb = smooth(-0.3, -0.08, t), strike = smooth(-0.17, 0, t);
    this.lead(wb);
    T[PX] = hips.x * fly; T[PZ] = hips.z * fly; T[PY] = lerp(lerp(T[PY], hips.y, fly) + 0.14 * d.k * Math.sin(Math.PI * fly), 0.165 * d.k * Math.sqrt(d.bulk), land);
    this.drift.set(T[PX], 0, T[PZ]); turnXZ(this.drift, this.yaw);
    const rx = -lz, rz = lx; // to the right of the dive line
    put(T, RH, lerp(lerp(rx * 0.5 - lx * 0.3, hx, strike), lx * 0.93, land), lerp(lerp(0.3, hy, strike), -0.16, land), lerp(lerp(rz * 0.5 - lz * 0.3, hz, strike), lz * 0.93, land));
    put(T, RD, lerp(lerp(-lx * 0.7, this.rc.x, strike), lx, land), lerp(lerp(0.75, this.rc.y, strike), 0.12, land), lerp(lerp(-lz * 0.7, this.rc.z, strike), lz, land));
    put(T, RN, -lz * 0.2, 1, lx * 0.2); put(T, RE, rx * 0.8, 0.5, rz * 0.8);
    put(T, LH, lerp(-rx * 0.7 - lx * 0.3, lx * 0.42 - rx * 0.3, land), lerp(0.1, -0.2, land), lerp(-rz * 0.7 - lz * 0.3, lz * 0.42 - rz * 0.3, land)); put(T, LE, -rx, 0.5, -rz);
    T[WPIT] = -0.7 * land; T[WTWI] = -1.5; T[CURL] = 0.15; T[KR] = T[KL] = lerp(0.1, 1.6, land); T[LOOKW] = 1;
    // legs trail behind, one knee bent
    this.gait = false; this.stepped = 3; const push = smooth(-0.24, -0.08, t);
    for (let s = 0; s < 2; s++) {
      const f = feet[s], x = s ? -1 : 1, len = poser.leg * lerp(s ? 0.8 : 0.97, 0.98, land) + 0.17 * land; // the pointed foot adds length
      this.w.set(T[PX] - lx * (len + 0.05) + rx * x * 0.12 * d.k, Math.max(0.05, T[PY] * lerp(0.95, 0.7, land)) + (s ? 0.1 : 0) * (1 - land) - 0.02, T[PZ] - lz * (len + 0.05) + rz * x * 0.12 * d.k); turnXZ(this.w, this.yaw).add(this.root.position);
      const k = 1 - Math.exp(-30 * push * dt); f.p.lerp(this.w, k); f.yaw += wrap(to + this.yaw - f.yaw) * k; f.pitch += (-1.5 - f.pitch) * k; f.t = 1; f.down = false;
    }
    if (land > 0.5 && !this.landed) { this.landed = true; this.dipV -= 0.8; } if (t < 0) this.landed = false;
    return smooth(-0.16, -0.05, t) * (1 - smooth(0.02, 0.1, t));
  }

  // ---------- face ----------
  mood(st, sw) {
    if (this.clip === POSE) return;
    const t = sw ? sw.t : 9, hit = t > -0.09 && t < 0.24, f = this.face;
    f.eye = hit || this.clip === DIVE || st === 'splits' || (sw && sw.super && t > -0.5) ? 'fierce' : 'open'; f.mouth = hit || this.clip === DIVE ? 'shout' : st === 'recover' || this.spent ? 'sad' : this.speed > 1 || t < 0 ? 'focused' : 'neutral';
  }
  finish(dt, target) {
    const { poser, out, rig, body } = this;
    const slow = this.acting && poser.seen && this.clip !== SWING && this.clip !== DIVE; poser.late = false; poser.seen = true;
    poser.torso(out); poser.legs(out, slow ? 13.5 * dt + 1e-6 : 0); poser.head(out, target, dt); if (slow) poser.clear(out); poser.arms(out, slow ? 10 * dt + 1e-6 : 0);      // 1e-6: 0 would be no limit, and hands would jump when the game is paused
    for (let s = 0; s < 2; s++) { poser.keep(s, rig.p[poser.side[s].hand]); poser.keep(2 + s, rig.p[poser.side[s].foot]); }
    if (slow && poser.late) this.acting = Math.max(this.acting, dt * 1.5);      // until they have caught up
    body.updateWorldMatrix(true, false); this.springs.update(body.matrixWorld, dt); rig.apply();
    // blink every few seconds
    this.blinkAt -= dt; if (this.blinkAt < -0.13) this.blinkAt = 1.6 + 2.6 * frac(Math.sin(this.time * 91.7) * 43758.5);
  }
  get eye() { const e = this.face.eye; return e !== 'open' || this.blinkAt > 0 ? e : this.blinkAt > -0.03 || this.blinkAt < -0.1 ? 'half' : 'shut'; }
}

// ---------- assembly ----------
// Grid patch with uv, positions from at(u, v) in the space of `bone`
function patch(rig, bone, nu, nv, at, uv, w) {
  const g = new THREE.BufferGeometry(), pos = [], tex = [], si = [], sw = [], idx = [], p = v3(), o = bone ? rig.bp[rig.ix[bone]] : v3();
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
    p.copy(at(j / nu, i / nv)).add(o); pos.push(p.x, p.y, p.z); tex.push(...uv(j / nu, i / nv));
    const list = w(p); for (let e = 0; e < 4; e++) { si.push(e * 2 < list.length ? rig.ix[list[e * 2]] : 0); sw.push(e * 2 < list.length ? list[e * 2 + 1] : 0); }
    if (i < nv && j < nu) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return { pos, tex, si, sw, idx, g };
}
function patchGeometry(ps, normal) {      // normal: how the patch is lit when not by its own shape
  const g = new THREE.BufferGeometry(), all = { pos: [], tex: [], si: [], sw: [], idx: [] };
  for (const p of ps) { const base = all.pos.length / 3; for (const k of ['pos', 'tex', 'si', 'sw']) all[k].push(...p[k]); all.idx.push(...p.idx.map(i => i + base)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(all.tex, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(all.sw, 4));
  g.setIndex(all.idx); g.computeVertexNormals();
  if (normal) { const p = v3(), m = v3(), at = g.attributes.position, nor = g.attributes.normal; for (let i = 0; i < at.count; i++) { m.fromBufferAttribute(nor, i); normal(p.fromBufferAttribute(at, i), m).normalize(); nor.setXYZ(i, m.x, m.y, m.z); } }
  return g;
}

// The print follows the rings and columns of the shirt itself, a hair above it, so the two can never cut through each other. Sets d.print = the half width it covers.
function shirtPatches(rig, d) {
  const { l } = d, vs = [PRINT[0], ...SHIRT.filter(v => v < PRINT[0] && v > PRINT[1]), PRINT[1]], span = d.sh - d.hip, V = y => (y - d.hip) / span, rows = vs.map(v => shirtRow(d, v, loose(l, v)));
  d.print = Math.max(...rows.map(r => r[1])) * Math.sin(74 * RAD);
  const w = p => { const v = V(p.y), a = smooth(0.12, 0.38, v), e = smooth(0.42, 0.72, v); return ['hips', 1 - a, 'spine', a * (1 - e), 'chest', a * e]; };
  return [[106, 120, 135, 150, 165, 180, 195, 210, 225, 240, 254].reverse(), [-74, -60, -45, -30, -15, 0, 15, 30, 45, 60, 74].reverse()].map((deg, front) => {     // left to right as you look at that side
    const at = (u, v) => { const p = oval(rows[Math.round(v * (rows.length - 1))], deg[Math.round(u * 10)] * RAD, 1.15), a = deg[Math.round(u * 10)] * RAD; return p.add(v3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(0.003)); };
    return patch(rig, null, 10, rows.length - 1, at, (u, v) => [0.25 + 0.5 * front + (front ? -1 : 1) * 0.25 * at(u, v).x / d.print, 1 - (PRINT[0] - V(at(u, v).y)) / (PRINT[0] - PRINT[1])], w);
  });
}
// Colour of the gloss ring and where along a lock the lighter tip starts
const SHINE = { spiky: { gloss: '#ff7a3a', tips: 0.72 }, twintails: { gloss: '#74ecdc', tips: 0.74 }, pompadour: { gloss: '#fff3b8', tips: 0.8 }, bob: { gloss: '#ffffff', tips: 0.86 }, long: { gloss: '#6a55c8', tips: 0.66 }, topknot: { gloss: '#96543a', tips: 0.62, ring: 0.3 }, braid: { tips: 0.8 } };

export function createCharacter(id, kit = 0, racket) {      // kit: which outfit, see KITS; racket: colours won with a dare, see DARES
  const d = dims(id, kit, racket), { hh, c } = d, rig = skeleton(d), b = new Builder(rig), root = new THREE.Group(), body = new THREE.Group();
  root.add(body); root.name = id;
  buildBody(b, d);
  const chains = HAIR[c.style](b, d, rig);
  const geo = b.geometry(), mat = bodyMaterial({ ...c, ...SHINE[c.style] });
  body.add(rig.bones[0]);
  rig.apply(); body.updateMatrixWorld(true);
  const skeletonObj = new THREE.Skeleton(rig.bones);
  const skinned = (g, m, order = 0) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.renderOrder = order; body.add(o); o.bind(skeletonObj, new Matrix4()); return o; };
  skinned(geo, mat); const ink = skinned(geo, inkMat); ink.userData.ink = true;

  const decal = map => cel(toon('#ffffff', { own: true, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'decal');
  const shirt = shirtPatches(rig, d), faceTex = paintFace(d), mouthTex = faceTex.clone(), shirtTex = paintShirt(d), stringTex = paintStrings(d);
  const E = 512 / 1024, onHead = () => ['head', 1], inset = v => 0.03 + 0.93 * v, egg = eggNormal(hh), o = rig.bp[rig.ix.head], asFace = (p, m) => egg(p.sub(o), m); // the face is lit like the head under it
  const eyeGeo = patchGeometry([patch(rig, 'head', 18, 8, (u, v) => facePoint(d, (0.36 - 0.72 * u) * hh, 0.62 - 0.36 * inset(v), 0.0025), (u, v) => [u * E, 1 - inset(v) * 0.25], onHead)], asFace);
  const mouthGeo = patchGeometry([patch(rig, 'head', 8, 7, (u, v) => facePoint(d, (0.15 - 0.3 * u) * hh, 0.34 - 0.33 * v, 0.003), (u, v) => [u * 204 / 1024, 0.25 - v * 224 / 1024], onHead)], asFace);
  const eyeMat = decal(faceTex), mouthMat = decal(mouthTex);
  skinned(eyeGeo, eyeMat, 2); skinned(mouthGeo, mouthMat, 2);

  const shirtGeo = patchGeometry(shirt);
  const shirtMat = decal(shirtTex); skinned(shirtGeo, shirtMat, 1);

  const pts = [], n = 26; for (let i = 0; i < n; i++) { const a = i * TAU / n, y = Math.cos(a); pts.push(new THREE.Vector2(Math.sin(a) * RW * (y < 0 ? 1 - 0.13 * y * y : 1), RL + y * RH_)); }
  const stringGeo = new THREE.ShapeGeometry(new THREE.Shape(pts)), sp = stringGeo.attributes.position, su = stringGeo.attributes.uv;
  for (let i = 0; i < sp.count; i++) su.setXY(i, sp.getX(i) / (2 * RW) + 0.5, (sp.getY(i) - RL) / (2 * RH_) + 0.5);
  const stringMat = new THREE.MeshBasicMaterial({ map: stringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  rig.bones[rig.ix.handR].add(new THREE.Mesh(stringGeo, stringMat));

  const anim = new Animator(rig, d, chains, root, body), { ix, p, q } = rig;
  const show = () => {
    const e = EYES[anim.eye], m = MOUTHS[anim.face.mouth];
    faceTex.offset.set((e % 2) * 0.5, -Math.floor(e / 2) * 0.25); mouthTex.offset.set(m * 204 / 1024, 0);
  };
  return {
    root,
    update(dt, player, ball) { anim.spent = player.energy < 0.3; anim.update(dt, player, ball); show(); },
    pose(name, dt) { anim.pose(name, dt); show(); },
    reset() { anim.reset(); },                         // forget the pose it was in: the next one is taken at once
    set calm(v) { anim.calm = v; },                    // reduced motion: reactions are held still
    ground(v) { return v.set(anim.out[PX], v.y, anim.out[PZ]); }, // floor point under the hips, in root space
    headWorld(v) { body.updateWorldMatrix(true, false); return v.set(0, 0.4 * hh, 0).applyQuaternion(q[ix.head]).add(p[ix.head]).applyMatrix4(body.matrixWorld); },
    racketWorld(v) { body.updateWorldMatrix(true, false); return v.set(0, RL, 0).applyQuaternion(q[ix.handR]).add(p[ix.handR]).applyMatrix4(body.matrixWorld); },
    dispose() {
      root.removeFromParent(); skeletonObj.dispose();
      for (const g of [geo, eyeGeo, mouthGeo, shirtGeo, stringGeo]) g.dispose();
      for (const m of [mat, eyeMat, mouthMat, shirtMat, stringMat]) m.dispose();
      for (const t of [faceTex, mouthTex, shirtTex, stringTex]) t.dispose();
    },
  };
}
