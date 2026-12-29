/**
 * One continuous motion for mouse wheel and touchpad.
 * The page follows the hand like a damped spring: it speeds up and slows down without steps, and never overshoots.
 * Keyboard, scrollbar and touch keep the browser's own scrolling.
 */
export function createScroll(onmove) {
  const root = document.scrollingElement, max = () => root.scrollHeight - innerHeight;
  let pos = scrollY, goal = pos, vel = 0, pull = 13, set = pos, on = false, then = 0, trip = null, id = 0, dead = false;
  const go = () => { if (!on && !dead) { on = true; then = performance.now(); id = requestAnimationFrame(tick); } };
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - then) / 1000)); then = now;
    if (trip) { // a link was followed
      const t = Math.min(1, (trip.t += dt) / trip.long), e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      pos = goal = trip.from + (trip.to - trip.from) * e; vel = 0; if (t === 1) trip = null;
    } else {
      const x = pos - goal, e = Math.exp(-pull * dt), k = (vel + pull * x) * dt; vel = (vel - pull * k) * e; pos = goal + (x + k) * e;
      if (Math.abs(pos - goal) < 0.15 && Math.abs(vel) < 4) { pos = goal; vel = 0; }
    }
    scrollTo(0, pos); set = scrollY; onmove(pos);
    if (trip || pos !== goal) id = requestAnimationFrame(tick); else on = false;
  }
  const wheel = (e) => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const box = e.target.closest?.('textarea, select'); if (box && box.scrollHeight > box.clientHeight + 1) return;
    e.preventDefault(); trip = null;
    const d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight * 0.9 : 1);
    // small steps can only come from a touchpad, which is already smooth: follow it more closely
    pull += ((Math.abs(d) < 45 ? 22 : 13) - pull) * 0.2;
    goal = Math.min(max(), Math.max(0, goal + d)); go();
  };
  const scrolled = () => { if (on && Math.abs(scrollY - set) < 2) return; if (on) { cancelAnimationFrame(id); on = false; trip = null; } pos = goal = set = scrollY; vel = 0; onmove(pos); };
  addEventListener('wheel', wheel, { passive: false }); addEventListener('scroll', scrolled, { passive: true });
  return {
    get pos() { return pos; },
    to(y, smooth) { y = Math.min(max(), Math.max(0, y)); vel = 0; if (smooth) { trip = { from: pos, to: y, t: 0, long: Math.min(2.4, 0.7 + Math.abs(y - pos) / 6000) }; go(); } else { trip = null; pos = goal = y; scrollTo(0, y); set = scrollY; onmove(pos); } },
    destroy() { dead = true; cancelAnimationFrame(id); removeEventListener('wheel', wheel); removeEventListener('scroll', scrolled); },
  };
}
