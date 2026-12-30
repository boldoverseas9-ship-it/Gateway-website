const NAV_ITEMS = [
  { id: 'products', label: 'Products', href: '/products/' },
  { id: 'business', label: 'Our business', href: '/business/' },
  { id: 'global-trade', label: 'Global trade', href: '/global-trade/' },
  { id: 'about', label: 'About', href: '/about/' },
];

const FOOTER_PRODUCTS = [
  { id: 'rice', label: 'Rice', href: '/products/#rice' },
  { id: 'chana-dal', label: 'Chana dal', href: '/products/#chana-dal' },
  { id: 'pulses', label: 'Pulses', href: '/products/#pulses' },
  { id: 'maize', label: 'Maize', href: '/products/#maize' },
  { id: 'essential-groceries', label: 'Essential groceries', href: '/products/#essential-groceries' },
];

const FOOTER_EXPLORE = [
  { id: 'products', label: 'All products', href: '/products/' },
  { id: 'business', label: 'Our business', href: '/business/' },
  { id: 'global-trade', label: 'Global trade', href: '/global-trade/' },
  { id: 'about', label: 'About', href: '/about/' },
];

const FOOTER_WORK = [
  { id: 'partnerships', label: 'Institutional partnerships', href: '/partnerships/' },
  { id: 'contact', label: 'Contact us', href: '/contact/' },
  { id: 'supply', label: 'Offer a supply', href: '/contact/?role=supply' },
  { id: 'faq', label: 'Buyer questions', href: '/contact/#faq' },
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
    `<a href="${enquireHref}" class="${enquireClass}"${enquireCurrent}>Contact us</a>`,
  ].join('\n        ');

  return `<header class="bar">
  <a class="mark" href="${logoHref}" aria-label="${logoLabel}"><img class="on-day" src="/brand/logo.webp" alt="" width="482" height="160"><img class="on-night" src="/brand/logo-light.webp" alt="" width="482" height="160"></a>
  <nav class="desk-nav" aria-label="Main">
      ${desktopLinks}
      <a class="${enquireClass}" href="${enquireHref}"${enquireCurrent}>Contact us</a>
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
  const productLinks = FOOTER_PRODUCTS.map((item) => navLink(item, currentPage)).join('\n          ');
  const exploreLinks = FOOTER_EXPLORE.map((item) => navLink(item, currentPage)).join('\n          ');
  const workLinks = FOOTER_WORK.map((item) => navLink(item, currentPage)).join('\n          ');
  return `<footer class="site-footer">
  <div class="footer-top">
    <div class="footer-brand">
      <a class="sign" href="/"><img src="/brand/logo-light.webp" alt="Gateway Imports and Exports" width="482" height="160" loading="lazy"></a>
      <p class="footer-tagline">Connecting Agricultural Markets. <span>Delivering Reliable Trade.</span></p>
      <p class="footer-sub">Business-to-business agricultural commodity trading, India. Established 2021.</p>
    </div>
    <nav class="footer-groups" aria-label="Footer">
      <div class="footer-col">
        <p class="footer-heading">Commodities</p>
        <div class="footer-list">
          ${productLinks}
        </div>
      </div>
      <div class="footer-col">
        <p class="footer-heading">Company</p>
        <div class="footer-list">
          ${exploreLinks}
        </div>
      </div>
      <div class="footer-col">
        <p class="footer-heading">Work with us</p>
        <div class="footer-list">
          ${workLinks}
        </div>
      </div>
    </nav>
  </div>
  <div class="footer-bottom">
    <p>&copy; ${new Date().getFullYear()} Gateway Exports</p>
    <a class="footer-up" href="#top">Back to top<span class="footer-up-ring" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></span></a>
  </div>
</footer>`;
}
