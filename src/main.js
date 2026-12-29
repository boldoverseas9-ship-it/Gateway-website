import '@fontsource-variable/anek-latin/wdth.css';
import './style.css';
import film from './film/film.json';
import { mountFilm, pickMode } from './film/index.js';

const q = new URLSearchParams(location.search), force = q.get('mode');
window.film = mountFilm(document.querySelector('.film'), { mode: pickMode(force), data: film });

const form = document.querySelector('form'), note = form.querySelector('.note');
const messages = {
  commodity: 'Choose a commodity.', company: 'Enter your company name.', name: 'Enter your name.', email: 'Enter an email address we can reply to, like name@company.com.',
};
const check = (el) => {
  const ok = el.checkValidity(), e = document.getElementById(`${el.id}-e`);
  el.setAttribute('aria-invalid', String(!ok)); e.textContent = ok ? '' : messages[el.name];
  if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', e.id);
  return ok;
};
const required = [...form.querySelectorAll('[required]')];
required.forEach((el) => el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el)));
document.addEventListener('click', (e) => { const r = e.target.closest('[data-role]')?.dataset.role; if (r) { form.role.value = r; form.dispatchEvent(new Event('change')); } });
form.addEventListener('change', () => { form.querySelector('[data-place]').textContent = form.role.value === 'buy' ? 'Delivery location' : 'Supply location'; });
form.addEventListener('submit', (e) => {
  e.preventDefault(); note.textContent = '';
  const bad = required.filter((el) => !check(el));
  if (bad.length) return bad[0].focus();
  // No inbox is connected yet, so never claim that it was sent.
  note.textContent = 'Your details are complete, but nothing was sent: this prototype has no inbox connected yet.';
  note.focus();
});
