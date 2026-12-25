// Cel shading shared by characters and court: 3-step toon ramp plus inverted-hull ink outline.
import * as THREE from 'three';
import { INK } from './const.js';
const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 205, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const cache = new Map();
// Shared, cached material: do not mutate the result. Pass { own: true } for one you will animate.
export function toon(color, { own = false, ...opts } = {}) {
  const key = own ? '' : color + JSON.stringify(opts); // an own material may hold a texture, which is slow to stringify
  if (!own && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...opts });
  if (!own) cache.set(key, m);
  return m;
}
export function inkMaterial(width = 0.018, color = INK) {
  const key = 'ink' + width + color;
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.uniforms.uW = { value: width }; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uW;'); };
  m.customProgramCacheKey = () => 'ink';
  cache.set(key, m);
  return m;
}
// Adds an outline child that follows the mesh (works for SkinnedMesh too). Geometry needs smooth normals:
// hard-edged shapes split open at corners. Bake scale into geometry, since non-uniform scale distorts the line.
export function outline(mesh, width = 0.018, color = INK) {
  const mat = inkMaterial(width, color);
  let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); }
  else o = new THREE.Mesh(mesh.geometry, mat);
  o.userData.ink = true; o.raycast = () => {};
  mesh.add(o);
  return mesh;
}
