import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const PALETTE = {
  green: '#173B2C', gold: '#B79B5D', ivory: '#F5F1E7', charcoal: '#202522',
  jute: '#B89B6C', road: '#4A4B47', earth: '#A98F66',
};

/** Seeded random, so every load (and every captured frame) is identical. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const ramp = (p, a, b) => clamp01((p - a) / (b - a));
export const smooth = (p, a, b) => { const t = ramp(p, a, b); return t * t * (3 - 2 * t); };

/** Monotone cubic interpolation over [p, v1, v2, ...] keys: smooth, never overshoots. */
export function track(keys) {
  const n = keys.length, dims = keys[0].length - 1;
  const slopes = Array.from({ length: dims }, (_, d) => {
    const m = new Array(n).fill(0);
    const s = [];
    for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][d + 1] - keys[i][d + 1]) / (keys[i + 1][0] - keys[i][0]));
    for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
    return m;
  });
  const out = new Array(dims);
  return (p) => {
    let i = 0;
    while (i < n - 2 && p > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const t = clamp01((p - keys[i][0]) / h), t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dims; d++) {
      out[d] = (2 * t3 - 3 * t2 + 1) * keys[i][d + 1] + (t3 - 2 * t2 + t) * h * slopes[d][i]
        + (-2 * t3 + 3 * t2) * keys[i + 1][d + 1] + (t3 - t2) * h * slopes[d][i + 1];
    }
    return out;
  };
}

export function canvasTexture(w, h, draw, { repeat, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}
export const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);

/** A thin bar between two points. */
export function strut(a, b, r, mat, parent) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(r, r, va.distanceTo(vb)), mat);
  m.position.copy(va).lerp(vb, 0.5);
  m.lookAt(vb);
  parent?.add(m);
  return m;
}

/** Collapse a static group into one mesh per material. This is what keeps draw calls low. */
export function bake(group, { cast = true, receive = true } = {}) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const byMat = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
    o.geometry.dispose();
  });
  const out = new THREE.Group();
  for (const [mat, geos] of byMat) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.castShadow = cast; m.receiveShadow = receive;
    out.add(m);
    geos.forEach((g) => g.dispose());
  }
  return out;
}

export function instances(geo, mat, count, place, { cast = false, receive = true, color } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    place(o, i);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (color) im.setColorAt(i, color(c, i));
  }
  im.castShadow = cast; im.receiveShadow = receive;
  im.computeBoundingSphere();
  return im;
}
