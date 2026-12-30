const COMMODITY_SLUGS = {
  'chana-dal': 'Chana dal',
  pulses: 'Pulses',
  rice: 'Rice',
  maize: 'Maize',
  'essential-groceries': 'Essential groceries',
  multiple: 'More than one',
};

// Regions a visitor can pick on the globe at /global-trade/
const REGIONS = {
  'southeast-asia': 'Southeast Asia',
  'middle-east': 'Middle East',
  'east-africa': 'East Africa',
  europe: 'Europe',
};

export function initEnquiryForm(form) {
  if (!form) return;
  const note = form.querySelector('.note');
  const placeLabel = form.querySelector('[data-place]');
  const messages = {
    commodity: 'Choose a commodity.',
    company: 'Enter your company name.',
    name: 'Enter the name of the person we should reply to.',
    email: 'Enter an email address we can reply to, like name@company.com.',
  };

  const check = (el) => {
    const ok = el.checkValidity();
    const err = document.getElementById(`${el.id}-e`);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.textContent = ok ? '' : messages[el.name] || 'Check this field.';
    if (ok) el.removeAttribute('aria-describedby');
    else if (err) el.setAttribute('aria-describedby', err.id);
    return ok;
  };

  const syncPlace = () => {
    if (!placeLabel || !form.role) return;
    const role = form.role.value;
    placeLabel.textContent = role === 'supply' ? 'Supply location' : 'Delivery location';
    // The full form words some labels for the kind of enquiry, and shows a tender field to institutions.
    form.querySelectorAll('[data-label]').forEach((el) => {
      el.textContent = el.getAttribute(`data-label-${role}`) || el.dataset.label;
    });
    form.querySelectorAll('[data-only]').forEach((el) => { el.hidden = el.dataset.only !== role; });
  };

  const required = [...form.querySelectorAll('[required]')];
  required.forEach((el) => {
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') check(el);
    });
    el.addEventListener('change', () => {
      if (el.getAttribute('aria-invalid') === 'true') check(el);
    });
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-role]');
    if (!trigger) return;
    const roleVal = trigger.dataset.role;
    if (roleVal === 'buy' || roleVal === 'supply') {
      const radio = form.querySelector(`input[name="role"][value="${roleVal}"]`);
      if (radio) {
        radio.checked = true;
        syncPlace();
      }
    }
  });

  form.addEventListener('change', syncPlace);

  // Pre-fill from URL parameters (used by /products/ and /global-trade/ links)
  const params = new URLSearchParams(location.search);
  const qRole = params.get('role');
  if (['buy', 'supply', 'institution'].includes(qRole)) {
    const radio = form.querySelector(`input[name="role"][value="${qRole}"]`);
    if (radio) radio.checked = true;
  }
  const qCommodity = params.get('commodity');
  if (qCommodity && form.commodity) {
    const mapped = COMMODITY_SLUGS[qCommodity.toLowerCase()] || qCommodity;
    const match = [...form.commodity.options].find(
      (opt) => opt.value.toLowerCase() === mapped.toLowerCase() || opt.textContent.toLowerCase() === mapped.toLowerCase()
    );
    if (match) form.commodity.value = match.value || match.textContent;
  }
  const region = Object.hasOwn(REGIONS, params.get('region') || '') ? REGIONS[params.get('region')] : '';
  if (region && form.place && !form.place.value) {
    form.place.value = region;
    const hint = document.getElementById('place-h');
    if (hint) hint.textContent = `You picked ${region}. Add the city or port, and the country.`;
  }
  syncPlace();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (note) note.textContent = '';
    const bad = required.filter((el) => !check(el));
    if (bad.length) return bad[0].focus();
    // No inbox is connected yet, so preserve user input and never claim it was sent.
    if (note) {
      note.textContent =
        'Your details are complete, but nothing was sent: this prototype has no inbox connected yet.';
      note.focus();
    }
  });
}
