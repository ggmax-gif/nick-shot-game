// Ball, trail, timing ring and every hit effect. Flat shapes with ink edges, drawn in shaders from
// pooled quads: buffers are allocated once and nothing is created while a rally runs.
import * as THREE from 'three';
import { COURT, BALL_R, BOUNCE, BALL_COLOR, CAST, INK, RING_AT } from './const.js';
import { CLEAR, CALL } from './sim.js';

const G = 9.8, TAU = Math.PI * 2;
const HOT = '#c8ff2e';            // the "now" colour of the timing ring
const DRAWN = 0.034, FAR = 0.0042;   // drawn radius of the ball (a real one is 0.02), and the least per metre of distance: about 3 px on a phone
const AIR = '#ffa62b';            // the ring of a volley
const LAST = '#ff4fa0';           // the ring of a ball dying in the nick: only a perfect hit saves it
const RING = 0.07;                // target ring radius as a share of the half screen height
const CLOSING = 2.6;              // how fast the outer ring closes, in target radii per second (constant, so the rhythm can be learnt)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const OUT = '\n#include <colorspace_fragment>\n';
const col = c => new THREE.Color(c);

// ---------- pooled sprites ----------
const KIND = { ring: 0, star: 1, puff: 2, sparkle: 3, lines: 4, dent: 5, shard: 6 };
const PLANE = { view: 0, floor: 1, front: 2, side: 3 };
const spriteVertex = `
  attribute vec3 iPos, iCol; attribute vec4 iForm; attribute vec2 iMode; varying vec2 vU; varying vec3 vC, vI;
  void main(){
    float c = cos(iForm.y), s = sin(iForm.y); vec2 q = mat2(c, s, -s, c) * position.xy * iForm.x; vec4 v;
    if (iMode.x < .5) { v = viewMatrix * vec4(iPos, 1.); v.xy += q; }
    else v = viewMatrix * vec4(iPos + (iMode.x < 1.5 ? vec3(q.x, 0., -q.y) : iMode.x < 2.5 ? vec3(q, 0.) : vec3(0., q.y, q.x)), 1.);
    vU = position.xy; vC = iCol; vI = vec3(iForm.zw, iMode.y); gl_Position = projectionMatrix * v;
  }`;
// Every kind sets d (> 0 inside the shape) and core (> 0 in its bright middle); the ink line is drawn just outside.
const spriteFragment = `
  uniform vec3 uInk; varying vec2 vU; varying vec3 vC, vI;
  float hash(float n){ return fract(sin(n * 127.1) * 43758.5); }
  void main(){
    float k = vI.x, p = vI.y, s = vI.z, r = length(vU), a = atan(vU.y, vU.x) + 3.14159, d = -1., core = -1., ink = .05; vec3 c = vC;
    float pop = 1. - pow(1. - min(p / .22, 1.), 3.);
    if (k < .5) { float R = .2 + .68 * (1. - pow(1. - p, 3.)), h = .1 * (1. - p); d = h - abs(r - R); core = h * .4 - abs(r - R); ink = .045 * (1. - p); }
    else if (k < 1.5 || (k > 4.5 && k < 5.5)) {
      bool dent = k > 4.5; float n = dent ? 8. : 13., q = a / ${TAU.toFixed(5)} * n, i = floor(q), f = abs(fract(q) - .5) * 2.;
      float len = mix(.5, .94, hash(i + s * 13.)) * pop, R = mix(len, (dent ? .22 : .36) * pop, pow(f, .55));
      d = R - r; core = R * .58 - r;
      if (dent) { d *= 1. - smoothstep(.75, 1., p) ; d -= smoothstep(.75, 1., p) * .5; c = mix(uInk, vC, .25); core = R * .55 - r - .03; }
      else { float hole = smoothstep(.3, .95, p) * .97 * mix(1., .8, f); d = min(d, r - hole + step(hole, .001)) - smoothstep(.75, 1., p) * .12; }
    }
    else if (k < 2.5) { // smoke is eaten away from one side instead of fading
      float R = .74 + .1 * abs(sin(a * 2.5 + s * 9.)); float b = 6.283 * s; vec2 o = vec2(cos(b), sin(b)) * mix(1.9, .1, p * p);
      d = min(R - r, length(vU - o) - .86 * smoothstep(.1, .9, p)); core = -length(vU - vec2(-.18, .22)) + R * .72; ink = .08;
    }
    else if (k < 3.5) { float R = .92 * sin(min(p * 1.25, 1.) * 3.14159); d = R - pow(sqrt(abs(vU.x)) + sqrt(abs(vU.y)), 2.); core = d - .18; ink = .1; }
    else if (k < 4.5) {
      float n = 20., q = a / ${TAU.toFixed(5)} * n, i = floor(q), h = hash(i + s * 31.), e = 1. - pow(1. - p, 2.5);
      float r0 = mix(.3, .96, e), r1 = r0 + (1. - r0) * mix(.5, 1., h), w = .034 * (.4 + h) * (1. - p);
      d = h < .3 ? -1. : min(w * smoothstep(r1, r0, r) - abs(fract(q) - .5) * ${(TAU / 20).toFixed(4)} * r, min(r - r0, r1 - r)); core = d - .008; ink = .012;
    }
    else { d = (1. - abs(vU.x) / .95 - abs(vU.y) / .2) * .18; core = d - .07; ink = .06; }
    float w = max(k > 3.5 && k < 4.5 ? fwidth(r) : fwidth(d), .0005); ink = max(ink, w * 1.2);
    float al = smoothstep(-ink - w, -ink, d); if (al < .01) discard;
    vec3 lit = k > 1.5 && k < 2.5 ? vC : mix(vC, vec3(1.), .8); if (k > 1.5 && k < 2.5) c = vC * vec3(.66, .68, .82); if (k > 4.5 && k < 5.5) lit = vC;
    c = mix(c, lit, smoothstep(-w, w, core)); c = mix(uInk, c, smoothstep(-w * .5, w * .5, d));
    gl_FragColor = vec4(c, al);${OUT}}`;

function spritePool(max, onTop) {
  const g = new THREE.InstancedBufferGeometry(), attr = {};
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [n, s] of [['iPos', 3], ['iCol', 3], ['iForm', 4], ['iMode', 2]]) { attr[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); attr[n].setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, attr[n]); }
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !onTop, side: THREE.DoubleSide, uniforms: { uInk: { value: col(INK) } }, vertexShader: spriteVertex, fragmentShader: spriteFragment }));
  mesh.frustumCulled = false; mesh.renderOrder = onTop ? 30 : 6; mesh.visible = false;
  const list = Array.from({ length: max }, () => ({ on: false, kind: 0, plane: 0, age: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: 1, s1: 1, rot: 0, spin: 0, seed: 0, c: new THREE.Color() }));
  let next = 0;
  return {
    mesh,
    // Takes the oldest slot and returns it, so the caller can set the few extra fields it needs
    put(kind, plane, x, y, z, s0, s1, life, color, delay = 0) {
      const p = list[next]; next = (next + 1) % max;
      p.on = true; p.kind = kind; p.plane = plane; p.age = -delay; p.life = life; p.x = x; p.y = y; p.z = z; p.s0 = s0; p.s1 = s1; p.c.set(color);
      p.vx = p.vy = p.vz = p.g = p.drag = p.spin = 0; p.seed = (next * 0.618) % 1; p.rot = p.seed * TAU;
      return p;
    },
    update(dt) {
      let n = 0; const P = attr.iPos.array, C = attr.iCol.array, F = attr.iForm.array, M = attr.iMode.array;
      for (const p of list) {
        if (!p.on) continue;
        p.age += dt; if (p.age >= p.life) { p.on = false; continue; } if (p.age < 0) continue;
        const k = 1 - p.drag * dt, t = p.age / p.life; p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt; if (p.g && p.y < 0.05) { p.y = 0.05; p.vy *= -0.4; }
        P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z; C[n * 3] = p.c.r; C[n * 3 + 1] = p.c.g; C[n * 3 + 2] = p.c.b;
        F[n * 4] = mix(p.s0, p.s1, 1 - (1 - t) * (1 - t)); F[n * 4 + 1] = p.rot; F[n * 4 + 2] = p.kind; F[n * 4 + 3] = t; M[n * 2] = p.plane; M[n * 2 + 1] = p.seed; n++;
      }
      g.instanceCount = n; mesh.visible = n > 0;
      if (n) for (const a in attr) attr[a].needsUpdate = true;
    },
    clear() { for (const p of list) p.on = false; g.instanceCount = 0; mesh.visible = false; },
  };
}

// ---------- single meshes ----------
const quad = () => new THREE.PlaneGeometry(2, 2);
function flat(geometry, uniforms, vertexShader, fragmentShader, order, opts = {}) {
  const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms, vertexShader, fragmentShader, ...opts }));
  m.renderOrder = order; m.frustumCulled = false; m.visible = false;
  return m;
}

function makeBall() {
  const geo = new THREE.SphereGeometry(1, 20, 14), root = new THREE.Group();
  const skin = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uC: { value: col(BALL_COLOR) }, uS: { value: col('#a9b6d6') }, uDot: { value: col('#ffae00') }, uSpin: { value: 0 }, uR: { value: 1 } },
    vertexShader: 'uniform float uR; varying vec3 vN; varying vec2 vP; void main(){ vN = normalMatrix * normal; vP = (mat3(modelViewMatrix) * position).xy / uR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // two yellow dots, as on a match ball, always turned to the camera so they show at this size
    fragmentShader: `uniform vec3 uC, uS, uDot; uniform float uSpin; varying vec3 vN; varying vec2 vP; void main(){ float l = dot(normalize(vN), vec3(-.45, .75, .48)), w = fwidth(l); vec3 c = mix(uS, uC, smoothstep(-.3 - w, -.3 + w, l)); vec2 a = vec2(cos(uSpin), sin(uSpin)) * .43; float e = min(length(vP - a), length(vP + a)), f = fwidth(e) * .6; c = mix(uDot, c, smoothstep(.34 - f, .34 + f, e)); gl_FragColor = vec4(c, 1.);${OUT}}`,
  }));
  const ink = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
  skin.renderOrder = ink.renderOrder = 12; skin.frustumCulled = ink.frustumCulled = false; root.add(ink, skin); root.visible = false;
  return { root, skin, ink };
}

const N = 40; // trail samples
function makeTrail() {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), at = new Float32Array(N * 4), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aT', new THREE.BufferAttribute(at, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const mesh = flat(g, { uA: { value: col('#ffffff') }, uB: { value: col(BALL_COLOR) }, uInk: { value: col(INK) }, uLine: { value: 0 } },
    'attribute vec2 aT; varying vec2 vT; void main(){ vT = aT; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    // the tail splits into strands of different length, like a dry brush
    `uniform vec3 uA, uB, uInk; uniform float uLine; varying vec2 vT;
     float hash(float n){ return fract(sin(n * 91.7) * 43758.5); }
     void main(){
       float t = vT.x, s = vT.y, h = 1. - t * t, lane = floor((s + 1.) * 3.5), cut = .42 + .58 * hash(lane + 2.), d = min(h - abs(s), (cut - t) * 1.6), w = max(fwidth(s), .001);
       float a = smoothstep(0., w, d); if (a < .01) discard;
       vec3 c = mix(uB, uA, smoothstep(-w, w, h * .5 - abs(s) - t * .25)); c = mix(uInk, c, max(1. - uLine, smoothstep(.24 * h, .24 * h + w, h - abs(s))));
       gl_FragColor = vec4(c, a);${OUT}}`, 10);
  return { mesh, pos, at, g, s: Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, w: 0, t: 0 })), n: 0, head: 0 };
}

export function createFx(scene) {
  const root = new THREE.Group(); scene.add(root);
  const under = spritePool(72, false), over = spritePool(56, true), ball = makeBall(), trail = makeTrail();

  // floor shadow: a dark disc that shrinks with height inside a pale ring that never disappears
  const shadow = flat(quad().rotateX(-Math.PI / 2), { uH: { value: 0 }, uInk: { value: col('#0a0820') } }, 'varying vec2 vU; void main(){ vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `uniform float uH; uniform vec3 uInk; varying vec2 vU; void main(){ float r = length(vU), w = fwidth(r), R = mix(.74, .4, uH); float a = 1. - smoothstep(R - w, R + w, r), q = smoothstep(.1 + w, .1, abs(r - .86)) * smoothstep(.02, .2, uH);
     gl_FragColor = vec4(mix(uInk, vec3(1.), step(R + w, r)), max(a * .62, q * .8));${OUT}}`, 7);
  const drop = flat(quad(), { uTop: { value: 1 }, uW: { value: 0.01 } }, 'uniform float uTop, uW; varying vec2 vU; void main(){ vec4 v = viewMatrix * vec4(modelMatrix[3].x, (position.y * .5 + .5) * uTop, modelMatrix[3].z, 1.); v.x += position.x * uW; vU = vec2(position.x, (position.y * .5 + .5) * uTop); gl_Position = projectionMatrix * v; }',
    `varying vec2 vU; void main(){ gl_FragColor = vec4(vec3(1.), .75 * step(fract(vU.y * 4.5), .55));${OUT}}`, 8);
  // where your shot will land
  const mark = flat(quad().rotateX(-Math.PI / 2), { uT: { value: 0 }, uC: { value: col('#ffffff') }, uInk: { value: col(INK) } }, 'varying vec2 vU; void main(){ vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `uniform float uT; uniform vec3 uC, uInk; varying vec2 vU;
     void main(){ float r = length(vU), a = atan(vU.y, vU.x) + uT * 2.4, seg = abs(fract(a / ${(TAU / 4).toFixed(5)}) - .5); float d = min(.075 - abs(r - .74), (.36 - seg) * r * 1.4); d = max(d, .13 - r); float w = fwidth(d), al = smoothstep(-.05 - w, -.05, d); if (al < .01) discard;
     gl_FragColor = vec4(mix(uInk, uC, smoothstep(-w, w, d)), al);${OUT}}`, 7);
  // timing ring: outer ring with arrowheads closing on a fixed target ring
  const ring = flat(quad(), { uR: { value: 3 }, uHot: { value: 0 }, uDim: { value: 0 }, uShow: { value: 0 }, uSize: { value: 1 }, uC: { value: col(HOT) }, uInk: { value: col(INK) }, uAir: { value: 0 }, uA: { value: col(AIR) } },
    'uniform float uSize; varying vec2 vU; void main(){ vU = position.xy * 3.7; vec4 v = viewMatrix * vec4(modelMatrix[3].xyz, 1.); v.xy += vU * uSize * -v.z; gl_Position = projectionMatrix * v; }',
    `uniform float uR, uHot, uDim, uShow, uAir; uniform vec3 uC, uInk, uA; varying vec2 vU;
     void main(){
       float r = length(vU), w = fwidth(r), target = mix(.085, .15, uHot) - abs(r - 1.), outer = -1.;
       target -= min(uAir, 1.) * (1. - uHot) * .2 * step(uAir > 1.5 ? .5 : .62, fract(atan(vU.y, vU.x) * (uAir > 1.5 ? .63662 : 1.59155))); // a volley: dashed, the last chance: four arcs, so neither depends on colour alone
       vec2 q = abs(vU); q = vec2(q.x + q.y, abs(q.x - q.y)) * .7071; // folds the four diagonals onto one arrowhead
       if (uShow > 0.) { outer = mix(.095, .13, uHot) - abs(r - uR); outer = max(outer, min(q.x - uR + .36, (uR - q.x)) * .55 - q.y * 1.); outer = max(outer, min(q.x - uR + .36, uR + .02 - q.x) > 0. ? (q.x - uR + .36) * .5 - q.y : -1.); }
       float d = max(target, outer), e = .075, a = smoothstep(-e - w, -e, d);
       vec3 c = mix(uInk, mix(mix(mix(vec3(1.), vec3(.78, .84, 1.), step(outer, target)), uA, min(uAir, 1.)), uC, uHot), smoothstep(-w, w, d));
       float fill = (1. - smoothstep(1. - w, 1. + w, r)) * mix(.12, .34, uHot); // light disc keeps the target readable over a busy background
       vec4 o = vec4(mix(mix(vec3(1.), uC, uHot), c, a), max(a, fill)); o.a *= mix(1., .5, uDim) * min(1., uShow * 4. + .85);
       if (o.a < .01) discard; gl_FragColor = o;${OUT}}`, 25, { depthTest: false });
  // aura flames: one quad per player, standing just behind the body
  const flames = [0, 1].map(() => flat(quad().translate(0, 0.8, 0), { uT: { value: 0 }, uP: { value: 0 }, uC: { value: col('#ffffff') }, uInk: { value: col(INK) } },
    'uniform float uP; varying vec2 vU; void main(){ vU = position.xy; vec4 v = viewMatrix * vec4(modelMatrix[3].xyz, 1.); v.xyz += vec3(position.x * mix(.62, .92, uP), 0., -.1) + (viewMatrix * vec4(0., .02 + (position.y + .2) * mix(.34, 1.3, uP), 0., 0.)).xyz; gl_Position = projectionMatrix * v; }',
    `uniform float uT, uP; uniform vec3 uC, uInk; varying vec2 vU;
     float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
     float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
     void main(){
       float t = floor(uT * 14.) / 14., y = (vU.y + .2) / 2., x = vU.x; // redrawn 14 times a second, like hand-drawn fire
       float d = -1.; // seven pointed tongues of changing height, joined at the foot
       for (int i = 0; i < 7; i++) { float n = float(i), c = (n - 3.) * .24, h = (.98 - c * c * .75) * mix(.42, 1., noise(vec2(n * 5.3, t * 3.2 + n))); d = max(d, h - pow(abs(x + .17 * sin(y * 5.5 - t * 8. + n * 1.7) * y - c) * 3.6, 1.35) - y); }
       d = min(d * .7, (y - .03 - .13 * vU.x * vU.x) * 5.);
       float w = fwidth(d) + .004, a = smoothstep(-.05 - w, -.05, d); if (a < .01) discard;
       vec3 c = mix(uC, mix(uC, vec3(1.), .55), smoothstep(.13 - w, .13 + w, d)); c = mix(c, vec3(1.), smoothstep(.3 - w, .3 + w, d)); c = mix(uInk, c, smoothstep(-w, w, d));
       gl_FragColor = vec4(c, a * mix(.9, 1., uP));${OUT}}`, 9));
  // full screen radial lines while a super shot is in flight
  const lines = flat(quad(), { uT: { value: 0 }, uAt: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uP: { value: 0 }, uFlash: { value: 0 }, uC: { value: col('#ffffff') }, uInk: { value: col(INK) } },
    'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    `uniform float uT, uAsp, uP, uFlash; uniform vec2 uAt; uniform vec3 uC, uInk; varying vec2 vU;
     float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
     float set(float a, float n, float f, float r, float lo){ float q = a * n, i = mod(floor(q), n), h = hash(vec2(i, f)); float r0 = mix(lo, lo + .55, hash(vec2(i, f + 9.))); return step(.52, h) * ((r - r0) * .11 * h - abs(fract(q) - .5) / n * 6.283 * r); }
     void main(){
       vec2 s = vec2(min(uAsp, 1.), 1. / max(uAsp, 1.)), v = (vU - uAt) * vec2(uAsp, 1.) / max(1., uAsp) ; float r = length(v) / max(s.x, s.y), a = atan(v.y, v.x) / 6.28318 + .5, f = floor(uT * 14.), lo = mix(1.2, .68, uP);
       float d1 = set(a, 90., f, r, lo), d2 = set(a, 54., f + 40., r, lo + .1);
       float a1 = smoothstep(0., .004, d1), a2 = smoothstep(0., .004, d2); vec3 c = mix(uC, vec3(1.), a2); float al = max(a1 * .92, a2 * .95) * uP;
       c = mix(c, vec3(1.), uFlash); al = max(al, uFlash); if (al < .01) discard; gl_FragColor = vec4(c, al);${OUT}}`, 60, { depthTest: false });
  // swipe mode: the area of the front wall you are aiming at. Dashed while the thumb moves, solid once you have swiped, bright when the ball lands in it.
  const goal = flat(quad(), { uS: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uSet: { value: 0 }, uHit: { value: 0 }, uA: { value: 0 }, uDeep: { value: 1 }, uC: { value: col('#ffd23f') }, uInk: { value: col(INK) } },
    'uniform vec2 uS; varying vec2 vP; void main(){ vP = position.xy * (uS + .14); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 0., 1.); }',
    `uniform vec2 uS; uniform float uT, uSet, uHit, uA, uDeep; uniform vec3 uC, uInk; varying vec2 vP;
     void main(){
       vec2 q = abs(vP) - uS + .12; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .12, w = fwidth(d), line = .06 - abs(d);
       float along = abs(vP.x) / uS.x > abs(vP.y) / uS.y ? vP.y : vP.x, dash = step(.45, fract(along * 3.2 + uT)); line = mix(mix(-1., line, dash), line, uSet);
       float s = uS.y / .42, y = vP.y * uDeep / s, arrow = min((.2 - y - abs(vP.x)) * .7071, y + .06); arrow = max(arrow, min(.075 - abs(vP.x), min(y + .22, .0 - y))) * s; line = max(line, arrow); // up for deep, down for short
       float a = max(smoothstep(-.035 - w, -.035, line), (1. - smoothstep(-w, w, d)) * mix(.2, .62, uHit)); vec3 c = mix(uInk, uC, max(smoothstep(-w, w, line), step(line, -.035 - w)));
       a *= uA; if (a < .01) discard; gl_FragColor = vec4(c, a);${OUT}}`, 7);
  goal.position.z = 0.03;
  const ghost = new THREE.Mesh(goal.geometry, goal.material.clone()); ghost.material.uniforms = { ...goal.material.uniforms, uA: { value: 0 } };      // faint where a body stands in front of it
  ghost.material.depthFunc = THREE.GreaterDepth; ghost.renderOrder = 8; ghost.frustumCulled = false; ghost.visible = false; ghost.position.copy(goal.position);
  // For a shot off another wall: dots along its way to the front wall, and a ring where it meets that wall
  const DOTS = 40, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true }), DOTS), rim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: INK, transparent: true, side: THREE.BackSide }), DOTS), touch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 28), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true })), put = new THREE.Matrix4();
  for (const o of [dots, rim, touch]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 7; }
  function updateWay(t, a, now) {
    const w = t?.way, on = !!w?.length && a > 0.02; dots.visible = rim.visible = touch.visible = on; if (!on) return;
    let n = 0, turn = 0; for (let i = 1; i < w.length; i++) if (w[i][0] * t.side > w[turn][0] * t.side && t.kind === 'boast' || t.kind === 'back' && w[i][2] > w[turn][2]) turn = i;
    const gone = api.reduced ? 0 : now * 9 % 2; for (let i = 0; i < w.length && n < DOTS; i++) { if (Math.floor(i + 2 - gone) % 2) continue; put.makeTranslation(w[i][0], w[i][1], w[i][2]); dots.setMatrixAt(n, put); rim.setMatrixAt(n++, put); }
    dots.count = rim.count = n; dots.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true; dots.material.opacity = rim.material.opacity = touch.material.opacity = a;
    touch.position.set(t.kind === 'boast' ? t.side * (COURT.HW - 0.03) : w[turn][0], w[turn][1], t.kind === 'back' ? COURT.L - 0.03 : w[turn][2]); touch.rotation.y = t.kind === 'boast' ? Math.PI / 2 : 0;
  }
  let seen = 0, aimed = null, landed = 0;                        // the last target shown; how brightly it still glows from the ball landing in it
  function updateGoal(t, dt, now) {
    const real = Math.min(0.05, now - seen); seen = now;      // not dt, which is 0 while play stands still
    const u = goal.material.uniforms, fresh = t && u.uA.value < 0.05, k = fresh || api.reduced ? 1 : 1 - Math.exp(-28 * Math.max(dt, 1 / 120));
    if (t) { aimed = t; goal.position.x += (t.x - goal.position.x) * k; goal.position.y += (t.y - goal.position.y) * k; u.uS.value.lerp(v.set(t.w, t.h, 0), k); landed = 0; }
    else landed = Math.max(0, landed - dt / 0.45);
    u.uA.value += ((t || landed > 0.35 ? 1 : 0) - u.uA.value) * (1 - Math.exp((t ? -42 : -13.4) * real)); u.uHit.value = landed; u.uSet.value = aimed?.set ? 1 : 0; u.uT.value = api.reduced ? 0 : now * 0.8;
    u.uC.value.set(landed ? HOT : '#ffd23f'); u.uDeep.value = aimed && !aimed.deep ? -1 : 1;
    updateWay(t, u.uA.value, now);
    ghost.visible = goal.visible = u.uA.value > 0.02; ghost.position.copy(goal.position); ghost.material.uniforms.uA.value = u.uA.value * 0.5;
  }
  // a let or stroke: the triangle from the ball to the front wall, and the part of it that the other player hides
  const wedge = (c, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = order; return m; };
  const open = wedge('#ffffff', 2), shut = wedge('#ff3b3b', 3);
  function lay(m, x, z, a, b, y) { const p = m.geometry.attributes.position; p.setXYZ(0, x, y, z); p.setXYZ(1, a, y, 0.02); p.setXYZ(2, b, y, 0.02); p.needsUpdate = true; }
  function updateShadow(c) {
    const W = COURT.HW, d = Math.hypot(c.ox - c.x, c.oz - c.z), a = Math.atan2(c.ox - c.x, c.z - c.oz), w = Math.asin(Math.min(1, CLEAR.body / Math.max(d, CLEAR.body))), at = t => clamp(c.x + c.z * Math.tan(clamp(t, -1.5, 1.5)), -W, W);
    lay(shut, c.x, c.z, at(a - w), at(a + w), 0.018);
  }
  // no room to swing: the space the striker needed, around the ball
  const zone = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0, depthWrite: false })); zone.visible = false; zone.renderOrder = 3;
  let ruling = null, ruledAt = 0;
  function updateCall(c, now) {
    if (c !== ruling) { ruling = c; ruledAt = now; }
    const age = now - ruledAt, on = !!c && c.call !== 'nolet' && (c.why === 'wall' || c.why === 'swing') && age < 1.9, room = on && c.why === 'swing', k = clamp(age / 0.12, 0, 1) * clamp((1.9 - age) / 0.3, 0, 1); open.visible = shut.visible = on && !room; zone.visible = room; if (!on) return;
    if (room) { zone.position.set(c.x, 0.018, c.z); zone.scale.setScalar(CALL.room); zone.material.opacity = 0.75 * k; return; }
    lay(open, c.x, c.z, -COURT.HW, COURT.HW, 0.016); updateShadow(c);
    open.material.opacity = 0.3 * k; shut.material.opacity = 0.75 * k;
  }
  // practice: the area to hit, flat on the floor with a dark rim
  const floorSheet = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), plate = (color, opacity, order) => { const m = new THREE.Mesh(floorSheet, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.visible = false; m.renderOrder = order; return m; }, rug = plate('#c8ff2e', 0.5, 3), hem = [0, 1, 2, 3].map(() => plate(INK, 0.9, 3)); let want = null, how = '', shown = '', since = 0;
  function updateAim(now) {
    const a = want, on = !!a; if (how !== shown) { shown = how; since = now; } rug.visible = on; for (const h of hem) h.visible = on; if (!on) return;
    const [x0, x1, z0, z1] = a, e = 0.05, y = 0.014, w = x1 - x0, l = z1 - z0, age = now - since; rug.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); rug.scale.set(w, 1, l);
    [[x0 + e / 2, (z0 + z1) / 2, e, l], [x1 - e / 2, (z0 + z1) / 2, e, l], [(x0 + x1) / 2, z0 + e / 2, w, e], [(x0 + x1) / 2, z1 - e / 2, w, e]].forEach(([x, z, sx, sz], i) => { hem[i].position.set(x, y + 0.002, z); hem[i].scale.set(sx, 1, sz); });
    rug.material.color.set(how === 'bad' ? '#7f8aa8' : '#c8ff2e'); rug.material.opacity = how === 'good' ? 0.95 * clamp(1 - age / 0.5, 0, 1) : how === 'bad' ? 0.35 : api.reduced ? 0.5 : 0.48 + 0.1 * Math.sin(now * 6);
  }
  root.add(rug, ...hem, under.mesh, over.mesh, ball.root, trail.mesh, shadow, drop, mark, ring, goal, ghost, dots, rim, touch, open, shut, zone, ...flames, lines);

  const eye = new THREE.Vector3(), fwd = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const warm = ['#ffffff', '#fff27a', '#ffc93a', '#ff8a2e', '#ff4a2e'].map(col), tint = col('#ffffff');
  const feet = [0, 1].map(() => ({ vx: 0, vz: 0, wait: 0, state: '' }));
  let match = null, sup = null, supAge = 0, flash = 0, lastHit = -1, bounced = true, spark = 0;
  const aura = who => CAST[match?.players[who]?.id]?.aura || '#ffffff';
  const face = wall => (wall === 'front' || wall === 'back' ? PLANE.front : PLANE.side);

  function burst(e) {
    const c = e.super ? aura(e.who) : e.quality === 'perfect' ? HOT : e.quality === 'good' ? '#ffd23f' : '#ffffff', near = clamp(eye.distanceTo(v.set(e.x, e.y, e.z)) / 7.5, 0.62, 1.2), big = e.super ? 1.3 : e.quality === 'perfect' ? 1 : e.quality === 'good' ? 0.7 : 0.45, k = big * near * (e.who ? 0.5 : 1); // same size on screen near and far; the rival's is smaller, or it would hide their whole stroke
    if (big > 0.6) over.put(KIND.lines, 0, e.x, e.y, e.z, k * 1.1, k * 1.7, 0.3, '#ffffff');
    if (big >= 1) { over.put(KIND.ring, 0, e.x, e.y, e.z, k * 0.6, k * 1.15, 0.3, c); for (let i = 0; i < 7; i++) shard(over, e.x, e.y, e.z, i / 7 * TAU + 0.4, 5.5 * k, c, 0.16); }
    over.put(KIND.star, 0, e.x, e.y, e.z, k * 0.8, k, 0.2 + k * 0.1, c);
  }
  function shard(pool, x, y, z, a, speed, c, size) { const p = pool.put(KIND.shard, 0, x, y, z, size * 1.4, size * 0.4, 0.34, c); p.vx = Math.cos(a) * speed; p.vy = Math.sin(a) * speed; p.drag = 5; p.rot = a; }
  function puffs(x, z, vx, vz, n, size) {
    for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2.2, p = under.put(KIND.puff, 0, x + Math.sin(a) * 0.2, size * (0.75 + (i % 2) * 0.25), z + 0.12, size * 0.55, size * (0.8 + (i % 3) * 0.22), 0.36 + (i % 3) * 0.08, '#ffffff', i * 0.018); p.vx = vx * 0.28 + Math.sin(a) * 1.5; p.vz = vz * 0.28; p.vy = 0.5 + (i % 2) * 0.35; p.drag = 4; }
  }

  const events = {
    serve() { bounced = true; },
    hit(e) {
      burst(e); lastHit = e.who; bounced = false;
      const l = trail.s[trail.head]; trail.n = trail.n && Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z) > 0.4 ? 0 : Math.min(trail.n, 2);   // a late hit is met a little way back: no ribbon backwards
      if (e.super) { sup = e.who; supAge = 0; if (!api.reduced) flash = 0.7; } else sup = null; },
    wall(e) {
      if (e.wall === 'front' && lastHit === 0 && aimed && !bounced && goal.visible && Math.abs(e.x - aimed.x) <= aimed.w && Math.abs(e.y - aimed.y) <= aimed.h) landed = 1;
      const p = face(e.wall), k = clamp(e.speed / 22, 0.35, 1.2), c = sup !== null ? aura(sup) : '#ffffff', off = 0.02, x = e.wall === 'left' ? -COURT.HW + off : e.wall === 'right' ? COURT.HW - off : e.x, z = e.wall === 'front' ? (e.y < COURT.TIN ? 0.08 : off) : e.z;
      under.put(KIND.ring, p, x, e.y, z, 0.3 * k, 0.95 * k, 0.4, c); under.put(KIND.star, p, x, e.y, z, 0.34 * k, 0.46 * k, 0.22, sup !== null ? c : '#fff27a');
      if (sup !== null) for (let i = 0; i < 8; i++) shard(over, x, e.y, z + 0.1, i / 8 * TAU, 4, c, 0.2);
    },
    floor(e) {
      const k = clamp(e.speed / 14, 0.4, 1.1), c = sup !== null ? aura(sup) : '#ffffff'; bounced = true;
      under.put(KIND.ring, PLANE.floor, e.x, 0.014, e.z, 0.3 * k, 0.8 * k, 0.42, c); puffs(e.x, e.z, 0, 0, k > 0.7 ? 3 : 2, 0.12 + 0.06 * k); if (sup !== null && e.n > 1) sup = null;
    },
    nick(e) {
      const s = e.x < 0 ? 1 : -1; over.put(KIND.star, 0, e.x, 0.12, e.z, 0.6, 0.95, 0.34, HOT); over.put(KIND.lines, 0, e.x, 0.12, e.z, 1, 1.9, 0.4, '#ffffff');
      for (let i = 0; i < 9; i++) { const p = over.put(KIND.sparkle, 0, e.x + s * 0.1, 0.12, e.z, 0.16 + (i % 3) * 0.09, 0.2 + (i % 3) * 0.09, 0.5 + (i % 4) * 0.12, i % 2 ? '#ffffff' : '#7cf6ff', i * 0.02), a = 0.25 + i / 9 * 1.7; p.vx = s * Math.cos(a) * 3.4; p.vy = Math.sin(a) * 4.4; p.vz = (i % 3 - 1) * 0.8; p.g = 7; p.rot = 0; }
    },
    tin(e) {
      over.put(KIND.star, PLANE.front, e.x, e.y, 0.1, 0.5, 0.75, 0.26, '#ffffff'); const p = under.put(KIND.dent, PLANE.front, e.x, clamp(e.y, 0.18, 0.34), 0.075, 0.3, 0.32, 1.5, '#ffffff'); p.rot = 0.3;
      for (let i = 0; i < 6; i++) { const a = 0.3 + i / 6 * 2.7, l = over.put(KIND.shard, 0, e.x + Math.cos(a) * 0.4, e.y + Math.sin(a) * 0.4, 0.15, 0.3, 0.12, 0.42, '#ffffff'); l.vx = Math.cos(a) * 1.8; l.vy = Math.sin(a) * 1.8; l.drag = 4; l.rot = a; }
    },
    body(e) { over.put(KIND.star, 0, e.x, e.y, e.z, 0.4, 0.75, 0.35, '#ffffff'); over.put(KIND.ring, 0, e.x, e.y, e.z, 0.3, 0.9, 0.4, '#ff3b3b'); },
    out(e) { over.put(KIND.ring, 0, e.x, e.y, e.z, 0.4, 1.1, 0.5, '#ff3b3b'); over.put(KIND.star, 0, e.x, e.y, e.z, 0.55, 0.7, 0.4, '#ff3b3b'); },
    superReady(e) { const p = match?.players[e.who]; if (!p) return; const c = aura(e.who); under.put(KIND.ring, PLANE.floor, p.x, 0.016, p.z, 0.5, 1.7, 0.55, c); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, s = over.put(KIND.sparkle, 0, p.x + Math.cos(a) * 0.5, 0.5 + (i % 3) * 0.45, p.z, 0.2, 0.26, 0.5, c, i * 0.05); s.vy = 1.4; s.rot = 0; } },
    point() { sup = null; bounced = true; },
    call(e) { sup = null; if (e.call !== 'nolet') bounced = true; over.put(KIND.ring, 0, e.ox, 1, e.oz, 0.35, 0.7, 0.35, '#ff3b3b'); },
  };

  function updateBall(b, dt) {
    const on = b.visible !== false && match.phase !== 'intro'; ball.root.visible = shadow.visible = on; drop.visible = on && b.y > 0.95;
    if (!on) { trail.n = 0; trail.mesh.visible = false; return; }
    v.set(b.x, b.y, b.z); const dist = Math.max(0.5, side.copy(v).sub(eye).dot(fwd)), r = Math.max(DRAWN, dist * FAR), speed = Math.hypot(b.vx, b.vy, b.vz), heat = clamp((speed - 6) / 20, 0, 1), k = 1 + clamp((speed - 5) / 20, 0, 1) * 0.95, thin = 1 / Math.sqrt(Math.sqrt(k)), line = r * 0.34; ball.skin.material.uniforms.uR.value = r; ball.skin.material.uniforms.uSpin.value += dt * Math.min(9, speed);
    ball.root.position.copy(v); if (speed > 0.5) ball.root.quaternion.setFromUnitVectors(Z, d.set(b.vx, b.vy, b.vz).divideScalar(speed));
    ball.skin.scale.set(r * thin, r * thin, r * k); ball.ink.scale.set(r * thin + line, r * thin + line, r * k + line);
    const h = clamp(b.y / 3.2, 0, 1); shadow.position.set(b.x, 0.011, b.z); shadow.scale.setScalar(Math.max(0.17, dist * 0.02) * (1 + h * 0.45)); shadow.material.uniforms.uH.value = h;
    drop.position.set(b.x, 0, b.z); drop.material.uniforms.uTop.value = b.y - r * 1.5; drop.material.uniforms.uW.value = dist * 0.0014;

    // trail
    const T = trail, on2 = sup !== null, life = on2 ? 0.34 : mix(0.11, 0.24, heat);
    if (dt > 0) { T.head = (T.head + 1) % N; const s = T.s[T.head]; s.x = b.x; s.y = b.y; s.z = b.z; s.w = r * (on2 ? 1.75 : mix(0.62, 1.12, heat)); s.t = 0; T.n = Math.min(N, T.n + 1); for (let i = 1; i < T.n; i++) T.s[(T.head - i + N) % N].t += dt; }
    while (T.n > 1 && T.s[(T.head - T.n + 1 + N) % N].t > life * 1.3) T.n--;
    T.mesh.visible = T.n > 2; if (!T.mesh.visible) return;
    for (let i = 0; i < N; i++) {
      const j = Math.min(i, T.n - 1), a = T.s[(T.head - j + N) % N], p = T.s[(T.head - Math.max(0, j - 1) + N) % N], n = T.s[(T.head - Math.min(T.n - 1, j + 1) + N) % N];
      side.set(p.x - n.x, p.y - n.y, p.z - n.z).cross(d.set(a.x - eye.x, a.y - eye.y, a.z - eye.z)); const l = side.length(); if (l > 1e-6) side.multiplyScalar(a.w / l);
      T.pos[i * 6] = a.x + side.x; T.pos[i * 6 + 1] = a.y + side.y; T.pos[i * 6 + 2] = a.z + side.z; T.pos[i * 6 + 3] = a.x - side.x; T.pos[i * 6 + 4] = a.y - side.y; T.pos[i * 6 + 5] = a.z - side.z;
      const t = Math.min(1, a.t / life); T.at[i * 4] = T.at[i * 4 + 2] = t; T.at[i * 4 + 1] = 1; T.at[i * 4 + 3] = -1;
    }
    T.g.attributes.position.needsUpdate = T.g.attributes.aT.needsUpdate = true;
    const u = T.mesh.material.uniforms, m = heat * (warm.length - 1), i = Math.min(warm.length - 2, Math.floor(m));
    if (on2) { u.uB.value.set(aura(sup)); u.uA.value.set('#ffffff'); } else { u.uB.value.copy(warm[i]).lerp(warm[i + 1], m - i); u.uA.value.copy(warm[0]).lerp(warm[1], heat); } u.uLine.value = on2 ? 1 : 0;
    if (on2 && dt > 0 && (spark -= dt) < 0) { spark = 0.028; const p = under.put(KIND.shard, 0, b.x, b.y, b.z, 0.24, 0.1, 0.3, aura(sup)); p.vx = Math.sin(supAge * 90) * 1.6; p.vy = Math.cos(supAge * 70) * 1.6; p.rot = supAge * 40; }
  }

  // Free flight only (gravity plus a side wall touch), worked out again every frame, so it stays right after any bounce
  function updateMark(b, dt) {
    const on = lastHit === 0 && !bounced && b.vz > 0 && match.phase === 'rally' && b.visible !== false; mark.visible = on; if (!on) return;
    const t = (b.vy + Math.sqrt(b.vy * b.vy + 2 * G * Math.max(0, b.y - BALL_R))) / G, lim = COURT.HW - BALL_R; let x = b.x + b.vx * t; const z = Math.min(b.z + b.vz * t, COURT.L - BALL_R);
    if (Math.abs(x) > lim) x = Math.sign(x) * (lim - (Math.abs(x) - lim) * BOUNCE.side.e);
    mark.position.set(x, 0.013, z); mark.scale.setScalar(0.38 + Math.min(t, 0.8) * 0.3); mark.material.uniforms.uT.value += dt; mark.material.uniforms.uC.value.copy(sup === 0 ? tint.set(aura(0)) : tint.set('#ffffff'));
  }

  function updateRing(cue, cam) {
    ring.visible = !!cue; if (!cue) return;
    const u = ring.material.uniforms, t = cue.t - (cue.dig ? 0 : RING_AT[match.control][cue.volley ? 'volley' : 'bounce']), hot = !cue.queued && Math.max(Math.abs(t), Math.abs(cue.t)) <= cue.perfect ? 1 : 0, R = 1 + t * CLOSING;
    ring.position.set(cue.x, cue.y, cue.z); u.uSize.value = RING * Math.tan(cam.fov * Math.PI / 360) * (hot ? 1.12 : 1) * (cam.aspect > 1 ? 1.1 : 1);
    u.uR.value = clamp(R, 0.55, 3.3); u.uHot.value = hot; u.uDim.value = cue.queued ? 1 : 0; u.uShow.value = R < 3.3 ? 1 : 0; u.uAir.value = cue.dig ? 2 : cue.volley ? 1 : 0; u.uA.value.set(cue.dig ? LAST : AIR);
  }

  function updatePlayers(dt, now) {
    for (let i = 0; i < 2; i++) {
      const p = match.players[i], f = feet[i], m = flames[i], blaze = p.swing?.super && p.swing.t < 0.4, ready = p.super >= 1 && match.phase !== 'over';
      m.visible = !!(blaze || ready); const u = m.material.uniforms; u.uP.value += ((blaze ? 1 : 0) - u.uP.value) * 0.3;
      if (m.visible) { api.shades ? api.shades[i].getWorldPosition(m.position).setY(0) : m.position.set(p.x, 0, p.z); u.uT.value = now + i * 3; u.uC.value.set(aura(i)); }
      if (dt <= 0) continue;
      // sweat, more of it the emptier the stamina bar
      const spent = 1 - (p.energy ?? 1) / 0.45; f.drip = (f.drip || 0) - dt;
      if (spent > 0 && f.drip < 0 && match.phase !== 'over') { f.drip = 0.5 - 0.3 * spent; const s = i ? -1 : 1, top = CAST[p.id].height, d = under.put(KIND.shard, 0, p.x + s * 0.2, top - 0.05, p.z, 0.13, 0.07, 0.45, '#9fe8ff'); d.vx = s * 0.9 + p.vx * 0.5; d.vy = 1.3; d.vz = p.vz * 0.5; d.g = 7; d.rot = 0.4 * s; }
      // hard braking, a sharp turn or a dive kicks up dust
      f.wait -= dt; const jolt = Math.hypot(p.vx - f.vx, p.vz - f.vz), push = Math.min(1, dt * 9), was = f.state;
      if (p.state !== was && (p.state === 'dive' || p.state === 'splits' || p.state === 'lunge')) { puffs(p.x, p.z, p.vx, p.vz, p.state === 'dive' ? 7 : 4, p.state === 'dive' ? 0.3 : 0.2); f.wait = 0.3; }
      else if (jolt > 2.6 && f.wait < 0) { puffs(p.x, p.z, f.vx, f.vz, 3, 0.17); f.wait = 0.32; }
      f.vx += (p.vx - f.vx) * push; f.vz += (p.vz - f.vz) * push; f.state = p.state;
    }
  }

  const api = {
    aim(area, state) { want = area; how = state; },      // practice: the area to hit, or null; state: wait, good, bad
    reduced: false,
    // How large the timing ring is at most between `from` and `to` seconds from now: its radius as a share of half the screen height, 0 while it is not there yet
    ringSize(cue, control, from, to) { const R = s => 1 + (cue.t - (cue.dig ? 0 : RING_AT[control][cue.volley ? 'volley' : 'bounce']) - s) * CLOSING; return R(to) >= 3.3 ? 0 : RING * clamp(R(from), 1.12, 3.3) * 1.2; },
    event(e) { events[e.type]?.(e); },
    update(dt, m, camera) {
      match = m; const cam = camera.cam || camera, now = performance.now() / 1000; // flames and lines keep moving during hit-stop
      cam.getWorldPosition(eye); cam.getWorldDirection(fwd);
      supAge += dt; if (sup !== null && supAge > 2.4) sup = null;
      updatePlayers(dt, now); updateBall(m.ball, dt); updateMark(m.ball, dt); updateRing(m.cue, cam); updateGoal(m.goal, dt, now); updateCall(m.call, now); updateAim(now);
      under.update(dt); over.update(dt);
      flash = Math.max(0, flash - 0.09); const u = lines.material.uniforms, want = sup !== null && !api.reduced ? 1 : 0; u.uP.value += (want - u.uP.value) * 0.25;
      lines.visible = !api.reduced && (u.uP.value > 0.02 || flash > 0);
      if (lines.visible) { v.set(m.ball.x, m.ball.y, m.ball.z).project(cam); u.uAt.value.set(clamp(v.x, -0.7, 0.7), clamp(v.y, -0.6, 0.6)); u.uAsp.value = cam.aspect; u.uT.value = now; u.uFlash.value = flash; if (sup !== null) u.uC.value.set(aura(sup)); }
    },
    reset() {
      under.clear(); over.clear(); trail.n = 0; sup = null; flash = 0; lastHit = -1; bounced = true; lines.material.uniforms.uP.value = 0;
      for (const f of feet) { f.vx = f.vz = f.wait = 0; f.state = ''; }
      for (const o of [ball.root, trail.mesh, shadow, drop, mark, ring, goal, ghost, dots, rim, touch, open, shut, zone, rug, ...hem, lines, ...flames]) o.visible = false; want = null;
      aimed = null; landed = 0; goal.material.uniforms.uA.value = 0;
    },
  };
  return api;
}
