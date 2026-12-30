import '@fontsource-variable/anek-latin/wdth.css';
import './shared.css';
import './style.css';
import './site.js';
import { initEnquiryForm } from './form.js';
import film from './film/film.json';
import phone from './film/phone.json';
import { mountFilm, pickMode } from './film/index.js';
import { mountVoyage } from './voyage/index.js';

const q = new URLSearchParams(location.search), force = q.get('mode');
// Upright phones play their own sharp pictures (scripts/phone-frames.py); every other screen plays the wide film.
const root = document.querySelector('.film'), upright = matchMedia('(orientation: portrait) and (max-width: 599px)');
const slim = { ...film, stills: { ...film.stills, small: phone.count }, step: { ...film.step, small: phone.step }, flow: { ...film.flow, scale: { ...film.flow.scale, small: phone.scale } } };
const play = () => { window.film = mountFilm(root, { mode: pickMode(force), ...(upright.matches ? { data: slim, base: 'film-2-phone', sharp: 2 } : { data: film, base: 'film-2' }) }); };
play();
upright.addEventListener('change', () => { window.film.destroy(); play(); });
window.voyage = mountVoyage(document.querySelector('.voyage'), root);

initEnquiryForm(document.querySelector('form'));
