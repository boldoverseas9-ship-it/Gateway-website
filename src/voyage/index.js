/**
 * Open ocean, then the ship sails in from the left and docks: a second film between "How an order moves" and the footer.
 * Its last picture stays in place behind the enquiry form.
 * Same method as the homepage film (still pictures, painted by film/painter.js), but separate from it:
 * nothing is fetched until the visitor comes near, and the pictures are let go when they move on.
 */
import './voyage.css';
import data from './voyage.json';
import phone from './phone.json';
import { createPainter } from '../film/painter.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const { way, cuts } = data; // way: [scroll 0-1, film frame] pairs; cuts: [from, to] frames where one shot melts into the next
const between = (list, x) => { let i = 1; while (i < list.length - 1 && list[i][0] < x) i++; const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * clamp((x - a) / (b - a || 1)); };

export function mountVoyage(root, film) {
  const stage = root?.querySelector('[data-voyage-stage]'), run = root?.querySelector('[data-voyage-run]');
  if (!stage || film.dataset.mode !== 'film') return null; // the plain page shows one picture instead
  const canvas = stage.querySelector('canvas'), lite = Math.min(innerWidth, innerHeight) < 600 || (navigator.deviceMemory || 8) <= 4;
  const upright = matchMedia('(orientation: portrait) and (max-width: 599px)'), keep = lite ? 10 : 16;
  let name, count, step, base, centre, painter, blobs, asked, busy, turn = 0; const maps = new Map();
  function pick() { // upright phones have their own sharp pictures (scripts/phone-frames.py)
    const tall = upright.matches, set = tall ? phone : data.sets[lite ? 'small' : 'wide']; name = tall ? 'phone' : lite ? 'small' : 'wide'; ({ count, step } = set);
    base = tall ? '/voyage-phone/small' : `/voyage/${data.version}/${name}`; centre = tall ? phone.centre : data.centre; // each build has its own folder, so old and new pictures can never mix
    painter?.destroy(); painter = createPainter(canvas, { w: data.flow.w, h: data.flow.h, scale: set.scale });
    for (const b of maps.values()) b.close(); maps.clear(); blobs = new Array(count); asked = new Set(); busy = new Set(); turn++;
  }
  pick();
  const says = [...run.querySelectorAll('[data-voyage-say]')].map((el) => [el, ...el.dataset.voyageSay.split(' ').map(Number)]), note = stage.querySelector('.voyage-note');
  let at = 0, dir = 1, near = false, started = false, drawn = -1, late = 0, draws = 0, goal = 0, id = 0, then = 0, still = 0;

  const frameAt = (p) => between(way, p), inCut = (f) => cuts.find(([a, b]) => f > a && f < b);
  const wanted = (i) => { const d = (i - at) * dir; return d <= keep + 2 && d >= -keep / 2 - 2; };
  function draw(force) {
    let i = Math.min(count - 1, Math.floor(at + 1e-3)), t = Math.max(0, at - i);
    if (!maps.has(i)) { let best = -1; for (const k of maps.keys()) if (best < 0 || Math.abs(k - at) < Math.abs(best - at)) best = k; if (best < 0) return; if (Math.abs(best - at) > 1.5) late++; i = best; t = 0; }
    if (at === drawn && !force) return; drawn = at; draws++;
    const b = maps.get(i), W = canvas.width, H = canvas.height, k = Math.max(W / b.width, H / b.height), w = W / (b.width * k), h = H / (b.height * k);
    const x = W / H > 1.5 ? (1 - w) / 2 : clamp(between(centre, at * step) - w / 2, 0, 1 - w);
    painter.paint((n) => maps.get(n), i, t, [x, (1 - h) / 2, w, h], force);
    const n = i + (dir > 0 ? 2 : -1); painter.warm(n, maps.get(n)); stage.dataset.ready = '';
  }
  async function decode(i) {
    if (!near || i < 0 || i >= count || maps.has(i) || busy.has(i) || !blobs[i]) return;
    const mine = turn, set = busy; set.add(i);
    try { const b = await createImageBitmap(blobs[i]); if (mine !== turn || !near || (!wanted(i) && maps.size)) b.close(); else { maps.set(i, b); if (Math.abs(i - at) < 2 || maps.size === 1) draw(true); } } catch { /* a damaged picture is skipped */ } finally { set.delete(i); }
    if (near && mine === turn) tend();
  }
  function tend() {
    for (const [k, b] of maps) if (!wanted(k) && maps.size > 1) { b.close(); maps.delete(k); }
    const c = Math.floor(at);
    for (let d = 0; d <= keep && busy.size < 4; d++) { decode(c + d * dir); if (d <= keep / 2 && busy.size < 4) decode(c - d * dir); }
  }
  function start() {
    if (started) return; started = true; const mine = turn;
    fetch(`${base}.flow`).then((r) => { if (!r.ok) throw 0; return new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }).then((b) => { if (mine !== turn) return; painter.motion = new Int8Array(b); draw(true); }).catch(() => {});
    const next = () => { let b = -1, s = 1e9; for (let i = 0; i < count; i++) if (!asked.has(i)) { const v = (i % 12 ? 40 : 0) + (i >= at ? i - at : (at - i) * 1.6); if (v < s) { s = v; b = i; } } if (b >= 0) asked.add(b); return b; };
    const work = async () => { for (let i = next(); i >= 0 && mine === turn; i = next()) { try { const r = await fetch(`${base}/${String(i).padStart(3, '0')}.avif`); if (r.ok) { const b = await r.blob(); if (mine !== turn) return; blobs[i] = b; if (near && wanted(i)) tend(); } } catch { /* the poster stays */ } } };
    for (let k = 0; k < 5; k++) work();
  }
  function show(f) { const i = clamp(f / step, 0, count - 1); if (Math.abs(i - at) > 0.01) dir = i > at ? 1 : -1; at = i; draw(); tend(); }

  // Touch screens scroll in uneven steps, so the picture eases after the page. The wheel is already smoothed by film/scroll.js.
  const touch = matchMedia('(pointer: coarse)').matches; let pos = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - then) / 1000); then = now;
    let aim = goal; const idle = now - still > 140, cut = inCut(goal);
    if (idle && cut) aim = goal * 2 < cut[0] + cut[1] ? cut[0] : cut[1]; // never rest between the two shots
    const d = aim - pos, soft = touch || idle || pos !== goal && aim !== goal; pos = !soft || Math.abs(d) < 0.02 ? aim : pos + d * (1 - Math.exp(-(idle ? 9 : 18) * dt));
    show(pos); id = pos !== aim || (cut && !idle) ? requestAnimationFrame(tick) : 0;
  }
  function place() {
    if (film.dataset.mode !== 'film') return;
    const r = run.getBoundingClientRect(), all = root.getBoundingClientRect(), v = stage.clientHeight || innerHeight, was = near;
    near = r.top < innerHeight * 1.5 && all.bottom > -innerHeight * 0.75;
    if (r.top < innerHeight * 3 && all.bottom > -innerHeight) start();
    if (!near) { if (was) { for (const b of maps.values()) b.close(); maps.clear(); drawn = -1; } return; }
    const p = clamp(-r.top / Math.max(1, r.height - v)), g = frameAt(p); let most = 0;
    for (const [el, a, b] of says) { const o = clamp((p - a + (a ? 0 : 0.02)) / 0.035) * (1 - clamp((p - b) / 0.035)); el.style.opacity = o; el.style.visibility = o > 0.02 ? 'visible' : 'hidden'; most = Math.max(most, o); }
    stage.style.setProperty('--say', most); note.style.opacity = clamp((all.bottom - v) / (v * 0.3));
    if (g !== goal || !was) { goal = g; still = performance.now(); if (!was) { pos = goal; draw(true); tend(); } }
    if (!id) { then = performance.now() - 16; id = requestAnimationFrame(tick); }
  }
  const fit = () => { const d = Math.min(devicePixelRatio || 1, upright.matches ? 2 : 1.5, 1600 / Math.max(stage.clientWidth, 1)); canvas.width = Math.max(1, Math.round(canvas.clientWidth * d)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * d)); draw(true); place(); };
  addEventListener('scroll', place, { passive: true }); new ResizeObserver(fit).observe(stage); fit();
  upright.addEventListener('change', () => { pick(); started = false; near = false; drawn = -1; at = pos = 0; fit(); });
  return { info: () => ({ name, frame: pos, goal, near, loaded: blobs.filter(Boolean).length, count, decoded: maps.size, draws, late, kind: painter.kind }) };
}
