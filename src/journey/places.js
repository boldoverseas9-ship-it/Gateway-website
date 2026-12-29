import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE, rng, canvasTexture, mesh, box, strut, bake, instances } from './kit.js';
import { corrugated, BOX } from './truck.js';

export const QUAY_Z = -14, FIELD_END = 178, STOP_X = 262;

// ---------------------------------------------------------------- field
function tuftGeometry(blades, r) {
  const pos = [], nor = [], tip = [];
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + r() * 0.8, lean = 0.12 + r() * 0.3, h = 0.75 + r() * 0.35, w = 0.022 + r() * 0.014;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz * w, pz = dx * w;
    const at = (t) => [dx * lean * t * t, h * t - 0.16 * lean * t * t, dz * lean * t * t];
    const segs = 3;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, w0 = 1 - t0 * 0.7, w1 = i === segs - 1 ? 0.02 : 1 - t1 * 0.7;
      const [x0, y0, z0] = at(t0), [x1, y1, z1] = at(t1);
      const q = [[x0 - px * w0, y0, z0 - pz * w0, t0], [x0 + px * w0, y0, z0 + pz * w0, t0], [x1 + px * w1, y1, z1 + pz * w1, t1], [x1 - px * w1, y1, z1 - pz * w1, t1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(q[k][0], q[k][1], q[k][2]); nor.push(dx * 0.35, 0.93, dz * 0.35); tip.push(q[k][3]); }
    }
    // grain head
    const [hx, hy, hz] = at(1);
    for (const s of [0, 1]) {
      const cx = s ? 0.019 : 0, cz = s ? 0 : 0.019;
      for (const v of [[-cx, 0, -cz], [cx, 0, cz], [0, 0.21, 0], [-cx, 0, -cz], [0, -0.05, 0], [cx, 0, cz]]) { pos.push(hx + v[0], hy + v[1], hz + v[2]); nor.push(dx * 0.35, 0.93, dz * 0.35); tip.push(1.35); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const root = new THREE.Color('#2f3a20'), mid = new THREE.Color('#747540'), top = new THREE.Color('#c9ae72'), c = new THREE.Color();
  const col = [];
  for (const t of tip) { if (t < 0.6) c.copy(root).lerp(mid, t / 0.6); else c.copy(mid).lerp(top, Math.min(1, (t - 0.6) / 0.5)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function makeLand(q) {
  const g = new THREE.Group(), r = rng(11);
  const soil = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#978867'; c.fillRect(0, 0, w, h);
    const rr = rng(3);
    for (let i = 0; i < 9000; i++) { c.fillStyle = rr() > 0.5 ? 'rgba(255,236,190,0.06)' : 'rgba(60,40,15,0.07)'; const s = 1 + rr() * 5; c.fillRect(rr() * w, rr() * h, s, s); }
  }, { repeat: [90, 60] });
  const ground = mesh(new THREE.PlaneGeometry(900, 260), new THREE.MeshStandardMaterial({ map: soil, color: '#e6dcc6', roughness: 1 }), FIELD_END - 450, -0.03, QUAY_Z + 130 + 0, g);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const rows = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#6d6942'; c.fillRect(0, 0, w, h);
    const rr = rng(5);
    for (let k = 0; k < 4; k++) { const gr = c.createLinearGradient(k * 64, 0, k * 64 + 64, 0); gr.addColorStop(0, '#51452f'); gr.addColorStop(0.25, '#625f3a'); gr.addColorStop(0.5, '#978a57'); gr.addColorStop(0.8, '#625f3a'); gr.addColorStop(1, '#51452f'); c.fillStyle = gr; c.fillRect(k * 64, 0, 64, h); }
    for (let i = 0; i < 5000; i++) { c.fillStyle = rr() > 0.5 ? 'rgba(235,205,120,0.12)' : 'rgba(40,40,10,0.12)'; c.fillRect(rr() * w, rr() * h, 2, 5); }
  }, { repeat: [900 / 5.6, 500 / 5.6] });
  const field = mesh(new THREE.PlaneGeometry(900, 500), new THREE.MeshStandardMaterial({ map: rows, roughness: 1 }), FIELD_END - 450, 0, QUAY_Z - 250, g);
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true;

  // crop: dense where the camera is low, thinner along the road
  const crop = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const tint = (c, i) => c.setHSL(0.11 + (i % 7) * 0.006, 0.22, 0.62 + ((i * 7919) % 100) / 300);
  const patch = (n, x0, x1, z0, z1, pow, s) => instances(tuftGeometry(q.blades, r), crop, n, (o) => {
    const row = Math.round((x0 + r() * (x1 - x0)) / 1.4) * 1.4;
    o.position.set(row + (r() - 0.5) * 0.42, 0, z0 - Math.pow(r(), pow) * (z0 - z1));
    o.rotation.y = r() * 6.3; o.scale.setScalar(s * (0.8 + r() * 0.45));
  }, { color: tint });
  g.add(patch(q.crop, -112, -28, -13.4, -75, 1.5, 1.25));
  g.add(patch(Math.round(q.crop * 0.55), -28, FIELD_END - 4, -14.5, -42, 1.9, 1.5));

  // tree line: rounded neem-like canopies, softened by haze
  const raw = new THREE.IcosahedronGeometry(1, 5); raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
  const blob = mergeVertices(raw), pa = blob.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const n = 1 + 0.13 * Math.sin(v.x * 6.1 + 1) * Math.sin(v.y * 5.3) + 0.09 * Math.sin(v.z * 8.7 + v.x * 4) + 0.05 * Math.sin(v.x * 19 + v.y * 13) * Math.sin(v.z * 17); pa.setXYZ(i, v.x * n, v.y * n * 0.82, v.z * n); }
  blob.computeVertexNormals();
  const leaf = new THREE.MeshStandardMaterial({ color: '#4c5a38', roughness: 1 });
  const nT = 56, trees = Array.from({ length: nT }, (_, i) => ({ x: -190 + i * 6.6 + r() * 5, z: -78 - r() * 55, s: 3 + r() * 3 }));
  g.add(instances(blob, leaf, nT * 3, (o, i) => { const t = trees[Math.floor(i / 3)], k = i % 3; o.position.set(t.x + (k - 1) * t.s * 0.62, t.s * (1.25 + (k === 1 ? 0.45 : 0)), t.z + (k - 1) * 0.8); o.scale.setScalar(t.s * (k === 1 ? 0.95 : 0.72)); o.rotation.y = i; }));
  g.add(instances(new THREE.CylinderGeometry(0.09, 0.14, 1, 7), new THREE.MeshStandardMaterial({ color: '#6b5236', roughness: 1 }), nT, (o, i) => { const t = trees[i]; o.position.set(t.x, t.s * 0.5, t.z); o.scale.set(t.s, t.s * 1.1, t.s); }));
  return g;
}

// ---------------------------------------------------------------- road
export function makeRoad(m, fontFamily) {
  const g = new THREE.Group();
  const asphalt = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#5b5b56'; c.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 16000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,250,235,0.06)' : 'rgba(0,0,0,0.09)'; c.fillRect(r() * w, r() * h, 2, 2); }
    for (const y of [0.3, 0.7]) { const gr = c.createLinearGradient(0, h * (y - 0.1), 0, h * (y + 0.1)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }
  }, { repeat: [150, 1] });
  const road = mesh(new THREE.PlaneGeometry(1500, 9), new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.93 }), 480, 0.02, -1.6, g);
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  const paint = new THREE.MeshStandardMaterial({ color: '#efe9d8', roughness: 0.8 });
  g.add(instances(new THREE.BoxGeometry(3, 0.012, 0.13), paint, 70, (o, i) => o.position.set(-180 + i * 6.4, 0.03, -3.0)));
  for (const z of [2.6, -5.8]) box(1500, 0.012, 0.13, paint, 480, 0.03, z, g).receiveShadow = true;

  // utility poles give the eye something to measure speed against
  const pole = new THREE.Group();
  box(0.24, 7.6, 0.2, m.concrete, 0, 3.8, 0, pole); box(0.12, 0.12, 2.0, m.concrete, 0, 7.1, 0, pole);
  for (const z of [-0.85, 0, 0.85]) mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 8), m.ivory, 0, 7.27, z, pole);
  const pb = bake(pole);
  const wire = [];
  for (let x = 24; x <= 184; x += 32) {
    const c = pb.clone(); c.position.set(x, 0, -8.6); g.add(c);
    if (x < 184) for (const z of [-0.85, 0, 0.85]) for (let i = 0; i < 12; i++) for (const k of [i, i + 1]) { const t = k / 12; wire.push(x + 32 * t, 7.36 - 4 * 0.75 * t * (1 - t), -8.6 + z); }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#5a574c' })));

  // Indian highway kilometre stones, repurposed as chapter markers
  const shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.lineTo(0.5, 0); shape.lineTo(0.5, 0.95); shape.absarc(0, 0.95, 0.5, 0, Math.PI); shape.closePath();
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 20 });
  [['1', 'Trade'], ['2', 'Procure'], ['3', 'Supply']].forEach(([n, label], i) => {
    const st = new THREE.Group(); st.position.set([62, 116, 170][i], 0, 4.4); st.scale.setScalar(1.25);
    const body = mesh(sg, m.stone, 0, 0, 0, st); body.castShadow = body.receiveShadow = true;
    const t = canvasTexture(512, 768, (c, w, h) => {
      c.fillStyle = '#efe9da'; c.fillRect(0, 0, w, h); c.fillStyle = '#c79a35'; c.fillRect(0, 0, w, h * 0.4);
      c.fillStyle = PALETTE.charcoal; c.textAlign = 'center';
      c.font = `700 250px ${fontFamily}`; c.fillText(n, w / 2, h * 0.36);
      c.font = `650 128px ${fontFamily}`; c.fillText(label, w / 2, h * 0.68);
    });
    const face = new THREE.ShapeGeometry(shape, 20); const uv = face.attributes.uv, p = face.attributes.position;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) + 0.5, p.getY(k) / 1.45);
    mesh(face, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0, 0.27, st).receiveShadow = true;
    g.add(st);
  });
  return g;
}

// ---------------------------------------------------------------- commodities
export const SACK_X = [-43, -39.6, -36.2, -32.8], SACK_Z = -9.6;

export function makeCommodities(m, q) {
  const g = new THREE.Group(), r = rng(21);
  const pts = [[0.02, 0], [0.62, 0], [0.8, 0.12], [0.88, 0.45], [0.86, 0.85], [0.8, 1.02], [0.83, 1.08], [0.89, 1.09], [0.94, 1.03], [0.95, 0.93], [0.88, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const sack = new THREE.LatheGeometry(pts, 56);
  const p = sack.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const f = 1 + 0.035 * Math.sin(a * 5 + y * 3) + 0.022 * Math.sin(a * 11 - y * 6) + 0.012 * Math.sin(a * 23);
    p.setXYZ(i, x * f, y + (y > 0.88 ? 0.018 * Math.sin(a * 7) : 0), z * f);
  }
  sack.computeVertexNormals();
  sack.attributes.uv.array.forEach((_, i, arr) => { arr[i] *= i % 2 ? 5 : 16; });

  // four commodities, four genuinely different grain shapes
  const dal = new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); dal.scale(0.034, 0.022, 0.034);
  const moong = new THREE.SphereGeometry(1, 8, 6); moong.scale(0.031, 0.024, 0.024);
  const rice = new THREE.SphereGeometry(1, 6, 5); rice.scale(0.056, 0.0135, 0.0135);
  const maize = new THREE.BoxGeometry(0.075, 0.034, 0.06, 2, 2, 2);
  { const a = maize.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), k = x < -0.01 ? 0.5 : 1; a.setXYZ(i, x, a.getY(i) * (1 - Math.abs(x) * 4), a.getZ(i) * k); } maize.computeVertexNormals(); }
  const kinds = [[dal, 0.108, 0.68, 0.44, 0.5], [moong, 0.215, 0.36, 0.23, 0.55], [rice, 0.115, 0.3, 0.76, 0.42], [maize, 0.088, 0.88, 0.42, 0.34]];
  kinds.forEach(([geo, hue, sat, lit, rough], k) => {
    for (const [ox, oz, s] of [[0, 0, 1], [0.95, -1.75, 0.94], [-1.0, -1.7, 0.98]]) {
      const cx = SACK_X[k] + ox, cz = SACK_Z + oz;
      const b = mesh(sack, m.jute, cx, 0, cz, g); b.scale.setScalar(s); b.rotation.y = k * 1.7 + ox; b.castShadow = b.receiveShadow = true;
      const n = Math.round(q.grain * (oz ? 0.45 : 1));
      const mat = new THREE.MeshStandardMaterial({ roughness: rough });
      const dome = (rad) => 1.05 + 0.33 * (1 - Math.pow(rad / 0.86, 1.7));
      const under = mesh(new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(0.86 * (1 - i / 8) + 0.001, dome(0.86 * (1 - i / 8)) - 0.03)), 32),
        new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(hue, sat * 0.8, lit * 0.62), roughness: 1, side: THREE.DoubleSide }), cx, 0, cz, g); under.scale.setScalar(s); under.receiveShadow = true;
      g.add(instances(geo, mat, n, (o) => {
        const rad = 0.86 * Math.sqrt(r()), a = r() * 6.283;
        o.position.set(cx + Math.cos(a) * rad * s, (dome(rad) + (r() - 0.4) * 0.03) * s, cz + Math.sin(a) * rad * s);
        o.rotation.set((r() - 0.5) * 1.3, r() * 6.28, (r() - 0.5) * 1.3); o.scale.setScalar(s * (0.85 + r() * 0.35));
      }, { color: (c) => c.setHSL(hue + (r() - 0.5) * 0.018, sat, lit * (0.62 + r() * 0.62)) }));
      // a few spilled at the foot
      if (!oz) g.add(instances(geo, mat, 70, (o) => { const a = 0.4 + r() * 2.4, d = 0.95 + r() * r() * 0.9; o.position.set(cx + Math.cos(a) * d, 0.02, cz + Math.sin(a) * d); o.rotation.y = r() * 6; }, { color: (c) => c.setHSL(hue, sat, lit + (r() - 0.5) * 0.12) }));
    }
  });
  const mat = mesh(new THREE.PlaneGeometry(17.5, 5.2), new THREE.MeshStandardMaterial({ color: '#a99a7c', roughness: 1 }), -37.9, 0.012, SACK_Z - 0.7, g);
  mat.rotation.x = -Math.PI / 2; mat.receiveShadow = true;
  return g;
}

// ---------------------------------------------------------------- loading
export function filledSack() {
  const s = new THREE.SphereGeometry(1, 22, 14), p = s.attributes.position;
  const e = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, e(x, 0.55) * 0.52 * (1 + 0.03 * Math.sin(z * 9)), e(y, 0.75) * 0.17 * (1 + 0.06 * Math.sin(x * 7 + z * 5)), e(z, 0.6) * 0.33); }
  s.computeVertexNormals();
  s.attributes.uv.array.forEach((_, i, a) => { a[i] *= 6; });
  return s;
}

export function makeLoading(m) {
  const g = new THREE.Group(), s = new THREE.Group();
  const A = [-17.4, 0.75], B = [-6.2, 1.55]; // belt, ground end to container floor
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const belt = new THREE.Group(); belt.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0); belt.rotation.z = ang; s.add(belt);
  box(len, 0.06, 0.8, m.rubber, 0, 0, 0, belt);
  for (const z of [-0.45, 0.45]) box(len, 0.2, 0.07, m.goldPaint, 0, -0.04, z, belt);
  for (let x = -len / 2; x <= len / 2; x += 0.7) { const c = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.86, 10), m.steel, x, -0.08, 0, belt); c.rotation.x = Math.PI / 2; }
  for (const [x, h] of [[-15.6, 0.8], [-9, 1.25]]) for (const z of [-0.45, 0.45]) { strut([x - 0.5, 0.15, z], [x, h, z], 0.08, m.goldPaint, s); strut([x + 0.5, 0.15, z], [x, h, z], 0.08, m.goldPaint, s); const w = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), m.rubber, x - 0.5, 0.16, z, s); w.rotation.x = Math.PI / 2; }
  // slab
  const slab = mesh(new THREE.PlaneGeometry(27, 13), m.concrete, -11, 0.028, 2.5, g); slab.rotation.x = -Math.PI / 2; slab.receiveShadow = true;
  g.add(bake(s));

  const geo = filledSack();
  const stacks = [];
  for (const [sx, sz, rows] of [[-21.5, -2.2, 5], [-19.1, -3.4, 4], [-15.8, -3.6, 3], [-22, 0.9, 3]])
    for (let y = 0; y < rows; y++) for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) stacks.push([sx + (a - 0.5) * 1.02, 0.2 + y * 0.3, sz + (b - 1) * 0.66, y]);
  const r = rng(33);
  g.add(instances(geo, m.jute, stacks.length, (o, i) => { const [x, y, z] = stacks[i]; o.position.set(x + (r() - 0.5) * 0.08, y, z + (r() - 0.5) * 0.06); o.rotation.y = (r() - 0.5) * 0.14; }, { cast: true }));

  const N = 16, moving = new THREE.InstancedMesh(geo, m.jute, N), o = new THREE.Object3D();
  moving.castShadow = moving.receiveShadow = true; moving.frustumCulled = false; g.add(moving);
  g.userData.setLoad = (t) => {
    for (let i = 0; i < N; i++) {
      const d = t * (len + N * 1.25) - i * 1.25, k = d / len; // travels up the belt, then into the dark of the box
      const on = k > 0 && k < 1.12;
      o.position.set(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * Math.min(k, 1) + 0.2, 0); o.rotation.set(0, i % 2 ? 0.06 : -0.05, k < 1 ? ang : 0);
      o.scale.setScalar(on ? 1 : 0.0001); o.updateMatrix(); moving.setMatrixAt(i, o.matrix);
    }
    moving.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// ---------------------------------------------------------------- port
export const SHIP = { x: 266, z: -28.2, deck: 7.2 };
export const SLOT = { x: 262, y: SHIP.deck + 0.5 + BOX.H * 2.5, z: SHIP.z + 8.86 }; // where the consignment lands

export function makePort(m, q) {
  const g = new THREE.Group();
  const apron = mesh(new THREE.PlaneGeometry(1500, 160), m.concrete, FIELD_END + 750, 0.0, QUAY_Z + 80, g); apron.rotation.x = -Math.PI / 2; apron.receiveShadow = true;
  const s = new THREE.Group();
  box(1500, 6, 1.4, m.concreteDark, FIELD_END + 750, -2.97, QUAY_Z - 0.6, s);
  for (let x = 184; x < 430; x += 12) { const f = mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.4, 14), m.rubber, x, -1, QUAY_Z - 1.6, s); f.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.6, 12), m.dark, x + 5, 0.3, QUAY_Z + 0.7, s); }
  for (const z of [QUAY_Z + 2.4, 9.6]) box(260, 0.05, 0.14, m.steel, 320, 0.03, z, s);
  g.add(bake(s, { cast: false }));

  // yard stacks: shared corrugated box, muted trade colours
  const unit = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.05 });
  for (const z of [1, -1]) { const p = mesh(corrugated(BOX.L, BOX.H, 0.42, 0.06), white, 0, 0, z * BOX.W / 2, unit); if (z < 0) p.rotation.y = Math.PI; }
  for (const x of [1, -1]) { const p = mesh(corrugated(BOX.W, BOX.H, 0.42, 0.05), white, x * BOX.L / 2, 0, 0, unit); p.rotation.y = x * Math.PI / 2; }
  const top = mesh(new THREE.PlaneGeometry(BOX.L, BOX.W), white, 0, BOX.H / 2, 0, unit); top.rotation.x = -Math.PI / 2;
  const unitGeo = bake(unit).children[0].geometry;
  const tones = ['#3c5f4d', '#a08a58', '#cfc8b6', '#7a4f3f', '#566a70', '#8a8f86', '#3b4641', '#c2b79c'].map((c) => new THREE.Color(c));
  const r = rng(77), yard = [];
  for (let bx = 0; bx < 8; bx++) for (let bz = 0; bz < 4; bz++) { const h = 2 + Math.floor(r() * 3); for (let y = 0; y < h; y++) yard.push([292 + bx * 13.4, BOX.H / 2 + y * BOX.H, 14 + bz * 2.9]); }
  g.add(instances(unitGeo, white, yard.length, (o, i) => o.position.set(...yard[i]), { cast: true, color: (c) => c.copy(tones[Math.floor(r() * tones.length)]) }));

  // ---- ship-to-shore crane
  const crane = new THREE.Group(), cs = new THREE.Group(), P = m.cranePaint; crane.position.set(262, 0, 0);
  const zl = 9.6, zs = QUAY_Z + 2.4, H = 31;
  for (const x of [-8.5, 8.5]) {
    for (const z of [zl, zs]) { box(1.1, H, 1.3, P, x, H / 2 + 1, z, cs); box(4.4, 0.9, 1.3, m.dark, x, 0.75, z, cs); for (const k of [-1.4, -0.5, 0.5, 1.4]) { const w = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14), m.steel, x + k, 0.36, z, cs); w.rotation.x = Math.PI / 2; } }
    box(0.9, 1.3, zl - zs, P, x, 13, (zl + zs) / 2, cs); box(0.9, 1.3, zl - zs, P, x, H, (zl + zs) / 2, cs);
    strut([x, 13.6, zs], [x, H, zl], 0.5, P, cs);
  }
  for (const z of [zl, zs]) { box(17, 1.4, 1, P, 0, H, z, cs); }
  box(17, 1.2, 1, P, 0, 13, zl, cs);
  for (const x of [-2.6, 2.6]) { box(0.8, 1.7, 68, P, x, H + 1.9, -17, cs); box(0.1, 0.06, 68, m.steel, x * 0.8, H + 2.8, -17, cs); }
  for (let z = -50; z < 17; z += 6) box(5.2, 0.4, 0.4, P, 0, H + 2.4, z, cs);
  for (const x of [-3.2, 3.2]) { strut([x * 2, H + 0.6, zs], [x * 0.5, H + 17, zs + 2], 0.7, P, cs); strut([x, H + 17, zs + 2], [x, H + 2.6, zl + 2], 0.4, P, cs); strut([x * 0.7, H + 17, zs + 2], [x * 0.8, H + 2.8, -30], 0.22, P, cs); strut([x * 0.7, H + 17, zs + 2], [x * 0.8, H + 2.8, -48], 0.22, P, cs); }
  box(7, 0.6, 0.8, P, 0, H + 17, zs + 2, cs);
  box(6.4, 3.4, 8, m.ivory, 0, H + 4.6, 9, cs);
  crane.add(bake(cs)); g.add(crane);

  const trolley = new THREE.Group(), ts = new THREE.Group();
  box(5.4, 0.7, 4, m.dark, 0, H + 1.0, 0, ts); box(2, 2.2, 2, m.ivory, 4.2, H - 0.8, 1, ts); box(2.04, 1.1, 2.04, m.glass, 4.2, H - 0.7, 1, ts);
  trolley.add(bake(ts)); trolley.position.x = 262; g.add(trolley);
  const spreader = new THREE.Group(), ss = new THREE.Group();
  for (const z of [-0.5, 0.5]) box(12, 0.34, 0.26, m.goldPaint, 0, 0.42, z, ss);
  for (const x of [-6, 6]) box(0.36, 0.34, 2.5, m.goldPaint, x, 0.42, 0, ss);
  for (const x of [-6, 6]) for (const z of [-1.12, 1.12]) box(0.22, 0.5, 0.18, m.dark, x, 0.24, z, ss);
  box(3.6, 0.8, 1.5, m.dark, 0, 0.9, 0, ss); spreader.add(bake(ss)); g.add(spreader);
  const ropeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 6), ropes = [];
  for (const x of [-1.6, 1.6]) for (const z of [-0.65, 0.65]) { const c = mesh(ropeGeo, m.dark, 262 + x, 0, z, g); c.userData.z = z; ropes.push(c); }
  g.userData.setCrane = (y, z) => { // y = underside of spreader
    trolley.position.z = z; spreader.position.set(262, y, z);
    const top = H + 0.8, bot = y + 1.2;
    ropes.forEach((c) => { c.position.y = (top + bot) / 2; c.position.z = z + c.userData.z; c.scale.y = top - bot; });
  };

  // ---- vessel, bow towards +X
  const ship = new THREE.Group(), hs = new THREE.Group();
  const outline = new THREE.Shape(); outline.moveTo(-74, -11); outline.lineTo(46, -11); outline.bezierCurveTo(62, -10.5, 74, -5, 80, 0); outline.bezierCurveTo(74, 5, 62, 10.5, 46, 11); outline.lineTo(-74, 11); outline.quadraticCurveTo(-77, 0, -74, -11);
  const hull = (h, mat, y, k = 1) => { const hg = new THREE.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false, curveSegments: 24 }); hg.rotateX(-Math.PI / 2); hg.scale(k, 1, k); return mesh(hg, mat, 0, y, 0, hs); };
  hull(7.4, m.hull, -0.6); hull(0.35, m.gold, 0.55, 1.003); hull(0.12, m.deck, SHIP.deck - 0.38, 0.992);
  // bulwark at the bow
  for (const z of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, f = (t) => [46 + 33.5 * t, SHIP.deck + 0.2, z * 10.8 * Math.sqrt(Math.max(0, 1 - t ** 2.4))]; const s1 = strut(f(a), f(b), 0.16, m.hull, hs); s1.scale.y = 8; }
  for (let i = 0; i < 7; i++) box(13, 0.5, 20.6, m.deck, -46 + i * 14, SHIP.deck, 0, hs);
  box(9, 15, 20, m.ivory, -62, SHIP.deck + 7, 0, hs); box(9.1, 1.2, 18, m.glass, -62, SHIP.deck + 13, 0, hs); box(6, 1.6, 23, m.ivory, -61, SHIP.deck + 15, 0, hs);
  for (let y = 2; y < 12; y += 2.6) box(9.06, 0.7, 17, m.dark, -62, SHIP.deck + y, 0, hs);
  box(4.5, 14, 5, m.greenPaint, -69.5, SHIP.deck + 6.5, 0, hs); box(4.6, 1, 5.1, m.gold, -69.5, SHIP.deck + 10.6, 0, hs);
  box(0.4, 9, 0.4, m.ivory, -60, SHIP.deck + 20, 0, hs); box(0.4, 7, 0.4, m.ivory, 66, SHIP.deck + 3, 0, hs);
  ship.add(bake(hs));
  const cargo = [];
  for (let i = 0; i < 7; i++) for (let k = 0; k < 8; k++) {
    const x = -46 + i * 14, z = -8.85 + k * 2.53;
    const isSlot = Math.abs(SHIP.x + x - SLOT.x) < 9 && k === 7 ;
    const h = isSlot ? 2 : 2 + ((i * 3 + k * 5) % 3 === 0 ? 1 : 0) + (r() > 0.7 ? 1 : 0);
    for (let y = 0; y < Math.min(h, isSlot ? 2 : 4); y++) cargo.push([x, SHIP.deck + 0.5 + BOX.H * (y + 0.5), z]);
  }
  ship.add(instances(unitGeo, white, cargo.length, (o, i) => o.position.set(...cargo[i]), { cast: true, color: (c) => c.copy(tones[Math.floor(r() * tones.length)]) }));
  ship.position.set(SHIP.x, 0, SHIP.z); g.add(ship); g.userData.ship = ship;
  return g;
}

// ---------------------------------------------------------------- sea and chart
export function makeSea(m) {
  const g = new THREE.Group();
  const nrm = canvasTexture(512, 512, (c, w, h) => {
    // tileable height field from summed periodic waves, converted to normals
    const H = new Float32Array(w * h), r = rng(4), W = Array.from({ length: 26 }, () => [Math.round((r() - 0.5) * 26), Math.round((r() - 0.5) * 26), r() * 6.28, 0.3 + r()]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const [a, b, ph, k] of W) v += (k / (2 + Math.hypot(a, b) * 0.35)) * Math.sin(((a * x) / w + (b * y) / h) * 6.2832 + ph); H[y * w + x] = v; }
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dx = H[y * w + ((x + 1) % w)] - H[i], dy = H[((y + 1) % h) * w + x] - H[i], j = i * 4; im.data[j] = 128 - dx * 300; im.data[j + 1] = 128 - dy * 300; im.data[j + 2] = 235; im.data[j + 3] = 255; }
    c.putImageData(im, 0, 0);
  }, { repeat: [70, 45], srgb: false });
  const mat = new THREE.MeshStandardMaterial({ color: '#1d4a39', roughness: 0.34, metalness: 0.1, normalMap: nrm, normalScale: new THREE.Vector2(0.55, 0.55) });
  const sea = mesh(new THREE.PlaneGeometry(2100, 1350), mat, FIELD_END + 1050, -1.6, QUAY_Z - 675, g); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true;

  const wakeTex = canvasTexture(1024, 256, (c, w, h) => {
    const im = c.createImageData(w, h), r = rng(8);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = Math.abs(y / h - 0.5) * 2, spread = 0.12 + (1 - u) * 0.85; // u = 1 at the stern
      const edge = Math.exp(-(((v - spread) / 0.05) ** 2)) * u * 0.8, core = Math.exp(-((v / 0.13) ** 2)) * u ** 1.5;
      const j = (y * w + x) * 4; im.data[j] = 245; im.data[j + 1] = 241; im.data[j + 2] = 226; im.data[j + 3] = 255 * Math.min(1, (edge + core) * (0.45 + r() * 0.55)) * 0.85;
    }
    c.putImageData(im, 0, 0);
  });
  const wake = mesh(new THREE.PlaneGeometry(150, 46), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, depthWrite: false, opacity: 0, fog: false }), 0, -1.45, 0, g); wake.rotation.x = -Math.PI / 2;

  // chart graticule: the sea turns into a chart as the camera climbs
  const pos = []; for (let x = 200; x <= 1400; x += 60) pos.push(x, 0, QUAY_Z - 4, x, 0, -700); for (let z = -40; z >= -700; z -= 60) pos.push(200, 0, z, 1400, 0, z);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const grid = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: '#d9c58e', transparent: true, opacity: 0, fog: false })); grid.position.y = -1.3; g.add(grid);
  Object.assign(g.userData, { wake, grid });
  return g;
}
