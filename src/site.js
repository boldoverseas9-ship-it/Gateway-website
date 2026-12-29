/* ---- Shared accessible mobile menu */
const menuBtn = document.querySelector('.menu-btn');
const drawer = document.getElementById('mobile-menu');

if (menuBtn && drawer) {
  const closeMenu = ({ restoreFocus = false } = {}) => {
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    drawer.classList.remove('is-open');
    document.body.removeAttribute('data-menu-open');
    const finish = () => {
      if (menuBtn.getAttribute('aria-expanded') === 'false') {
        drawer.hidden = true;
      }
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) finish();
    else setTimeout(finish, 260);
    if (restoreFocus) menuBtn.focus();
  };

  const openMenu = () => {
    drawer.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    document.body.setAttribute('data-menu-open', 'true');
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    const firstLink = drawer.querySelector('a');
    if (firstLink) requestAnimationFrame(() => firstLink.focus());
  };

  menuBtn.addEventListener('click', () => {
    const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
    if (expanded) closeMenu();
    else openMenu();
  });

  drawer.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      closeMenu({ restoreFocus: true });
    }
  });

  const desktopMq = matchMedia('(min-width: 52.01rem)');
  desktopMq.addEventListener('change', (e) => {
    if (e.matches && menuBtn.getAttribute('aria-expanded') === 'true') {
      closeMenu();
    }
  });
}

/* ---- Light inner-page & post-cinematic motion (transform + opacity only, resilient fallback) */
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const reveals = [...document.querySelectorAll('[data-reveal]')];

if (reveals.length) {
  const show = (el) => el.classList.add('is-visible');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    reveals.forEach(show);
  } else {
    document.documentElement.classList.add('has-reveal');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.04 }
    );
    const sweepVisible = () => {
      const limit = window.innerHeight * 1.08;
      for (const el of reveals) {
        if (el.classList.contains('is-visible')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < limit || rect.bottom <= window.innerHeight) {
          show(el);
          io.unobserve(el);
        }
      }
    };
    reveals.forEach((el) => io.observe(el));
    sweepVisible();
    let sweepPending = false;
    window.addEventListener('scroll', () => {
      if (!sweepPending) {
        sweepPending = true;
        requestAnimationFrame(() => {
          sweepPending = false;
          sweepVisible();
        });
      }
    }, { passive: true });
    window.addEventListener('hashchange', () => setTimeout(sweepVisible, 60));
    window.addEventListener('load', sweepVisible, { once: true });
  }
}

/* ---- Gentle photo shift on selected inner-page media */
const shifts = [...document.querySelectorAll('[data-parallax]')];

if (shifts.length && !prefersReduced) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    for (const el of shifts) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) continue;
      const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.5 + rect.height * 0.5);
      const clamped = Math.max(-1, Math.min(1, progress));
      el.style.transform = `translate3d(0, ${(clamped * -18).toFixed(1)}px, 0) scale(1.06)`;
    }
  };
  update();
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
}
