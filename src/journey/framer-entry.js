/** Bundle entry for Framer. Copy lives in native Framer layers, so this only drives the canvas. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createScene } from './scene.js';
import { SHIFT } from './index.js';

export async function mountCanvas(canvas, { track, onReady, onFail } = {}) {
  if (!track) throw new Error('ScrollJourney: no element matches Track ID');
  gsap.registerPlugin(ScrollTrigger);
  const host = canvas.parentElement, state = { p: 0 };
  let scene;
  const paint = () => { const s = SHIFT[host.clientWidth / host.clientHeight < 0.95 ? 'tall' : 'wide'](state.p); scene.setProgress(state.p, { x: s[0], y: s[1] }); };
  scene = await createScene(canvas, { quality: Math.min(innerWidth, innerHeight) < 700 ? 'low' : 'high' });
  const fit = () => { scene.resize(host.clientWidth, host.clientHeight); paint(); };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  const tween = gsap.to(state, { p: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
  const lost = (e) => { e.preventDefault(); onFail?.(); }, back = () => { fit(); onReady?.(); };
  canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back);
  onReady?.(); scene.warm();
  return () => { ro.disconnect(); tween.scrollTrigger?.kill(); tween.kill(); canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back); scene.destroy(); };
}
