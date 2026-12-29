import '@fontsource-variable/anek-latin/wdth.css';
import './shared.css';
import './inner.css';
import './site.js';
import { initEnquiryForm } from './form.js';

initEnquiryForm(document.querySelector('form[data-enquiry]'));
