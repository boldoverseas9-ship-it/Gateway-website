import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, canvasTexture, mesh, box, bake } from './kit.js';

export const BOX = { L: 12.19, H: 2.6, W: 2.44 };
const FONT = '"Anek Latin Variable", "Anek Latin", sans-serif';

/** Corrugated panel in the XY plane facing +Z. UVs stay planar, so painted lettering follows the ribs. */
export function corrugated(w, h, pitch = 0.28, depth = 0.045) {
  const xs = [];
  const n = Math.round(w / pitch), p = w / n;
  for (let i = 0; i < n; i++) xs.push([i * p, 0], [i * p + p * 0.3, 0], [i * p + p * 0.5, -depth], [i * p + p * 0.8, -depth]);
  xs.push([w, 0]);
  const pos = [], uv = [];
  const v = (x, z, y) => { pos.push(x - w / 2, y - h / 2, z); uv.push(x / w, y / h); };
  for (let i = 0; i < xs.length - 1; i++) {
    const [x0, z0] = xs[i], [x1, z1] = xs[i + 1];
    v(x0, z0, 0); v(x1, z1, 0); v(x1, z1, h);
    v(x0, z0, 0); v(x1, z1, h); v(x0, z0, h);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function weathered(ctx, w, h, base, seed = 7) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, l = 20 + r() * h * 0.4;
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,245,220,0.022)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(x, y, 1 + r() * 5, l);
  }
  const g = ctx.createLinearGradient(0, h * 0.72, 0, h);
  g.addColorStop(0, 'rgba(150,122,80,0)'); g.addColorStop(1, 'rgba(150,122,80,0.26)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

export function makeContainer(m) {
  const { L, H, W } = BOX;
  const root = new THREE.Group();
  const body = new THREE.Group();

  const sideTex = canvasTexture(4096, 874, (c, w, h) => {
    weathered(c, w, h, PALETTE.green);
    c.fillStyle = PALETTE.ivory;
    c.textBaseline = 'alphabetic';
    c.font = `700 400px ${FONT}`;
    c.fontStretch = 'condensed';
    const t = 'Gateway Exports';
    const tw = c.measureText(t).width, target = w * 0.8;
    c.save(); c.translate(w * 0.07, h * 0.62); c.scale(target / tw, 1); c.fillText(t, 0, 0); c.restore();
    c.fillStyle = PALETTE.gold;
    c.fillRect(w * 0.07, h * 0.735, w * 0.8, 10);
    c.font = `500 84px ${FONT}`;
    c.fillText('Connecting Agricultural Markets. Delivering Reliable Trade.', w * 0.07, h * 0.87);
  });
  const side = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.62, metalness: 0.12 });
  const plain = m.green;

  const a = mesh(corrugated(L - 0.3, H - 0.3), side, 0, 0, W / 2 - 0.02, root);
  const b = mesh(corrugated(L - 0.3, H - 0.3), side, 0, 0, -W / 2 + 0.02, root);
  b.rotation.y = Math.PI;
  for (const s of [a, b]) { s.castShadow = s.receiveShadow = true; }
  const front = mesh(corrugated(W - 0.3, H - 0.3), plain, L / 2 - 0.02, 0, 0, body);
  front.rotation.y = Math.PI / 2;
  const roof = mesh(corrugated(L - 0.2, W - 0.2, 0.34, 0.03), plain, 0, H / 2 - 0.02, 0, body);
  roof.rotation.x = -Math.PI / 2;
  box(L - 0.2, 0.12, W - 0.2, m.wood, 0, -H / 2 + 0.1, 0, body);
  // frame
  for (const y of [-H / 2 + 0.08, H / 2 - 0.08]) {
    for (const z of [-W / 2 + 0.06, W / 2 - 0.06]) box(L, 0.16, 0.12, plain, 0, y, z, body);
    for (const x of [-L / 2 + 0.06, L / 2 - 0.06]) box(0.12, 0.16, W, plain, x, y, 0, body);
  }
  for (const x of [-L / 2 + 0.08, L / 2 - 0.08]) for (const z of [-W / 2 + 0.08, W / 2 - 0.08]) {
    box(0.17, H, 0.17, plain, x, 0, z, body);
    for (const y of [-H / 2 + 0.06, H / 2 - 0.06]) box(0.24, 0.15, 0.22, m.steel, x, y, z, body);
  }
  // inner liner so the open doors look into a dark box
  box(L - 0.4, H - 0.3, 0.02, m.dark, 0, 0, W / 2 - 0.12, body);
  box(L - 0.4, H - 0.3, 0.02, m.dark, 0, 0, -W / 2 + 0.12, body);
  root.add(bake(body));

  const doors = [1, -1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(-L / 2, 0, s * (W / 2 - 0.05));
    const d = new THREE.Group(), dw = W / 2 - 0.07;
    box(0.07, H - 0.3, dw, plain, 0, 0, -s * dw / 2, d);
    for (const k of [0.3, 0.74]) {
      const r = mesh(new THREE.CylinderGeometry(0.025, 0.025, H - 0.2, 8), m.steel, -0.08, 0, -s * dw * k, d);
      for (const y of [-0.7, 0.7]) box(0.08, 0.08, 0.14, m.steel, -0.07, y, r.position.z, d);
      box(0.04, 0.05, 0.34, m.steel, -0.11, -0.25, -s * (dw * k - 0.12), d);
    }
    hinge.add(bake(d));
    hinge.userData.side = s;
    root.add(hinge);
    return hinge;
  });
  root.userData.setDoors = (open) => doors.forEach((h) => { h.rotation.y = h.userData.side * open * 1.9; });
  return root;
}

function wheelGeo() {
  const tyre = new THREE.LatheGeometry([
    [0.3, -0.14], [0.44, -0.15], [0.5, -0.12], [0.515, -0.06], [0.5, -0.045], [0.515, -0.03], [0.515, 0.03], [0.5, 0.045], [0.515, 0.06], [0.5, 0.12], [0.44, 0.15], [0.3, 0.14],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  tyre.rotateX(Math.PI / 2);
  return tyre;
}

export function makeTruck(m) {
  const truck = new THREE.Group();
  const s = new THREE.Group();
  const { L } = BOX;

  // --- trailer
  for (const z of [-0.45, 0.45]) {
    box(11.9, 0.34, 0.13, m.chassis, -0.1, 1.02, z, s);
    box(L, 0.06, 0.2, m.chassis, 0, 1.21, z, s);
  }
  for (let x = -5.6; x <= 5.6; x += 1.6) box(0.1, 0.2, 2.3, m.chassis, x, 1.12, 0, s);
  for (const x of [-6, 6]) box(0.22, 0.2, 2.44, m.chassis, x, 1.15, 0, s);
  for (const z of [-0.8, 0.8]) { box(0.14, 0.85, 0.14, m.chassis, 2.4, 0.66, z, s); box(0.34, 0.05, 0.3, m.chassis, 2.4, 0.22, z, s); }
  for (const z of [-1.16, 1.16]) { // side guards
    for (const y of [0.55, 0.85]) box(3.7, 0.1, 0.04, m.alu, -0.5, y, z, s);
    for (const x of [-2.1, -0.5, 1.1]) box(0.06, 0.55, 0.05, m.alu, x, 0.8, z, s);
  }
  box(0.1, 0.16, 2.35, m.alu, -6.05, 0.62, 0, s);
  for (const z of [-0.95, 0.95]) { box(0.05, 0.14, 0.4, m.tail, -6.12, 0.62, z, s); box(0.08, 0.5, 0.5, m.rubber, -5.85, 0.62, z, s); }
  for (const z of [-0.96, 0.96]) for (const x of [-4.95, -3.65, -2.35]) {
    const g = new THREE.CylinderGeometry(0.62, 0.62, 0.46, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8);
    g.rotateX(Math.PI / 2);
    mesh(g, m.guard, x, 0.55, z, s);
  }

  // --- tractor
  for (const z of [-0.42, 0.42]) box(5.6, 0.26, 0.1, m.chassis, 6.0, 0.82, z, s);
  box(1.0, 0.08, 0.95, m.chassis, 4.75, 1.13, 0, s);
  const cabShape = new THREE.Shape();
  cabShape.moveTo(0, 0); cabShape.lineTo(2.18, 0); cabShape.quadraticCurveTo(2.3, 0.02, 2.31, 0.16);
  cabShape.lineTo(2.33, 1.02); cabShape.lineTo(2.07, 2.24); cabShape.quadraticCurveTo(1.98, 2.62, 1.6, 2.74);
  cabShape.lineTo(0.35, 2.98); cabShape.quadraticCurveTo(0.02, 3.0, 0, 2.7); cabShape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.09, bevelSegments: 5, curveSegments: 10 });
  cabGeo.translate(0, 0, -1.1);
  const cx = 6.62, cy = 0.95;
  mesh(cabGeo, m.paint, cx, cy, 0, s);
  // windscreen, laid on the raked face
  const ws = mesh(new RoundedBoxGeometry(0.05, 1.12, 2.06, 3, 0.02), m.glass, cx + 2.31, cy + 1.66, 0, s);
  ws.rotation.z = Math.atan2(0.26, 1.22);
  const visor = box(0.34, 0.05, 2.1, m.dark, cx + 2.22, cy + 2.36, 0, s); visor.rotation.z = -0.25;
  // side glass, door seams, handles, steps
  const win = new THREE.Shape();
  win.moveTo(0, 0); win.lineTo(1.02, -0.06); win.lineTo(0.86, 0.78); win.lineTo(0, 0.82); win.closePath();
  for (const z of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(win, { depth: 0.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.01, bevelSegments: 2 });
    mesh(g, m.glass, cx + 1.02, cy + 1.3, z * 1.21 - 0.01, s);
    for (const [x, h, y] of [[0.94, 2.2, 1.2], [2.12, 1.1, 0.62]]) box(0.018, h, 0.012, m.dark, cx + x, cy + y, z * 1.212, s);
    box(0.22, 0.04, 0.05, m.dark, cx + 1.14, cy + 1.06, z * 1.23, s);
    box(1.9, 0.09, 0.012, m.gold, cx + 1.05, cy + 0.72, z * 1.212, s);
    for (const y of [-0.12, -0.42]) box(0.55, 0.06, 0.2, m.alu, cx + 1.75, cy + y, z * 1.12, s);
    // mirrors
    box(0.1, 0.62, 0.24, m.dark, cx + 2.2, cy + 1.72, z * 1.45, s);
    box(0.05, 0.05, 0.3, m.dark, cx + 2.15, cy + 2.02, z * 1.3, s);
    // skirts, tank, wheel arches
    box(1.25, 0.62, 0.62, m.alu, 5.95, 0.72, z * 0.9, s);
    box(0.05, 0.66, 0.64, m.dark, 5.62, 0.72, z * 0.9, s); box(0.05, 0.66, 0.64, m.dark, 6.28, 0.72, z * 0.9, s);
    const arch = new THREE.CylinderGeometry(0.66, 0.66, 0.44, 24, 1, true, Math.PI / 2, Math.PI);
    arch.rotateX(Math.PI / 2);
    for (const ax of [4.75, 7.75]) mesh(arch.clone(), m.guard, ax, 0.53, z * 0.98, s);
    // lights
    const hl = mesh(new RoundedBoxGeometry(0.1, 0.24, 0.5, 3, 0.04), m.lamp, cx + 2.4, cy - 0.02, z * 0.86, s); hl.rotation.y = z * -0.12;
    box(0.06, 0.05, 0.5, m.amber, cx + 2.42, cy - 0.2, z * 0.86, s);
  }
  mesh(new RoundedBoxGeometry(0.42, 0.5, 2.42, 4, 0.08), m.greenPaint, cx + 2.2, cy - 0.2, 0, s);
  box(0.03, 0.62, 1.5, m.dark, cx + 2.42, cy + 0.52, 0, s);
  for (let i = 0; i < 5; i++) box(0.05, 0.035, 1.46, m.alu, cx + 2.435, cy + 0.28 + i * 0.12, 0, s);
  box(0.02, 0.12, 0.62, m.dark, cx + 2.42, cy - 0.28, 0, s);
  // deflector up to container height, stack
  const def = new THREE.Shape();
  def.moveTo(0, 0); def.lineTo(1.5, -0.12); def.quadraticCurveTo(0.9, 0.35, 0.1, 0.42); def.lineTo(0, 0.4); def.closePath();
  const dg = new THREE.ExtrudeGeometry(def, { depth: 1.9, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 3 });
  mesh(dg, m.paint, cx + 0.06, cy + 2.92, -0.95, s);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 12), m.alu, 6.45, 2.3, 1.05, s);
  truck.add(bake(s));

  // --- wheels: spin about Z
  const spin = [];
  const tg = wheelGeo();
  const hub = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 24), m.alu, 0, 0, 0, hub); disc.rotation.x = Math.PI / 2;
  const cap = mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.32, 16), m.steel, 0, 0, 0, hub); cap.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const h = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.175, 8), m.dark, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0, hub); h.rotation.x = Math.PI / 2;
  }
  mesh(tg, m.rubber, 0, 0, 0, hub);
  const baked = bake(hub);
  for (const x of [-4.95, -3.65, -2.35, 4.75, 7.75]) for (const z of [-1.03, 1.03]) {
    const w = baked.clone(); w.position.set(x, 0.53, z); truck.add(w); spin.push(w);
  }
  truck.userData.roll = (dist) => spin.forEach((w) => { w.rotation.z = -dist / 0.515; });
  return truck;
}
