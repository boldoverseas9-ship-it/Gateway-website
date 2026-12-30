/**
 * mountFilm(root): plays a photographic film with page scroll, and returns a cleanup function.
 * The markup is ordinary HTML that reads top to bottom without script. This only upgrades it.
 */
import { createPainter } from './painter.js';
import { createScroll } from './scroll.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function pickMode(force) {
  if (force === 'film' || force === 'static') return force;
  return matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData ? 'static' : 'film';
}

// Where the subject sits across each of the eight pictures, 0 left to 1 right, for cropping on tall screens
const FOCUS = [0.62, 0.72, 0.78, 0.7, 0.4, 0.82, 0.5, 0.66];

// Pictures, not video: on laptops with shared graphics, unpacking video while the page moves makes the screen stall.
// Places are counted in pictures (0 to count - 1); a place between two pictures is worked out from how things move (painter.js).
function createPlayer(canvas, { count, url, keep, focus, flow, sharp }) {
  const painter = createPainter(canvas, flow), ctl = new AbortController();
  const blobs = new Array(count), maps = new Map(), busy = new Set();
  let at = 0, dir = 1, dead = false, drawn = -1, draws = 0, late = 0, open;
  const ready = new Promise((ok, no) => { open = { ok, no }; });
  const nearest = (i) => { let best = null; for (const k of maps.keys()) if (best === null || Math.abs(k - i) < Math.abs(best - i)) best = k; return best; };
  function draw(force) {
    let i = Math.min(count - 1, Math.floor(at + 1e-3)), t = Math.max(0, at - i); if (!maps.has(i)) { i = nearest(at); t = 0; if (i === null) return; if (Math.abs(i - at) > 1.5) late++; }
    if (at === drawn && !force) return; drawn = at; draws++;
    const b = maps.get(i), W = canvas.width, H = canvas.height, k = Math.max(W / b.width, H / b.height), w = W / (b.width * k), h = H / (b.height * k);
    painter.paint((n) => maps.get(n), i, t, [(1 - w) * (W / H < 0.95 ? focus(at) : 0.5), (1 - h) / 2, w, h], force); // tall screens follow the subject
    const n = i + (dir > 0 ? 2 : -1); painter.warm(n, maps.get(n));
  }
  const wanted = (i) => { const d = (i - at) * dir; return d <= keep + 3 && d >= -keep / 2 - 3; }; // more ahead than behind
  async function decode(i) {
    if (dead || i < 0 || maps.has(i) || busy.has(i) || !blobs[i]) return;
    busy.add(i);
    try { const b = await createImageBitmap(blobs[i]); if (dead || (!wanted(i) && maps.size)) b.close(); else { maps.set(i, b); if (Math.abs(i - at) < 2 || maps.size === 1) draw(true); } } catch { /* a damaged picture is skipped */ } finally { busy.delete(i); }
    if (!dead) tend();
  }
  function tend() {
    for (const [k, b] of maps) if (!wanted(k) && maps.size > 1) { b.close(); maps.delete(k); }
    const c = Math.floor(at);
    for (let d = 0; d <= keep && busy.size < 5; d++) { decode(c + d * dir); if (d <= keep / 2 && busy.size < 5) decode(c - d * dir); }
  }
  async function fetchPicture(i) {
    if (blobs[i] || dead) return;
    const r = await fetch(url(i), { signal: ctl.signal }); if (!r.ok) throw new Error(`picture ${i}: ${r.status}`);
    blobs[i] = await r.blob(); if (wanted(i)) tend();
  }
  // a rough version of the whole film first, then the rest, nearest first
  async function fetchAll() {
    const sparse = [], todo = new Set(); for (let i = 1; i < count; i++) todo.add(i);
    for (let i = 0; i < count; i += 16) sparse.push(i);
    const next = () => { while (sparse.length) { const i = sparse.shift(); if (todo.delete(i)) return i; } let b = -1, s = 1e9; for (const i of todo) { const d = i >= at ? i - at : (at - i) * 1.6; if (d < s) { s = d; b = i; } } if (b >= 0) todo.delete(b); return b; };
    const work = async () => { for (let i = next(); i >= 0 && !dead; i = next()) await fetchPicture(i).catch(() => {}); };
    await Promise.all(Array.from({ length: 6 }, work));
  }
  if (painter.kind === 'motion') (async () => { const r = await fetch(flow.url, { signal: ctl.signal }); if (!r.ok) throw new Error('no paths'); painter.motion = new Int8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); draw(true); })().catch(() => {}); // without them: whole pictures
  (async () => { try { await fetchPicture(0); maps.set(0, await createImageBitmap(blobs[0])); draw(true); open.ok(); fetchAll(); } catch (e) { open.no(e); } })();
  // At rest the film glides to the nearest whole picture, so what stands still is always a real, sharp one.
  let idle = 0, glide = 0;
  const show = (i) => { at = i; draw(); tend(); };
  const settle = () => { const from = at, to = Math.round(at), t0 = performance.now(); if (Math.abs(to - from) < 0.004) return; const go = (now) => { const p = clamp((now - t0) / 180); show(from + (to - from) * p * p * (3 - 2 * p)); glide = p < 1 && !dead ? requestAnimationFrame(go) : 0; }; glide = requestAnimationFrame(go); };
  let want = -1;
  return {
    ready,
    seek(i) { i = clamp(i, 0, count - 1); if (i === want) return; want = i; clearTimeout(idle); cancelAnimationFrame(glide); if (Math.abs(i - at) > 0.01) dir = i > at ? 1 : -1; show(i); idle = setTimeout(settle, 90); },
    resize(w, h) { const d = Math.min(devicePixelRatio || 1, sharp, 1920 / Math.max(w, 1)); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); draw(true); },
    info: () => ({ count, at, kind: painter.kind, loaded: blobs.filter(Boolean).length, decoded: maps.size, draws, late }),
    destroy() { dead = true; clearTimeout(idle); cancelAnimationFrame(glide); ctl.abort(); painter.destroy(); maps.forEach((b) => b.close()); maps.clear(); },
  };
}

export function mountFilm(root, { mode = pickMode(), base = 'film', data, sharp = 1.5 } = {}) {
  const { clips, top, way, lengths } = data;
  const stage = root.querySelector('[data-stage]'), canvas = stage.querySelector('canvas');
  const chapters = [...root.querySelectorAll('[data-key]')];
  // data-key="from to": when copy shows, measured in shots (0 = first picture, 1 = second, ...)
  const spans = chapters.map((c) => c.dataset.key.split(' ').map(Number));
  const state = { p: 0 }, off = [];
  root.dataset.mode = mode;
  if (mode === 'static') return { state, info: () => ({ mode }), destroy() {} };

  const lite = Math.min(innerWidth, innerHeight) < 600 || (navigator.deviceMemory || 8) <= 4;
  const set = lite ? 'small' : 'wide', count = data.stills[set];
  // scroll (0 to 1) -> film frame -> shot (0 to 7). Busy stretches are given more scroll, so the film never rushes.
  const step = data.step[set], starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0)), frames = way.at(-1);
  const frameAt = (p) => { const y = clamp(p) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(y)); return way[i] + (way[i + 1] - way[i]) * (y - i); };
  const shotAt = (f) => { let k = clips - 1; while (starts[k] > f) k--; return Math.min(clips, k + (f - starts[k]) / (k === clips - 1 ? frames - starts[k] : lengths[k])); };
  const scrollFor = (x) => { let a = 0, b = 1; for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (shotAt(frameAt(m)) < x) a = m; else b = m; } return x <= 0 ? 0 : b; };
  // Busy scenes keep more pictures than calm ones: data.at says which film frame each picture shows.
  const at = data.at?.[set]; let spot = 0;
  const pictureAt = (f) => { if (!at) return f / step; while (spot < at.length - 2 && at[spot + 1] <= f) spot++; while (spot > 0 && at[spot] > f) spot--; return spot + (f - at[spot]) / (at[spot + 1] - at[spot]); };
  const filmFrame = (i) => { if (!at) return i * step; const k = Math.min(at.length - 2, Math.floor(i)); return at[k] + (at[k + 1] - at[k]) * (i - k); };
  const player = createPlayer(canvas, { count, sharp, keep: lite ? 16 : 22, url: (i) => `${base}/${set}/${String(i).padStart(3, '0')}.avif`,
    flow: { crisp: true, url: `${base}/${set}.flow`, w: data.flow.w, h: data.flow.h, scale: data.flow.scale[set] },
    focus: (i) => { const x = shotAt(filmFrame(i)), k = Math.min(clips - 1, Math.floor(x)); return FOCUS[k] + (FOCUS[k + 1] - FOCUS[k]) * (x - k); } });
  const on = (t, e, f) => { t.addEventListener(e, f, { passive: e === 'scroll' }); off.push(() => t.removeEventListener(e, f)); };

  const shown = []; let toned = '';
  function paint() {
    const f = frameAt(state.p), x = shotAt(f); player.seek(pictureAt(f));
    chapters.forEach((c, i) => {
      const [a, b] = spans[i], f = 0.1, inn = a <= 0 ? 1 : ramp(x, a, a + f), out = b >= clips ? 1 : 1 - ramp(x, b - f, b), o = Math.min(inn, out);
      if (o === shown[i]) return; shown[i] = o; // untouched copy costs nothing
      c.style.opacity = o; c.style.setProperty('--rise', `${(1 - inn) * 28 - (1 - out) * 28}px`);
      c.style.pointerEvents = o > 0.6 ? 'auto' : 'none'; c.toggleAttribute('data-on', o > 0.02);
    });
    const past = scrollY > root.offsetTop + root.offsetHeight - 90, near = chapters.findIndex((_, i) => x >= spans[i][0] - 0.3 && x < spans[i][1] + 0.25);
    let tone = 'form'; if (!past) {
      const lit = near >= 0 && +chapters[near].style.opacity > 0.8; // copy brings its own shade; otherwise go by the picture behind the menu
      tone = lit ? chapters[near].dataset.tone : (top[Math.min(top.length - 1, Math.round(f / data.step.wide))] ?? 255) < 165 ? 'night' : 'day';
    }
    if (tone !== toned) document.documentElement.dataset.tone = toned = tone;
  }
  const fit = () => { player.resize(stage.clientWidth, stage.clientHeight); paint(); };
  const place = (y) => { state.p = clamp((y - root.offsetTop) / Math.max(1, root.offsetHeight - stage.clientHeight)); paint(); };
  // A phone moves the page itself, in uneven steps while a finger is down; the film smooths those over.
  const touch = matchMedia('(pointer: coarse)').matches; let soft = scrollY, id = 0, then = 0;
  const follow = (now) => { const d = scrollY - soft; soft = Math.abs(d) < 0.3 ? scrollY : soft + d * (1 - Math.exp(-18 * Math.min(0.05, (now - then) / 1000))); then = now; place(soft); id = soft === scrollY ? 0 : requestAnimationFrame(follow); };
  const scroll = touch ? null : createScroll(place);
  if (touch) { on(window, 'scroll', () => { if (!id) { then = performance.now(); id = requestAnimationFrame(follow); } }); off.push(() => cancelAnimationFrame(id)); } else off.push(scroll.destroy);
  const travel = (y, smooth) => { if (scroll) scroll.to(y, smooth); else scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' }); };
  const ro = new ResizeObserver(fit); ro.observe(stage); place(scrollY); fit();
  player.ready.then(() => { stage.dataset.ready = ''; }, (e) => { console.warn('Film unavailable, showing the plain page:', e); destroy(); root.dataset.mode = 'static'; });

  const go = (c, smooth) => { const [a, b] = spans[chapters.indexOf(c)], x = a <= 0 ? 0 : a + Math.min(0.25, (b - a) / 2); travel(root.offsetTop + scrollFor(x) * (root.offsetHeight - stage.clientHeight), smooth); };
  on(document, 'click', (e) => { const l = e.target.closest('a[href^="#"]'), id = l?.getAttribute('href').slice(1), c = l && chapters.find((k) => k.id === id), o = l && !c && document.getElementById(id);
    if (o && !l.matches('.skip')) { e.preventDefault(); history.replaceState(null, '', `#${id}`); travel(id === 'top' ? 0 : o.getBoundingClientRect().top + scrollY - 60, true); }
    if (c) { e.preventDefault(); history.replaceState(null, '', l.getAttribute('href')); go(c, true); } });
  on(root, 'focusin', (e) => { const c = e.target.closest('[data-key]'); if (c && !c.hasAttribute('data-on')) go(c, false); });
  function destroy() { off.splice(0).forEach((f) => f()); ro.disconnect(); player.destroy(); delete document.documentElement.dataset.tone; chapters.forEach((c) => c.removeAttribute('style')); }
  return { state, scrollFor, info: () => ({ mode, set, frame: frameAt(state.p), shot: shotAt(frameAt(state.p)), ...player.info() }), destroy };
}
