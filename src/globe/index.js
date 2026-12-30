/**
 * The globe on the Global trade page. Scrolling takes a ship from India to the region the visitor picks.
 * Routes are illustrative. The picked region travels to the enquiry form in the link.
 * ?region=europe opens with that region picked. ?mode=static, no WebGL2: one picture. Reduced motion: the globe is drawn once per choice and nothing moves.
 */
import data from './routes.json';

const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const point = ([lon, lat]) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
const FAR = 4.2, FOCAL = Math.sqrt(FAR * FAR - 1), GOLD = '#d9bd78';

function plot(path) {
  const P = path.map(point), pts = [], len = [0];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c;
    for (let k = 0; k < 16; k++) { const t = k / 16; pts.push(unit([0, 1, 2].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)))); }
  }
  pts.push(P.at(-1));
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(...pts[i].map((x, k) => x - pts[i - 1][k])));
  const total = len.at(-1);
  const at = (t) => { const s = clamp(t) * total; let lo = 1, hi = len.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (len[m] < s) lo = m + 1; else hi = m; } const f = (s - len[lo - 1]) / (len[lo] - len[lo - 1] || 1); return { v: unit(pts[lo].map((x, k) => mix(pts[lo - 1][k], x, f))), i: lo }; };
  return { pts, total, at, middle: unit(P[0].map((x, k) => x + P.at(-1)[k])) };
}

export function mountGlobe(root, { force, region } = {}) {
  if (!root) return null;
  const cell = root.querySelector('[data-globe-cell]'), [sky, ink] = cell.querySelectorAll('canvas'), g = ink.getContext('2d');
  const picks = [...root.querySelectorAll('[data-region]')], steps = [...root.querySelectorAll('[data-globe-step]')], ask = root.querySelector('[data-globe-ask]');
  const routes = Object.fromEntries(Object.entries(data.regions).map(([k, r]) => [k, { ...r, ...plot(r.path) }]));
  const calmQuery = matchMedia('(prefers-reduced-motion: reduce)'), shortQuery = matchMedia('(max-height: 32rem)');
  let to = 'southeast-asia', paint = null, ship, wake, W = 0, H = 0, scale = 1, quality = 1, seen = false, id = 0, then = 0, clock = 0, p = 0, replay = 1, slow = 0, cam = null, drag = 0, held = null, step = -1, frames = 0;

  const setMode = (m) => { root.dataset.mode = m; };
  const pickMode = () => (force === 'static' ? 'still' : calmQuery.matches || shortQuery.matches ? 'calm' : 'live');
  setMode('still');

  function choose(key, again) {
    if (!routes[key]) return;
    if (again && key !== to) { replay = 0; p = Math.min(p, progress()); }
    to = key; picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === key)));
    ask.href = `/contact/?role=buy&region=${key}`; ask.querySelector('span').textContent = routes[key].name;
    if (root.dataset.mode === 'calm') once();
  }
  picks.forEach((b) => b.addEventListener('click', () => choose(b.dataset.region, true)));
  choose(Object.hasOwn(routes, region || '') ? region : to);

  const progress = () => { const b = root.getBoundingClientRect(), bar = root.querySelector('.globe-pin').offsetTop || 0, room = b.height - cell.closest('.globe-pin').offsetHeight; const top = parseFloat(getComputedStyle(cell.closest('.globe-pin')).top) || bar; return room > 10 ? clamp((top - b.top) / room) : 0; };
  function size() {
    W = cell.clientWidth; H = cell.clientHeight; const phone = W < 700, dpr = Math.min(devicePixelRatio || 1, 2);
    scale = Math.max(Math.min(dpr, 1.25), Math.min(dpr, phone ? 2.25 : 1.75) * quality); // eases a slow computer, but never enough to look blocky
    sky.width = Math.round(W * scale); sky.height = Math.round(H * scale); ink.width = Math.round(W * dpr); ink.height = Math.round(H * dpr);
  }

  /** Turns the globe so that place v sits at screen point (fx, fy), with north up. */
  function aim(v, fx, fy, cx, cy, R) {
    const X = (fx - cx) / R, Y = (cy - fy) / R; let z = 1;
    for (let i = 0; i < 5; i++) { const k = (FAR - z) / FOCAL; z = Math.sqrt(Math.max(0.05, 1 - (X * k) ** 2 - (Y * k) ** 2)); }
    const k = (FAR - z) / FOCAL, x = X * k, y = Y * k, lat = Math.asin(v[1]), lon = Math.atan2(v[0], v[2]);
    const turn = Math.asin(clamp(x / Math.cos(lat), -0.98, 0.98)), B = Math.cos(lat) * Math.cos(turn), h = Math.hypot(v[1], B);
    return [lon - turn, Math.atan2(v[1], B) - Math.asin(clamp(y / h, -1, 1))];
  }

  /** Where the camera is for a point in the scroll: whole Earth, down to the ship, along with it, then back a little. */
  function shot(s) {
    const r = routes[to], phone = W < 700, fit = Math.min(W, H);
    const short = to === 'middle-east', wide = phone ? Math.min(W * 0.46, H * 0.46) : Math.min(H * 0.43, W * 0.42);
    const close = (short ? (phone ? 1.5 : 1.55) : 1) * (phone ? Math.max(wide, Math.min(W * 0.86, H * 0.86)) : Math.max(wide, Math.min(H * 0.86, W * 0.62)));
    const down = ease(s, 0.05, 0.24), out = ease(s, 0.86, 1), R = mix(mix(wide, close, down), mix(wide, close, short ? 0.82 : 0.62), out);
    const t = ease(s, 0.12, 0.9) * 0.55 + clamp((s - 0.12) / 0.78) * 0.45, long = Math.max(15, Math.min((phone ? 48 : clamp(W * 0.08, 54, 72)) * mix(0.5, 1, R / close), r.total * R * 0.2)), arc = (long * 0.74) / R / r.total;
    const sail = mix(arc, 1 - arc, t), here = r.at(sail), look = unit(r.at(Math.min(1, sail + 0.07 * down)).v.map((x, k) => mix(mix(r.middle[k], x, down), r.middle[k], out * 0.75)));
    const air = phone ? 14 : 26, cx = Math.max(W * 0.5, phone ? 0 : R + 64), cy = Math.max(H * 0.5, R + air) * down + H * 0.5 * (1 - down);
    return { R, cx, cy, fx: mix(cx, W * 0.52, down), fy: mix(H * 0.46, H * (phone ? 0.52 : 0.54), down), look, here, sail, t, long, down, out, fit };
  }

  function draw(c) {
    const a = cam[0] - drag, b = cam[1], sl = Math.sin(a), cl = Math.cos(a), sa = Math.sin(b), ca = Math.cos(b), { R, cx, cy } = c, r = routes[to], dpr = ink.width / W, phone = W < 700;
    // Columns of view-to-world: right, up, towards the eye.
    const turn = new Float32Array([cl, 0, -sl, -sl * sa, ca, -cl * sa, sl * ca, sa, cl * ca]);
    const sun = unit([mix(-0.72, -0.3, clamp(c.t * 1.2)), 0.42, mix(0.62, 0.95, clamp(c.t * 1.2))]);
    paint({ ...c, scale, far: FAR, turn, sun, time: clock, cloud: 0.92 }); frames++;
    const put = (v) => { const x = v[0] * cl - v[2] * sl, d = v[0] * sl + v[2] * cl, y = v[1] * ca - d * sa, z = v[1] * sa + d * ca, k = (R * FOCAL) / (FAR - z); return [cx + x * k, cy - y * k, z]; };
    const front = (z) => ease(z, 1 / FAR, 1 / FAR + 0.14);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const line = (pts, from, till, end) => { g.beginPath(); let on = false; const go = (v) => { const o = put(v); if (o[2] < 1 / FAR + 0.02) { on = false; return; } if (on) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); on = true; }; for (let i = from; i <= till; i++) go(pts[i]); if (end) go(end); g.stroke(); };
    // Every route shows faintly from far away, then only the chosen one stays.
    const others = 1 - ease(c.down, 0, 0.5);
    if (others > 0.01) for (const k in routes) if (k !== to) { g.strokeStyle = `rgb(226 203 145 / ${0.42 * others})`; g.lineWidth = 1.2; line(routes[k].pts, 0, routes[k].pts.length - 1); }
    const { v, i } = c.here;
    g.strokeStyle = 'rgb(217 189 120 / .85)'; g.lineWidth = phone ? 1.6 : 1.9; g.setLineDash([1, 7]); line(r.pts, i, r.pts.length - 1); g.setLineDash([]);
    g.strokeStyle = 'rgb(217 189 120 / .2)'; g.lineWidth = 8; line(r.pts, 0, i - 1, v); g.strokeStyle = GOLD; g.lineWidth = phone ? 2.1 : 2.5; line(r.pts, 0, i - 1, v);

    const dot = (q, text, side, strength, on) => {
      const [x, y, z] = put(q), alpha = front(z) * strength * ease(Math.min(x, W - x), -2, 14); if (alpha < 0.02) return;
      g.globalAlpha = alpha; g.fillStyle = on ? '#f5f1e7' : GOLD; g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.arc(x, y, on ? 4 : 3, 0, 7); g.fill(); if (on) { g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.stroke(); }
      g.font = `600 ${on ? (phone ? 16 : 18) : 15}px "Anek Latin Variable", sans-serif`; const w = g.measureText(text).width; const tx = clamp(side === 'left' ? x - 16 - w : side === 'below' ? x - w / 2 : x + 16, 8, Math.max(8, W - w - 8)), ty = side === 'below' ? y + 25 : y + 1;
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.shadowColor = 'rgb(6 18 13 / .95)'; g.shadowBlur = 7 * dpr; g.fillStyle = '#fbf8f0'; g.fillText(text, tx, ty); g.fillText(text, tx, ty); g.shadowBlur = 0; g.globalAlpha = 1;
    };
    if (others > 0.01) for (const k in routes) if (k !== to) dot(routes[k].pts.at(-1), routes[k].name, routes[k].label, others * 0.85, false);
    dot(r.pts[0], 'India', 'right', 1, true); dot(r.pts.at(-1), r.name, r.label, 1, true);

    // The ship and its wake lie flat on the sea, so they tilt with the globe.
    const o = put(v), alpha = front(o[2]); if (alpha < 0.02) return;
    const e = 0.01, f = r.at(c.sail + e).v, bk = r.at(c.sail - e).v, dir = unit(f.map((x, k) => x - bk[k])), side = [v[1] * dir[2] - v[2] * dir[1], v[2] * dir[0] - v[0] * dir[2], v[0] * dir[1] - v[1] * dir[0]], s = 0.004;
    const px = put(v.map((x, k) => x + dir[k] * s)), py = put(v.map((x, k) => x - side[k] * s)), m = 1 / (s * R), ax = (px[0] - o[0]) * m, ay = (px[1] - o[1]) * m, bx = (py[0] - o[0]) * m, by = (py[1] - o[1]) * m;
    const L = c.long, B = (L * ship.height) / ship.width * 1.12, moving = clamp(Math.min(c.t * 14, (1 - c.t) * 14));
    const flat = (dx, dy) => g.setTransform(ax * dpr, ay * dpr, bx * dpr, by * dpr, (o[0] + dx) * dpr, (o[1] + dy) * dpr);
    g.imageSmoothingQuality = 'high';
    flat(0, 0); g.globalAlpha = alpha * moving * 0.8; const wl = L * 2; g.drawImage(wake, -L * 0.4 - wl, -L * 0.36, wl, L * 0.72);
    g.globalAlpha = alpha * moving * 0.55; g.drawImage(wake, wake.width * 0.45, 0, wake.width * 0.55, wake.height, -L * 0.5, -B * 0.95, L * 0.99, B * 1.9);
    flat(L * 0.03, L * 0.045); g.globalAlpha = alpha * 0.45; g.filter = 'none'; g.fillStyle = '#020d16'; g.beginPath(); g.ellipse(0, 0, L * 0.49, B * 0.42, 0, 0, 7); g.fill();
    flat(0, 0); g.globalAlpha = alpha; g.drawImage(ship, -L / 2, -B / 2, L, B); g.globalAlpha = 1;
  }

  function mark(c) { const n = c.t <= 0.012 ? 0 : c.t < 0.985 ? 1 : 2; if (n === step) return; step = n; steps.forEach((el, i) => el.toggleAttribute('data-on', i === n)); }
  function once() { if (!paint) return; size(); clock = 6; const c = shot(0.95); cam = aim(c.look, c.fx, c.fy, c.cx, c.cy, c.R); drag = 0; draw(c); step = -1; steps.forEach((el) => el.removeAttribute('data-on')); }

  function tick(now) {
    id = requestAnimationFrame(tick); const gap = (now - then) / 1000, dt = Math.min(0.05, gap || 0.016); then = now; clock += dt;
    // A slower computer gets a slightly softer picture instead of a jerky one. Changing it wipes both canvases, so it comes before the drawing.
    if (gap < 0.12) { slow = slow * 0.95 + gap * 0.05; if (slow > 0.025 && quality > 0.75) { quality *= 0.8; slow = 0.016; size(); } }
    p += (progress() - p) * (1 - Math.exp(-dt * 6.5)); replay = Math.min(1, replay + dt / 2.6);
    const c = shot(p * ease(replay, 0, 1)), goal = aim(c.look, c.fx, c.fy, c.cx, c.cy, c.R);
    if (!cam) cam = goal; const k = 1 - Math.exp(-dt * (replay < 1 ? 3.2 : 12)); cam[0] += (goal[0] - cam[0]) * k; cam[1] += (goal[1] - cam[1]) * k;
    if (!held) drag *= Math.exp(-dt * 1.7);
    draw(c); mark(c);
  }
  const run = () => { const go = seen && paint && root.dataset.mode === 'live' && !document.hidden; if (go && !id) { then = performance.now(); slow = 0.016; id = requestAnimationFrame(tick); } else if (!go && id) { cancelAnimationFrame(id); id = 0; } };

  cell.addEventListener('pointerdown', (e) => { if (root.dataset.mode !== 'live' || !paint) return; held = [e.clientX, drag]; cell.setPointerCapture(e.pointerId); });
  cell.addEventListener('pointermove', (e) => { if (held) drag = clamp(held[1] + (e.clientX - held[0]) / (W * 0.45), -1.3, 1.3); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cell.addEventListener(n, () => { held = null; });

  const plain = () => { paint = null; setMode('still'); run(); };
  async function load() {
    try {
      const { createEarth } = await import('./earth.js'), pic = async (n) => { const i = new Image(); i.src = `/globe/${n}.webp`; await i.decode(); return i; };
      [paint, ship, wake] = await Promise.all([createEarth(sky, '/globe', (navigator.deviceMemory || 8) <= 2), pic('ship'), pic('wake'), document.fonts?.load('600 18px "Anek Latin Variable"').catch(() => {})]);
      root.dataset.ready = ''; if (root.dataset.mode === 'calm') once(); else run();
    } catch { plain(); }
  }
  setMode(pickMode()); size();
  if (root.dataset.mode !== 'still') {
    sky.addEventListener('webglcontextlost', plain);
    new ResizeObserver(() => { if (!paint || (cell.clientWidth === W && cell.clientHeight === H)) return; if (root.dataset.mode === 'calm') once(); else { size(); cam = null; } }).observe(cell);
    const change = () => { if (root.dataset.mode === 'still') return; setMode(pickMode()); cam = null; size(); run(); if (root.dataset.mode === 'calm') once(); };
    calmQuery.addEventListener('change', change); shortQuery.addEventListener('change', change); document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cell);
    const soon = new IntersectionObserver(([e]) => { if (e.isIntersecting) { soon.disconnect(); load(); } }, { rootMargin: '900px' }); soon.observe(cell);
  }
  return { choose, get state() { return { mode: root.dataset.mode, to, p, quality, frames, scale }; } };
}
