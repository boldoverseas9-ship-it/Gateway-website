// Who carries each leg under each delivery term, and before which leg the risk passes.
const TERMS = {
  EXW: ['Ex works', 0, 'bbbbbbb', 'The seller makes the goods available at a named place. You load them, clear them for export and arrange the whole journey.'],
  FCA: ['Free carrier', 2, 'ssbbbbb', 'The seller clears the goods for export and hands them to your carrier at a named place, shown here as the port terminal. You arrange everything after that.'],
  FOB: ['Free on board', 3, 'sssbbbb', 'The seller clears the goods for export and loads them on board at a named port. You arrange the sea freight, insurance and import.'],
  CFR: ['Cost and freight', 3, 'ssssbbb', 'The seller also pays the freight to the destination port. The risk is still yours once the goods are on board.'],
  CIF: ['Cost, insurance and freight', 3, 'sssssbb', 'The seller pays the freight to the destination port and buys at least minimum insurance cover for you. The risk is yours once the goods are on board.'],
  DAP: ['Delivered at place', 7, 'sssssbs', 'The seller carries the goods to a named place, ready for you to unload. You clear them for import and pay the duties.'],
};
// The opening photograph dims with the scroll as the globe rises over it.
export function mountOpening(root) {
  const hero = root.querySelector('.g-hero');
  let queued = false, done = false;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const paint = () => {
    queued = false;
    const p = scrollY / hero.offsetHeight;
    if (p > 1.2 && done) return;
    done = p > 1.2;
    // the Earth's glow fades at its top edge only while it is still rising
    root.style.setProperty('--lip', `${(3.25 * clamp((1 - p) / 0.25)).toFixed(2)}rem`);
    root.style.setProperty('--dusk', clamp(p / 0.3).toFixed(3));
    root.style.setProperty('--words', (1 - clamp((p - 0.06) / 0.3)).toFixed(3));
    hero.toggleAttribute('data-away', p > 0.3);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener('resize', paint);
  // reaching the buttons by keyboard brings them back
  hero.addEventListener('focusin', () => { if (hero.hasAttribute('data-away')) scrollTo({ top: 0, behavior: 'instant' }); });
  paint();
}

export function mountDeal(root) {
  const track = root.querySelector('.g-track'), say = root.querySelector('.g-say'), legs = [...root.querySelectorAll('.g-legs li')];
  root.querySelector('.g-pick').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const [name, k, who, text] = TERMS[b.textContent];
    root.querySelectorAll('.g-pick button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    track.style.setProperty('--k', k);
    legs.forEach((li, i) => { const s = who[i] === 's'; li.dataset.who = s ? 'seller' : 'buyer'; li.querySelector('span').textContent = s ? 'Seller' : 'You'; });
    say.replaceChildren(Object.assign(document.createElement('b'), { textContent: name }), text);
  });
}
