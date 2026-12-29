import '@fontsource-variable/anek-latin/wdth.css';
import './shared.css';
import './style.css';
import './site.js';
import { initEnquiryForm } from './form.js';
import film from './film/film.json';
import { mountFilm, pickMode } from './film/index.js';

const q = new URLSearchParams(location.search), force = q.get('mode');
window.film = mountFilm(document.querySelector('.film'), { mode: pickMode(force), data: film });

initEnquiryForm(document.querySelector('form'));
