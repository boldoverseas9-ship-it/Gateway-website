/**
 * mountJourney(root): wires the scene to page scroll and returns a cleanup function.
 * Markup is ordinary HTML that reads top to bottom without any script. This file
 * only upgrades it. See index.html for the expected structure.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp01, ramp, track } from './kit.js';

gsap.registerPlugin(ScrollTrigger);

// Where the subject sits on screen, as a fraction of the viewport, so copy has room. [p, x, y]
export const SHIFT = {
  wide: track([[0, 0, 0.27], [0.11, 0, 0.25], [0.19, 0.19, 0.05], [0.31, 0.19, 0.04], [0.36, 0.13, 0.04], [0.45, 0.12, 0.05], [0.5, 0.02, 0.17], [0.7, 0.02, 0.17], [0.75, 0.15, 0.04], [0.87, 0.15, 0.02], [0.95, 0.17, 0.0], [1, 0.2, 0]]),
  tall: track([[0, 0, 0.2], [0.1, 0, 0.19], [0.19, 0, -0.2], [0.45, 0, -0.2], [0.5, 0, 0.12], [0.7, 0, 0.12], [0.75, 0, -0.18], [0.88, 0, -0.18], [1, 0, -0.16]]),
};

export function pickMode(force) {
  if (['live', 'frames', 'static'].includes(force)) return force;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return 'static';
  try { if (!document.createElement('canvas').getContext('webgl2')) return 'static'; } catch { return 'static'; }
  // Measured, not assumed: building the scene blocks a mid-range phone for seconds, so phones and
  // low-core machines get the same journey pre-rendered. See docs/PHASE-1-ASSESSMENT.md, section 5.
  if (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4) return 'frames';
  return 'live';
}

/** Pre-rendered alternative with the same interface as the live scene. */
function createFrames(canvas, { count, url }) {
  const ctx = canvas.getContext('2d'), img = new Array(count);
  let want = 0, dead = false, size = { w: 0, h: 0 };
  const draw = () => {
    // nearest frame already decoded
    let i = -1; for (let d = 0; d < count && i < 0; d++) { if (img[want - d]) i = want - d; else if (img[want + d]) i = want + d; }
    if (i < 0) return;
    const b = img[i], k = Math.max(size.w / b.width, size.h / b.height), w = b.width * k, h = b.height * k;
    ctx.drawImage(b, (size.w - w) / 2, (size.h - h) / 2, w, h);
  };
  // coarse pass first, then fill in, six requests at a time
  const order = []; for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
  const load = async (i) => { const r = await fetch(url(i)); if (!r.ok) throw new Error(`frame ${i}: ${r.status}`); const b = await createImageBitmap(await r.blob()); if (dead) return b.close(); img[i] = b; if (Math.abs(i - want) < 16) draw(); };
  const ready = load(0);
  (async () => { await ready.catch(() => {}); const next = async () => { while (!dead && order.length) await load(order.shift()).catch(() => {}); }; order.shift(); await Promise.all(Array.from({ length: 6 }, next)); })();
  return {
    ready,
    setProgress(p) { want = Math.round(clamp01(p) * (count - 1)); draw(); },
    resize(w, h) { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = w * d; canvas.height = h * d; size = { w: canvas.width, h: canvas.height }; draw(); },
    info: () => ({ mode: 'frames', loaded: img.filter(Boolean).length, count }),
    destroy() { dead = true; img.forEach((b) => b?.close()); },
  };
}

export function mountJourney(root, { mode = pickMode(), framesUrl = 'frames', frameCount = 121, onMode } = {}) {
  const stage = root.querySelector('[data-stage]'), chapters = [...root.querySelectorAll('[data-chapter]')];
  const goods = [...root.querySelectorAll('[data-good]')];
  let canvas = root.querySelector('canvas'), scene = null, trigger = null, disposed = false, ro = null;
  const off = [];
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const ranges = chapters.map((c) => c.dataset.chapter.split(' ').map(Number));
  const state = { p: 0 };

  const setMode = (m) => { root.dataset.mode = m; onMode?.(m); };
  setMode(mode);
  if (mode === 'static') return { destroy() {}, state, info: () => ({ mode: 'static' }) };

  const tall = () => stage.clientWidth / stage.clientHeight < 0.95;
  function paint() {
    const p = state.p, [x, y] = SHIFT[tall() ? 'tall' : 'wide'](p);
    scene?.setProgress(p, { x, y }); // null while loading: the poster frame shows instead
    chapters.forEach((c, i) => {
      const [a, b] = ranges[i], f = 0.014;
      const o = Math.min(a <= 0 ? 1 : ramp(p, a, a + f), b >= 1 ? 1 : 1 - ramp(p, b - f, b));
      c.style.opacity = o; c.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
      c.toggleAttribute('data-on', o > 0.02);
    });
    goods.forEach((g) => { const [a, b] = g.dataset.good.split(' ').map(Number); g.toggleAttribute('data-near', p >= a && p < b); });
  }

  // Drop resolution, never frames, when a device struggles
  const times = []; let last = 0, dpr = 0;
  function pace() {
    if (mode !== 'live' || !scene) return;
    const now = performance.now(), dt = now - last; last = now;
    if (dt > 120) return; // idle gap, not a slow frame
    times.push(dt);
    if (times.length < 24) return;
    const mid = times.slice().sort((a, b) => a - b)[12]; times.length = 0;
    if (mid > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.8); scene.resize(stage.clientWidth, stage.clientHeight, dpr); }
  }

  const toScroll = (p) => root.offsetTop + p * (root.offsetHeight - stage.clientHeight);
  function fail() { delete stage.dataset.ready; // context lost or start-up failed: the plain page is already complete
    trigger?.scrollTrigger?.kill(); trigger?.kill(); trigger = null;
    chapters.forEach((c) => c.removeAttribute('style'));
    setMode('static'); ScrollTrigger.refresh();
  }

  const fit = () => { if (root.dataset.mode === 'static') return; scene?.resize(stage.clientWidth, stage.clientHeight, dpr || undefined); paint(); };
  function start() {
    if (disposed || trigger) return;
    setMode(mode); fit();
    trigger = gsap.to(state, { p: 1, ease: 'none', onUpdate: () => { paint(); pace(); }, scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
  }
  start(); // chapters respond to scroll at once, whether or not the scene has arrived
  ro = new ResizeObserver(fit); ro.observe(stage);

  (async () => {
    try {
      let made;
      if (mode === 'frames') {
        const t = tall() ? 'tall' : 'wide';
        made = createFrames(canvas, { count: frameCount, url: (i) => `${framesUrl}/${t}/${String(i).padStart(3, '0')}.webp` });
        await made.ready;
      } else {
        // let the headline and poster paint first
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
        const [{ createScene, QUALITY }] = await Promise.all([import('./scene.js'), document.fonts?.load('700 40px "Anek Latin Variable"')]);
        if (disposed) return;
        const quality = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4 ? 'low' : 'high';
        made = await createScene(canvas, { quality });
        dpr = Math.min(devicePixelRatio || 1, QUALITY[quality].dpr);
      }
      if (disposed) return made.destroy();
      scene = made; fit(); stage.dataset.ready = '';
      scene.warm?.();
    } catch (e) { console.warn('Journey fell back to the static page:', e); fail(); }
  })();

  on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); fail(); });
  on(canvas, 'webglcontextrestored', () => { if (!disposed) { start(); if (scene) stage.dataset.ready = ''; } });
  // chapter links and keyboard focus travel along the timeline
  const go = (c, smooth) => { const [a, b] = ranges[chapters.indexOf(c)]; window.scrollTo({ top: toScroll(a <= 0 ? 0 : a + (b - a) * 0.3), behavior: smooth ? 'smooth' : 'auto' }); };
  on(document, 'click', (e) => {
    const l = e.target.closest('a[href^="#"]'); if (!l || root.dataset.mode === 'static') return;
    const c = chapters.find((k) => `#${k.id}` === l.getAttribute('href')); if (c) { e.preventDefault(); history.replaceState(null, '', l.getAttribute('href')); go(c, true); }
  });
  on(root, 'focusin', (e) => { const c = e.target.closest('[data-chapter]'); if (c && root.dataset.mode !== 'static' && !c.hasAttribute('data-on')) go(c, false); });

  return {
    state, info: () => scene?.info(),
    destroy() { disposed = true; off.forEach((f) => f()); ro?.disconnect(); trigger?.scrollTrigger?.kill(); trigger?.kill(); scene?.destroy(); },
  };
}
