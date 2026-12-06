'use strict';
const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const money = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format((v || 0) / 100);
const when = (v) =>
  new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(v));
const dateToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
let dashboardFilters = {};
let catalog,
  user = null,
  zone = '',
  city = 'prayagraj',
  dashboard = null,
  tab = new URLSearchParams(location.search).get('tab') || 'bookings',
  page = 1,
  dirPage = 1,
  book = null,
  poll = null,
  adminType = 'artists',
  activeParlour = null;
const sessionStore = {
  get(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch {}
  },
  remove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch {}
  },
};
const formData = (form) => Object.fromEntries(new FormData(form));
async function api(path, data) {
  const response = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
function toast(message) {
  $('#liveToast').textContent = message;
  $('#liveToast').classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $('#liveToast').classList.remove('visible'), 5000);
}
function dialog(title, body) {
  $('#dialogTitle').textContent = title;
  $('#dialogBody').innerHTML = body;
  if (!$('#marketDialog').open) $('#marketDialog').showModal();
  $('#dialogBody input:not([type=hidden]),#dialogBody select,#dialogBody button')?.focus();
}
const empty = (title, body) =>
  `<div class="empty-state"><h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;
const input = (name, label, value = '', type = 'text', attrs = '') =>
  `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const textarea = (name, label, value = '', attrs = '') =>
  `<label>${esc(label)}<textarea name="${name}" rows="3" ${attrs}>${esc(value)}</textarea></label>`;
const options = (items, value, key = 'id', label = 'name') =>
  items
    .map(
      (i) =>
        `<option value="${esc(i[key])}" ${i[key] === value ? 'selected' : ''}>${esc(i[label])}</option>`,
    )
    .join('');
const zoneName = (id) => catalog?.zones.find((z) => z.id === id)?.name || id;
const serviceName = (id) => catalog?.services.find((s) => s.id === id)?.name || id;
const rating = (r) =>
  r.reviewCount
    ? `${Number(r.rating).toFixed(1)} / 5 · ${r.reviewCount} completed-service reviews`
    : 'No reviews yet';
const summary = (q) =>
  `<div class="booking-summary">${(q.lines || []).map((l) => `<div class="price-line"><span>${esc(l.name)} × ${l.quantity}</span><span>${money(l.price * l.quantity)}</span></div>`).join('')}<div class="price-line"><span>Travel charge</span><span>${money(q.travel)}</span></div><div class="price-line"><span>Peak-time charge</span><span>${money(q.peak)}</span></div><div class="price-line"><span>Discount</span><span>−${money(q.discount)}</span></div><div class="price-line"><span>Tax</span><span>${money(q.tax)}</span></div><div class="price-line total"><span>Final payable · Cash at Service</span><span>${money(q.total)}</span></div><p class="hint">${q.duration} minutes · Cancellation/rescheduling at least ${q.cancellationHours} hours before appointment. Published cancellation fee: ${money(q.cancellationFee)}.</p></div>`;
function errorOn(form, error) {
  let node = form.querySelector('.error-inline');
  if (!node) {
    node = document.createElement('p');
    node.className = 'error-inline';
    node.setAttribute('role', 'alert');
    form.prepend(node);
  }
  node.textContent = error.message;
  node.scrollIntoView({ block: 'nearest' });
}
let authEntry = 'customer';
function auth(register = false, entry = authEntry) {
  authEntry = entry;
  dialog(
    register
      ? entry === 'provider'
        ? 'Join as a beauty provider'
        : 'Create your customer account'
      : 'Welcome back',
    `<form id="authForm" class="form-stack" data-register="${register}">${register ? `${input('name', 'Full name', '', 'text', 'required minlength="2" maxlength="80" autocomplete="name"')}${input('phone', 'Mobile number', '', 'tel', 'required pattern="[6-9][0-9]{9}" maxlength="10" autocomplete="tel"')}${entry === 'provider' ? '<label>Provider type<select name="role"><option value="artist">Independent artist / parlour staff</option><option value="owner">Parlour owner</option></select></label>' : '<input type="hidden" name="role" value="customer">'}` : ''}${input('email', 'Email', '', 'email', 'required maxlength="160" autocomplete="email"')}${input('password', 'Password', '', 'password', 'required minlength="10" maxlength="256" autocomplete="' + (register ? 'new-password' : 'current-password') + '"')}<p class="hint">${register ? 'Artists and parlours need platform approval before appearing in discovery.' : 'Use your server account. Previous preview profiles are not verified accounts.'}</p><button class="primary">${register ? 'Create account' : 'Sign in'}</button><button type="button" class="text-button" id="forgotAccount">Forgot password / verify email</button><button type="button" class="text-button" data-auth-switch="${!register}">${register ? 'Already registered? Sign in' : 'New here? Create an account'}</button></form>`,
  );
}
function zonesRender() {
  const selected = zone;
  const zones = catalog.zones.filter((z) => z.city_id === city);
  if (!zones.some((z) => z.id === zone)) zone = '';
  $('#zoneSelect').innerHTML = '<option value="">Choose locality</option>' + options(zones, zone);
  $('#localityOptions').innerHTML = zones
    .map((z) => `<option value="${esc(z.name)}">${esc(z.keywords)}</option>`)
    .join('');
  $('#footerAreas').textContent = zones.map((z) => z.name).join(' · ');
  if (selected !== zone) sessionStore.remove('wc-zone');
}
async function discovery() {
  const target = $('#parlourList');
  target.classList.add('skeleton');
  $('#directoryStatus').textContent = 'Finding registered professionals…';
  const params = new URLSearchParams({ ...formData($('#discoveryForm')), zone, page: dirPage });
  for (const [k, v] of [...params]) if (!v) params.delete(k);
  try {
    const d = await api('directory?' + params);
    $('#directoryStatus').textContent =
      `${d.parlourCount} parlours · ${d.artistCount} artists${zone ? ' serving ' + zoneName(zone) : ''}. Availability is checked for your appointment.`;
    target.innerHTML = d.parlours.length
      ? d.parlours
          .map(
            (p) =>
              `<article class="market-card"><span class="tag verified">Verified parlour</span><h3><a href="/parlours/${p.id}">${esc(p.name)}</a></h3><p>${esc(zoneName(p.zone_id))}</p><p>${esc(rating(p))}</p><div class="tag-row">${p.services
                .slice(0, 5)
                .map((s) => `<span class="tag">${esc(s.name)} · ${money(s.price)}</span>`)
                .join(
                  '',
                )}</div><a class="secondary" href="/parlours/${p.id}">View services & profile →</a></article>`,
          )
          .join('')
      : empty(
          'Your local directory is growing',
          'No approved parlours match these filters. Try another locality or register your business.',
        );
    $('#artistList').innerHTML = d.artists.length
      ? d.artists.map(artistCard).join('')
      : empty(
          'No matching artists yet',
          'Try a different service or locality. Only approved artist profiles appear here.',
        );
    $('#directoryPager').innerHTML =
      `${dirPage > 1 ? '<button class="secondary" data-dir-page="-1">Previous</button>' : ''}<span>Page ${dirPage}</span>${Math.max(d.artistCount, d.parlourCount) > dirPage * 12 ? '<button class="secondary" data-dir-page="1">Next</button>' : ''}`;
  } catch (e) {
    target.innerHTML = empty('Could not load professionals', e.message);
    $('#directoryStatus').textContent = 'Please try searching again.';
  } finally {
    target.classList.remove('skeleton');
  }
}
function artistCard(a) {
  return `<article class="market-card"><div class="profile-heading">${a.config.photo ? `<img class="avatar" src="${esc(a.config.photo)}" alt="${esc(a.name)}" loading="lazy" referrerpolicy="no-referrer">` : `<span class="avatar" aria-hidden="true">${esc(a.name.charAt(0))}</span>`}<div><h3>${esc(a.name)}</h3><span class="tag verified">Verified artist</span></div></div><p>${a.experience} years of experience · ${esc(rating(a))}</p><p>${a.accepting ? 'Accepting requests · check your date' : 'Not accepting new requests'}</p><div class="tag-row">${a.services.map((s) => `<span class="tag">${esc(s.name)} · ${money(s.price)}</span>`).join('')}</div><p>${esc(a.config.bio || 'Artist profile')}</p><div class="gallery-links">${a.config.portfolio.map((url, i) => `<a class="photo-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Portfolio ${i + 1} ↗</a>`).join('')}</div><button class="secondary" data-artist="${a.id}">Choose artist & check times</button></article>`;
}
function workspace(title) {
  $('#workspace').hidden = false;
  $('#workspace').innerHTML = `<h2>${esc(title)}</h2><p role="status">Loading…</p>`;
  $('#workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function parlourPage(id) {
  workspace('Parlour profile');
  try {
    const p = await api('parlours/' + id);
    activeParlour = p;
    document.title = p.name + ' | Women Club';
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = location.origin + '/parlours/' + p.id;
    document.head.append(canonical);
    $('#workspace').innerHTML =
      `<span class="tag verified">Verified parlour</span><h2>${esc(p.name)}</h2><p>${esc(p.address)} · ${esc(zoneName(p.zone_id))}</p><p>${esc(p.phone)} · ${esc(rating(p))}</p><p>Working hours: ${esc(p.config.start)}–${esc(p.config.end)} IST · ${esc((p.config.days || []).map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', '))}</p><p>Home visits: ${esc((p.config.zones || []).map(zoneName).join(', '))}</p><div class="panel-grid"><div class="panel"><h3>Services & prices</h3>${p.services.map((s) => `<div class="price-line"><span>${esc(s.name)} · ${s.duration} min</span><b>${money(s.price)}</b></div>`).join('') || '<p>No services published yet.</p>'}<button class="primary" data-parlour-book="${p.id}">Request a home visit</button></div><div class="panel"><h3>Home-service & cancellation policies</h3><p>${esc(p.config.policy || 'Contact the parlour through booking support for preparation details.')}</p><p>${esc(p.config.cancellation || 'Platform cancellation policy applies.')}</p><div class="gallery-links">${(p.config.portfolio || []).map((url, i) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Portfolio ${i + 1} ↗</a>`).join('')}</div></div></div><h3>Parlour artists</h3><div class="provider-grid">${p.artists.map(artistCard).join('') || empty('No approved staff published', 'The parlour must add approved staff with the required skills before accepting bookings.')}</div><h3>Completed-service reviews</h3>${p.reviews.map((r) => `<article class="panel"><b>${r.rating} / 5</b><p>${esc(r.body)}</p></article>`).join('') || empty('No reviews yet', 'Reviews appear after genuine completed appointments.')}`;
    $('#workspace').scrollIntoView({ block: 'start' });
  } catch (e) {
    $('#workspace').innerHTML = empty('Profile unavailable', e.message);
  }
}
async function startBooking(mode = 'artist', opts = {}) {
  if (!user) {
    book = { resume: { mode, opts } };
    auth();
    return;
  }
  if (user.role !== 'customer') {
    toast('Sign in with a customer account to book a service.');
    return;
  }
  const d = await api('dashboard');
  dashboard = d;
  book = {
    step: 1,
    mode,
    serviceMode: 'home',
    services: [],
    people: 1,
    zoneId: zone,
    date: dateToday(),
    time: '',
    addressId: d.addresses.find((a) => a.zone_id === (opts.zoneId || zone))?.id || '',
    payment: 'cash',
    idempotency: crypto.randomUUID(),
    ...opts,
  };
  if (mode === 'parlour' && !opts.parlourId) {
    dialog(
      'Choose your parlour',
      `<p>Find a parlour by name or locality, then open its profile to book from its actual catalogue.</p><button class="primary" id="browseParlours">Browse parlours</button>`,
    );
    return;
  }
  if (opts.parlourId) {
    book.parlour = await api('parlours/' + opts.parlourId);
    book.zoneId = book.parlour.zone_id;
  }
  renderBooking();
}
const bookingPayload = () => ({
  mode: book.mode,
  serviceMode: book.serviceMode,
  services: book.services,
  people: book.people,
  zoneId: book.zoneId,
  date: book.date,
  time: book.time,
  addressId: book.addressId,
  parlourId: book.parlourId || null,
  artistId: book.artistId || null,
  gender: book.gender || '',
  notes: book.notes || '',
  style: book.style || '',
  occasion: book.occasion || '',
  sensitivities: book.sensitivities || '',
  budget: book.budget || '',
  maxDuration: book.maxDuration || '',
  coupon: book.coupon || '',
  payment: 'cash',
});
function renderBooking() {
  const steps = ['Mode', 'Service', 'Details', 'Date & time', 'Address', 'Price', 'Book'];
  let body = '';
  const services = book.parlour
    ? catalog.services.filter((s) => book.parlour.services.some((o) => o.service_id === s.id))
    : catalog.services;
  if (book.step === 1)
    body = `<h3>How would you like to book?</h3>${book.parlour ? `<label>Service location<select name="serviceMode"><option value="home" ${book.serviceMode === 'home' ? 'selected' : ''}>Home service</option><option value="parlour" ${book.serviceMode === 'parlour' ? 'selected' : ''}>Visit this parlour</option></select></label>` : '<p class="hint">Home service. To visit a venue, <a href="/parlours">choose a parlour first</a>.</p>'}${book.parlour ? `<p>Book with <b>${esc(book.parlour.name)}</b>. Only this parlour's eligible staff can receive your request.</p>` : `<label>Booking mode<select name="mode"><option value="scheduled" ${book.mode !== 'instant' ? 'selected' : ''}>Scheduled · choose a future date</option><option value="instant" ${book.mode === 'instant' ? 'selected' : ''}>Next available appointment</option></select></label><p class="hint">Next available still respects minimum notice, working hours and travel time.</p>`}<label>Service locality<select name="zoneId" required><option value="">Choose supported locality</option>${options(catalog.zones, book.zoneId)}</select></label><p class="hint">Looking for a specific parlour? <a href="/parlours">Browse the directory</a>.</p>`;
  if (book.step === 2)
    body = `<h3>Choose services & add-ons</h3><p>Every selected service must be supported by the same eligible artist. Hairstyling and draping can be selected as add-ons.</p><div class="check-grid booking-service-list">${services.map((s) => `<label><input type="checkbox" name="services" value="${s.id}" ${book.services.includes(s.id) ? 'checked' : ''}>${esc(s.name)}${s.advance_percent ? '<span class="hint"> · Advance payment required; provider setup pending</span>' : ''}</label>`).join('')}</div>`;
  if (book.step === 3)
    body = `<h3>Make it yours</h3><div class="panel-grid">${input('people', 'Number of people', book.people, 'number', 'required min="1" max="20"')}${input('occasion', 'Occasion (optional)', book.occasion || '', 'text', 'maxlength="120"')}${input('style', 'Makeup style (optional)', book.style || '', 'text', 'maxlength="120"')}${input('budget', 'Maximum total budget ₹ (optional)', book.budget || '', 'number', 'min="1" max="1000000"')}${input('maxDuration', 'Maximum service duration (minutes, optional)', book.maxDuration || '', 'number', 'min="15" max="1440"')}<label>Artist gender preference (optional)<select name="gender"><option value="">No preference</option>${['Female', 'Male', 'Other'].map((g) => `<option ${book.gender === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>${textarea('sensitivities', 'Products / skin sensitivities (optional)', book.sensitivities || '', 'maxlength="500"')}${textarea('notes', 'Additional instructions (optional)', book.notes || '', 'maxlength="1500"')}</div><p class="hint">Share only what is needed for your appointment. Photo uploads are not enabled.</p>`;
  if (book.step === 4)
    body = `<h3>Find your appointment</h3><p>All times are India Standard Time. Slots include full service duration, schedule restrictions and travel buffers.</p>${input('date', 'Appointment date', book.date, 'date', `required min="${dateToday()}"`)}<button type="button" class="secondary" id="loadSlots">Show available slots</button><div id="slotsResult">${book.time ? `<p>Selected time: ${esc(book.time)} IST</p>` : ''}</div><input type="hidden" name="time" value="${esc(book.time)}"><p class="hint">Availability is checked again against the exact address and when the artist accepts.</p>`;
  if (book.step === 5)
    body =
      book.serviceMode === 'parlour'
        ? `<h3>Your parlour venue</h3><p><b>${esc(book.parlour.name)}</b></p><p>${esc(book.parlour.address)}</p><p class="hint">Visit this venue at your appointment time. No home-service travel charge applies.</p>`
        : `<h3>Your home-service address</h3><label>Saved address<select name="addressId" required><option value="">Choose address</option>${options(
            dashboard.addresses
              .filter((a) => a.zone_id === book.zoneId)
              .map((a) => ({ ...a, display: `${a.label}: ${a.address}` })),
            book.addressId,
            'id',
            'display',
          )}</select></label><button type="button" class="secondary" id="newBookingAddress">Add Home / Work address</button><p class="hint">Artist offers show only your locality. Your full address is shared with the assigned artist and authorised administrators.</p>`;
  if (book.step === 6)
    body = `<h3>Review available artists & pricing</h3>${input('coupon', 'Coupon code (optional)', book.coupon || '', 'text', 'maxlength="30"')}<button type="button" class="secondary" id="refreshMatch">Check eligibility & prices</button><div id="matchResult">${book.match ? matchMarkup(book.match) : '<p class="hint">Check current prices to continue.</p>'}</div>`;
  if (book.step === 7) {
    const c = book.match.candidates;
    body = `<h3>Ready to request your appointment?</h3><p>${esc(book.date)} at ${esc(book.time)} IST · ${esc(zoneName(book.zoneId))} · ${book.people} person(s)</p><p>${esc(book.services.map(serviceName).join(', '))}</p><p>Address: ${esc(book.serviceMode === 'parlour' ? book.parlour.address : dashboard.addresses.find((a) => a.id === book.addressId)?.address)}</p><p><b>${book.artistId ? 'Selected artist request' : 'Auto Match'}</b> · ${book.parlour ? esc(book.parlour.name) : 'Eligible artists in your area'}</p><p>Maximum authorised total: <b>${money(Math.max(...c.map((a) => a.quote.total)))}</b>. The assigned artist's reviewed quote determines the final amount; it cannot exceed this maximum.</p>${summary(c.reduce((a, b) => (a.quote.total > b.quote.total ? a : b)).quote)}<p class="notice">Book Now sends a real request. Watch your dashboard for acceptance and confirmation. No online payment is collected.</p>`;
  }
  dialog(
    'Book your beauty service',
    `<ol class="stepper" aria-label="Booking progress">${steps.map((s, i) => `<li class="${i + 1 === book.step ? 'current' : ''}" ${i + 1 === book.step ? 'aria-current="step"' : ''}>${i + 1}. ${s}</li>`).join('')}</ol><form id="bookingWizard" class="form-stack">${body}<div class="booking-form-footer">${book.step > 1 ? '<button type="button" class="secondary" id="bookingBack">Back</button>' : '<span></span>'}<button class="primary">${book.step === 7 ? 'Book Now' : 'Continue →'}</button></div></form>`,
  );
}
function matchMarkup(m) {
  if (!m.candidates.length)
    return `${empty('No artist available', m.message)}${m.alternatives.map((a) => `<button type="button" class="secondary" data-alternative="${a.date}|${a.time}">${a.date} · ${a.time} · from ${money(a.from)}</button>`).join('')}`;
  return `<p>${m.candidates.length} eligible artist(s). Choose Auto Match or request one artist.</p>${!book.lockedArtist ? '<button type="button" class="secondary" id="autoMatch">Use Auto Match</button>' : ''}${m.candidates.map((c) => `<article class="panel"><h3>${esc(c.name)}</h3><p>${esc(rating(c))} · ${c.experience} years${c.distance != null ? ' · ' + c.distance.toFixed(1) + ' km straight-line distance' : ''}</p>${summary(c.quote)}${!book.lockedArtist ? `<button type="button" class="secondary" data-choose-match="${c.artistId}">Request this artist</button>` : ''}</article>`).join('')}`;
}
async function loadSlots() {
  book.date = $('#bookingWizard [name=date]').value;
  book.time = '';
  $('#bookingWizard [name=time]').value = '';
  $('#slotsResult').innerHTML = '<p role="status">Checking actual schedules…</p>';
  const r = await api('slots', { ...bookingPayload(), nextAvailable: book.mode === 'instant' });
  if (r.date) {
    book.date = r.date;
    $('#bookingWizard [name=date]').value = r.date;
  }
  $('#slotsResult').innerHTML = r.slots.length
    ? `<div class="time-slots">${r.slots.map((s) => `<button type="button" class="slot" data-time="${s.time}">${s.time}<small>from ${money(s.from)}</small></button>`).join('')}</div>`
    : empty(
        'No available slots on this date',
        'Try another date. Artist skills, hours, leave, service duration and coverage must all match.',
      );
}
async function refreshMatch() {
  book.coupon = $('#bookingWizard [name=coupon]')?.value || book.coupon;
  $('#matchResult').innerHTML = '<p role="status">Checking artists and server prices…</p>';
  book.match = await api('match', bookingPayload());
  $('#matchResult').innerHTML = matchMarkup(book.match);
}
function addressForm(fromBooking = false) {
  dialog(
    'Save a service address',
    `<form id="addressForm" class="form-stack" data-booking="${fromBooking}"><label>Label<select name="label"><option>Home</option><option>Work</option><option>Other</option></select></label><label>Supported locality<select name="zoneId" required>${options(catalog.zones, fromBooking ? book.zoneId : zone)}</select></label>${textarea('address', 'Flat, building, street and full address', '', 'required minlength="10" maxlength="300"')}${input('landmark', 'Landmark (optional)', '', 'text', 'maxlength="100"')}${input('pincode', 'Pincode (optional)', '', 'text', 'pattern="[0-9]{6}" maxlength="6"')}<details><summary>Optional exact location</summary><p class="hint">Use GPS or enter latitude/longitude. No paid map service is configured. Verify the locality and full address manually.</p><button type="button" class="secondary" id="useGps">Use my current location</button><div class="panel-grid">${input('lat', 'Latitude', '', 'number', 'min="-90" max="90" step="any"')}${input('lng', 'Longitude', '', 'number', 'min="-180" max="180" step="any"')}</div><p id="gpsStatus" role="status"></p></details><button class="primary">Save address</button></form>`,
  );
}
function dashboardLayout() {
  document.body.classList.remove('category-page');
  document.body.classList.add('dashboard-page');
  document.title = 'My dashboard | Women Club';
  if (location.pathname !== '/dashboard') history.pushState({}, '', '/dashboard');
}
async function showDashboard(silent = false) {
  dashboardLayout();
  if (!user) {
    $('#workspace').hidden = false;
    $('#workspace').innerHTML =
      empty('Your dashboard', 'Sign in to view your bookings, account and notifications.') +
      '<div class="actions"><button class="primary" id="accountButtonDashboard">Sign in / Join</button><a class="secondary" href="/">Back to home</a></div>';
    auth();
    return;
  }
  if (!silent) workspace('Your dashboard');
  dashboard = await api('dashboard?' + new URLSearchParams({ page, ...dashboardFilters }));
  if (
    silent &&
    ($('#marketDialog').open || document.activeElement?.closest('#dashboardContent form'))
  )
    return;
  const roles =
    user.role === 'customer'
      ? ['bookings', 'addresses', 'notifications', 'support']
      : user.role === 'artist'
        ? ['bookings', 'offers', 'profile', 'services', 'calendar', 'notifications', 'support']
        : user.role === 'owner'
          ? ['bookings', 'offers', 'parlour', 'calendar', 'notifications', 'support']
          : ['bookings', 'admin', 'notifications', 'support'];
  if (!roles.includes(tab)) tab = 'bookings';
  $('#workspace').hidden = false;
  $('#workspace').innerHTML =
    `<div class="workspace-top"><div><div class="eyebrow">${esc(user.role)} ACCOUNT</div><h2>Hello, <em>${esc(user.name)}.</em></h2></div><div class="actions">${user.role === 'customer' ? '<button class="primary" data-start="artist">New booking</button>' : ''}<button class="secondary" id="refreshDashboard">Refresh</button><button class="secondary" id="editAccount">Account details</button><button class="text-button" id="logout">Sign out</button></div></div><nav class="dashboard-tabs" aria-label="Dashboard sections">${roles.map((t) => `<a href="/dashboard?tab=${t}" ${tab === t ? 'aria-current="page"' : ''} class="${tab === t ? 'active' : ''}">${t.charAt(0).toUpperCase() + t.slice(1)}${t === 'offers' ? ' (' + dashboard.offers.length + ')' : ''}</a>`).join('')}</nav><div id="dashboardContent"></div>`;
  await renderDashboardTab();
  if (!poll)
    poll = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        !$('#workspace').hidden &&
        location.pathname === '/dashboard'
      )
        showDashboard(true).catch(() => {});
    }, 15000);
}
function bookingCard(b) {
  const provider = ['artist', 'owner', 'admin'].includes(user.role),
    next = {
      Accepted: 'Confirmed',
      Confirmed: 'Artist En Route',
      'Artist En Route': 'Arrived',
      Arrived: 'Service Started',
      'Service Started': 'Completed',
    };
  const cancellable = [
    'Pending',
    'Searching for Artist',
    'Offered to Artist',
    'Accepted',
    'Confirmed',
    'Artist En Route',
    'Arrived',
    'No Artist Available',
  ].includes(b.status);
  return `<article class="panel"><div class="workspace-top"><span class="status-pill">${esc(b.status)}</span><small>${esc(b.id)}</small></div><h3>${esc(b.services.map(serviceName).join(' + '))}</h3><p class="appointment-time">${when(b.starts)}</p><p>${b.serviceMode === 'parlour' ? 'Parlour visit' : 'Home service'}</p>${b.providerCancelled && b.status === 'Cancelled' && user.role === 'customer' ? `<button class="secondary" data-reassign="${esc(b.id)}">Request another eligible artist at the reviewed price</button>` : ''}${b.serviceMode !== 'parlour' && b.artistId && ['Confirmed', 'Artist En Route'].includes(b.status) && ['customer', 'artist', 'admin'].includes(user.role) ? `<button class="secondary" data-tracking="${esc(b.id)}">Arrival & location</button>` : ''}<p>${esc(zoneName(b.zoneId))} · ${b.people} person(s) · ${money(b.total)}${b.artistId ? '' : ' maximum quoted'}</p>${b.provider ? `<p>Assigned provider: <b>${esc(b.provider.name)}</b> ? ${esc(b.provider.verification)}<br>Contact: ${esc(b.provider.phone)}</p>` : ''}<p>${b.artistName ? 'Artist: ' + esc(b.artistName) : 'Awaiting assignment'}${b.customer ? ' · Customer: ' + esc(b.customer.name) : ''}</p>${b.address ? `<p>${esc(b.address.label)}: ${esc(b.address.address)} ${esc(b.address.landmark)} ${esc(b.address.pincode)}</p>${b.customer ? `<p>Contact: ${esc(b.customer.phone)}</p>` : ''}` : '<p class="hint">Exact customer address is restricted to the assigned artist.</p>'}${b.notes ? `<p>Instructions: ${esc(b.notes)}</p>` : ''}${b.sensitivities ? `<p>Product / skin notes: ${esc(b.sensitivities)}</p>` : ''}<p>${b.status === 'Offered to Artist' ? 'An eligible artist is reviewing your request. This page refreshes every 15 seconds.' : b.status === 'Accepted' ? 'Artist accepted. Awaiting confirmation.' : b.status === 'No Artist Available' ? 'No artist accepted. Choose another time or contact support for assistance.' : b.status === 'Confirmed' ? 'Appointment confirmed. Follow arrival updates here.' : ''}</p>${b.payment ? `<p>Payment: ${esc(b.payment.status)} · ${esc(b.payment.method)}</p>` : ''}<div class="actions"><button class="secondary" data-booking-detail="${b.id}">Price & details</button>${provider && next[b.status] ? `<button class="primary" data-status="${next[b.status]}" data-booking="${b.id}">${next[b.status]}</button>` : ''}${cancellable ? `<button class="text-button" data-status="Cancelled" data-booking="${b.id}">Cancel booking</button>` : ''}${user.role === 'customer' && ['Pending', 'Offered to Artist', 'Accepted', 'Confirmed', 'No Artist Available'].includes(b.status) ? `<button class="secondary" data-reschedule="${b.id}">Reschedule</button>` : ''}${user.role === 'customer' && b.status === 'Completed' ? `<button class="secondary" data-review="${b.id}">Write a review</button>` : ''}${provider && b.status === 'Completed' && b.payment?.status === 'Unpaid' ? `<button class="secondary" data-cash="${b.id}">Record cash received</button>` : ''}<button class="text-button" data-support="${b.id}">Get help</button></div>${b.alternatives?.length ? `<p>Alternative slots: ${b.alternatives.map((a) => esc(a.date + ' ' + a.time)).join(' · ')}. Use Reschedule to recheck.</p>` : ''}</article>`;
}
async function renderDashboardTab() {
  const el = $('#dashboardContent'),
    d = dashboard;
  if (tab === 'bookings') {
    el.innerHTML = `${d.draft ? `<div class="panel"><span class="status-pill">Draft</span><p>Your unfinished booking is saved.</p><button class="secondary" id="resumeDraft">Continue draft</button></div>` : ''}<div class="stat-grid"><div class="panel"><strong>${d.count}</strong>Booking records</div><div class="panel"><strong>${money(d.summary.cashReceived)}</strong>Cash receipts recorded</div><div class="panel"><strong>${money(d.summary.commission)}</strong>Platform commission${user.role === 'customer' ? ' (provider side)' : ''}</div></div><p class="hint">Value is not a payout balance. Payment receipts are tracked separately.</p><form id="bookingFilterForm" class="inline-form">${input('q', 'Booking reference', dashboardFilters.q || '')}<label>Status<select name="status"><option value="">All statuses</option>${['Pending', 'Offered to Artist', 'Accepted', 'Confirmed', 'Artist En Route', 'Arrived', 'Service Started', 'Completed', 'Cancelled', 'Expired', 'No Artist Available', 'Refund Pending', 'Refunded'].map((status) => `<option ${dashboardFilters.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></label><button class="secondary">Filter</button></form>${d.bookings.map(bookingCard).join('') || empty('No appointments yet', 'Your upcoming and past bookings will appear here.')}<div class="pager">${page > 1 ? '<button class="secondary" data-booking-page="-1">Previous</button>' : ''}<span>Page ${page}</span>${d.count > page * 20 ? '<button class="secondary" data-booking-page="1">Next</button>' : ''}</div>`;
  } else if (tab === 'offers')
    el.innerHTML =
      d.offers
        .map(
          (o) =>
            `<article class="panel"><span class="status-pill">Response due ${when(o.expires)}</span><h3>${esc(o.services.map(serviceName).join(', '))}</h3><p>${when(o.starts)} · ${esc(zoneName(o.zoneId))} · ${o.people} person(s)</p><p class="hint">Exact address and contact details appear only after assignment.</p>${summary(o.quote)}<div class="actions"><button class="primary" data-accept="${o.id}">Accept</button><button class="secondary" data-decline="${o.id}">Decline</button></div></article>`,
        )
        .join('') ||
      empty(
        'No open offers',
        'Offers appear only when your approved skills, coverage, schedule and booking limits match.',
      );
  else if (tab === 'addresses')
    el.innerHTML = `<button class="primary" id="newAddress">Add Home / Work address</button>${d.addresses.map((a) => `<article class="panel"><b>${esc(a.label)}</b><p>${esc(a.address)}, ${esc(zoneName(a.zone_id))}</p><p>${esc(a.landmark)} ${esc(a.pincode)}</p></article>`).join('')}`;
  else if (tab === 'notifications')
    el.innerHTML = `<button class="secondary" id="readNotifications">Mark all read</button>${d.notifications.map((n) => `<article class="notification"><b>${n.seen ? '' : 'New · '}${esc(n.message)}</b><p class="hint">${esc(n.booking_id || '')} · ${esc(n.created_at)}</p></article>`).join('') || empty('No notifications yet', 'Booking and offer updates will appear here.')}`;
  else if (tab === 'support')
    el.innerHTML = `<button class="primary" data-support>Open a support request</button>${d.tickets.map((t) => `<article class="panel"><span class="status-pill">${esc(t.status)}</span><p>${esc(t.message)}</p><p>${esc(t.reply || 'Awaiting a platform response.')}</p></article>`).join('')}`;
  else if (tab === 'calendar') {
    const list = [...d.bookings].sort((a, b) => a.starts - b.starts);
    el.innerHTML = `<h3>Appointment calendar</h3><p>All appointments are shown in IST. Use pagination in Bookings for older records.</p><div class="calendar-list">${list.map((b) => `<article class="panel"><b>${when(b.starts)} – ${when(b.ends)}</b><p>${esc(b.status)} · ${esc(b.services.map(serviceName).join(', '))}</p></article>`).join('') || empty('Your schedule is clear', 'Set working hours and publish services to receive eligible requests.')}</div>`;
  } else if (tab === 'profile') el.innerHTML = artistForm(d.artist);
  else if (tab === 'services')
    el.innerHTML =
      offeringForm(d.artist) +
      `<h3>Your service catalogue</h3>${d.artist.services.map((s) => `<article class="panel"><b>${esc(s.name)}</b><p>${money(s.price)} · ${s.duration} minutes · ${s.enabled ? 'Enabled' : 'Disabled'} · ${s.approved ? 'Skill approved' : 'Skill approval pending'}</p><button class="secondary" data-edit-service="${s.service_id}">Edit</button></article>`).join('')}<h3>Completed-service reviews</h3>${d.reviews.map((r) => `<p>${r.rating}/5 · ${esc(r.body)}</p>`).join('') || '<p>No reviews yet.</p>'}`;
  else if (tab === 'parlour') el.innerHTML = parlourDashboard();
  else if (['profile', 'parlour'].includes(tab) && ['artist', 'owner'].includes(user.role))
    el.insertAdjacentHTML(
      'beforeend',
      `<form id="providerEvidenceForm" class="panel form-stack"><h3>Private verification statement</h3><p>Describe your qualifications and how administrators may verify them. This statement is visible only to platform administrators. Document uploads are not enabled.</p>${textarea('statement', 'Verification information', '', 'required minlength="10" maxlength="1500"')}<button class="secondary">Submit for review</button></form>`,
    );
  if (tab === 'admin') {
    await renderAdmin();
    $('#dashboardContent').insertAdjacentHTML('beforeend', geographyAdminMarkup());
  }
}
function scheduleFields(c = {}) {
  return `<fieldset><legend>Booking modes</legend><label><input type="checkbox" name="homeService" ${c.homeService !== false ? 'checked' : ''}>Home service</label><label><input type="checkbox" name="parlourVisit" ${c.parlourVisit ? 'checked' : ''}>Parlour visits (approved venue staff only)</label></fieldset><div class="panel-grid">${input('cancellationHours', 'Cancellation window (hours)', c.cancellationHours ?? 24, 'number', 'min="0" max="720"')}${input('cancellationFee', 'Cancellation fee (paise)', c.cancellationFee ?? 0, 'number', 'min="0"')}</div><div class="panel-grid">${input('start', 'Opening time (IST)', c.start || '09:00', 'time', 'required')}${input('end', 'Closing time (IST)', c.end || '18:00', 'time', 'required')}${input('maxDaily', 'Maximum daily bookings', c.maxDaily || 5, 'number', 'required min="1" max="30"')}${input('notice', 'Minimum advance notice (minutes)', c.notice ?? 120, 'number', 'required min="0" max="43200"')}${input('travelBuffer', 'Travel buffer (minutes)', c.travelBuffer ?? 30, 'number', 'required min="0" max="240"')}${input('maxDistance', 'Maximum travel distance (km)', c.maxDistance ?? 15, 'number', 'required min="0" max="200" step="0.1"')}</div><fieldset><legend>Working days</legend><div class="tag-row">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => `<label><input type="checkbox" name="days" value="${i}" ${(c.days || [1, 2, 3, 4, 5, 6]).includes(i) ? 'checked' : ''}>${day}</label>`).join('')}</div></fieldset><div class="panel-grid">${input('breakStart', 'Daily break start (optional)', c.breaks?.[0]?.start || '', 'time')}${input('breakEnd', 'Daily break end (optional)', c.breaks?.[0]?.end || '', 'time')}</div>${input(
    'extraBreaks',
    'Additional daily breaks (HH:mm-HH:mm, comma separated)',
    (c.breaks || [])
      .slice(1)
      .map((b) => b.start + '-' + b.end)
      .join(', '),
  )}${textarea('leave', 'Leave dates, comma separated (YYYY-MM-DD)', (c.leave || []).join(', '))}<fieldset><legend>Home-service coverage</legend><div class="check-grid">${catalog.zones.map((z) => `<label><input type="checkbox" name="zones" value="${z.id}" ${(c.zones || []).includes(z.id) ? 'checked' : ''}>${esc(z.name)}</label>`).join('')}</div></fieldset><details><summary>Optional base coordinates for distance checks</summary><div class="panel-grid">${input('lat', 'Base latitude', c.lat ?? '', 'number', 'step="any" min="-90" max="90"')}${input('lng', 'Base longitude', c.lng ?? '', 'number', 'step="any" min="-180" max="180"')}</div><p class="hint">Without coordinates, exact configured zones and travel buffers determine eligibility.</p></details>`;
}
function configFrom(form) {
  const f = new FormData(form),
    d = Object.fromEntries(f);
  return {
    homeService: !!d.homeService,
    parlourVisit: !!d.parlourVisit,
    cancellationHours: Number(d.cancellationHours ?? 24),
    cancellationFee: Number(d.cancellationFee || 0),
    days: f.getAll('days').map(Number),
    start: d.start,
    end: d.end,
    breaks: [
      ...(d.breakStart && d.breakEnd ? [{ start: d.breakStart, end: d.breakEnd }] : []),
      ...(d.extraBreaks || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          const [start, end] = s.split('-');
          return { start, end };
        }),
    ],
    leave: (d.leave || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    maxDaily: Number(d.maxDaily),
    notice: Number(d.notice),
    travelBuffer: Number(d.travelBuffer),
    maxDistance: Number(d.maxDistance),
    zones: f.getAll('zones'),
    lat: d.lat || null,
    lng: d.lng || null,
    gender: d.gender || '',
    bio: d.bio || '',
    photo: d.photo || '',
    policy: d.policy || '',
    cancellation: d.cancellation || '',
    portfolio: (d.portfolio || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    notifications: !!d.notifications,
  };
}
function artistForm(a) {
  return `<form id="artistForm" class="form-stack panel"><h3>Your professional profile</h3><p>Verification: <b>${esc(a.verification)}</b>. Skill approvals are managed separately.</p><label><input type="checkbox" name="accepting" ${a.accepting ? 'checked' : ''}>Accepting new booking requests</label>${input('experience', 'Years of experience', a.experience, 'number', 'min="0" max="70" required')}<label>Gender (optional)<select name="gender"><option value="">Prefer not to specify</option>${['Female', 'Male', 'Other'].map((g) => `<option ${a.config.gender === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>${input('photo', 'Profile photograph URL (HTTPS)', a.config.photo || '', 'url')}${textarea('bio', 'Professional introduction', a.config.bio || '', 'maxlength="1500"')}${textarea('portfolio', 'HTTPS portfolio links (one per line)', a.config.portfolio?.join('\n') || '')}${scheduleFields({ ...a.config, zones: a.zones })}<label><input type="checkbox" name="notifications" ${a.config.notifications !== false ? 'checked' : ''}>Show optional in-app reminders</label><button class="primary">Save profile & availability</button><p class="hint">The accepting toggle never overrides leave, existing appointments, approval or service-area restrictions.</p></form><form id="membershipForm" class="panel form-stack"><h3>Parlour membership</h3><p class="hint">Enter a parlour profile ID to request membership. Changes return your profile to Pending until platform approval.</p>${input('parlourId', 'Parlour ID (leave empty for independent)', a.parlour_id || '')}<button class="secondary">Request membership change</button></form>`;
}
function offeringForm(a, s = {}) {
  return `<form id="offeringForm" class="form-stack panel"><h3>${s.service_id ? 'Edit' : 'Add'} exact service & skill</h3><label>Service<select name="serviceId">${options(catalog.services, s.service_id)}</select></label><div class="panel-grid">${input('price', 'Price per person ₹', s.price != null ? s.price / 100 : '', 'number', 'required min="0" max="1000000" step="0.01"')}${input('duration', 'Duration per person (minutes)', s.duration || 60, 'number', 'required min="15" max="720"')}</div><label><input type="checkbox" name="enabled" ${s.enabled !== 0 ? 'checked' : ''}>Offer this service</label><button class="primary">Save service</button></form>`;
}
function parlourDashboard() {
  return `<button class="primary" id="newParlour">Register a parlour</button>${dashboard.parlours.map((p) => `<article class="panel"><span class="status-pill">${esc(p.verification)}</span><h3>${esc(p.name)}</h3><p>Profile ID: ${esc(p.id)}</p><p>${esc(p.address)}</p><div class="actions"><button class="secondary" data-edit-parlour="${p.id}">Business, hours & coverage</button><button class="secondary" data-parlour-service="${p.id}">Set service pricing</button><a href="/parlours/${p.id}">Public profile</a></div><h4>Team & skills</h4><p class="hint">Staff request membership from their artist account. Platform administrators approve identity and exact skills.</p>${p.staff.map((a) => `<div class="panel"><b>${esc(a.name)} · ${esc(a.verification)}</b><p>${a.services.map((s) => `${esc(s.name)} (${s.approved ? 'approved' : 'pending'})`).join(' · ')}</p><p>${esc(a.config.start || 'Not set')}–${esc(a.config.end || '')} · ${esc((a.config.leave || []).join(', '))}</p><button class="secondary" data-staff-schedule="${a.id}" data-parlour="${p.id}">Manage staff schedule</button><button class="text-button" data-release-staff="${a.id}">Remove from team</button>${a.services.map((s) => `<button class="text-button" data-staff-skill="${a.id}" data-service="${s.service_id}" data-value="${!s.approved}">${s.approved ? 'Revoke' : 'Verify'} ${esc(s.name)} skill</button>`).join('')}</div>`).join('') || '<p>No staff members yet.</p>'}</article>`).join('')}`;
}
function parlourForm(p = {}) {
  dialog(
    p.id ? 'Edit parlour' : 'Register your parlour',
    `<form id="parlourForm" class="form-stack"><input type="hidden" name="id" value="${esc(p.id || '')}">${input('name', 'Business name', p.name || '', 'text', 'required minlength="2" maxlength="120"')}${input('phone', 'Business phone', p.phone || user.phone, 'tel', 'required minlength="10" maxlength="15"')}<label>Business locality<select name="zoneId">${options(catalog.zones, p.zone_id || zone)}</select></label>${textarea('address', 'Business address', p.address || '', 'required minlength="10" maxlength="300"')}${textarea('policy', 'Home-visit policy', p.config?.policy || '', 'maxlength="1500"')}${textarea('cancellation', 'Published cancellation policy', p.config?.cancellation || '', 'maxlength="1500"')}${textarea('portfolio', 'HTTPS gallery / portfolio links (one per line)', p.config?.portfolio?.join('\n') || '')}${scheduleFields(p.config || {})}<button class="primary">Save parlour</button></form>`,
  );
}
async function renderAdmin() {
  const integrations = await api('integrations');
  const d = await api('admin?' + new URLSearchParams({ type: adminType, page: 1 }));
  $('#dashboardContent').innerHTML =
    `<div class="panel"><h3>Platform administration</h3><details><summary>Integration availability</summary>${Object.entries(
      integrations,
    )
      .map(
        ([name, ready]) =>
          `<p>${esc(name)}: ${ready ? 'Configured / available' : 'Not configured'}</p>`,
      )
      .join(
        '',
      )}</details><form id="adminSearch" class="inline-form"><label>Resource<select name="type" id="adminResource">${['artists', 'parlours', 'offerings', 'users', 'services', 'zones', 'cities', 'coupons', 'reviews', 'tickets', 'payments', 'refunds', 'paymentOrders', 'paymentEvents', 'refundRequests', 'evidence', 'decisions', 'audit'].map((t) => `<option ${t === adminType ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${input('q', 'Search')}${input('page', 'Page', 1, 'number', 'min="1"')}<button class="secondary">Search</button></form><div id="adminResults">${adminTable(d)}</div></div><div class="actions">${['zone', 'city', 'service', 'service-details', 'verify', 'coupon', 'assign', 'refund', 'settings'].map((a) => `<button class="secondary" data-admin-form="${a}">${a === 'assign' ? 'Manual artist offer' : a === 'settings' ? 'Platform settings' : 'Add / edit ' + a}</button>`).join('')}</div><p class="hint">Administrative changes are audited. Manual assignment sends an eligible offer for artist acceptance; it cannot bypass conflicts, scope or accepted prices.</p>`;
}
function adminTable(d) {
  return `<p>${d.count} records · Page ${d.page}</p><div class="admin-table"><table><thead><tr><th>Record</th><th>Details</th><th>Actions</th></tr></thead><tbody>${d.rows.map((r) => `<tr><td>${esc(r.name || r.code || r.id || r.artist_id)}<p class="hint">${esc(r.id || r.artist_id || '')}</p></td><td><pre>${esc(JSON.stringify(r, null, 2))}</pre></td><td>${['artists', 'parlours'].includes(adminType) ? ['Verified', 'Rejected', 'Suspended', 'Pending'].map((status) => `<button class="text-button" data-verify="${r.id}" data-kind="${adminType === 'artists' ? 'artist' : 'parlour'}" data-value="${status}">${status}</button>`).join('') : adminType === 'offerings' ? `<button class="secondary" data-skill="${r.artist_id}" data-service="${r.service_id}" data-value="${!r.approved}">${r.approved ? 'Revoke skill' : 'Approve skill'}</button>` : adminType === 'users' ? `<button class="secondary" data-user-active="${r.id}" data-value="${!r.active}">${r.active ? 'Suspend' : 'Activate'}</button>` : adminType === 'reviews' ? `<button class="secondary" data-review-visible="${r.id}" data-value="${!r.visible}">${r.visible ? 'Hide' : 'Publish'}</button>` : adminType === 'tickets' ? `<button class="secondary" data-ticket="${r.id}">Respond</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
async function adminForm(action) {
  const s = catalog.policy;
  let fields = '';
  if (action === 'verify')
    fields = `${input('id', 'Provider or parlour ID', '', 'text', 'required')}<label>Kind<select name="kind"><option value="artist">Artist</option><option value="parlour">Parlour</option></select></label><label>Decision<select name="status"><option>Verified</option><option>Rejected</option><option>Suspended</option><option>Pending</option></select></label>${textarea('note', 'Private verification decision / reason', '', 'maxlength="1500"')}`;
  if (action === 'zone')
    fields = `${input('id', 'Stable zone ID', '', 'text', 'required')}${input('name', 'Locality name', '', 'text', 'required')}<label>City<select name="cityId">${options(catalog.cities, 'prayagraj')}</select></label>${textarea('keywords', 'Search keywords, landmarks and pincodes (only known values)')}<label><input name="active" type="checkbox" checked>Enabled</label>`;
  if (action === 'city')
    fields = `${input('id', 'Stable city ID', '', 'text', 'required')}${input('name', 'City name', '', 'text', 'required')}<label><input name="active" type="checkbox" checked>Enabled</label>`;
  if (action === 'service')
    fields = `${input('id', 'Stable service ID', '', 'text', 'required')}${input('name', 'Exact service name', '', 'text', 'required')}${input('category', 'Category / subcategory', '', 'text', 'required')}${input('advanceDays', 'Maximum advance days', 180, 'number', 'min="1" max="730"')}${input('minimumNotice', 'Minimum notice (minutes)', 120, 'number', 'min="0"')}${input('advancePercent', 'Required advance payment %', 0, 'number', 'min="0" max="100"')}<p class="hint">Services requiring advance payment cannot be booked until an online payment provider is implemented and configured.</p><label><input name="approvalRequired" type="checkbox" checked>Skill approval required</label><label><input name="active" type="checkbox" checked>Enabled</label>`;
  if (action === 'service-details')
    fields = `<label>Service<select name="serviceId">${options(catalog.services, '')}</select></label>${textarea('description', 'Service description')}${textarea('preparation', 'Preparation instructions')}${input('duration', 'Expected minutes', 60, 'number', 'min="15" max="720"')}${input('cancellationHours', 'Cancellation hours (blank = platform policy)', '', 'number', 'min="0"')}${input('cancellationFee', 'Cancellation fee paise (blank = platform policy)', '', 'number', 'min="0"')}<label><input type="checkbox" name="homeService" checked>Home service</label><label><input type="checkbox" name="parlourVisit" checked>Parlour visit</label>`;
  if (action === 'coupon')
    fields = `${input('code', 'Coupon code', '', 'text', 'required')}${input('percent', 'Discount percent', 10, 'number', 'min="0" max="100" required')}${input('expiry', 'Expiry', '', 'date', 'required')}<label><input name="active" type="checkbox" checked>Enabled</label>`;
  if (action === 'assign')
    fields = `${input('bookingId', 'Booking reference', '', 'text', 'required')}${input('artistId', 'Eligible artist ID', '', 'text', 'required')}`;
  if (action === 'refund')
    fields = `${input('bookingId', 'Booking reference', '', 'text', 'required')}${input('amount', 'Refund amount (paise)', '', 'number', 'min="1" required')}<label>Status<select name="status"><option>Refund Pending</option><option>Refunded</option></select></label>${input('reference', 'Cash refund evidence / reference (required when refunded)', '', 'text', 'maxlength="200"')}<p class="hint">This records an independently completed cash refund. It does not transfer money or verify an online refund.</p>`;
  if (action === 'settings')
    fields = `<label>Dispatch method<select name="dispatch"><option value="sequential" ${s.dispatch === 'sequential' ? 'selected' : ''}>Sequential</option><option value="group" ${s.dispatch === 'group' ? 'selected' : ''}>Small group</option><option value="admin" ${s.dispatch === 'admin' ? 'selected' : ''}>Admin assisted</option></select></label>${Object.entries(
      {
        groupSize: 'Group size',
        responseSeconds: 'Offer expiry (seconds)',
        maxAdvanceDays: 'Maximum advance days',
        minNotice: 'Platform minimum notice (minutes)',
        travelBuffer: 'Minimum travel buffer (minutes)',
        travelSpeed: 'Estimated travel speed (km/h)',
        travelFee: 'Travel fee (paise)',
        peakFee: 'Peak fee (paise)',
        peakStart: 'Peak start hour IST',
        peakEnd: 'Peak end hour IST',
        taxPercent: 'Configured tax %',
        commissionPercent: 'Platform commission %',
        cancellationHours: 'Cancellation window (hours)',
        cancellationFee: 'Cancellation fee (paise)',
      },
    )
      .map(([k, v]) => input(k, v, s[k], 'number', 'min="0" required step="any"'))
      .join('')}${Object.entries(s.weights)
      .map(([k, v]) =>
        input('weight_' + k, 'Matching weight: ' + k, v, 'number', 'min="0" max="100" step="any"'),
      )
      .join(
        '',
      )}<label><input name="cashEnabled" type="checkbox" ${s.cashEnabled ? 'checked' : ''}>Enable Cash at Service</label>`;
  dialog(
    'Manage ' + action,
    `<form id="adminActionForm" class="form-stack" data-action="${action}">${fields}<button class="primary">Save</button></form>`,
  );
}
function supportForm(id = '') {
  if (!user) {
    auth();
    return;
  }
  dialog(
    'Contact support',
    `<form id="supportForm" class="form-stack">${input('bookingId', 'Booking reference (optional)', id)}${textarea('message', 'How can we help?', '', 'required minlength="10" maxlength="2000"')}<p class="hint">Your request is saved for the platform administrator. No external message is sent.</p><button class="primary">Submit support request</button></form>`,
  );
}
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  e.preventDefault();
  const button = form.querySelector('button[type=submit],button:not([type])');
  if (button) button.disabled = true;
  try {
    const d = formData(form);
    switch (form.id) {
      case 'providerEvidenceForm':
        await api('provider/evidence', d);
        toast('Private verification statement submitted to platform administrators.');
        break;
      case 'geographyImportForm': {
        const result = await api('admin/geography-import', { records: JSON.parse(d.records) });
        toast(result.message);
        await showDashboard();
        break;
      }
      case 'geographyLinkForm':
        await api('admin/geography-link', d);
        toast('Geographic place linked; zone activation is managed separately.');
        break;
      case 'geographySearchForm': {
        const result = await api('locations?' + new URLSearchParams({ q: d.q }));
        $('#geographyResults').innerHTML =
          result.places
            .map(
              (p) =>
                `<p><b>${esc(p.name)}</b> ? ${esc(p.kind)} ? ${esc(p.id)} ? ${esc(p.verification)}<br>${esc(p.pins.join(', '))} ? ${p.serviceable ? 'Enabled zone' : 'Reference only'}<br>${esc(p.source)}</p>`,
            )
            .join('') || '<p>No matching reference records.</p>';
        break;
      }
      case 'accountRecoveryForm': {
        const result = await api('account/request', d);
        dialog('Account help', `<p>${esc(result.message)}</p>`);
        break;
      }
      case 'accountTokenForm': {
        const result = await api('account/consume', { ...d, ...accountLink });
        accountLink = null;
        dialog(
          'Account updated',
          `<p>${esc(result.message)}</p><button class="primary" id="accountButtonDashboard">Sign in</button>`,
        );
        break;
      }
      case 'makeupSearchForm':
        await searchMakeupArtists(form);
        break;
      case 'authForm': {
        const resume = book?.resume;
        if (form.dataset.register === 'true') await api('register', d);
        user = (await api('login', d)).user;
        $('#accountButton').textContent = user.name;
        $('#marketDialog').close();
        toast('Signed in securely');
        if (resume) await startBooking(resume.mode, resume.opts);
        else {
          history.pushState({}, '', '/dashboard');
          await showDashboard();
        }
        break;
      }
      case 'discoveryForm': {
        const q = $('#localitySearch').value.trim().toLowerCase();
        if (q) {
          let found = catalog.zones.find((z) =>
            [z.name, ...z.keywords.split(/[,;|]/)].some((k) => k.trim().toLowerCase().includes(q)),
          );
          if (!found) {
            const matches = (await api('locations?' + new URLSearchParams({ q }))).places.filter(
              (p) => p.serviceable && p.zone_id,
            );
            if (matches.length === 1)
              found = catalog.zones.find((z) => z.id === matches[0].zone_id);
            else if (matches.length > 1)
              throw new Error(
                'This PIN covers multiple localities. Choose your exact locality from the service location selector.',
              );
          }
          if (!found)
            throw new Error(
              'No configured locality matches this address, landmark or pincode. Choose a listed service area.',
            );
          zone = found.id;
          city = found.city_id;
          $('#citySelect').value = city;
          zonesRender();
        }
        dirPage = 1;
        await discovery();
        break;
      }
      case 'bookingWizard': {
        if (book.step === 1) {
          book.serviceMode = d.serviceMode || 'home';
          book.zoneId = book.serviceMode === 'parlour' ? book.parlour.zone_id : d.zoneId;
          book.mode = d.mode || book.mode;
          if (!book.zoneId) throw new Error('Choose your service locality');
        }
        if (book.step === 2) {
          book.services = new FormData(form).getAll('services');
          if (!book.services.length) throw new Error('Choose at least one exact service');
        }
        if (book.step === 3) Object.assign(book, d, { people: Number(d.people) });
        if (book.step === 4) {
          book.date = d.date;
          book.time = d.time;
          if (!book.time) throw new Error('Check available slots and select a time');
        }
        if (book.step === 5 && book.serviceMode !== 'parlour') {
          book.addressId = d.addressId;
          if (!book.addressId) throw new Error('Choose or add a service address');
        }
        if (book.step === 6) {
          if (d.coupon !== book.coupon) {
            book.coupon = d.coupon;
            await refreshMatch();
          }
          if (!book.match?.candidates.length)
            throw new Error('Check current eligibility and prices before continuing');
        }
        if (book.step < 7) await api('drafts', bookingPayload());
        if (book.step === 7) {
          const result = await api('bookings', {
            ...bookingPayload(),
            idempotency: book.idempotency,
            acceptedTotal: Math.max(...book.match.candidates.map((c) => c.quote.total)),
          });
          dialog(
            'Your booking request is saved',
            `<div class="success-inline">Reference: <b>${esc(result.id)}</b></div><h3>${esc(result.status)}</h3><p>${when(result.starts)} · ${esc(zoneName(result.zoneId))}</p><p>Track the artist response and confirmation in your dashboard.</p><button class="primary" id="confirmationDashboard">Track my booking</button>`,
          );
          book = null;
        } else {
          book.step++;
          book.match = book.step <= 6 ? null : book.match;
          renderBooking();
          if (book.step === 4) await loadSlots();
          if (book.step === 6) await refreshMatch();
        }
        break;
      }
      case 'accountForm':
        user = await api('profile', d);
        $('#accountButton').textContent = user.name;
        $('#marketDialog').close();
        await showDashboard();
        toast('Account details updated');
        break;
      case 'addressForm': {
        const a = await api('addresses', d);
        dashboard = await api('dashboard');
        if (form.dataset.booking === 'true') {
          book.addressId = a.id;
          book.zoneId = a.zone_id;
          renderBooking();
        } else {
          $('#marketDialog').close();
          await showDashboard();
        }
        toast('Address saved');
        break;
      }
      case 'artistForm': {
        await api('artist', {
          id: form.dataset.artist || user.id,
          accepting: !!d.accepting,
          experience: Number(d.experience),
          zones: new FormData(form).getAll('zones'),
          config: configFrom(form),
        });
        $('#marketDialog').close();
        await showDashboard();
        toast('Availability saved');
        break;
      }
      case 'offeringForm':
        await api('offerings', { ...d, enabled: !!d.enabled });
        await showDashboard();
        toast('Service saved');
        break;
      case 'membershipForm':
        await api('membership', d);
        await showDashboard();
        toast('Membership submitted for approval');
        break;
      case 'parlourForm':
        await api('parlours', { ...d, config: configFrom(form) });
        $('#marketDialog').close();
        await showDashboard();
        toast('Parlour saved');
        break;
      case 'parlourServiceForm':
        await api('parlour-services', d);
        $('#marketDialog').close();
        toast('Parlour price saved');
        break;
      case 'reviewForm':
        await api('reviews', d);
        $('#marketDialog').close();
        toast('Thank you for your review');
        break;
      case 'supportForm':
        await api('support', d);
        $('#marketDialog').close();
        toast('Support request saved');
        if (location.pathname === '/dashboard') await showDashboard();
        break;
      case 'bookingFilterForm':
        dashboardFilters = d;
        page = 1;
        await showDashboard();
        break;
      case 'adminSearch':
        adminType = d.type;
        $('#adminResults').innerHTML = adminTable(await api('admin?' + new URLSearchParams(d)));
        break;
      case 'adminActionForm': {
        const action = form.dataset.action;
        for (const k of [
          'active',
          'approvalRequired',
          'cashEnabled',
          'homeService',
          'parlourVisit',
        ])
          d[k] = !!d[k];
        if (action === 'settings')
          d.weights = Object.fromEntries(
            ['distance', 'rating', 'price', 'experience', 'fairness'].map((k) => [
              k,
              Number(d['weight_' + k]),
            ]),
          );
        if (d.expiry) d.expires = Date.parse(d.expiry + 'T23:59:59+05:30');
        await api('admin/' + action, d);
        catalog = await api('catalogue');
        $('#marketDialog').close();
        await showDashboard();
        toast('Administrative change saved');
        break;
      }
      case 'ticketForm':
        await api('admin/ticket', d);
        $('#marketDialog').close();
        await showDashboard();
        break;
      case 'rescheduleForm': {
        const old = dashboard.bookings.find((b) => b.id === d.bookingId);
        if (!form.dataset.quoted) {
          const payload = {
            ...old.requirements,
            ...d,
            budget: old.requirements?.budget ? old.requirements.budget / 100 : null,
            services: old.services,
            people: old.people,
            addressId: old.address.id,
            parlourId: old.parlourId,
          };
          const result = await api('match', payload);
          if (!result.candidates.length) throw new Error(result.message);
          form.dataset.quoted = JSON.stringify({
            ...d,
            acceptedTotal: Math.max(...result.candidates.map((c) => c.quote.total)),
          });
          form.querySelector('.rescheduleQuote').innerHTML =
            summary(result.candidates[0].quote) +
            '<p>Click Confirm reschedule to request the new time.</p>';
          button.textContent = 'Confirm reschedule';
        } else {
          const confirmed = JSON.parse(form.dataset.quoted);
          if (confirmed.date !== d.date || confirmed.time !== d.time)
            throw new Error('Date changed; reopen rescheduling to review the new quote.');
          await api('reschedule', confirmed);
          $('#marketDialog').close();
          await showDashboard();
        }
        break;
      }
    }
  } catch (error) {
    errorOn(form, error);
  } finally {
    if (button) button.disabled = false;
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button,[data-support]');
  if (!b) return;
  try {
    if (b.dataset.reassign) {
      await api('reassign', { bookingId: b.dataset.reassign });
      await showDashboard();
      toast('Searching for a replacement within your reviewed maximum price.');
    }
    if (b.dataset.tracking) await trackingPanel(b.dataset.tracking);
    if (b.dataset.startTracking) await startLocationSharing(b.dataset.startTracking);
    if (b.id === 'stopTracking') await stopLocationSharing();
    if (b.id === 'forgotAccount') recoveryForm();
    if (b.id === 'providerJoin') auth(true, 'provider');
    if (b.id === 'customerJoin') auth(true, 'customer');
    if (b.id === 'accountButtonDashboard') auth();
    if (b.hasAttribute('data-makeup-book')) await openMakeupBooking();
    if (b.dataset.makeupPage)
      await searchMakeupArtists($('#makeupSearchForm'), Number(b.dataset.makeupPage));
    if (b.dataset.makeupArtist) await chooseMakeupArtist(b.dataset.makeupArtist);
    if (b.id === 'closeDialog') $('#marketDialog').close();
    if (b.id === 'accountButton') {
      if (user) {
        history.pushState({}, '', '/dashboard');
        await showDashboard();
      } else auth();
    }
    if (b.dataset.authSwitch) auth(b.dataset.authSwitch === 'true');
    if (b.dataset.start) await startBooking(b.dataset.start);
    if (b.dataset.artist)
      await startBooking('artist', { artistId: b.dataset.artist, lockedArtist: true });
    if (b.dataset.parlourBook) await startBooking('parlour', { parlourId: b.dataset.parlourBook });
    if (b.dataset.serviceStart)
      await startBooking('artist', { services: [b.dataset.serviceStart] });
    if (b.id === 'browseParlours') {
      $('#marketDialog').close();
      $('#discovery').scrollIntoView({ behavior: 'smooth' });
    }
    if (b.id === 'bookingBack') {
      book.step--;
      renderBooking();
    }
    if (b.id === 'loadSlots') await loadSlots();
    if (b.dataset.time) {
      book.time = b.dataset.time;
      $('#bookingWizard [name=time]').value = book.time;
      $('#slotsResult')
        .querySelectorAll('button')
        .forEach((n) => n.classList.toggle('selected', n === b));
      toast(book.time + ' IST selected');
    }
    if (b.id === 'newBookingAddress') addressForm(true);
    if (b.id === 'newAddress') addressForm();
    if (b.id === 'useGps') {
      if (!navigator.geolocation)
        throw new Error('GPS is unavailable. Enter your address manually.');
      $('#gpsStatus').textContent = 'Requesting your location…';
      navigator.geolocation.getCurrentPosition(
        (p) => {
          $('#addressForm [name=lat]').value = p.coords.latitude;
          $('#addressForm [name=lng]').value = p.coords.longitude;
          $('#gpsStatus').textContent = 'Coordinates added. Verify your locality and address.';
        },
        () => {
          $('#gpsStatus').textContent =
            'Location unavailable or permission denied. Manual address entry works without GPS.';
        },
        { timeout: 10000, maximumAge: 60000 },
      );
    }
    if (b.id === 'refreshMatch') await refreshMatch();
    if (b.dataset.chooseMatch) {
      book.artistId = b.dataset.chooseMatch;
      await refreshMatch();
      toast('Selected artist quote updated');
    }
    if (b.id === 'autoMatch') {
      book.artistId = null;
      await refreshMatch();
    }
    if (b.dataset.alternative) {
      [book.date, book.time] = b.dataset.alternative.split('|');
      await refreshMatch();
    }
    if (b.id === 'confirmationDashboard') {
      $('#marketDialog').close();
      history.pushState({}, '', '/dashboard');
      tab = 'bookings';
      await showDashboard();
    }
    if (b.id === 'logout') {
      await api('logout', {});
      user = null;
      clearInterval(poll);
      poll = null;
      location.href = '/';
    }
    if (b.id === 'resumeDraft')
      await startBooking(dashboard.draft.mode, { ...dashboard.draft, step: 1 });
    if (b.id === 'editAccount')
      dialog(
        'Account details',
        `<form id="accountForm" class="form-stack">${input('name', 'Full name', user.name, 'text', 'required minlength="2" maxlength="80"')}${input('phone', 'Mobile number', user.phone, 'tel', 'required pattern="[6-9][0-9]{9}"')}<button class="primary">Save</button></form>`,
      );
    if (b.id === 'refreshDashboard') await showDashboard();
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      await showDashboard();
    }
    if (b.dataset.dirPage) {
      dirPage += Number(b.dataset.dirPage);
      await discovery();
    }
    if (b.dataset.bookingPage) {
      page += Number(b.dataset.bookingPage);
      await showDashboard();
    }
    if (b.dataset.status) {
      await api('status', { bookingId: b.dataset.booking, status: b.dataset.status });
      await showDashboard();
      toast('Booking updated');
    }
    if (b.dataset.accept || b.dataset.decline) {
      await api(b.dataset.accept ? 'accept' : 'decline', {
        offerId: b.dataset.accept || b.dataset.decline,
      });
      await showDashboard();
      toast(b.dataset.accept ? 'Booking accepted' : 'Offer declined');
    }
    if (b.dataset.bookingDetail) {
      const booking = dashboard.bookings.find((x) => x.id === b.dataset.bookingDetail);
      dialog(
        'Booking ' + booking.id,
        (booking.quote.lines
          ? summary(booking.quote)
          : '<p>Final artist quote is confirmed on assignment. Maximum authorised amount: ' +
            money(booking.total) +
            '</p>') +
          (booking.payment?.status === 'Cash received'
            ? `<div class="success-inline">Cash receipt: ${esc(booking.id)} - ${money(booking.payment.amount)}<p>Recorded received by the provider. This is a payment receipt, not a tax invoice.</p></div>`
            : '') +
          (booking.refund
            ? `<p>Refund: ${esc(booking.refund.status)} - ${money(booking.refund.amount)} - ${esc(booking.refund.reference || 'Pending')}</p>`
            : '') +
          '<h3>Status history</h3>' +
          (booking.events || [])
            .map((event) => `<p>${esc(event.status)} - ${esc(event.created_at)} UTC</p>`)
            .join(''),
      );
    }
    if (b.dataset.review)
      dialog(
        'Review your completed service',
        `<form id="reviewForm" class="form-stack"><input type="hidden" name="bookingId" value="${esc(b.dataset.review)}"><label>Rating<select name="rating"><option value="5">5 · Excellent</option><option value="4">4 · Good</option><option value="3">3 · Average</option><option value="2">2 · Poor</option><option value="1">1 · Very poor</option></select></label>${textarea('body', 'Your experience (optional)', '', 'maxlength="1500"')}<button class="primary">Publish review</button></form>`,
      );
    if (b.hasAttribute('data-support')) supportForm(b.dataset.support || '');
    if (b.dataset.cash) {
      await api('cash-received', { bookingId: b.dataset.cash });
      await showDashboard();
    }
    if (b.id === 'readNotifications') {
      await api('notifications/read', {});
      await showDashboard();
    }
    if (b.dataset.editService) {
      const s = dashboard.artist.services.find((s) => s.service_id === b.dataset.editService);
      $('#dashboardContent').innerHTML = offeringForm(dashboard.artist, s);
    }
    if (b.id === 'newParlour') parlourForm();
    if (b.dataset.editParlour)
      parlourForm(dashboard.parlours.find((p) => p.id === b.dataset.editParlour));
    if (b.dataset.parlourService)
      dialog(
        'Parlour service pricing',
        `<form id="parlourServiceForm" class="form-stack"><input type="hidden" name="parlourId" value="${esc(b.dataset.parlourService)}"><label>Service<select name="serviceId">${options(catalog.services, '')}</select></label>${input('price', 'Parlour price per person ₹', '', 'number', 'required min="0" step="0.01"')}${input('duration', 'Duration per person (minutes)', 60, 'number', 'required min="15" max="720"')}<button class="primary">Save service & price</button></form>`,
      );
    if (b.dataset.staffSchedule) {
      const a = dashboard.parlours
        .find((p) => p.id === b.dataset.parlour)
        .staff.find((a) => a.id === b.dataset.staffSchedule);
      dialog('Manage ' + a.name, artistForm(a));
      $('#artistForm').dataset.artist = a.id;
      $('#membershipForm').remove();
    }
    if (b.dataset.adminForm) await adminForm(b.dataset.adminForm);
    if (b.dataset.verify) {
      await api('admin/verify', {
        id: b.dataset.verify,
        kind: b.dataset.kind,
        status: b.dataset.value,
      });
      await showDashboard();
    }
    if (b.dataset.staffSkill) {
      await api('staff-skill', {
        artistId: b.dataset.staffSkill,
        serviceId: b.dataset.service,
        approved: b.dataset.value === 'true',
      });
      await showDashboard();
    }
    if (b.dataset.releaseStaff) {
      await api('staff-release', { artistId: b.dataset.releaseStaff });
      await showDashboard();
    }
    if (b.dataset.skill) {
      await api('admin/skill', {
        artistId: b.dataset.skill,
        serviceId: b.dataset.service,
        approved: b.dataset.value === 'true',
      });
      await showDashboard();
    }
    if (b.dataset.userActive) {
      await api('admin/user', { id: b.dataset.userActive, active: b.dataset.value === 'true' });
      await showDashboard();
    }
    if (b.dataset.reviewVisible) {
      await api('admin/review', {
        id: b.dataset.reviewVisible,
        visible: b.dataset.value === 'true',
      });
      await showDashboard();
    }
    if (b.dataset.ticket)
      dialog(
        'Respond to support request',
        `<form id="ticketForm" class="form-stack"><input type="hidden" name="id" value="${esc(b.dataset.ticket)}">${textarea('reply', 'Response', '', 'maxlength="1500"')}<label>Status<select name="status"><option>Open</option><option>Closed</option></select></label><button class="primary">Save response</button></form>`,
      );
    if (b.dataset.reschedule) {
      const booking = dashboard.bookings.find((x) => x.id === b.dataset.reschedule);
      dialog(
        'Reschedule appointment',
        `<form id="rescheduleForm" class="form-stack"><input type="hidden" name="bookingId" value="${esc(booking.id)}">${input('date', 'New date', dateToday(), 'date', 'required')}${input('time', 'New time (IST)', '10:00', 'time', 'required')}<div class="rescheduleQuote"></div><button class="primary">Check new availability & price</button></form>`,
      );
    }
  } catch (error) {
    toast(error.message);
  }
});
$('#citySelect').addEventListener('change', async (e) => {
  city = e.target.value;
  zonesRender();
  dirPage = 1;
  await discovery();
});
$('#zoneSelect').addEventListener('change', async (e) => {
  zone = e.target.value;
  sessionStore.set('wc-zone', zone);
  dirPage = 1;
  await discovery();
});
$('#year').textContent = new Date().getFullYear();
async function init() {
  try {
    [catalog, { user }] = await Promise.all([api('catalogue'), api('me')]);
    $('#citySelect').innerHTML = options(catalog.cities, city);
    zone = sessionStore.get('wc-zone') || '';
    zonesRender();
    $('#accountButton').textContent = user?.name || 'Sign in / Join';
    $('#filterService').innerHTML =
      '<option value="">All services</option>' + options(catalog.services, '');
    window.beautyHome?.setCatalog(catalog);
    if (location.pathname !== '/dashboard') await discovery();
    if (location.pathname === '/dashboard') {
      await showDashboard();
    } else if (location.pathname === '/book') {
      await startBooking();
    } else if (location.pathname.startsWith('/parlours/')) {
      await parlourPage(location.pathname.split('/')[2]);
    } else if (location.pathname === '/parlours')
      $('#discovery').scrollIntoView({ block: 'start' });
  } catch (error) {
    window.beautyHome?.setOffline();
    toast('Start the Node server to use bookings and accounts.');
  }
}
if (location.pathname === '/dashboard') document.body.classList.add('dashboard-page');
window.addEventListener('popstate', () => location.reload());
init().then(() => {
  if (location.pathname.startsWith('/services/'))
    serviceLanding(decodeURIComponent(location.pathname.split('/')[2] || 'all'));
  else if (location.pathname.startsWith('/designs/'))
    designDetail(decodeURIComponent(location.pathname.split('/')[2] || ''));
});

document.addEventListener('beauty:bag', () => {
  const items = window.beautyHome.selected();
  dialog(
    'Your little bag of care',
    items.length
      ? items
          .map(
            (s) =>
              `<div class="bag-row"><div><h3>${esc(s.name)}</h3><small>Artist prices shown before booking</small></div><button class="text-button" data-menu-remove="${esc(s.id)}">Remove</button></div>`,
          )
          .join('') +
          '<p class="notice">Choose your address and appointment to see eligible artists, exact prices and service duration.</p><button class="primary full" data-menu-checkout>Choose your appointment</button>'
      : empty('Your next feel-good moment starts here', 'Add your favourite services to your bag.'),
  );
});
document.addEventListener('beauty:checkout', async () => {
  try {
    const items = window.beautyHome.selected();
    if (!items.length) return;
    $('#marketDialog').close();
    await startBooking('artist', { services: items.map((s) => s.id) });
  } catch (e) {
    toast(e.message);
  }
});
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-design-book]');
  if (!button) return;
  try {
    await startBooking('artist', { services: [button.dataset.designBook] });
  } catch (error) {
    toast(error.message);
  }
});

// Public price comparison; the existing booking flow checks the final address and total.
let makeupSearch = null,
  makeupSearchVersion = 0;
async function openMakeupBooking() {
  if (!catalog) catalog = await api('catalogue');
  const services = catalog.services.filter((s) => ['Makeup', 'Bridal'].includes(s.category));
  makeupSearch = null;
  makeupSearchVersion++;
  dialog(
    'Book your makeup artist',
    services.length
      ? `<p class="muted">Pick your look, locality and time to see matching artists with their service prices. No sign-in needed to compare.</p><form id="makeupSearchForm" class="form-stack"><div class="panel-grid"><label>Your makeup look<select name="service" required>${options(services, '')}</select></label><label>Service locality<select name="zone" required><option value="">Choose your locality</option>${options(catalog.zones, zone)}</select></label>${input('date', 'Appointment date', dateToday(), 'date', `required min="${dateToday()}"`)}${input('time', 'Appointment time (IST)', '', 'time', 'required')}</div><p class="hint">Prices below are for one person. Travel charges, taxes and any extras are reviewed with your exact address before booking.</p><button type="submit" class="primary">Find artists & show prices <span aria-hidden="true">→</span></button></form><div id="makeupResults" aria-live="polite"><p class="muted">Your matching artists will appear here.</p></div>`
      : empty(
          'Makeup bookings are not available yet',
          'Please check back when makeup services are published.',
        ),
  );
}
function makeupArtistMarkup(artist, serviceId) {
  const service = artist.services.find((s) => s.service_id === serviceId);
  if (!service) return '';
  return `<article class="makeup-artist-card"><div class="profile-heading"><span class="avatar" aria-hidden="true">${esc(artist.name.charAt(0))}</span><div><h3>${esc(artist.name)}</h3><span class="tag verified">Verified artist</span></div></div><p class="muted">${esc(artist.experience)} years of experience · ${esc(rating(artist))}</p><div class="makeup-price"><div><strong>${money(service.price)}</strong><small>Service price / person</small></div><span>${esc(service.duration)} min · ${esc(service.name)}</span></div><button type="button" class="primary" data-makeup-artist="${esc(artist.id)}">Book this artist <span aria-hidden="true">→</span></button></article>`;
}
async function searchMakeupArtists(form, page = 1) {
  if (!form.reportValidity()) return;
  const version = ++makeupSearchVersion,
    target = $('#makeupResults'),
    query = formData(form);
  makeupSearch = null;
  target.innerHTML = '<p role="status">Checking artists, schedules and prices…</p>';
  try {
    const result = await api('directory?' + new URLSearchParams({ ...query, page }));
    if (version !== makeupSearchVersion || !target.isConnected) return;
    const artists = result.artists.filter(
      (a) => a.accepting && a.services.some((s) => s.service_id === query.service),
    );
    artists.sort(
      (a, b) =>
        a.services.find((s) => s.service_id === query.service).price -
        b.services.find((s) => s.service_id === query.service).price,
    );
    makeupSearch = { query, artists };
    target.innerHTML = artists.length
      ? `<div class="makeup-result-heading"><h3>Choose your artist</h3><p class="muted">${esc(query.date)} · ${esc(query.time)} IST · ${esc(zoneName(query.zone))}</p></div><div class="makeup-artist-grid">${artists.map((a) => makeupArtistMarkup(a, query.service)).join('')}</div><p class="hint">Availability is checked again before booking. Your appointment is confirmed after the artist accepts.</p>`
      : empty(
          'No makeup artist available at this time',
          'Try another time, date or locality. Prices appear when a verified artist has published this service and is available.',
        );
    target.innerHTML += `<div class="pager">${page > 1 ? `<button type="button" class="secondary" data-makeup-page="${page - 1}">Previous</button>` : ''}${result.artistCount > page * 12 ? `<button type="button" class="secondary" data-makeup-page="${page + 1}">More artists</button>` : ''}</div>`;
  } catch (error) {
    if (version === makeupSearchVersion && target.isConnected)
      target.innerHTML = empty('Could not check artists', error.message);
  }
}
async function chooseMakeupArtist(id) {
  const artist = makeupSearch?.artists.find((a) => a.id === id);
  if (!artist) throw new Error('Search again to check this artist’s availability.');
  const { service, zone: zoneId, date, time } = makeupSearch.query;
  await startBooking('scheduled', {
    artistId: id,
    lockedArtist: true,
    services: [service],
    zoneId,
    date,
    time,
    step: 3,
  });
}
document.addEventListener('change', (event) => {
  if (event.target.closest?.('#makeupSearchForm')) {
    makeupSearch = null;
    makeupSearchVersion++;
    $('#makeupResults').innerHTML =
      '<p class="muted">Your details changed. Select “Find artists & show prices” to refresh availability.</p>';
  }
});
let accountLink = null;
function recoveryForm() {
  dialog(
    'Recover or verify your account',
    `<form id="accountRecoveryForm" class="form-stack">${input('email', 'Account email', '', 'email', 'required maxlength="160" autocomplete="email"')}<label>Action<select name="purpose"><option value="reset">Reset password</option><option value="verify">Verify email</option></select></label><p class="hint">Email delivery must be configured. Recovery links expire after 15 minutes.</p><button class="primary">Request email link</button></form>`,
  );
}
const accountParams = new URLSearchParams(location.hash.slice(1));
if (accountParams.has('accountAction')) {
  accountLink = { purpose: accountParams.get('accountAction'), token: accountParams.get('token') };
  history.replaceState({}, '', location.pathname + location.search);
  dialog(
    'Complete your account request',
    `<form id="accountTokenForm" class="form-stack">${accountLink.purpose === 'reset' ? input('password', 'New password', '', 'password', 'required minlength="10" maxlength="256" autocomplete="new-password"') : '<p>Confirm to verify ownership of your email address.</p>'}<button class="primary">Confirm</button></form>`,
  );
}
function geographyAdminMarkup() {
  return `<section class="panel"><button class="secondary" data-admin-form="service-details">Service descriptions, modes & policies</button><h3>Geographic reference directory</h3><p>Imported geography does not enable service coverage. Existing zones remain operator-defined until verified source data is linked.</p><form id="geographySearchForm" class="inline-form">${input('q', 'Place name or PIN')}<button class="secondary">Search reference data</button></form><div id="geographyResults"></div><details><summary>Import verified reference data</summary><form id="geographyImportForm" class="form-stack">${textarea('records', 'JSON records with id, name, kind, parent_id, source, verification and pins', '', 'required')}<button class="primary">Validate & import</button></form></details><form id="geographyLinkForm" class="inline-form"><label>Existing service zone<select name="zoneId">${options(catalog.zones, '')}</select></label>${input('placeId', 'Reference place ID', '', 'text', 'required')}<button class="secondary">Link reference</button></form></section>`;
}
let locationWatch = null,
  locationBooking = null,
  lastLocationSent = 0;
async function trackingPanel(id) {
  const t = await api('tracking?' + new URLSearchParams({ bookingId: id }));
  dialog(
    'Appointment arrival',
    `<p>${esc(t.status)} · ${when(t.appointment)}</p><p>${esc(t.etaMessage)}</p>${t.location ? `<p>Artist’s shared GPS position: ${t.location.lat.toFixed(5)}, ${t.location.lng.toFixed(5)}<br>Accuracy ±${Math.round(t.location.accuracy)} m · Updated ${when(t.location.timestamp)}</p>` : '<p>No fresh location is being shared.</p>'}<p class="hint">No live map is configured. Location is visible only to authorized booking participants and expires after two minutes without updates.</p>${user.role === 'artist' ? `<p>Start sharing only if you consent to sharing your location for this home visit. Sharing stops when this page closes or the journey ends.</p><button class="primary" data-start-tracking="${esc(id)}">Start sharing my location</button><button class="secondary" id="stopTracking">Stop sharing</button>` : ''}<button class="secondary" data-tracking="${esc(id)}">Refresh arrival status</button><p id="trackingStatus" role="status"></p>`,
  );
}
async function stopLocationSharing() {
  if (locationWatch !== null) navigator.geolocation.clearWatch(locationWatch);
  locationWatch = null;
  const id = locationBooking;
  locationBooking = null;
  if (id) await api('tracking/consent', { bookingId: id, enabled: false });
  if ($('#trackingStatus')) $('#trackingStatus').textContent = 'Location sharing stopped.';
}
async function startLocationSharing(id) {
  if (!navigator.geolocation) throw Error('GPS unavailable. Update booking status manually.');
  await stopLocationSharing();
  await api('tracking/consent', { bookingId: id, enabled: true });
  locationBooking = id;
  lastLocationSent = 0;
  locationWatch = navigator.geolocation.watchPosition(
    async (position) => {
      if (locationBooking !== id || Date.now() - lastLocationSent < 10000) return;
      lastLocationSent = Date.now();
      try {
        await api('tracking/update', {
          bookingId: id,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Math.round(position.timestamp),
        });
        if ($('#trackingStatus')) $('#trackingStatus').textContent = 'Location sharing is on.';
      } catch (error) {
        await stopLocationSharing().catch(() => {});
        toast(error.message);
      }
    },
    () => {
      stopLocationSharing().catch(() => {});
      toast('GPS permission denied or unavailable. Manual status updates still work.');
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
  );
}
window.addEventListener('pagehide', () => {
  if (locationWatch !== null) navigator.geolocation.clearWatch(locationWatch);
  if (locationBooking)
    fetch('/api/tracking/consent', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: locationBooking, enabled: false }),
      keepalive: true,
    }).catch(() => {});
});

const marketCategorySlug = (name) =>
  name === 'Facials & skin'
    ? 'facials-skin'
    : name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
let editorialMenu = null;
async function getServiceOffers(id) {
  try {
    const d = await api('directory?' + new URLSearchParams({ service: id }));
    return [
      ...d.artists.flatMap((a) =>
        a.services
          .filter((s) => s.service_id === id)
          .map((s) => ({ name: a.name, price: s.price, duration: s.duration, kind: 'artist' })),
      ),
      ...d.parlours.flatMap((p) =>
        p.services
          .filter((s) => s.service_id === id)
          .map((s) => ({ name: p.name, price: s.price, duration: s.duration, kind: 'parlour' })),
      ),
    ].sort((a, b) => a.price - b.price);
  } catch {
    return [];
  }
}
function landingPhoto(s) {
  return s.image
    ? `<img src="${esc(s.image)}" alt="${esc(s.imageAlt || s.name)}" loading="lazy" decoding="async">`
    : '<img src="/assets/beauty-ritual.svg" alt="Beauty service illustration" loading="lazy">';
}
function landingShell() {
  document.body.classList.add('service-marketplace-page');
  document.body.classList.remove('category-page');
  document.querySelectorAll('#main>section').forEach((s) => {
    s.hidden = s.id !== 'workspace';
  });
  $('#workspace').hidden = false;
}
async function serviceLanding(slug) {
  landingShell();
  workspace('Explore beauty services');
  try {
    const menu = editorialMenu || (await fetch('/beauty-menu.json').then((r) => r.json()));
    editorialMenu = menu;
    const category =
      slug === 'all'
        ? 'All services'
        : menu.services.find((s) => marketCategorySlug(s.category) === slug)?.category;
    const services = catalog.services.filter(
      (s) => category === 'All services' || s.category === category,
    );
    if (!category) {
      $('#workspace').innerHTML =
        empty('Category not found', 'Explore the full Women Club service menu.') +
        '<p><a class="secondary" href="/">Back to home</a></p>';
      return;
    }
    document.title = category + ' services | Women Club';
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        `Explore ${category.toLowerCase()} services and compare published local provider prices.`,
      );
    const serviceOffers = await Promise.all(
        services.map(async (s) => [s.id, await getServiceOffers(s.id)]),
      ),
      offerMap = new Map(serviceOffers);
    $('#workspace').innerHTML =
      `<nav class="category-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span aria-current="page">${esc(category)}</span></nav><section class="service-landing"><div class="eyebrow">WOMEN CLUB · ${esc(category.toUpperCase())}</div><h1>${esc(category)} <em>for your moment.</em></h1><p class="muted">${esc(menu.services.find((s) => s.category === category)?.description || 'Explore services from registered local professionals.')}</p><div class="service-tools"><label>Search services<input id="landingSearch" type="search" value="${esc(new URLSearchParams(location.search).get('q') || '')}" placeholder="Search ${esc(category.toLowerCase())}"></label><label>Max price ₹<input id="landingMaxPrice" type="number" min="0" inputmode="numeric" placeholder="Any price"></label><label>Sort by<select id="landingSort"><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select></label></div><div class="landing-chips">${[...new Set(menu.services.map((s) => s.category))].map((c) => `<a class="secondary" href="/services/${marketCategorySlug(c)}" ${c === category ? 'aria-current="page"' : ''}>${esc(c)}</a>`).join('')}</div><p id="landingCount" role="status"></p><div id="landingGrid" class="service-grid"></div><p class="hint">Prices shown only when a registered provider has published them. Final price and appointment availability are checked in the booking flow.</p></section>`;
    const grid = $('#landingGrid'),
      render = () => {
        const term = $('#landingSearch').value.trim().toLowerCase(),
          max = Number($('#landingMaxPrice').value) || Infinity,
          sort = $('#landingSort').value;
        let rows = services.filter(
          (s) =>
            s.name.toLowerCase().includes(term) &&
            (!Number.isFinite(max) || (offerMap.get(s.id) || []).some((o) => o.price / 100 <= max)),
        );
        if (sort === 'price-low')
          rows.sort(
            (a, b) =>
              (offerMap.get(a.id)?.[0]?.price ?? Infinity) -
              (offerMap.get(b.id)?.[0]?.price ?? Infinity),
          );
        if (sort === 'price-high')
          rows.sort(
            (a, b) =>
              (offerMap.get(b.id)?.[0]?.price ?? -1) - (offerMap.get(a.id)?.[0]?.price ?? -1),
          );
        if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
        $('#landingCount').textContent = `${rows.length} services`;
        grid.innerHTML =
          rows
            .map((s) => {
              const story = menu.services.find((x) => x.id === s.id) || s,
                offers = offerMap.get(s.id) || [],
                starting = offers[0];
              return `<article class="service-card design-card"><a class="service-image service-card-link" href="/designs/${encodeURIComponent(s.id)}">${landingPhoto(story)}<span class="tag">${esc(category)}</span></a><div class="card-body"><h3><a class="service-name-link" href="/designs/${encodeURIComponent(s.id)}">${esc(s.name)}</a></h3><p>${esc(story.description || s.description || 'Explore this service with local professionals.')}</p><div class="card-meta">${starting ? `${money(starting.price)} · ${starting.duration} min · ${esc(starting.kind)}` : 'Provider pricing not published yet'}</div><div class="card-bottom"><a class="secondary service-detail-link" href="/designs/${encodeURIComponent(s.id)}">View details</a><button class="primary" data-design-book="${esc(s.id)}">Select this service</button></div></div></article>`;
            })
            .join('') || empty('No matching services', 'Try a different search or price limit.');
      };
    ['input', 'change'].forEach((evt) =>
      $('#workspace').addEventListener(evt, (e) => {
        if (['landingSearch', 'landingMaxPrice', 'landingSort'].includes(e.target.id)) render();
      }),
    );
    render();
  } catch (e) {
    $('#workspace').innerHTML = empty('Services could not load', e.message);
  }
}
async function designDetail(id) {
  landingShell();
  workspace('Service details');
  try {
    const menu = editorialMenu || (await fetch('/beauty-menu.json').then((r) => r.json()));
    editorialMenu = menu;
    const s = catalog.services.find((x) => x.id === id),
      story = menu.services.find((x) => x.id === id);
    if (!s || !story) {
      $('#workspace').innerHTML =
        empty('Service not found', 'This option is no longer available in the service menu.') +
        '<p><a class="secondary" href="/">Back to home</a></p>';
      return;
    }
    document.title = s.name + ' | Women Club';
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        `${s.name} by Women Club. Compare real local providers, published pricing and appointment details.`,
      );
    const offers = await getServiceOffers(id),
      photos = [
        story,
        ...(menu.servicePhotos[id] || []).map((p) => ({ ...story, image: p.url, imageAlt: p.alt })),
      ];
    $('#workspace').innerHTML =
      `<nav class="category-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/services/${marketCategorySlug(s.category)}">${esc(s.category)}</a><span>/</span><span aria-current="page">${esc(s.name)}</span></nav><article class="design-detail"><div class="design-gallery">${photos
        .slice(0, 4)
        .map(
          (p, i) =>
            `<figure class="${i ? 'design-thumb' : 'design-main-image'}">${landingPhoto(p)}</figure>`,
        )
        .join(
          '',
        )}</div><div class="design-copy"><div class="eyebrow">${esc(s.category.toUpperCase())} · WOMEN CLUB</div><h1>${esc(s.name)}</h1><p>${esc(story.description || s.description || 'Choose this service and review its details with a local professional.')}</p><p class="design-price">${offers.length ? `From ${money(offers[0].price)}` : 'Price confirmed by your selected provider'}${offers[0] ? ` <small>· ${offers[0].duration} min</small>` : ''}</p><p class="muted">${offers.length ? `${offers.length} registered provider offer${offers.length === 1 ? '' : 's'} currently list this service.` : 'No provider has published a price for this service yet.'} Appointment slots and final quote are verified during booking.</p><button class="primary" data-design-book="${esc(s.id)}">Book this service</button><h2>Available providers</h2><div class="offer-list">${
        offers
          .slice(0, 6)
          .map(
            (o) =>
              `<div class="offer-row"><span>${esc(o.name)} <small>${esc(o.kind)} · ${o.duration} min</small></span><strong>${money(o.price)}</strong></div>`,
          )
          .join('') ||
        '<p class="muted">Provider information will appear when an approved professional publishes this service.</p>'
      }</div><p><a class="secondary" href="/services/${marketCategorySlug(s.category)}">Explore more ${esc(s.category.toLowerCase())}</a></p></div></article><section class="related-designs"><div class="eyebrow">CONTINUE EXPLORING</div><h2>More ${esc(s.category.toLowerCase())}</h2><div class="service-grid">${catalog.services
        .filter((r) => r.category === s.category && r.id !== s.id)
        .slice(0, 4)
        .map((r) => {
          const item = menu.services.find((x) => x.id === r.id) || r;
          return `<article class="service-card"><a class="service-image" href="/designs/${encodeURIComponent(r.id)}">${landingPhoto(item)}</a><div class="card-body"><h3><a href="/designs/${encodeURIComponent(r.id)}">${esc(r.name)}</a></h3><a class="secondary" href="/designs/${encodeURIComponent(r.id)}">View details</a></div></article>`;
        })
        .join('')}</div></section>`;
  } catch (e) {
    $('#workspace').innerHTML = empty('Service details could not load', e.message);
  }
}
