import '@fontsource-variable/anek-latin/wdth.css';
import './shared.css';
import './inner.css';
import './globe/globe.css';
import './trade.css';
import './pages.css';
import './site.js';
import { initEnquiryForm } from './form.js';

initEnquiryForm(document.querySelector('form[data-enquiry]'));

const globe = document.querySelector('[data-globe]');
if (globe) import('./globe/index.js').then(({ mountGlobe }) => {
  const q = new URLSearchParams(location.search);
  window.globe = mountGlobe(globe, { force: q.get('mode'), region: q.get('region') });
  // the globe makes the page longer, so a link to a section below it is found again
  const at = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (at) requestAnimationFrame(() => at.scrollIntoView({ behavior: 'instant' }));
});

const deal = document.querySelector('[data-deal]');
if (deal) import('./trade.js').then(({ mountDeal, mountOpening }) => { mountDeal(deal); mountOpening(document.querySelector('[data-open]')); });
