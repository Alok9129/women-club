// Administration uses the same browser-only demo records as customer booking.
let adminTab = 'overview';
let adminSearch = '';
let adminStatus = 'all';
function isNewRegistration(p) {
  const timestamp = Date.parse(p.createdAt);
  const age = Date.now() - timestamp;
  return Number.isFinite(timestamp) && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
}
function registrationDate(p) {
  const date = new Date(p.createdAt);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : escapeHTML(
        date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      );
}
function adminRecentRegistrations() {
  const rows = profiles
    .filter(isNewRegistration)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return rows.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Account type</th><th>Area</th><th>Joined</th></tr></thead><tbody>${rows.map((p) => `<tr><td>${escapeHTML(p.business || p.name)}</td><td>${escapeHTML(roleName(p.role) || p.role)}</td><td>${escapeHTML(p.area)}</td><td>${registrationDate(p)}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="empty">No new registrations recorded in the last 7 days.</p>';
}
function reloadRecords() {
  const storedProfiles = read('womenclub-profiles', []),
    storedBookings = read('womenclub-bookings', []);
  if (Array.isArray(storedProfiles))
    profiles = storedProfiles.filter(
      (p) =>
        p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.services),
    );
  if (Array.isArray(storedBookings))
    bookings = storedBookings.filter(
      (b) => b && typeof b.id === 'string' && Array.isArray(b.items),
    );
  activeProfile = profiles.find((p) => p.id === read('womenclub-active-profile', null)) || null;
}
function openAdmin() {
  reloadRecords();
  $('#adminPanel').hidden = false;
  document.querySelector('main').classList.add('admin-mode');
  renderAdmin();
  $('#adminPanel').scrollIntoView({ behavior: 'smooth' });
}
function bookingTable(rows) {
  return rows.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Customer / ID</th><th>Provider / appointment</th><th>Status</th><th>Value</th><th>Details</th></tr></thead><tbody>${rows.map((b) => `<tr><td>${escapeHTML(b.name || 'Guest')}<small>${escapeHTML(b.id)}</small></td><td>${escapeHTML(b.providerName || 'Unassigned')}<small>${escapeHTML(b.date)} ${escapeHTML(b.time)}</small></td><td>${escapeHTML(bookingStatus(b))}</td><td>${money(Number(b.total) || 0)}</td><td><button class="add" data-detail="${escapeHTML(b.id)}">Details</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="empty">No booking requests match this view.</p>';
}
function renderAdmin() {
  const providers = profiles.filter((p) => p.role !== 'customer'),
    customers = profiles.filter((p) => p.role === 'customer');
  $('#adminPanel').innerHTML =
    `<div class="admin-heading"><div><div class="eyebrow">OWNER OPERATIONS</div><h1>Admin dashboard</h1></div><button class="add" id="ownerLogout">Sign out</button></div><p class="notice">Private owner session. Records are still local demo data saved in this browser.</p><div class="admin-tabs">${['overview', 'bookings', 'providers', 'customers'].map((t) => `<button data-tab="${t}" aria-pressed="${adminTab === t}">${t}</button>`).join('')}<button id="adminRefresh">Refresh</button><a href="/">Public website</a></div><div id="adminContent"></div>`;
  let content = '';
  if (adminTab === 'overview') {
    const stats = [
      [customers.length, 'Registered customers'],
      [providers.length, 'Service providers'],
      ...['pending', 'confirmed', 'completed', 'cancelled'].map((status) => [
        bookings.filter((b) => bookingStatus(b) === status).length,
        {
          pending: 'Pending requests',
          confirmed: 'Booked / confirmed',
          completed: 'Completed services',
          cancelled: 'Cancelled requests',
        }[status],
      ]),
      [providers.filter((p) => p.role === 'parlour' && !p.suspended).length, 'Active parlours'],
      [
        providers.filter((p) => p.role === 'professional' && !p.suspended).length,
        'Active independent providers',
      ],
      [profiles.filter(isNewRegistration).length, 'New registrations - 7 days'],
    ];
    content = `<div class="admin-stats">${stats.map(([n, label]) => `<article><strong>${n}</strong><span>${label}</span></article>`).join('')}</div><h2>Recent requests</h2>${bookingTable(bookings.slice(0, 5))}<h2>New registrations</h2>${adminRecentRegistrations()}`;
  } else {
    content = `<form id="adminFilterForm" class="admin-filters"><label class="field">Search<input name="search" value="${escapeHTML(adminSearch)}"></label><label class="field">Booking status<select name="status">${['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((s) => `<option ${s === adminStatus ? 'selected' : ''}>${s}</option>`).join('')}</select></label><button class="primary">Apply</button></form>`;
    const matches = (p) =>
      [p.name, p.business, p.phone, p.area, p.id, p.providerName]
        .join(' ')
        .toLowerCase()
        .includes(adminSearch.toLowerCase());
    if (adminTab === 'bookings')
      content += bookingTable(
        bookings.filter(
          (b) => matches(b) && (adminStatus === 'all' || bookingStatus(b) === adminStatus),
        ),
      );
    else {
      const rows = (adminTab === 'providers' ? providers : customers).filter(matches);
      content += rows.length
        ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Contact / area</th><th>Joined</th><th>Services / hours</th><th>Status</th></tr></thead><tbody>${rows.map((p) => `<tr><td>${escapeHTML(p.business || p.name)}<small>${escapeHTML(roleName(p.role))}</small></td><td>${escapeHTML(p.phone || '')}<small>${escapeHTML(p.area)}</small></td><td>${registrationDate(p)}</td><td>${p.services.map(escapeHTML).join(', ')}<small>${p.availability?.enabled ? escapeHTML(p.availability.start + ' - ' + p.availability.end) : 'No published hours'}</small></td><td>${p.role === 'customer' ? bookings.filter((b) => b.profileId === p.id).length + ' requests' : `<button class="add" data-provider-toggle="${escapeHTML(p.id)}">${p.suspended ? 'Reactivate' : 'Suspend'}</button>`}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">No matching profiles.</p>';
    }
  }
  $('#adminContent').innerHTML = content;
}
function adminBookingDetail(id) {
  reloadRecords();
  const b = bookings.find((b) => b.id === id);
  if (!b) return;
  const status = bookingStatus(b);
  modal(
    'Booking details',
    `<h3>${escapeHTML(b.id)}</h3><p>${escapeHTML(b.name)} / ${escapeHTML(b.phone)}<br>${escapeHTML(b.address)} / ${escapeHTML(b.area)}</p><p>${escapeHTML(b.providerName)}<br>${escapeHTML(b.date)} ${escapeHTML(b.time)} - ${escapeHTML(b.endTime || '')}</p><p>${b.items.map((i) => escapeHTML(i.name) + ' x ' + escapeHTML(i.quantity)).join('<br>')}</p><p>${escapeHTML(b.notes || 'No notes')}</p><p>Status: ${status} / ${money(Number(b.total) || 0)}</p><p class="notice">Local demo status only. No professional is contacted.</p>${{ pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'], completed: [], cancelled: [] }[status].map((s) => `<button class="add" data-booking="${escapeHTML(id)}" data-status="${s}">Mark ${s}</button>`).join('')}`,
  );
}
function adminSetBookingStatus(id, status) {
  reloadRecords();
  const b = bookings.find((b) => b.id === id);
  if (
    !b ||
    !{
      pending: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    }[bookingStatus(b)].includes(status)
  )
    return false;
  const next = bookings.map((b) =>
    b.id === id ? { ...b, status, cancelled: status === 'cancelled' } : b,
  );
  if (!save('womenclub-bookings', next)) return false;
  bookings = next;
  renderAdmin();
  adminBookingDetail(id);
  return true;
}
function adminToggleProvider(id) {
  reloadRecords();
  if (!profiles.some((p) => p.id === id && p.role !== 'customer')) return false;
  const next = profiles.map((p) => (p.id === id ? { ...p, suspended: !p.suspended } : p));
  if (!save('womenclub-profiles', next)) return false;
  profiles = next;
  refreshCommunity();
  renderAdmin();
  return true;
}
$('#adminPanel').addEventListener('click', async (e) => {
  if (e.target.closest('#ownerLogout')) {
    await fetch('/owner/logout', { method: 'POST' });
    window.location.replace('/owner');
    return;
  }
  const tab = e.target.closest('[data-tab]');
  if (tab) {
    adminTab = tab.dataset.tab;
    adminSearch = '';
    adminStatus = 'all';
    renderAdmin();
  }
  if (e.target.closest('#adminRefresh')) {
    reloadRecords();
    renderAdmin();
  }
  const detail = e.target.closest('[data-detail]');
  if (detail) adminBookingDetail(detail.dataset.detail);
  const provider = e.target.closest('[data-provider-toggle]');
  if (provider) adminToggleProvider(provider.dataset.providerToggle);
});
$('#adminPanel').addEventListener('submit', (e) => {
  if (e.target.id !== 'adminFilterForm') return;
  e.preventDefault();
  const data = new FormData(e.target);
  adminSearch = String(data.get('search') || '');
  adminStatus = data.get('status') || 'all';
  renderAdmin();
});
$('#modalBody').addEventListener('click', (e) => {
  const button = e.target.closest('[data-booking]');
  if (button) adminSetBookingStatus(button.dataset.booking, button.dataset.status);
});
openAdmin();
