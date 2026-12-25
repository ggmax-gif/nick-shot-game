// The rooftop: court, glass, crowd, props, harbour skyline, clouds and light. Nearly everything is
// flat coloured geometry merged per material, so the whole stage costs a couple of dozen draw calls.
import * as THREE from 'three';
import { COURT, THEMES, INK, sideOut } from './const.js';
import { toon, inkMaterial } from './toon.js';

const { W, HW, L, FRONT_OUT, SERVICE, TIN, SHORT, BOX, BACK_OUT } = COURT;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const EYE = 3.75; // height the backdrop is drawn from: the match camera's

// Art direction that goes with each palette in const.js
const LOOK = {
  noon: {
    sun: [-0.55, 0.9, 0.8], key: 2.5, fill: 1.15, fillCol: '#b4ccff', halo: '#ffffff', low: 0, cut: [0.6, 0.76], haze: 0.45,
    deck: '#c9a57c', deck2: '#b98f66', wood: '#8d6a4e', seat: '#f4f7fb', riser: '#4fa3c7', wallBox: '#e9e2d6', trim: '#3a7fae', leaf: '#3fae5a', leaf2: '#2c8a55', tank: '#5fb4d8',
    hill: '#3fa583', hill2: '#2f8f78', water: '#2f9fd0', glint: '#c9f2ff', win: '#d6f1ff', win2: '#3f79a8', winOn: 0.3, dim: 0.2, glow: 0.4, glass: '#d9f6ff', beam: '#3fd6cf', beamA: 0.26, crowd: '#ffffff', crowdShade: '#a9b4e0',
    cap: '#ff5a3c', clothes: ['#eef3ff', '#ff6a4c', '#8fd8f0', '#1f6fb8', '#ff9fb5', '#2fb7a0'],
  },
  sunset: {
    sun: [-0.95, 0.5, 0.42], key: 2.5, fill: 0.95, fillCol: '#a879d8', halo: '#ffa06a', low: 1, cut: [0.52, 0.72], haze: 0.6,
    deck: '#a8587a', deck2: '#94486e', wood: '#6e3560', seat: '#ffd9b8', riser: '#7a3a78', wallBox: '#d98a86', trim: '#5e2f68', leaf: '#7a5a78', leaf2: '#5f3f6c', tank: '#c4708c',
    hill: '#9a4f86', hill2: '#7a3b78', water: '#c4647c', glint: '#ffe1a8', win: '#ffd98a', win2: '#6e3570', winOn: 0.34, dim: 0.3, glow: 0.85, glass: '#ffe6d0', beam: '#ff6a55', beamA: 0.36, crowd: '#ffe2cc', crowdShade: '#a468a8',
    cap: '#ff7a4a', clothes: ['#ffdcc8', '#ff7a4a', '#c98ad0', '#6a3f9a', '#ff8fa8', '#c23a6a'],
  },
  night: {
    sun: [-0.35, 1, 0.65], key: 2.45, fill: 1.0, fillCol: '#9a94ff', halo: '#6f7cff', low: 0, cut: [0.62, 0.84], haze: 0.5,
    deck: '#2c2f6e', deck2: '#262960', wood: '#1d1f52', seat: '#5a66c8', riser: '#23285f', wallBox: '#3a3f8a', trim: '#ff3d81', leaf: '#1f6a78', leaf2: '#184f68', tank: '#4650a8',
    hill: '#1c2162', hill2: '#161a52', water: '#141a56', glint: '#5a6ad8', win: '#ffe08a', win2: '#232a6e', winOn: 0.42, dim: 0.5, glow: 0.95, glass: '#bcd4ff', beam: '#5f8cff', beamA: 0.34, crowd: '#a4aef4', crowdShade: '#4a4fb0',
    cap: '#ff3d81', clothes: ['#dfe8ff', '#ff3d81', '#5ff2ff', '#6a5cff', '#b68cff', '#3a49b8'],
  },
};
const SKIN = ['#f7c9a4', '#f2b48c', '#e0a37a', '#a86a43'];
const HAIR = ['#2a2038', '#4a2f2a', '#8a4b2a', '#d08a45', '#e8547a', '#3f6fd8'];

const col = c => (c.isColor ? c : new THREE.Color(c));
const mix = (a, b, t) => new THREE.Color(a).lerp(col(b), t);
function seeded(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- merging ----------
// Collects coloured pieces into one mesh. Normals averaged per corner are kept separately for the ink
// hull, because a hull built from hard-edged normals splits open.
function kit() {
  const P = [], N = [], S = [], C = [], I = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const api = {
    add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      geo.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
      const p = geo.attributes.position, n = geo.attributes.normal, o = P.length / 3, c = col(color), sum = new Map();
      const key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
      for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b);
        const s = sum.get(key(i)), l = Math.hypot(...s) || 1; S.push(s[0] / l, s[1] / l, s[2] / l);
      }
      if (geo.index) for (const i of geo.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
      return api;
    },
    box: (w, h, d, color, x, y, z, ry = 0) => api.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, ry),
    tube: (r0, r1, h, color, x, y, z, n = 10) => api.add(new THREE.CylinderGeometry(r0, r1, h, n), color, x, y, z),
    // square bar from a to b
    bar(a, b, t, color) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(t, t, d.length());
      g.applyMatrix4(new THREE.Matrix4().lookAt(A, B, Math.abs(d.y) > d.length() * 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)));
      return api.add(g, color, ...A.add(B).multiplyScalar(0.5).toArray());
    },
    // flat convex polygon given as 3D points
    poly(pts, color) {
      const o = P.length / 3, c = col(color);
      for (const p of pts) { P.push(...p); N.push(0, 1, 0); S.push(0, 1, 0); C.push(c.r, c.g, c.b); }
      for (let i = 2; i < pts.length; i++) I.push(o, o + i - 1, o + i);
      return api;
    },
    geometry(normals = N) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      return g;
    },
    mesh: mat => new THREE.Mesh(api.geometry(), mat),
    ink(width) { const o = new THREE.Mesh(api.geometry(S), inkMaterial(width)); o.userData.ink = true; return o; },
  };
  return api;
}

// ---------- lettering ----------
// Own block capitals as polygons, so signs look the same on every device without loading a font.
const GLYPH = {
  N: [4, [0, 0, 1.25, 0, 1.25, 2.6, 2.75, 0, 4, 0, 4, 5, 2.75, 5, 2.75, 2.4, 1.25, 5, 0, 5]],
  I: [1.3, [0, 0, 1.3, 0, 1.3, 5, 0, 5]],
  C: [4, [1, 0, 3, 0, 4, 1, 4, 1.9, 2.75, 1.9, 2.75, 1.25, 1.25, 1.25, 1.25, 3.75, 2.75, 3.75, 2.75, 3.1, 4, 3.1, 4, 4, 3, 5, 1, 5, 0, 4, 0, 1]],
  K: [4.1, [0, 0, 1.25, 0, 1.25, 1.6, 2.5, 0, 4.1, 0, 2.25, 2.6, 4, 5, 2.45, 5, 1.25, 3.4, 1.25, 5, 0, 5]],
  S: [4, [0, 1.75, 0, 0.9, 0.9, 0, 3.1, 0, 4, 0.9, 4, 2.2, 3.1, 3.1, 1.25, 3.1, 1.25, 3.8, 2.75, 3.8, 2.75, 3.35, 4, 3.35, 4, 4.1, 3.1, 5, 0.9, 5, 0, 4.1, 0, 2.8, 0.9, 1.9, 2.75, 1.9, 2.75, 1.2, 1.25, 1.2, 1.25, 1.75]],
  H: [4, [0, 0, 1.25, 0, 1.25, 1.9, 2.75, 1.9, 2.75, 0, 4, 0, 4, 5, 2.75, 5, 2.75, 3.1, 1.25, 3.1, 1.25, 5, 0, 5]],
  O: [4, [1, 0, 3, 0, 4, 1, 4, 4, 3, 5, 1, 5, 0, 4, 0, 1], [1.25, 1.25, 1.25, 3.75, 2.75, 3.75, 2.75, 1.25]],
  T: [4.1, [1.42, 0, 2.68, 0, 2.68, 3.75, 4.1, 3.75, 4.1, 5, 0, 5, 0, 3.75, 1.42, 3.75]],
};
const pairs = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(a[i], a[i + 1])); return r; };
// Writes text centred on (x, y, z) facing +z. Returns its width.
function letter(k, text, size, color, x, y, z, { slant = 0, ry = 0, vertical = false } = {}) {
  const u = size / 5, gap = 0.7, width = [...text].reduce((s, c) => s + (c === ' ' ? 2 : GLYPH[c][0]) + gap, -gap);
  let pen = vertical ? 0 : -width / 2;
  [...text].forEach((c, i) => {
    if (c === ' ') { pen += 2 + gap; return; }
    const [w, pts, hole] = GLYPH[c], s = new THREE.Shape(pairs(pts)); if (hole) s.holes.push(new THREE.Path(pairs(hole)));
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
    const ox = vertical ? -w / 2 : pen, oy = vertical ? -(i - (text.length - 1) / 2) * 6.2 - 2.5 : -2.5;
    for (let j = 0; j < p.count; j++) p.setXY(j, (p.getX(j) + ox + (p.getY(j) - 2.5) * slant) * u, (p.getY(j) + oy) * u);
    k.add(g, color, x, y, z, 0, ry); pen += w + gap;
  });
  return width * u;
}

// ---------- court ----------
// Unlit and hand coloured, painted in order with 1 mm steps between layers.
function court(T, K, id) {
  const k = kit(), t = 0.066, line = T.line;
  let y = 0, z = 0;
  const floor = (pts, c) => k.poly(pts.map(([a, b]) => [a, y, b]), c), wall = (pts, c) => k.poly(pts.map(([a, b]) => [a, b, z]), c);
  const strip = (x0, z0, x1, z1, c) => floor([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], c), band = (x0, y0, x1, y1, c) => wall([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c);
  const lit = mix(T.floor, K.beam, K.beamA), lit2 = mix(T.floor2, K.beam, K.beamA), wallLit = mix(T.wall, K.beam, K.beamA * 0.75), top = FRONT_OUT + 0.36;

  // floor: broad boards in two close tones
  const boards = 8, bw = W / boards;
  for (let i = 0; i < boards; i++) strip(-HW + i * bw, 0, -HW + (i + 1) * bw, L, i % 2 ? T.floor2 : T.floor);
  band(-HW, 0, HW, top, T.wall);
  y = 0.001; z = 0.001;
  // light on the floor, cut along the same boards so it reads as light and not as paint
  const slab = (x0, x1, z0, z1, dx) => { // parallelogram that leans by dx, clipped to each board
    for (let i = 0; i < boards; i++) {
      const a = -HW + i * bw, b = a + bw, pts = [[x0, z0], [x1, z0], [x1 + dx, z1], [x0 + dx, z1]];
      const c = clip(clip(pts, 0, a, 1), 0, b, -1); if (c.length > 2) floor(c, i % 2 ? lit2 : lit);
    }
  };
  if (id === 'noon') { slab(-2.6, 0.5, 0, L, 2.7); slab(0.85, 1.3, 0, L, 2.7); }
  if (id === 'sunset') {
    for (const [a, b] of [[0.5, 2.55], [2.85, 5.1], [5.4, 7.9]]) { const c = clip(clip([[-HW, a + 0.9], [HW, a - 1.5], [HW, b - 1.7], [-HW, b + 1.1]], 1, 0, 1), 1, L, -1); for (let i = 0; i < boards; i++) { const x = -HW + i * bw, d = clip(clip(c, 0, x, 1), 0, x + bw, -1); if (d.length > 2) floor(d, i % 2 ? lit2 : lit); } }
    wall([[0.6, 0], [2.3, 0], [3.2, 1.9], [3.2, 4.9], [2.9, 4.9]], wallLit); wall([[-1.4, 0], [0, 0], [2.3, 4.93], [0.9, 4.93]], wallLit);
  }
  if (id === 'night') {
    const pool = (cx, cz, rx, rz) => { const e = []; for (let i = 0; i < 40; i++) e.push([cx + Math.cos(i / 40 * TAU) * rx, cz - Math.sin(i / 40 * TAU) * rz]); for (let i = 0; i < boards; i++) { const x = -HW + i * bw, d = clip(clip(e, 0, x, 1), 0, x + bw, -1); if (d.length > 2) floor(d, i % 2 ? lit2 : lit); } };
    pool(0, 5.2, 2.95, 3.9);
    for (const [x, w, c] of [[-3.02, 0.12, T.tin], [-2.82, 0.05, T.tin], [2.9, 0.12, T.accent], [2.75, 0.05, T.accent]]) strip(x, 0.3, x + w, L, mix(T.floor, c, 0.4)); // neon caught in the varnish
    wall([[-2.3, 0], [2.3, 0], [1.2, top], [-1.2, top]], wallLit);
  }
  if (id === 'noon') wall([[-HW, top], [-HW, 2.6], [0.6, top]], wallLit), wall([[1.0, top], [-HW, 2.32], [-HW, 1.98], [1.6, top]], wallLit);
  // hard shade where floor and walls meet
  y = 0.002; z = 0.002;
  const shade = mix(T.floor, INK, 0.45); strip(-HW, 0, HW, 0.16, shade); strip(-HW, 0, -HW + 0.07, L, shade); strip(HW - 0.07, 0, HW, L, shade);

  // floor lines
  y = 0.004;
  strip(-HW, SHORT, HW, SHORT + t, line); strip(-t / 2, SHORT, t / 2, L, line);
  for (const s of [-1, 1]) { const x = s * (HW - BOX); strip(Math.min(x, x - s * t), SHORT, Math.max(x, x - s * t), SHORT + BOX + t, line); strip(Math.min(x, s * HW), SHORT + BOX, Math.max(x, s * HW), SHORT + BOX + t, line); }
  // front wall lines
  z = 0.004;
  band(-HW, SERVICE, HW, SERVICE + t, line); band(-HW, FRONT_OUT, HW, FRONT_OUT + t * 1.3, line);
  // tin: a raised board with a pale top edge
  z = 0.05;
  band(-HW, 0, HW, TIN - 0.06, T.tin); z = 0.053; band(-HW, 0, HW, 0.06, mix(T.tin, INK, 0.35)); z = 0.05;
  k.poly([[-HW, TIN - 0.06, z + 0.005], [HW, TIN - 0.06, z + 0.005], [HW, TIN, z + 0.005], [-HW, TIN, z + 0.005]], line);
  k.poly([[-HW, TIN, 0.055], [HW, TIN, 0.055], [HW, TIN, 0], [-HW, TIN, 0]], line);
  const w = letter(k, 'NICK SHOT', 0.29, mix(T.tin, INK, 0.55), 0.025, 0.232, 0.056, { slant: 0.2 }); letter(k, 'NICK SHOT', 0.29, T.tinInk, 0, 0.25, 0.06, { slant: 0.2 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (w / 2 + 0.28 + i * 0.24), a = 0.11, b = 0.39, d = 0.06, q = 0.1; k.poly([[x, a, 0.056], [x + q, a, 0.056], [x + q + d, b, 0.056], [x + d, b, 0.056]], mix(T.tin, T.tinInk, 0.75 - i * 0.18)); }

  // out line down the side walls, seen from both sides
  for (const s of [-1, 1]) { const x = s * (HW - 0.004), pts = [[x, FRONT_OUT, 0], [x, BACK_OUT, L], [x, BACK_OUT + t * 1.2, L], [x, FRONT_OUT + t * 1.3, 0]]; k.poly(pts, line); }
  const m = k.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  return m;
}
// Cuts a convex polygon with an axis line (axis 0 = x, 1 = second coordinate); dir 1 keeps the larger side.
function clip(pts, axis, at, dir) {
  const out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], da = (a[axis] - at) * dir, db = (b[axis] - at) * dir;
    if (da >= 0) out.push(a);
    if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}

// Frame of the box: light rails, posts, fins and clamps
function frame(T) {
  const k = kit(), f = T.frame, dark = mix(f, INK, 0.45), topAt = z => sideOut(z) + 0.17;
  k.box(W + 0.36, 0.16, 0.2, f, 0, FRONT_OUT + 0.44, -0.08); k.box(W + 0.36, FRONT_OUT + 0.4, 0.14, mix(T.wall, INK, 0.35), 0, FRONT_OUT / 2 + 0.2, -0.09);
  for (const s of [-1, 1]) {
    const x = s * (HW + 0.05);
    k.box(0.16, FRONT_OUT + 0.62, 0.2, f, s * (HW + 0.1), FRONT_OUT / 2 + 0.29, -0.02);
    k.bar([x, topAt(0), 0], [x, topAt(L), L], 0.075, f); k.bar([x, 0.02, 0], [x, 0.02, L], 0.09, f);
    for (let i = 1; i < 5; i++) { const z = i * L / 5; k.bar([x, 0, z], [x, topAt(z), z], 0.045, f); for (const y of [0.5, topAt(z) * 0.5, topAt(z) - 0.35]) k.box(0.1, 0.1, 0.2, dark, x + s * 0.02, y, z); }
    k.box(0.09, topAt(L) + 0.05, 0.09, f, x, topAt(L) / 2, L);
  }
  k.box(W + 0.2, 0.09, 0.09, f, 0, 0.03, L + 0.03); // the back wall itself stays invisible: only its foot rail and two corner glints show
  return k;
}

// Glass: faint tint plus hard diagonal streaks that slide as the camera moves, like real reflections
function glass(T, K) {
  const P = [], I = [], quad = (a, b, c, d) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const topAt = z => sideOut(z) + 0.15;
  for (const s of [-1, 1]) {
    const x = s * (HW + 0.02);
    quad([x, 0, 0], [x, 0, L], [x, topAt(L), L], [x, topAt(0), 0]);
    for (let i = 1; i < 5; i++) { const z = i * L / 5; quad([x, 0, z], [x + s * 0.42, 0, z], [x + s * 0.24, topAt(z) - 0.3, z], [x, topAt(z), z]); } // stiffening fins
  }
  for (const s of [-1, 1]) for (const [a, w] of [[0.25, 0.3], [0.68, 0.09]]) quad([s * (HW - a), 0.08, L], [s * (HW - a - w), 0.08, L], [s * (HW - a - w + 0.55 * s), 0.95, L], [s * (HW - a + 0.55 * s), 0.95, L]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: col(K.glass) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; varying vec3 vP;
      float bar(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
      void main(){
        float u = vP.z + vP.y * .62 + cameraPosition.x * .5 * sign(vP.x), c = floor(u / 3.25), f = u - c * 3.25, w = max(fwidth(u), .001) * .7;
        float s = bar(f, .5, 1.05, w) + bar(f, 1.2, 1.32, w) + bar(f, 2.5, 2.62, w) * .7;
        float fin = step(${(HW + 0.04).toFixed(2)}, abs(vP.x));
        gl_FragColor = vec4(uC, vP.z > 9.7499 && abs(vP.x) < 3.2 ? .16 : mix(.07 + s * .15, .3, fin));
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = 5;
  return m;
}

// ---------- sky ----------
function sky(T, K, id) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: col(T.skyTop) }, uLow: { value: col(T.skyLow) }, uSun: { value: new THREE.Vector3() }, uDisc: { value: col('#ffffff') }, uHalo: { value: col(K.halo) }, uR: { value: 0 }, uStars: { value: id === 'night' ? 1 : 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uTop, uLow, uSun, uDisc, uHalo; uniform float uR, uStars, uT; varying vec3 vD;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){
        vec3 d = normalize(vD); float e = asin(clamp(d.y, -1., 1.));
        vec3 c = mix(uLow, uTop, smoothstep(-.02, .3, e));
        float a = acos(clamp(dot(d, uSun), -1., 1.)), w = fwidth(a);
        // sun or moon: a disc with two flat halo rings, no soft glow
        c = mix(c, mix(c, uHalo, .3), 1. - smoothstep(uR * 2.6 - w, uR * 2.6 + w, a));
        c = mix(c, mix(c, uHalo, .5), 1. - smoothstep(uR * 1.6 - w, uR * 1.6 + w, a));
        c = mix(c, uDisc, 1. - smoothstep(uR - w, uR + w, a));
        if (uStars > .5) {
          vec2 g = vec2(atan(d.x, -d.z), e) * 26., id = floor(g); float h = hash(id);
          vec2 q = abs(fract(g) - .5 - (vec2(hash(id + 3.), hash(id + 7.)) - .5) * .7);
          float r = .05 + .1 * hash(id + 9.) * step(.93, h), tw = .75 + .25 * sin(uT * 2. + h * 90.);
          c = mix(c, vec3(.9, .95, 1.), step(.72, h) * step(sqrt(q.x) + sqrt(q.y), sqrt(r * tw) * 1.35) * smoothstep(.03, .2, e));
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  const u = m.material.uniforms, at = (a, e) => u.uSun.value.set(Math.sin(a * RAD) * Math.cos(e * RAD), Math.sin(e * RAD), -Math.cos(a * RAD) * Math.cos(e * RAD));
  if (id === 'noon') { at(-52, 44); u.uR.value = 0.05; u.uDisc.value.set('#fffbe0'); }
  if (id === 'sunset') { at(-11.5, 8.6); u.uR.value = 0.05; u.uDisc.value.set('#fff0b0'); }
  if (id === 'night') { at(-0.6, 9.6); u.uR.value = 0.03; u.uDisc.value.set('#fff6d8'); }
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

// Clouds are heaps of spheres shaded once on the CPU. The texture stores light (r = sun high left,
// g = sun low left), depth-free height (b) and a soft edge (a); the shader cuts hard tones out of it,
// so edges stay sharp at any size and a theme only changes colours.
let cloudTex;
function cloudTexture() {
  if (cloudTex) return cloudTex;
  const TW = 1024, TH = 512, data = new Uint8Array(TW * TH * 4), depth = new Float32Array(TW * TH).fill(-1e9), rnd = seeded(11);
  const norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); }, high = norm([-0.6, 0.74, 0.42]), low = norm([-0.86, -0.1, 0.5]);
  const ball = (cell, cx, cy, cz, r, px, py, pr, k) => { // k: how much of the parent's rounding the shading follows
    const x0 = Math.max(cell[0], Math.floor(cx - r - 5)), x1 = Math.min(cell[0] + cell[2] - 1, Math.ceil(cx + r + 5)), y0 = Math.max(cell[1], Math.floor(cy - r - 5)), y1 = Math.min(cell[1] + cell[3] - 1, Math.ceil(cy + r + 5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > r + 5) continue;
      const i = y * TW + x, a = Math.max(0, Math.min(1, 0.5 + (r - d) / 4.5)) * 255; if (a > data[i * 4 + 3]) data[i * 4 + 3] = a;
      const h = Math.sqrt(Math.max(0, r * r - d * d)), z = cz + h - (d > r ? (d - r) * 40 : 0); if (z < depth[i]) continue; depth[i] = z;
      let ax = (x - px) / pr, ay = (y - py) / pr; const l = Math.hypot(ax, ay); if (l > 1) { ax /= l; ay /= l; }
      const az = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay)), nx = dx / r * (1 - k) + ax * k, ny = dy / r * (1 - k) + ay * k, nz = h / r * (1 - k) + az * k, q = 1 / (Math.hypot(nx, ny, nz) || 1);
      data[i * 4] = ((nx * high[0] + ny * high[1] + nz * high[2]) * q * 0.5 + 0.5) * 255;
      data[i * 4 + 1] = ((nx * low[0] + ny * low[1] + nz * low[2]) * q * 0.5 + 0.5) * 255;
    }
  };
  // lobes: x, y (up from the base) and radius as shares of the cell height
  const cloud = (cell, lobes) => {
    const [ox, oy, w, h] = cell; // drawn a little inside the cell so no puff is cut off at its edge
    lobes.forEach(([lx, ly, lr], n) => {
      const cx = ox + w / 2 + (lx * h - w / 2) * 0.84, cy = oy + ly * h, r = lr * h, cz = -ly * h * 0.9 - n * 0.01;
      ball(cell, cx, cy, cz, r, cx, cy, r, 0);
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * TAU + rnd() * 0.4, u = i % 3 ? 0.82 + rnd() * 0.12 : 0.4 + rnd() * 0.2, mr = r * (0.26 + rnd() * 0.2), mx = cx + Math.cos(a) * r * u, my = cy + Math.sin(a) * r * u, mz = cz + Math.sqrt(1 - u * u) * r * 0.8;
        ball(cell, mx, my, mz, mr, cx, cy, r * 1.3, 0.62);
        if (u > 0.7) for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.8 + (rnd() - 0.5) * 0.4, sr = mr * (0.3 + rnd() * 0.2); ball(cell, mx + Math.cos(b) * mr * 0.9, my + Math.sin(b) * mr * 0.9, mz, sr, cx, cy, r * 1.3, 0.7); }
      }
    });
  };
  cloud([0, 0, 512, 512], [[0.5, 0.86, 0.09], [0.4, 0.76, 0.12], [0.6, 0.74, 0.13], [0.48, 0.6, 0.17], [0.66, 0.5, 0.15], [0.34, 0.44, 0.17], [0.55, 0.34, 0.21], [0.8, 0.24, 0.15], [0.2, 0.2, 0.16], [0.4, 0.12, 0.22], [0.66, 0.08, 0.2], [0.9, 0.04, 0.08], [0.08, 0.04, 0.07]]);
  cloud([512, 0, 512, 256], [[1.0, 0.72, 0.2], [1.24, 0.6, 0.18], [0.78, 0.56, 0.2], [0.5, 0.34, 0.2], [1.5, 0.34, 0.2], [1.02, 0.36, 0.28], [0.74, 0.14, 0.24], [1.32, 0.12, 0.24], [0.28, 0.1, 0.16], [1.74, 0.08, 0.15], [0.1, 0.02, 0.09], [1.9, 0.02, 0.08]]);
  cloud([512, 256, 512, 256], [[0.62, 0.62, 0.22], [0.86, 0.5, 0.2], [0.4, 0.4, 0.2], [1.14, 0.3, 0.2], [0.7, 0.26, 0.26], [0.2, 0.14, 0.17], [1.42, 0.12, 0.17], [1.0, 0.08, 0.22], [0.46, 0.06, 0.2], [1.72, 0.03, 0.1], [0.06, 0.02, 0.05]]);
  // a light blur turns the pixel steps where puffs overlap into gradients, which the shader then cuts as smooth curves
  const row = new Uint8Array(TW * 4), blur = (step, n, stride, m) => { for (let j = 0; j < m; j++) { let o = j * stride, a = row; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) a[(i * 4 + c)] = data[o + i * step + c]; for (let i = 1; i < n - 1; i++) for (let c = 0; c < 4; c++) data[o + i * step + c] = (a[i * 4 - 4 + c] + 2 * a[i * 4 + c] + a[i * 4 + 4 + c]) >> 2; } };
  blur(4, TW, TW * 4, TH); blur(TW * 4, TH, 4, TW);
  cloudTex = new THREE.DataTexture(data, TW, TH, THREE.RGBAFormat);
  cloudTex.minFilter = THREE.LinearMipmapLinearFilter; cloudTex.magFilter = THREE.LinearFilter; cloudTex.generateMipmaps = true; cloudTex.anisotropy = 4; cloudTex.needsUpdate = true;
  return cloudTex;
}
const CELLS = [[0, 0, 0.5, 1, 1], [0.5, 0, 1, 0.5, 2], [0.5, 0.5, 1, 1, 2]]; // uv rect and width / height
// Which cloud, where (degrees from straight ahead), width in degrees, base elevation, distance rank
const CLOUDS = [
  [2, -34, 34, -1, 3], [1, 38, 44, -2, 3], [2, -2, 20, 0, 3],
  [0, 10.5, 18, 0.5, 1], [2, -13, 22, 1, 1], [0, 47, 40, -3, 1], [0, -62, 44, -3, 1], [1, 78, 50, -3, 1], [2, -96, 50, -3, 1], [0, 112, 44, -3, 1], [1, 148, 60, -3, 1], [0, -140, 46, -3, 1], [2, 182, 60, -3, 1],
];
function clouds(T, K) {
  const P = [], U = [], H = [], I = [];
  for (const [cell, a, w, base, rank] of [...CLOUDS].sort((p, q) => q[4] - p[4])) {
    const [u0, v0, u1, v1, ratio] = CELLS[cell], r = 300 + rank * 20, h = w / ratio, n = 8;
    for (let i = 0; i <= n; i++) for (const t of [0, 1]) {
      const az = (a + (i / n - 0.5) * w) * RAD, e = (base + t * h) * RAD;
      P.push(Math.sin(az) * r, EYE + Math.tan(e) * r, 6 - Math.cos(az) * r); U.push(u0 + (u1 - u0) * (0.002 + 0.996 * i / n), v0 + (v1 - v0) * (0.002 + 0.996 * t)); H.push(rank / 3, base + t * h);
      if (i < n && !t) { const o = P.length / 3 - 1; I.push(o, o + 2, o + 3, o, o + 3, o + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { map: { value: cloudTexture() }, uLight: { value: col(T.cloud) }, uShade: { value: col(T.cloudShade) }, uSky: { value: col(T.skyLow) }, uTop: { value: col(T.skyTop) }, uLow: { value: K.low }, uCut: { value: new THREE.Vector2(...K.cut) }, uHaze: { value: K.haze } },
    vertexShader: 'attribute vec2 aH; varying vec2 vUv, vH; void main(){ vUv = uv; vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 uLight, uShade, uSky, uTop; uniform float uLow, uHaze; uniform vec2 uCut; varying vec2 vUv, vH;
      void main(){
        vec4 t = texture2D(map, vUv); float w = max(fwidth(t.a), .02), a = smoothstep(.5 - w, .5 + w, t.a); if (a < .01) discard;
        float l = mix(t.r, t.g, uLow), lw = max(fwidth(l), .004) * .8;
        vec3 c = mix(uShade, mix(uShade, uLight, .55), smoothstep(uCut.x - lw, uCut.x + lw, l));
        c = mix(c, uLight, smoothstep(uCut.y - lw, uCut.y + lw, l));
        c = mix(c, uSky, max(vH.x * .4, uHaze * (1. - smoothstep(0., 13., vH.y)))); // air between us and the base of the cloud
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -9; m.frustumCulled = false;
  return m;
}

// ---------- skyline ----------
// Drawn like flat artwork in degrees (azimuth, elevation) and wrapped round the camera.
function city(T, K, id) {
  const P = [], C = [], U = [], X = [], I = [], rnd = seeded(5), night = id === 'night';
  // win: 0 plain, 1 square windows, 2 floor bands, 3 vertical strips
  const poly = (pts, r, color, win = 0, seed = 0, tone = 0) => {
    const o = P.length / 3, c = col(color);
    for (const [a, e] of pts) { P.push(Math.sin(a * RAD) * r, EYE + Math.tan(e * RAD) * r, 6 - Math.cos(a * RAD) * r); C.push(c.r, c.g, c.b); U.push(a, e); X.push(win, seed, tone); }
    for (let i = 2; i < pts.length; i++) I.push(o, o + i - 1, o + i);
  };
  const rect = (a0, a1, e0, e1, r, c, win, seed, tone) => poly([[a0, e0], [a1, e0], [a1, e1], [a0, e1]], r, c, win, seed, tone);
  const far = mix(T.city[0], T.skyLow, 0.35), [c0, c1, c2] = T.city, base = -9, pale = mix(T.city[0], T.cloud, 0.45), dark = mix(c2, INK, 0.25);

  // hills with one flat shaded side per spur
  for (const [r, color, hgt, f, off] of [[215, mix(K.hill, T.skyLow, 0.22), 1, 1, 0], [205, K.hill2, 0.62, 1.7, 40]]) {
    const top = a => hgt * (2.9 + 4.2 * Math.exp(-(((a + 17 + off) / 15) ** 2)) + 3 * Math.exp(-(((a - 34) / 12) ** 2)) + 0.9 * Math.sin(a * 0.21 * f + off) + 0.45 * Math.sin(a * 0.57 * f + 1 + off));
    for (let a = -180; a < 180; a += 2) poly([[a, base], [a + 2, base], [a + 2, top(a + 2)], [a, top(a)]], r, color);
    for (let a = -178; a < 180; a += 4 + rnd() * 5) { const e = top(a), w = 1.2 + rnd() * 2.6; poly([[a, e - 0.02], [a - 0.4, e * 0.55], [a + 0.8, base], [a + w + 2, base], [a + w, e * 0.5]], r - 1, mix(color, INK, night ? 0.25 : 0.14)); }
  }
  // one tower: lit face, shaded side, a roof detail
  const tower = (a, w, e, r, c, win, seed, roof) => {
    const s = w * (0.22 + rnd() * 0.12), side = mix(c, night ? '#0b0e38' : dark, night ? 0.45 : 0.4);
    rect(a, a + w - s, base, e, r, c, win, seed, 0); rect(a + w - s, a + w, base, e, r, side, win && 3, seed + 0.3, 1);
    if (roof === 1) rect(a + w * 0.2, a + w * 0.55, e, e + 0.5, r, side);
    if (roof === 2) { rect(a + w * 0.44, a + w * 0.5, e, e + 1.5, r, side); if (night) rect(a + w * 0.4, a + w * 0.54, e + 1.4, e + 1.62, r - 0.4, T.tin); }
    if (roof === 3) poly([[a, e], [a + w - s, e], [a + (w - s) * 0.5, e + 0.7]], r, side);
    if (roof === 4) { rect(a + w * 0.1, a + w * 0.3, e, e + 0.35, r, side); rect(a + w * 0.45, a + w * 0.8, e, e + 0.7, r, side); }
  };
  const row = (r, c, lo, hi, wide, step, centre) => {
    for (let a = -180; a < 180;) {
      const w = wide * (0.7 + rnd() * 0.9), near = Math.exp(-((a / 45) ** 2)) * centre;
      const e = lo + rnd() * (hi - lo) + near; tower(a, w, e, r, mix(c, c0, rnd() * 0.25), rnd() < 0.3 ? 0 : 1 + Math.floor(rnd() * 3), rnd() * 50, Math.floor(rnd() * 5)); a += w * step;
    }
  };
  row(190, mix(far, c0, 0.4), 0.9, 3.3, 2.6, 0.98, 1.1);
  row(180, c0, 0.2, 2.7, 3.2, 1.25, 1.6);

  // three invented landmarks that make the harbour recognisable
  const prism = (a, r) => { // braced glass tower that steps back in triangles, with two masts
    const c = mix(c1, c0, 0.4), d = mix(c, dark, 0.45), l = pale, w = 1.7;
    rect(a - w, a, base, 9.2, r, c); rect(a, a + w, base, 7.4, r, d); poly([[a - w, 9.2], [a, 9.2], [a, 11.3]], r, c); poly([[a, 7.4], [a + w, 7.4], [a, 9.6]], r, d);
    const stick = (x0, y0, x1, y1, t = 0.09) => { const n = Math.hypot(x1 - x0, y1 - y0), ux = (y1 - y0) / n * t, uy = -(x1 - x0) / n * t; poly([[x0 - ux, y0 - uy], [x0 + ux, y0 + uy], [x1 + ux, y1 + uy], [x1 - ux, y1 - uy]], r - 0.5, night ? T.accent : l); };
    for (let e = base; e < 7; e += 3.4) { stick(a - w, e, a, e + 3.4); stick(a, e, a - w, e + 3.4); stick(a, e, a + w, e + 3.4); stick(a + w, e, a, e + 3.4); }
    stick(a - w, base, a - w, 9.2); stick(a, base, a, 11.3); stick(a + w, base, a + w, 7.4); stick(a - w, 9.2, a, 11.3); stick(a + w, 7.4, a, 9.6); stick(a - 0.45, 10.6, a - 0.45, 13.2, 0.05); stick(a - 0.12, 11.1, a - 0.12, 13.2, 0.05);
  };
  const comb = (a, r) => { // tall tapering tower with a crown of fingers
    const c = mix(c0, T.cloud, 0.2), d = mix(c, dark, 0.38);
    poly([[a - 1.5, base], [a + 0.7, base], [a + 0.6, 10.4], [a - 1.25, 10.4]], r, c, 2, 8, 0); poly([[a + 0.7, base], [a + 1.5, base], [a + 1.25, 10.4], [a + 0.6, 10.4]], r, d, 3, 9, 1);
    for (let i = 0; i < 6; i++) { const x = a - 1.2 + i * 0.41, h = 11.3 + Math.sin((i + 0.5) / 6 * Math.PI) * 0.7; poly([[x, 10.4], [x + 0.28, 10.4], [x + 0.24, h], [x + 0.06, h]], r, i > 3 ? d : c); }
    if (night) rect(a - 1.25, a + 1.25, 10.1, 10.4, r - 0.5, T.accent);
  };
  const wheel = (a, e, R, r) => { const l = night ? T.tin : mix(T.frame, T.skyLow, 0.2); for (let i = 0; i < 28; i++) { const p = i / 28 * TAU, q = (i + 1) / 28 * TAU, k = R * 0.9, pt = (t, s) => [a + Math.cos(t) * s, e + Math.sin(t) * s]; poly([pt(p, k), pt(p, R), pt(q, R), pt(q, k)], r, l); if (i % 4 === 0) poly([pt(p - 0.02, 0.1), pt(p - 0.012, k), pt(p + 0.012, k), pt(p + 0.02, 0.1)], r, l); if (i % 2 === 0) { const [x, y] = pt(p, R + 0.1); rect(x - 0.16, x + 0.16, y - 0.3, y, r - 0.3, i % 4 ? T.accent : T.tin); } } poly([[a - 0.1, e], [a + 0.1, e], [a + 1.3, base], [a + 1, base]], r, l); poly([[a - 0.1, e], [a + 0.1, e], [a - 1, base], [a - 1.3, base]], r, l); };
  prism(-6.2, 172); comb(5.4, 172); prism(64, 172); comb(-58, 172);
  row(165, c1, -1.6, 1.3, 3.4, 1.4, 1.6);
  wheel(27, 1.2, 3.3, 160); wheel(-41, 0.6, 2.8, 160);
  row(155, c2, -4, -0.8, 4.4, 1.25, 0.4);

  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['color', C, 3], ['aA', U, 2], ['aX', X, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexColors: true,
    uniforms: { uWin: { value: col(K.win) }, uDark: { value: col(K.win2) }, uOn: { value: K.winOn }, uNight: { value: night ? 1 : 0 }, uDim: { value: K.dim }, uGlow: { value: K.glow }, uSky: { value: col(T.skyLow) }, uT: { value: 0 }, uAlt: { value: col(T.accent) } },
    vertexShader: 'attribute vec2 aA; attribute vec3 aX; varying vec2 vA; varying vec3 vX, vC; void main(){ vA = aA; vX = aX; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uWin, uDark, uSky, uAlt; uniform float uOn, uNight, uT, uDim, uGlow; varying vec2 vA; varying vec3 vX, vC;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      float cell(float x, float lo, float w){ float f = fract(x); return smoothstep(lo - w, lo + w, f) - smoothstep(1. - w, 1. + w, f); }
      void main(){
        vec3 c = vC;
        if (vX.x > .5) {
          vec2 g = vA * (vX.x < 1.5 ? vec2(2.3, 2.6) : vX.x < 2.5 ? vec2(.9, 3.) : vec2(2.6, .55)) + vX.y, w = fwidth(g), id = floor(g);
          float on = cell(g.x, vX.x < 2.5 && vX.x > 1.5 ? .04 : .42, w.x) * cell(g.y, .45, w.y) * (1. - smoothstep(.3, .7, max(w.x, w.y)));
          float h = hash(id + floor(vX.y * 7.)), lit = step(h, uOn * (.6 + .4 * vX.z)) , flick = step(.985, fract(h * 17. + uT * .02));
          vec3 glow = mix(uWin, uAlt, step(.8, fract(h * 31.)) * uNight);
          c = mix(c, mix(mix(c, uDark, uDim), mix(c, glow, uGlow), lit * (1. - flick)), on);
        }
        c = mix(c, uSky, .5 * (1. - smoothstep(-5., 4.5, vA.y))); // haze off the water
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -8;
  return m;
}

// Harbour: flat water with hard glints that drift
function harbour(T, K) {
  const m = new THREE.Mesh(new THREE.RingGeometry(30, 210, 48, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uC: { value: col(K.water) }, uG: { value: col(K.glint) }, uSky: { value: col(T.skyLow) }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC, uG, uSky; uniform float uT; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      void main(){
        float r = length(vP.xz), a = atan(vP.x, -vP.z) * 57.3, row = floor(log(r) * 26.);
        float x = a * .55 + hash(vec2(row, 1.)) * 9. + uT * (.05 + .1 * hash(vec2(row, 2.))), h = hash(vec2(floor(x), row));
        float s = step(.62, h) * step(abs(fract(x) - .5), .1 + h * .34) * step(.35, fract(log(r) * 26.));
        gl_FragColor = vec4(mix(mix(uC, uSky, smoothstep(90., 200., r) * .5), uG, s * .7), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.position.set(0, -14, 6); m.renderOrder = -8;
  return m;
}

// ---------- rooftop ----------
const ROWS = 4, TIER = 0.82, RISE = 0.46, FIRST = 4.35, Z0 = -5.6, Z1 = 7.7; // the stands
function rooftop(T, K, id) {
  const k = kit(), sign = kit(), rnd = seeded(21), dk = (c, t = 0.3) => mix(c, INK, t), night = id === 'night';
  // deck in broad planks; not outlined, so it goes in the unlit kit
  for (let i = 0; i < 26; i++) { const x = -13 + i; sign.poly([[x, -0.16, 17], [x + 1, -0.16, 17], [x + 1, -0.16, -10], [x, -0.16, -10]], i % 2 ? K.deck : K.deck2); }
  for (const s of [-1, 1]) sign.poly([[s * 3.3, -0.155, 11], [s * 3.95, -0.155, 11], [s * 3.95, -0.155, -10], [s * 3.3, -0.155, -10]], mix(K.deck2, INK, 0.28)); // shade along the court plinth
  k.box(W + 0.5, 0.17, L + 0.5, mix(T.floor2, INK, 0.35), 0, -0.1, L / 2);
  // parapet and rail
  for (const [x, z, w, d] of [[0, -10, 26.4, 0.35], [-13, 3.5, 0.35, 27], [13, 3.5, 0.35, 27], [0, 17, 26.4, 0.35]]) { k.box(w, 0.85, d, K.wallBox, x, 0.25, z); k.box(w + 0.1, 0.12, d + 0.12, K.trim, x, 0.73, z); }

  // stands
  for (const s of [-1, 1]) for (let i = 0; i < ROWS; i++) {
    const h = 0.12 + (i + 1) * RISE, x = s * (FIRST + i * TIER);
    k.box(TIER, h, Z1 - Z0, i % 2 ? K.riser : mix(K.riser, T.frame, 0.16), x, h / 2 - 0.16, (Z0 + Z1) / 2);
    k.box(TIER * 0.56, 0.07, Z1 - Z0 - 0.1, K.seat, x + s * 0.1, h - 0.13, (Z0 + Z1) / 2);
  }
  for (const s of [-1, 1]) { const x = s * (FIRST + ROWS * TIER - 0.3); k.bar([x, 3, Z0], [x, 3, Z1], 0.07, T.frame); for (let z = Z0; z <= Z1; z += 3) k.bar([x, 0, z], [x, 3, z], 0.06, T.frame); }

  for (const s of [-1, 1]) for (const z of [Z0 - 0.06, Z1 + 0.06]) {
    const x = s * (FIRST + (ROWS - 1) * TIER / 2), w = ROWS * TIER + 0.1; k.box(w, 1.15, 0.12, K.trim, x, 0.4, z); k.box(w + 0.08, 0.1, 0.18, T.frame, x, 1, z);
    for (let i = 0; i < 6; i++) { const a = x - w / 2 + 0.2 + i * 0.52; sign.poly([[a, 0.0, z + 0.08], [a + 0.2, 0.0, z + 0.08], [a + 0.42, 0.42, z + 0.08], [a + 0.2 + 0.02, 0.42, z + 0.08]], mix(K.trim, T.frame, 0.55)); sign.poly([[a + 0.22, 0.42, z + 0.08], [a + 0.42, 0.42, z + 0.08], [a + 0.2, 0.84, z + 0.08], [a, 0.84, z + 0.08]], mix(K.trim, T.frame, 0.55)); }
  }
  // light masts at the front corners
  for (const s of [-1, 1]) {
    const x = s * 4.75, z = -1.6; k.tube(0.07, 0.1, 7.4, T.frame, x, 3.6, z, 8); k.box(1.5, 0.95, 0.2, dk(T.frame, 0.55), x - s * 0.1, 7.2, z + 0.1, -s * 0.35);
    for (let i = 0; i < 6; i++) { const px = (i % 3 - 1) * 0.44, py = 7.42 - Math.floor(i / 3) * 0.44, c = Math.cos(-s * 0.35), n = Math.sin(-s * 0.35); sign.add(new THREE.CircleGeometry(0.17, 12), night ? '#ffffff' : mix(T.frame, T.skyLow, 0.5), x - s * 0.1 + px * c + 0.12 * n, py, z + 0.1 - px * n + 0.12 * c, 0, -s * 0.35); }
  }
  // stair huts behind the stands
  const hut = (x, z, w, h, d) => { k.box(w, h, d, K.wallBox, x, h / 2 - 0.16, z); k.box(w + 0.3, 0.16, d + 0.3, K.trim, x, h - 0.1, z); k.box(0.8, 1.7, 0.06, K.wood, x - w * 0.18, 0.7, z + d / 2 + 0.02); };
  hut(-9.7, -6.6, 3.6, 3.1, 3); hut(9.9, -6.8, 3.4, 3.7, 3);
  // water tank on legs
  for (const [x, z] of [[-10.6, -7.4], [-8.8, -7.4], [-10.6, -5.8], [-8.8, -5.8]]) k.bar([x, 3, z], [x, 3.9, z], 0.14, dk(K.tank, 0.4));
  k.tube(1.25, 1.25, 1.75, K.tank, -9.7, 4.75, -6.6, 16); k.tube(0.2, 1.36, 0.45, mix(K.tank, T.frame, 0.35), -9.7, 5.85, -6.6, 16); for (const y of [4.3, 5.2]) k.tube(1.3, 1.3, 0.09, dk(K.tank, 0.25), -9.7, y, -6.6, 16);
  for (const x of [-9.95, -9.45]) k.bar([x, 3, -5.3], [x, 5.7, -5.3], 0.05, T.frame); for (let y = 3.3; y < 5.6; y += 0.32) k.bar([-9.95, y, -5.3], [-9.45, y, -5.3], 0.04, T.frame);
  // television aerials
  const aerial = (x, y, z, ry) => { k.bar([x, y, z], [x, y + 2.2, z], 0.05, dk(T.frame)); const c = Math.cos(ry), n = Math.sin(ry); k.bar([x - c * 0.8, y + 2.1, z - n * 0.8], [x + c * 0.8, y + 2.1, z + n * 0.8], 0.04, dk(T.frame)); for (let i = 0; i < 6; i++) { const q = -0.75 + i * 0.3, l = 0.5 - i * 0.05; k.bar([x + c * q, y + 2.1 - l, z + n * q], [x + c * q, y + 2.1 + l, z + n * q], 0.03, dk(T.frame)); } };
  aerial(10.9, 3.6, -7.4, 0.3); aerial(-8.3, 3, -7.8, -0.4); aerial(8.9, 3.6, -7.6, -0.2);
  // air-conditioning units, one stack by the huts and one near the court
  const aircon = (x, y, z, ry = 0) => { k.box(0.95, 0.7, 0.42, mix(T.frame, K.wallBox, 0.4), x, y + 0.35, z, ry); const n = [Math.sin(ry), Math.cos(ry)]; k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 14).rotateX(Math.PI / 2), dk(T.frame, 0.6), x + n[0] * 0.22 - n[1] * 0.14, y + 0.35, z + n[1] * 0.22 + n[0] * 0.14, 0, ry); k.add(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8).rotateX(Math.PI / 2), T.frame, x + n[0] * 0.23 - n[1] * 0.14, y + 0.35, z + n[1] * 0.23 + n[0] * 0.14, 0, ry); };
  aircon(-7.1, -0.16, -7.4); aircon(-6.05, -0.16, -7.4); aircon(-6.6, 0.55, -7.4); aircon(10.9, 1.6, -5.05); aircon(7.3, -0.16, -7.2, -0.2);
  // plants: pots with a few big leaves or a clipped ball
  const plant = (x, z, s = 1, round = false) => {
    k.tube(0.24 * s, 0.17 * s, 0.36 * s, T.tin, x, 0.02 * s, z, 9);
    if (round) { k.add(new THREE.IcosahedronGeometry(0.36 * s, 1), K.leaf, x, 0.5 * s, z); return; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + x, l = (0.75 + rnd() * 0.35) * s; k.add(new THREE.ConeGeometry(0.1 * s, l, 4).translate(0, l / 2, 0), i % 2 ? K.leaf : K.leaf2, x, 0.16 * s, z, Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); }
  };
  plant(-3.68, -0.6, 0.6); plant(3.68, -0.6, 0.62, true); plant(-5.6, 9.6, 1.2); plant(5.5, 9.7, 1.2, true); plant(-8.3, -4.2, 1.6); plant(8.4, -4.6, 1.5); plant(11.6, 4, 1.5, true); plant(-11.6, 5, 1.6);
  // neon signs in invented words
  const board = (x, y, z, w, h, ry, word, c, vertical) => {
    const n = [Math.sin(ry), Math.cos(ry)], back = night ? '#140f3c' : dk(K.trim, 0.45), tube = (o, t, cc) => { const g = new THREE.Shape([[-w / 2 + o, -h / 2 + o], [w / 2 - o, -h / 2 + o], [w / 2 - o, h / 2 - o], [-w / 2 + o, h / 2 - o]].map(p => new THREE.Vector2(...p))), i = o + t; g.holes.push(new THREE.Path([[-w / 2 + i, -h / 2 + i], [-w / 2 + i, h / 2 - i], [w / 2 - i, h / 2 - i], [w / 2 - i, -h / 2 + i]].map(p => new THREE.Vector2(...p)))); sign.add(new THREE.ShapeGeometry(g), cc, x + n[0] * 0.13, y, z + n[1] * 0.13, 0, ry); };
    k.box(w, h, 0.22, back, x, y, z, ry); tube(0.09, 0.06, c); letter(sign, word, vertical ? w * 0.52 : h * 0.5, night ? mix(c, '#ffffff', 0.55) : T.frame, x + n[0] * 0.13, y, z + n[1] * 0.13, { ry, vertical });
  };
  board(7.7, 4.4, -6.2, 0.95, 3.6, -0.15, 'KITSO', T.tin, true); board(10.2, 4.55, -6.2, 2.7, 1.05, -0.15, 'HOKNI', T.accent); board(-7.5, 4.1, -6.8, 0.9, 3.4, 0.2, 'NOSHI', T.accent, true);
  // bunting between the masts frames the top of the picture; bulbs at night
  const hang = t => 6.55 - Math.sin(t * Math.PI) * 0.85, flags = [T.tin, T.accent, T.frame, mix(T.floor, T.frame, 0.35)];
  for (let i = 0; i < 26; i++) {
    const a = i / 26, b = (i + 1) / 26, x0 = -4.7 + a * 9.4, x1 = -4.7 + b * 9.4, y0 = hang(a), y1 = hang(b), z = -1.4;
    sign.poly([[x0, y0 - 0.014, z], [x1, y1 - 0.014, z], [x1, y1 + 0.014, z], [x0, y0 + 0.014, z]], night ? '#0c0f3a' : dk(T.frame));
    if (night) sign.add(new THREE.CircleGeometry(0.075, 10), i % 2 ? '#ffe9a0' : T.accent, (x0 + x1) / 2, (y0 + y1) / 2 - 0.09, z);
    else sign.poly([[x0 + 0.03, y0, z], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.36, z], [x1 - 0.03, y1, z]], flags[i % 4]);
  }

  // washing between two poles, on its own so it can swing
  const wash = kit();
  for (const z of [-1.8, 3.4]) k.bar([9.4, 0, z], [9.4, 4.1, z], 0.08, K.wood);
  wash.bar([0, 0, -2.6], [0, 0, 2.6], 0.03, dk(T.frame));
  const garment = (z, w, h, c, kind) => { const p = kind === 'shirt' ? [[-w * 0.3, 0], [w * 0.3, 0], [w * 0.62, -h * 0.16], [w * 0.5, -h * 0.36], [w * 0.32, -h * 0.28], [w * 0.32, -h], [-w * 0.32, -h], [-w * 0.32, -h * 0.28], [-w * 0.5, -h * 0.36], [-w * 0.62, -h * 0.16]] : [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]]; wash.add(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(a => new THREE.Vector2(...a))), { depth: 0.04, bevelEnabled: false }), c, 0, 0, z, 0, Math.PI / 2); };
  garment(-2, 0.95, 1, K.clothes[1], 'shirt'); garment(-0.95, 0.8, 1.25, K.clothes[0]); garment(0.05, 0.9, 0.95, K.clothes[2], 'shirt'); garment(1, 0.7, 0.8, K.clothes[3]); garment(1.95, 0.95, 1.05, K.clothes[5], 'shirt');
  const washing = new THREE.Group(); washing.position.set(9.4, 3.95, 0.8); washing.add(wash.mesh(toon('#ffffff', { vertexColors: true })), wash.ink(0.03));
  return { solid: k, flat: sign, washing };
}

// Hard-edged floodlight cones, night only
function beams(T) {
  const P = [], C = [], I = [], c = col(T.light);
  for (const s of [-1, 1]) for (const [x0, x1, dz] of [[-2.4, 0.6, 6.5], [0.2, 2.9, 3.2]]) { const o = P.length / 3; for (const a of [0.2, 0.2, 0, 0]) C.push(c.r, c.g, c.b, a); P.push(s * 4.95, 7.3, -1.45, s * 4.35, 7.0, -1.45, s * x0 * -1, 0.02, dz, s * x1 * -1, 0.02, dz); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 4;
  return m;
}

// ---------- crowd ----------
// Each hair style is one instanced mesh. Everything they do happens in the vertex shader.
const crowdVertex = `
  attribute float aPart, aArm, aHead; attribute vec4 iPos, iLook; attribute vec3 iSkin, iShirt, iHair;
  uniform float uT, uCheer, uClap, uOoh, uInk; uniform vec3 uBall, uSun, uTrim; varying vec3 vC; varying float vL;
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main(){
    vec3 p = position + normal * uInk, n = normal; float s = iLook.x, ph = s * 6.283, yaw = iPos.w;
    float fan = step(.45, s), cheer = uCheer * mix(.55, 1., fan);
    float idle = step(.86, fract(s * 7.3)) * smoothstep(.2, .6, sin(uT * .7 + ph * 3.)); // now and then someone waves
    if (abs(aArm) > .5) { // arms hang from the shoulder and swing up to wave, or forward to clap
      vec3 q = vec3(aArm * .15, .4, 0.); p -= q;
      float up = max(cheer, max(idle * step(0., aArm), uOoh * .62));
      float a = aArm * mix(.32, 2.75 + sin(uT * 11. + ph) * .3, up);
      p.xy = rot(a) * p.xy; n.xy = rot(a) * n.xy;
      float c = uClap * (1. - up); p.yz = rot(-1.25 * c) * p.yz; n.yz = rot(-1.25 * c) * n.yz;
      float in1 = aArm * c * (.35 + .3 * sin(uT * 17. + ph)); p.xz = rot(in1) * p.xz;
      p += q;
    }
    if (aHead > .5) { // heads follow the ball
      vec3 d = uBall - iPos.xyz; float turn = atan(d.x, d.z) - yaw; turn = clamp(atan(sin(turn), cos(turn)), -1.1, 1.1);
      p.y -= .5; if (aPart > 4.5 && aPart < 5.5) p.y = .025 + (p.y - .025) * (1. + 2.6 * max(uOoh, uCheer * .7));
      float nod = .1 * uOoh; p.yz = rot(nod) * p.yz; p.xz = rot(-turn) * p.xz; n.xz = rot(-turn) * n.xz; p.y += .5;
    }
    p.y *= 1. + .02 * sin(uT * 2.3 + ph) + .09 * uOoh;
    p *= iLook.y; p.x += sin(uT * 1.3 + ph) * .015 * p.y;
    p.xz = rot(-yaw) * p.xz; n.xz = rot(-yaw) * n.xz;
    float hop = abs(sin(uT * (6.5 + s * 2.) + ph)); p.y += hop * hop * .26 * cheer * iLook.y;
    p += iPos.xyz;
    vC = aPart < .5 ? iSkin : aPart < 1.5 ? iShirt : aPart < 2.5 ? iHair : aPart < 5.5 ? vec3(.02, .012, .04) : uTrim;
    vL = dot(normalize(n), uSun);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
function personParts(style) {
  const list = [], put = (g, part, arm = 0, head = 0) => { list.push([g.index ? g.toNonIndexed() : g, part, arm, head]); };
  put(new THREE.CylinderGeometry(0.13, 0.21, 0.5, 7, 1, true).translate(0, 0.2, 0), 1);
  for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(0.066, 0.056, 0.3, 4, 1, true).translate(s * 0.15, 0.27, 0), 1, s); put(new THREE.OctahedronGeometry(0.075, 0).translate(s * 0.15, 0.09, 0), 0, s); }
  put(new THREE.SphereGeometry(0.23, 8, 6).translate(0, 0.62, 0), 0, 0, 1);
  const cap = (r, to, z = -0.02) => new THREE.SphereGeometry(r, 8, 3, 0, TAU, 0, to).rotateX(-0.42).translate(0, 0.635, z);
  if (style === 0) put(cap(0.262, 1.72), 2, 0, 1);
  if (style === 1) { put(cap(0.262, 1.75), 2, 0, 1); put(new THREE.CylinderGeometry(0.25, 0.28, 0.26, 6, 1, true, Math.PI * 0.5, Math.PI).translate(0, 0.52, -0.01), 2, 0, 1); }
  if (style === 2) { put(cap(0.26, 1.65), 2, 0, 1); put(new THREE.IcosahedronGeometry(0.12, 0).translate(0, 0.93, -0.08), 2, 0, 1); }
  if (style === 3) { put(cap(0.255, 1.5), 6, 0, 1); put(new THREE.BoxGeometry(0.26, 0.03, 0.2).translate(0, 0.7, 0.29), 6, 0, 1); }
  const solid = list.length; // the face below is left out of the ink hull
  for (const s of [-1, 1]) put(new THREE.CircleGeometry(0.036, 8).scale(1, 1.6, 1).rotateY(s * 0.36).translate(s * 0.085, 0.6, 0.222), 3, 0, 1);
  put(new THREE.CircleGeometry(0.036, 6).scale(1.3, 0.5, 1).rotateX(0.3).translate(0, 0.525, 0.222), 5, 0, 1);
  return { list, solid };
}
function personGeometry(parts, smooth) {
  const P = [], N = [], A = [], R = [], H = [];
  for (const [g, part, arm, head] of parts) {
    const p = g.attributes.position; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), v = new THREE.Vector3(), n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); P.push(v.x, v.y, v.z);
      if (smooth) { v.sub(c).normalize(); N.push(v.x, v.y, v.z); } else N.push(n.getX(i), n.getY(i), n.getZ(i));
      A.push(part); R.push(arm); H.push(head);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  for (const [name, a, s] of [['position', P, 3], ['normal', N, 3], ['aPart', A, 1], ['aArm', R, 1], ['aHead', H, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
  return g;
}
function crowd(T, K, sun) {
  const rnd = seeded(77), people = [[], [], [], []], pick = a => a[Math.floor(rnd() * a.length)];
  for (const s of [-1, 1]) for (let i = 0; i < ROWS; i++) for (let z = Z0 + 0.5 + (i % 2) * 0.36; z < Z1 - 0.3; z += 0.76) {
    if (rnd() < 0.18) continue;
    people[Math.floor(rnd() * 4)].push({ x: s * (FIRST + 0.02 + i * TIER) + (rnd() - 0.5) * 0.12, y: (i + 1) * RISE + 0.02, z: z + (rnd() - 0.5) * 0.18, yaw: -s * (Math.PI / 2 - 0.5) + (rnd() - 0.5) * 0.4, seed: rnd(), size: 0.94 + rnd() * 0.24, skin: pick(SKIN), shirt: pick(K.clothes), hair: pick(HAIR) });
  }
  const shared = { uT: { value: 0 }, uCheer: { value: 0 }, uClap: { value: 0 }, uOoh: { value: 0 }, uBall: { value: new THREE.Vector3(0, 1, 2) }, uSun: { value: sun }, uTrim: { value: col(K.cap) }, uTint: { value: col(K.crowd) }, uShade: { value: col(K.crowdShade) } };
  const skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...shared, uInk: { value: 0 } }, vertexShader: crowdVertex, fragmentShader: `uniform vec3 uTint, uShade; varying vec3 vC; varying float vL; void main(){ gl_FragColor = vec4(vC * mix(mix(uShade, uTint * vec3(.86, .6, .56), smoothstep(.1, .45, vC.r - vC.b)), uTint, step(.05, vL)), 1.);
    #include <colorspace_fragment>
  }` });
  const ink = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...shared, uInk: { value: 0.02 }, uC: { value: col(INK) } }, vertexShader: crowdVertex, fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.);
    #include <colorspace_fragment>
  }` });
  const group = new THREE.Group(), c = new THREE.Color();
  people.forEach((list, style) => {
    const { list: parts, solid } = personParts(style), rows = { iPos: [], iLook: [], iSkin: [], iShirt: [], iHair: [] };
    for (const p of list) { rows.iPos.push(p.x, p.y, p.z, p.yaw); rows.iLook.push(p.seed, p.size, 0, 0); for (const [n, v] of [['iSkin', p.skin], ['iShirt', p.shirt], ['iHair', p.hair]]) { c.set(v); rows[n].push(c.r, c.g, c.b); } }
    for (const [g, m] of [[personGeometry(parts, false), skin], [personGeometry(parts.slice(0, solid), true), ink]]) {
      for (const n in rows) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(rows[n]), n === 'iPos' || n === 'iLook' ? 4 : 3));
      g.instanceCount = list.length; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; group.add(mesh);
    }
  });
  return { group, u: shared };
}

// ---------- assembly ----------
export function createStage(scene, themeId) {
  let root, id, live, time = 0;
  const mood = { cheer: 0, clap: 0, ooh: 0 }, hold = { cheer: 0, clap: 0, ooh: 0 };

  function clear() {
    if (!root) return;
    scene.remove(root);
    // toon and ink materials are shared through toon.js, so they stay
    root.traverse(o => { o.geometry?.dispose(); if (!o.userData.ink && (o.material?.isShaderMaterial || o.material?.isMeshBasicMaterial)) o.material.dispose(); });
  }
  function setTheme(next) {
    if (next === id) return;
    clear(); id = next; root = new THREE.Group();
    const T = THEMES[id], K = LOOK[id], sunDir = new THREE.Vector3(...K.sun).normalize();
    const key = new THREE.DirectionalLight(T.light, K.key), fill = new THREE.AmbientLight(K.fillCol, K.fill); key.position.copy(sunDir).multiplyScalar(20);
    const dome = sky(T, K, id), cloud = clouds(T, K), town = city(T, K, id), sea = harbour(T, K), roof = rooftop(T, K, id), rail = frame(T), fans = crowd(T, K, sunDir);
    const solid = roof.solid.mesh(toon('#ffffff', { vertexColors: true })), solidInk = roof.solid.ink(0.032), rails = rail.mesh(toon('#ffffff', { vertexColors: true })), railInk = rail.ink(0.02);
    root.add(key, fill, dome, cloud, town, sea, solid, solidInk, roof.flat.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), roof.washing, rails, railInk, court(T, K, id), glass(T, K), fans.group);
    if (id === 'night') root.add(beams(T));
    scene.background = col(T.skyLow); scene.add(root);
    live = { dome, cloud, town, sea, washing: roof.washing, fans };
  }

  setTheme(themeId);
  return {
    setTheme,
    update(dt, ball) {
      time += dt;
      const u = live.fans.u; u.uT.value = time;
      for (const k in mood) { hold[k] -= dt; mood[k] += ((hold[k] > 0 ? 1 : 0) - mood[k]) * Math.min(1, dt * (hold[k] > 0 ? 9 : 3.5)); }
      u.uCheer.value = mood.cheer; u.uClap.value = mood.clap; u.uOoh.value = mood.ooh;
      if (ball) u.uBall.value.lerp(ball, Math.min(1, dt * 7));
      live.cloud.rotation.y = Math.sin(time * 0.006) * 0.05;
      live.dome.material.uniforms.uT.value = live.town.material.uniforms.uT.value = live.sea.material.uniforms.uT.value = time;
      live.washing.rotation.z = Math.sin(time * 1.3) * 0.12 + Math.sin(time * 2.1) * 0.05 + 0.08;
    },
    react(kind) { hold[kind] = { ooh: 0.7, clap: 1.8, cheer: 2.6 }[kind] || 0; },
    dispose() { clear(); cloudTex?.dispose(); cloudTex = null; scene.background = null; },
  };
}
