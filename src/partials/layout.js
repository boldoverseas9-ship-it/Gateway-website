const NAV_ITEMS = [
  { id: 'products', label: 'Products', href: '/products/' },
  { id: 'business', label: 'Our business', href: '/business/' },
  { id: 'global-trade', label: 'Global trade', href: '/global-trade/' },
  { id: 'about', label: 'About', href: '/about/' },
];

const FOOTER_ITEMS = [
  { id: 'products', label: 'Products', href: '/products/' },
  { id: 'business', label: 'Our business', href: '/business/' },
  { id: 'global-trade', label: 'Global trade', href: '/global-trade/' },
  { id: 'about', label: 'About', href: '/about/' },
  { id: 'partnerships', label: 'Partnerships', href: '/partnerships/' },
  { id: 'contact', label: 'Contact', href: '/contact/' },
];

function navLink(item, currentPage, extraClass = '') {
  const isCurrent = item.id === currentPage;
  const cls = [extraClass, isCurrent ? 'is-current' : ''].filter(Boolean).join(' ');
  const classAttr = cls ? ` class="${cls}"` : '';
  const currentAttr = isCurrent ? ' aria-current="page"' : '';
  return `<a href="${item.href}"${classAttr}${currentAttr}>${item.label}</a>`;
}

export function renderHeader(currentPage) {
  const enquireHref = currentPage === 'home' ? '#enquire' : '/contact/';
  const enquireCurrent = currentPage === 'contact' ? ' aria-current="page"' : '';
  const enquireClass = currentPage === 'contact' ? 'act is-current' : 'act';
  const logoHref = currentPage === 'home' ? '#top' : '/';
  const logoLabel =
    currentPage === 'home'
      ? 'Gateway Imports and Exports, top of page'
      : 'Gateway Imports and Exports, home';

  const desktopLinks = NAV_ITEMS.map((item) => navLink(item, currentPage)).join('\n      ');
  const mobileLinks = [
    ...NAV_ITEMS.map((item) => navLink(item, currentPage)),
    `<a href="${enquireHref}" class="${enquireClass}"${enquireCurrent}>Enquire</a>`,
  ].join('\n        ');

  return `<header class="bar">
  <a class="mark" href="${logoHref}" aria-label="${logoLabel}"><img class="on-day" src="/brand/logo.webp" alt="" width="482" height="160"><img class="on-night" src="/brand/logo-light.webp" alt="" width="482" height="160"></a>
  <nav class="desk-nav" aria-label="Main">
      ${desktopLinks}
      <a class="${enquireClass}" href="${enquireHref}"${enquireCurrent}>Enquire</a>
  </nav>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu">
    <span class="menu-btn-label">Menu</span>
    <span class="menu-icon" aria-hidden="true"><span></span><span></span></span>
  </button>
</header>
<div class="mobile-drawer" id="mobile-menu" hidden>
  <nav aria-label="Mobile">
        ${mobileLinks}
  </nav>
  <p class="mobile-meta">Gateway Exports &middot; India &middot; Established 2021</p>
</div>`;
}

export function renderFooter(currentPage) {
  const links = FOOTER_ITEMS.map((item) => navLink(item, currentPage)).join('\n        ');
  const reviewLine =
    currentPage === 'home'
      ? `\n    <p class="review">Draft for review. View it as <a href="?mode=film">film</a> or <a href="?mode=static">still page</a>.</p>`
      : '';

  return `<footer class="site-footer">
  <div class="footer-top">
    <div class="footer-brand">
      <a class="sign" href="/"><img src="/brand/logo-light.webp" alt="Gateway Imports and Exports" width="482" height="160" loading="lazy"></a>
      <p class="footer-tagline">Connecting Agricultural Markets. Delivering Reliable Trade.</p>
    </div>
    <nav class="footer-nav" aria-label="Footer">
        ${links}
    </nav>
  </div>
  <div class="footer-bottom">
    <p>Gateway Exports. Agricultural commodity trading, India. Established 2021.</p>
    <p>The film is computer-generated. The truck, port and people in it are illustrations, not Gateway's own.</p>${reviewLine}
  </div>
</footer>`;
}
