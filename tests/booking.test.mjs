import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
function setup(storage = new Map()) {
  const nodes = new Map();
  const node = (key) => {
    if (!nodes.has(key))
      nodes.set(key, {
        innerHTML: '',
        textContent: '',
        value: '',
        open: false,
        listeners: {},
        classList: { add() {}, remove() {} },
        addEventListener(name, fn) {
          const previous = this.listeners[name];
          this.listeners[name] = previous
            ? (event) => {
                previous(event);
                fn(event);
              }
            : fn;
        },
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
        },
        scrollIntoView() {},
      });
    return nodes.get(key);
  };
  const context = vm.createContext({
    document: { querySelector: node },
    localStorage: { getItem: (k) => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) },
    setTimeout: () => 0,
    clearTimeout() {},
    Date,
    FormData: class {
      constructor(form) {
        this.data = form.data;
      }
      *[Symbol.iterator]() {
        yield* Object.entries(this.data);
      }
      get(k) {
        return this.data[k];
      }
      getAll(k) {
        return [].concat(this.data[k] || []);
      }
    },
  });
  vm.runInContext(source, context);
  vm.runInContext(readFileSync(new URL('../admin.js', import.meta.url), 'utf8'), context);
  return {
    node,
    storage,
    run: (s) => vm.runInContext(s, context),
    click: (selector, data) =>
      node(selector).listeners.click({ target: { closest: (q) => data[q] || null } }),
  };
}
test('catalog supports category and case-insensitive search', () => {
  const app = setup();
  assert.match(app.node('#serviceGrid').innerHTML, /Facials &amp; skin/);
  assert.doesNotMatch(app.node('#serviceGrid').innerHTML, /data-add=/);
  app.click('#categories', { '[data-category]': { dataset: { category: 'Makeup' } } });
  assert.match(app.node('#serviceGrid').innerHTML, /Soft glam makeup/);
  assert.doesNotMatch(app.node('#serviceGrid').innerHTML, /The glow facial/);
  app.node('#search').value = 'NO MATCH';
  app.node('#search').listeners.input();
  assert.match(app.node('#serviceGrid').innerHTML, /No services found/);
});
test('cart quantities and totals persist and can be removed', () => {
  const app = setup();
  const add = () => app.click('#serviceGrid', { '[data-add]': { dataset: { add: 'facial' } } });
  add();
  add();
  assert.equal(app.run('total()'), 2598);
  assert.equal(setup(app.storage).run('total()'), 2598);
  app.click('#modalBody', { '[data-quantity]': { dataset: { quantity: 'facial', delta: '-1' } } });
  assert.equal(app.run('total()'), 1299);
  app.click('#modalBody', { '[data-quantity]': { dataset: { quantity: 'facial', delta: '-1' } } });
  assert.equal(app.run('total()'), 0);
});
test('booking saves full request, clears cart, escapes text, and cancels', () => {
  const app = setup(providerStorage());
  app.click('#serviceGrid', { '[data-add]': { dataset: { add: 'makeup' } } });
  app.run('checkout()');
  app.run("bookingDate='2099-12-01';showAppointmentDetails('agent-1','10:30')");
  assert.match(app.node('#modalBody').innerHTML, /Prayagraj/);
  const data = {
    providerId: 'agent-1',
    name: 'Test customer',
    phone: '9876543210',
    address: '<script>test</script> Demo street',
    date: '2099-12-01',
    time: '10:30',
    notes: '',
  };
  app
    .node('#modalBody')
    .listeners.submit({ preventDefault() {}, target: { id: 'bookingForm', data } });
  const bookings = JSON.parse(app.storage.get('womenclub-bookings'));
  assert.equal(bookings[0].total, 2499);
  assert.equal(bookings[0].city, 'Prayagraj');
  assert.equal(app.run('total()'), 0);
  app.run('showBookings()');
  assert.doesNotMatch(app.node('#modalBody').innerHTML, /<script>/);
  assert.match(app.node('#modalBody').innerHTML, /&lt;script&gt;/);
  app.click('#modalBody', { '[data-cancel]': { dataset: { cancel: bookings[0].id } } });
  assert.equal(JSON.parse(app.storage.get('womenclub-bookings'))[0].cancelled, true);
});
test('past appointment is rejected without discarding cart', () => {
  const app = setup();
  app.click('#serviceGrid', { '[data-add]': { dataset: { add: 'hair' } } });
  app
    .node('#modalBody')
    .listeners.submit({
      preventDefault() {},
      target: { id: 'bookingForm', data: { date: '2000-01-01', time: '09:00' } },
    });
  assert.equal(app.storage.has('womenclub-bookings'), false);
  assert.equal(app.run('total()'), 1199);
  assert.match(app.node('#toast').textContent, /future/);
});
test('invalid saved cart entries are ignored', () => {
  const app = setup(
    new Map([['womenclub-cart', JSON.stringify({ facial: -1, unknown: 2, hair: 3 })]]),
  );
  assert.equal(app.run('total()'), 3597);
});

test('customer registration restores the saved area when reopening a profile', () => {
  const app = setup();
  const submit = (data) =>
    app
      .node('#modalBody')
      .listeners.submit({ preventDefault() {}, target: { id: 'profileForm', data } });
  submit({ role: 'customer', name: 'Demo customer', phone: '9876543210', area: 'Naini' });
  assert.equal(app.run('activeProfile.role'), 'customer');
  assert.match(app.node('#locationLabel').textContent, /Naini/);
  const id = app.run('activeProfile.id');
  app.click('#modalBody', { '#logoutBtn': {} });
  app.run("setArea('Katra')");
  app
    .node('#modalBody')
    .listeners.submit({ preventDefault() {}, target: { id: 'loginForm', data: { profile: id } } });
  assert.equal(app.run('currentArea'), 'Naini');
  assert.equal(setup(app.storage).run('currentArea'), 'Naini');
});
test('providers require services and are filtered by customer area with safe output', () => {
  const app = setup();
  const submit = (data) =>
    app
      .node('#modalBody')
      .listeners.submit({ preventDefault() {}, target: { id: 'profileForm', data } });
  const provider = {
    role: 'parlour',
    name: 'Demo owner',
    business: '<img src=x>',
    phone: '9876543210',
    area: 'Civil Lines',
  };
  submit(provider);
  assert.equal(app.run('profiles.length'), 0);
  submit({ ...provider, services: ['Makeup'] });
  assert.equal(app.run('profiles.length'), 1);
  assert.match(app.node('#providerGrid').innerHTML, /&lt;img/);
  assert.doesNotMatch(app.node('#providerGrid').innerHTML, /<img/);
  app.click('#modalBody', { '#logoutBtn': {} });
  app.run("setArea('Naini')");
  assert.match(app.node('#providerGrid').innerHTML, /No providers/);
  app.run("setArea('Civil Lines')");
  assert.match(app.node('#providerGrid').innerHTML, /Makeup/);
  submit({ ...provider, services: ['Makeup'] });
  assert.equal(app.run('profiles.length'), 1);
});

function providerStorage() {
  return new Map([
    [
      'womenclub-profiles',
      JSON.stringify([
        {
          id: 'agent-1',
          name: 'Demo professional',
          role: 'professional',
          area: 'Naini',
          services: ['Makeup', 'Hair care'],
          availability: {
            enabled: true,
            start: '09:00',
            end: '18:00',
            days: [0, 1, 2, 3, 4, 5, 6],
          },
        },
      ]),
    ],
    ['womenclub-area', JSON.stringify('Naini')],
  ]);
}

test('availability accounts for duration, closing time, busy periods and cancellation', () => {
  const app = setup(providerStorage());
  app.run("cart={makeup:1};bookingDate='2099-12-01'");
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('16:30')"), true);
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('17:00')"), false);
  app.storage.set(
    'womenclub-bookings',
    JSON.stringify([
      { providerId: 'agent-1', date: '2099-12-01', time: '10:30', duration: 90, cancelled: false },
    ]),
  );
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('10:00')"), false);
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('09:00')"), true);
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('12:00')"), true);
  app.storage.set(
    'womenclub-bookings',
    JSON.stringify([
      { providerId: 'agent-1', date: '2099-12-01', time: '10:30', duration: 90, cancelled: true },
    ]),
  );
  assert.equal(app.run("availableSlots(profiles[0],bookingDate).includes('10:30')"), true);
  app.run('cart={makeup:10}');
  assert.equal(app.run('availableSlots(profiles[0],bookingDate).length'), 0);
});
test('unpublished schedules, days off, past dates and area or service mismatches cannot be booked', () => {
  const app = setup(providerStorage());
  app.run("cart={makeup:1};bookingDate='2099-12-01'");
  assert.equal(app.run("availableSlots(profiles[0],'2000-01-01').length"), 0);
  app.run('profiles[0].availability.days=[]');
  assert.equal(app.run('availableSlots(profiles[0],bookingDate).length'), 0);
  app.run('delete profiles[0].availability');
  assert.equal(app.run('availableSlots(profiles[0],bookingDate).length'), 0);
  app.run("currentArea='Katra'");
  assert.equal(app.run('providerMatches(profiles[0])'), false);
  app.run("currentArea='Naini';cart={bridal:1}");
  assert.equal(app.run('providerMatches(profiles[0])'), false);
});
test('a slot taken after selection is rejected without losing the cart', () => {
  const app = setup(providerStorage());
  app.run("cart={makeup:1};bookingDate='2099-12-01';showAppointmentDetails('agent-1','10:30')");
  app.storage.set(
    'womenclub-bookings',
    JSON.stringify([
      { providerId: 'agent-1', date: '2099-12-01', time: '10:30', duration: 90, cancelled: false },
    ]),
  );
  app
    .node('#modalBody')
    .listeners.submit({
      preventDefault() {},
      target: {
        id: 'bookingForm',
        data: { providerId: 'agent-1', date: '2099-12-01', time: '10:30' },
      },
    });
  assert.equal(app.run('total()'), 2499);
  assert.match(app.node('#toast').textContent, /no longer available/);
  assert.equal(JSON.parse(app.storage.get('womenclub-bookings')).length, 1);
});
test('provider publishes hours and can pause requests', () => {
  const app = setup(providerStorage());
  app.run('activeProfile=profiles[0]');
  const submit = (data) =>
    app
      .node('#modalBody')
      .listeners.submit({ preventDefault() {}, target: { id: 'availabilityForm', data } });
  submit({ enabled: 'on', start: '18:00', end: '09:00', days: ['1'] });
  assert.match(app.node('#toast').textContent, /valid opening hours/);
  submit({ enabled: 'on', start: '10:00', end: '17:00', days: ['1', '2'] });
  assert.equal(app.run('activeProfile.availability.start'), '10:00');
  assert.equal(setup(app.storage).run('profiles[0].availability.days.length'), 2);
  submit({ start: '10:00', end: '17:00', days: ['1'] });
  assert.equal(app.run('activeProfile.availability.enabled'), false);
});

test('admin status workflow persists and cancellation releases the slot', () => {
  const app = setup(providerStorage());
  const request = {
    id: 'test-request',
    name: 'Test',
    items: [],
    providerId: 'agent-1',
    date: '2099-12-01',
    time: '10:30',
    duration: 90,
    total: 2499,
    cancelled: false,
  };
  app.storage.set('womenclub-bookings', JSON.stringify([request]));
  app.run('cart={makeup:1};openAdmin()');
  assert.match(app.node('#adminContent').innerHTML, /Pending requests/);
  assert.equal(app.run("adminSetBookingStatus('test-request','confirmed')"), true);
  assert.equal(JSON.parse(app.storage.get('womenclub-bookings'))[0].status, 'confirmed');
  assert.equal(app.run("adminSetBookingStatus('test-request','pending')"), false);
  assert.equal(app.run("adminSetBookingStatus('test-request','cancelled')"), true);
  assert.equal(app.run("availableSlots(profiles[0],'2099-12-01').includes('10:30')"), true);
  assert.equal(app.run("adminSetBookingStatus('test-request','confirmed')"), false);
});
test('suspended providers cannot accept appointments and can be reactivated', () => {
  const app = setup(providerStorage());
  app.run('cart={makeup:1};openAdmin()');
  assert.equal(app.run("adminToggleProvider('agent-1')"), true);
  assert.equal(app.run('providerMatches(profiles[0])'), false);
  assert.equal(app.run("availableSlots(profiles[0],'2099-12-01').length"), 0);
  assert.equal(setup(app.storage).run('profiles[0].suspended'), true);
  app.run("adminToggleProvider('agent-1')");
  assert.equal(app.run('providerMatches(profiles[0])'), true);
});
test('admin reports new registrations without treating undated profiles as new', () => {
  const app = setup(providerStorage());
  app.run(
    "profiles.push({id:'new',role:'customer',name:'<script>test</script>',area:'Naini',services:[],createdAt:new Date().toISOString()});adminTab='overview';renderAdmin()",
  );
  assert.match(app.node('#adminContent').innerHTML, /Active parlours/);
  assert.match(app.node('#adminContent').innerHTML, /Completed services/);
  assert.match(app.node('#adminContent').innerHTML, /&lt;script&gt;/);
  assert.doesNotMatch(app.node('#adminContent').innerHTML, /<script>/);
  assert.equal(app.run('profiles.filter(isNewRegistration).length'), 1);
});
test('completed bookings remain completed and filtering works', () => {
  const app = setup(providerStorage());
  app.storage.set(
    'womenclub-bookings',
    JSON.stringify([
      { id: 'done-1', name: 'Demo', items: [], status: 'confirmed', cancelled: false },
    ]),
  );
  assert.equal(app.run("adminSetBookingStatus('done-1','completed')"), true);
  assert.equal(app.run("adminSetBookingStatus('done-1','cancelled')"), false);
  app.run("adminTab='bookings';adminStatus='pending';renderAdmin()");
  assert.match(app.node('#adminContent').innerHTML, /No booking requests/);
  app.run("adminStatus='completed';renderAdmin()");
  assert.match(app.node('#adminContent').innerHTML, /done-1/);
});

test('all categories open their own options and preserve mixed-option carts', () => {
  const app = setup();
  assert.equal(app.node('#resultCount').textContent, '7 categories');
  const categories = app.run('categories.slice(1).map(([name])=>name)');
  for (const category of categories) {
    app.click('#serviceGrid', { '[data-category]': { dataset: { category } } });
    const options = app.run('services.filter(s=>s.category===' + JSON.stringify(category) + ')');
    assert.ok(options.length >= 4);
    for (const option of options)
      assert.ok(app.node('#serviceGrid').innerHTML.includes('data-add="' + option.id + '"'));
    assert.equal(
      (app.node('#serviceGrid').innerHTML.match(/data-add=/g) || []).length,
      options.length,
    );
    app.click('#serviceGrid', { '[data-add]': { dataset: { add: options[1].id } } });
    app.click('#categories', { '[data-category]': { dataset: { category: 'All services' } } });
    assert.doesNotMatch(app.node('#serviceGrid').innerHTML, /data-add=/);
  }
  assert.equal(Object.keys(JSON.parse(app.storage.get('womenclub-cart'))).length, 7);
  assert.equal(setup(app.storage).run('total()'), app.run('total()'));
  app.node('#search').value = 'ROOT COLOUR';
  app.node('#search').listeners.input();
  assert.equal(app.node('#resultCount').textContent, '1 category');
  app.click('#serviceGrid', { '[data-category]': { dataset: { category: 'Hair care' } } });
  assert.equal(app.node('#search').value, '');
  assert.match(app.node('#serviceGrid').innerHTML, /Root colour touch-up/);
});

test('every service has its own related image and homepage shortcuts open the correct category', () => {
  const app = setup();
  const images = app.run('services.map(s=>serviceImage(s))');
  assert.equal(images.length, 35);
  assert.equal(new Set(images).size, 35);
  assert.ok(
    images.every((url) => url.startsWith('https://') || url.startsWith('/assets/images/services/')),
  );
  for (const category of ['Makeup', 'Facials & skin', 'Bridal']) {
    app.click('#beautyHome', { '[data-explore]': { dataset: { explore: category } } });
    assert.equal(app.run('selected'), category);
    const ids = app.run(
      'services.filter(s=>s.category===' + JSON.stringify(category) + ').map(s=>s.id)',
    );
    for (const id of ids)
      assert.ok(app.node('#serviceGrid').innerHTML.includes('data-service-photo="' + id + '"'));
  }
  const fallback = app.run('servicePhotos["skin-threading"][1]');
  const credit = { href: '' };
  const img = {
    dataset: { servicePhoto: 'skin-threading' },
    parentElement: { querySelector: () => credit, classList: { add() {} } },
  };
  app.node('#serviceGrid').listeners.error({ target: img });
  assert.equal(img.src, fallback.url);
  assert.equal(credit.href, fallback.source);
});
