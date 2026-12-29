/**
 * One Consignment: a scroll-driven scene that follows a single container
 * from the field edge to open water. Deterministic: setProgress(p) always
 * draws the same picture, so it plays in reverse and can be pre-rendered.
 * Nothing renders unless progress, size or quality changes.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PALETTE, canvasTexture, ramp, smooth, track } from './kit.js';
import { makeContainer, makeTruck, BOX } from './truck.js';
import { makeLand, makeRoad, makeCommodities, makeLoading, makePort, makeSea, SHIP, SLOT, STOP_X } from './places.js';

const WHITE = new THREE.Color('#fff3de');

export const QUALITY = {
  high: { dpr: 2, shadow: 2048, crop: 17000, blades: 5, grain: 2600, aa: true },
  low: { dpr: 1.5, shadow: 1024, crop: 6000, blades: 4, grain: 1300, aa: true },
};

const BED = 1.25 + BOX.H / 2;

// Beats on the 0..1 timeline
export const BEAT = { load: [0.325, 0.43], doors: [0.42, 0.45], drive: [0.44, 0.735], hook: [0.735, 0.775], hoist: [0.775, 0.875], sail: [0.885, 1] };

// Camera position and target, both relative to the container. [p, px,py,pz, tx,ty,tz, fov]
const CAMERA = track([
  [0.00, -74, 1.0, -5.5, -82, 0.2, -60, 34],
  [0.10, -71, 0.2, -8.5, -78, -0.6, -50, 34],
  [0.165, -48, 0.9, -4.2, -45.5, -1.5, -10.2, 34],
  [0.20, -43, 0.15, -6.2, -42.6, -1.45, -10.0, 32],
  [0.315, -33.2, 0.15, -6.2, -32.8, -1.45, -10.0, 32],
  [0.362, -22, 3.6, 12.5, -10.5, -0.9, -0.6, 34],
  [0.42, -14.5, 1.3, 14.5, -4.5, -0.5, 0, 33],
  [0.475, 13.5, -0.6, 13.5, 2.4, -0.1, 0, 32],
  [0.545, 5, 0.1, 27, 2.0, 0.6, 0, 27],
  [0.62, -5, 0.4, 27, 2.2, 0.6, 0, 27],
  [0.68, -23, 6.5, 17, 6, 0.6, -2, 34],
  [0.735, -5, 5.5, 41, 0, 7, -7, 40],
  [0.79, -8, 6, 40, 0, 4.5, -6, 40],
  [0.835, -31, 11, 28, 0, 1.5, -4, 38],
  [0.87, -31, 19, 17, 0, -1, -2, 36],
  [0.91, -20, 66, 24, 2, 0, -5, 38],
  [0.95, 0, 150, 34, 8, 0, -9, 40],
  [1.00, 14, 270, 54, 14, 0, -16, 40],
]);
// Haze: near, far
const HAZE = track([[0, 22, 165], [0.17, 20, 170], [0.45, 40, 210], [0.7, 50, 260], [0.86, 70, 420], [0.93, 260, 1100], [1, 500, 2000]]);
// Sun direction (from target) and strength
const SUN = track([[0, -34, 17, -40, 4.2], [0.13, -26, 24, -14, 4.0], [0.2, -16, 26, 13, 3.5], [0.45, 16, 30, 24, 3.4], [0.86, 14, 34, 24, 3.3], [1, 40, 34, 26, 3.4]]);
const AIR = [[0, '#f3dcae', '#b9c9c2'], [0.18, '#f2e2c2', '#c3d0c8'], [0.45, '#efe8d8', '#c4d1cb'], [0.86, '#ebe8dc', '#b9cac5'], [0.94, '#7f9384', '#7f9384'], [1, '#2a5745', '#2a5745']]
  .map(([p, h, t]) => [p, new THREE.Color(h), new THREE.Color(t)]);

function materials() {
  const std = (color, roughness, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const weave = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#a58c63'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      const o = ((x + y) / 8) % 2; c.fillStyle = o ? 'rgba(255,232,180,0.3)' : 'rgba(70,45,15,0.3)'; c.fillRect(x + 1, y + 1, 6, 6);
      c.fillStyle = 'rgba(40,25,8,0.35)'; c.fillRect(x, y, 8, 1); c.fillRect(x, y, 1, 8);
    }
  }, { repeat: [1, 1] });
  return {
    green: std(PALETTE.green, 0.6, 0.12), greenPaint: std(PALETTE.green, 0.32, 0.2), ivory: std('#ebe5d6', 0.55), paint: new THREE.MeshPhysicalMaterial({ color: '#ece6d8', roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
    gold: std(PALETTE.gold, 0.5, 0.25), goldPaint: std('#a58440', 0.5, 0.2), cranePaint: std('#a8925f', 0.55, 0.15),
    steel: std('#8d8c85', 0.42, 0.7), alu: std('#b9b8b0', 0.38, 0.75), chassis: std('#2c2f2c', 0.6, 0.35), dark: std('#1c201e', 0.6, 0.1), rubber: std('#252623', 0.92), guard: std('#262925', 0.75, 0, { side: THREE.DoubleSide }),
    glass: std('#18231f', 0.08, 0.55), lamp: std('#fdf6e2', 0.15, 0, { emissive: '#fff1c9', emissiveIntensity: 0.35 }), amber: std('#c9822a', 0.4), tail: std('#8e2f22', 0.4),
    wood: std('#8a6d45', 0.9), jute: std('#ffffff', 0.95, 0, { map: weave }), concrete: std('#a39d8d', 0.95), concreteDark: std('#8f8a7b', 0.95), stone: std('#ece5d4', 0.9), hull: std('#14332a', 0.5, 0.15), deck: std('#64483b', 0.85),
  };
}

const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r)));

/** Built in slices with a yield between each, so the page stays responsive while it loads. */
export async function createScene(canvas, { quality = 'high', preserve = false, fontFamily = '"Anek Latin Variable", "Anek Latin", sans-serif' } = {}) {
  const q = QUALITY[quality];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#efe7d6', 40, 200);
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const env = pm.fromScene(room, 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.42;
  pm.dispose(); room.dispose?.();

  // vertex-coloured dome, not tone mapped, because three applies fog after tone mapping: this way sky and haze always meet
  const dome = new THREE.SphereGeometry(1, 8, 64);
  dome.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dome.attributes.position.count * 3), 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  const skyH = new THREE.Color(), skyT = new THREE.Color(), skyC = new THREE.Color();
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

  const hemi = new THREE.HemisphereLight('#fff6e2', '#8f7d58', 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe9c4', 3.4);
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const m = materials();
  const step = async (f) => { const g = f(); await breathe(); return g; };
  await breathe();
  const land = await step(() => makeLand(q)), road = await step(() => makeRoad(m, fontFamily)), goods = await step(() => makeCommodities(m, q));
  const loading = await step(() => makeLoading(m)), port = await step(() => makePort(m, q)), sea = await step(() => makeSea(m));
  const truck = await step(() => makeTruck(m)), box = await step(() => makeContainer(m));
  scene.add(land, road, goods, loading, port, sea, truck, box);

  const camera = new THREE.PerspectiveCamera(32, 1.6, 0.3, 4000);
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), anchor = new THREE.Vector3();
  let size = { w: 0, h: 0, dpr: 1 }, shift = { x: 0, y: 0 }, p = 0, dead = false;

  function driveX(t) { // ease away, cruise, brake
    const u = ramp(t, ...BEAT.drive), a = 0.16;
    const f = (v) => (v < a ? (v * v) / (2 * a) : v > 1 - a ? 1 - a - ((1 - v) ** 2) / (2 * a) : v - a / 2);
    return (STOP_X * f(u)) / (1 - a);
  }

  function pose(t) {
    const x = driveX(t);
    truck.position.x = x; truck.userData.roll(x);
    loading.userData.setLoad(ramp(t, ...BEAT.load));
    box.userData.setDoors(1 - smooth(t, ...BEAT.doors));

    const hook = smooth(t, ...BEAT.hook), u = ramp(t, ...BEAT.hoist), sail = ramp(t, ...BEAT.sail);
    const up = smooth(u, 0, 0.42), across = smooth(u, 0.28, 0.78), down = smooth(u, 0.66, 1);
    const high = 22.5, by = BED + (high - BED) * up - (high - SLOT.y) * down, bz = SLOT.z * across;
    const go = sail * sail * (2 - sail), sx = 200 * go, sz = -270 * go;
    box.position.set(x + sx, by, bz + sz);
    port.userData.ship.position.set(SHIP.x + sx, 0, SHIP.z + sz);
    // spreader comes down to the box, carries it, then lets go
    const top = BOX.H / 2, after = smooth(t, BEAT.hoist[1], BEAT.hoist[1] + 0.03);
    if (t < BEAT.hoist[0]) port.userData.setCrane(25 + (BED + top - 25) * hook, 0);
    else port.userData.setCrane((sail > 0 ? SLOT.y : by) + top + after * 14, bz);
    const { wake, grid } = sea.userData;
    wake.position.set(SHIP.x + sx - 150, -1.45, SHIP.z + sz); wake.material.opacity = smooth(sail, 0.08, 0.4) * 0.8;
    grid.material.opacity = smooth(t, 0.93, 0.985) * 0.3;
    anchor.copy(box.position);
  }

  function setAir(t) {
    let i = 0; while (i < AIR.length - 2 && t > AIR[i + 1][0]) i++;
    const k = ramp(t, AIR[i][0], AIR[i + 1][0]);
    skyH.copy(AIR[i][1]).lerp(AIR[i + 1][1], k); skyT.copy(AIR[i][2]).lerp(AIR[i + 1][2], k);
    scene.fog.color.copy(skyH);
    const dp = dome.attributes.position, dc = dome.attributes.color;
    for (let j = 0; j < dp.count; j++) { skyC.copy(skyH).lerp(skyT, smooth(dp.getY(j), 0.01, 0.4)); dc.setXYZ(j, skyC.r, skyC.g, skyC.b); }
    dc.needsUpdate = true;
    const [n, f] = HAZE(t); scene.fog.near = n; scene.fog.far = f;
    const [sx, sy, sz, si] = SUN(t);
    // the light follows whatever the camera is looking at
    const early = 1 - smooth(t, 0.27, 0.36), wide = smooth(t, 0.68, 0.76), ext = 15 + early * 9 + wide * 44;
    sun.target.position.copy(anchor).lerp(aim, early); sun.target.position.y = 0;
    const len = 2.4; sun.position.copy(sun.target.position).add(new THREE.Vector3(sx, sy, sz).multiplyScalar(len)); sun.intensity = si; sun.color.set('#ffd9a0').lerp(WHITE, smooth(t, 0.05, 0.45));
    const c = sun.shadow.camera;
    if (Math.abs(c.right - ext) > 0.01) { c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 1; c.far = 330; c.updateProjectionMatrix(); }
  }

  function frame() {
    const [px, py, pz, tx, ty, tz, fov] = CAMERA(p), aspect = size.w / size.h;
    eye.set(px, py, pz).add(anchor); aim.set(tx, ty, tz).add(anchor);
    // narrow screens: widen the lens first, then step back, so the subject still fits
    let v = fov;
    if (aspect < 1.5) {
      const hRef = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * 1.5) * (aspect < 0.8 ? 0.74 + 0.26 * smooth(p, 0.31, 0.36) * (1 - smooth(p, 0.7, 0.76)) : 0.94);
      v = Math.min(58, Math.max(fov, (2 * Math.atan(Math.tan(hRef / 2) / aspect) * 180) / Math.PI));
      const got = 2 * Math.atan(Math.tan((v * Math.PI) / 360) * aspect), back = Math.tan(hRef / 2) / Math.tan(got / 2);
      if (back > 1 && p > 0.3) eye.sub(aim).multiplyScalar(back).add(aim);
    }
    camera.fov = v; camera.aspect = aspect; camera.position.copy(eye); camera.lookAt(aim);
    camera.near = p > 0.88 ? 2 : 0.25;
    camera.setViewOffset(size.w, size.h, -shift.x * size.w, -shift.y * size.h, size.w, size.h);
    sky.position.copy(eye); sky.scale.setScalar(2500);
    // whole districts leave the scene graph once the haze has closed over them
    goods.visible = p < 0.38; loading.visible = p < 0.56; port.visible = p > 0.5; land.visible = p < 0.93; road.visible = p > 0.05;
  }

  function render() {
    if (dead || !size.w) return;
    pose(p); frame(); setAir(p);
    renderer.render(scene, camera);
  }

  await renderer.compileAsync(scene, camera); // shaders compile off the main thread where the driver allows

  return {
    /** Upload each district before the visitor reaches it. The visible frame is redrawn in the same task. */
    async warm() { for (const t of [0.2, 0.26, 0.31, 0.39, 0.55, 0.7, 0.8, 0.9, 1]) { await new Promise((r) => (globalThis.requestIdleCallback || setTimeout)(r, { timeout: 400 })); if (dead) return; const keep = p; p = t; render(); p = keep; render(); } },
    setProgress(v, offset) { p = Math.min(1, Math.max(0, v)); if (offset) shift = offset; render(); },
    resize(w, h, dpr = Math.min(window.devicePixelRatio || 1, q.dpr)) {
      size = { w, h, dpr }; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); render();
    },
    render,
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr: size.dpr, gpu: (() => { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })() }),
    finish: () => { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); },
    destroy() {
      dead = true;
      const seen = new Set();
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((mt) => { if (seen.has(mt)) return; seen.add(mt); mt.map?.dispose(); mt.normalMap?.dispose(); mt.dispose(); }); if (o.isInstancedMesh) o.dispose(); });
      sun.shadow.map?.dispose(); env.dispose(); renderer.dispose();
    },
  };
}
