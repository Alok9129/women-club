import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../marketplace.js', import.meta.url), 'utf8');
const functions = source.slice(
  source.indexOf('function dashboardLayout()'),
  source.indexOf('function bookingCard('),
);
function setup(role, tab = 'bookings') {
  const nodes = new Map(),
    classes = new Set(),
    urls = [];
  const context = {
    user: role ? { name: 'Test user', role } : null,
    tab,
    page: 1,
    dashboardFilters: {},
    poll: null,
    location: { pathname: '/dashboard' },
    history: { pushState: (_state, _title, url) => urls.push(url) },
    document: {
      body: {
        classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) },
      },
    },
    $: (selector) => {
      if (!nodes.has(selector)) nodes.set(selector, {});
      return nodes.get(selector);
    },
    api: async () => ({ offers: [] }),
    esc: String,
    empty: (title, body) => title + body,
    workspace: () => {},
    renderDashboardTab: async () => {},
    setInterval: () => 1,
    auth: () => {
      context.authOpened = true;
    },
    URLSearchParams,
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  return { context, nodes, classes, urls };
}
test('dashboard sections use distinct same-tab links for each account role', async () => {
  for (const [role, sections] of Object.entries({
    customer: ['bookings', 'addresses', 'notifications', 'support'],
    artist: ['bookings', 'offers', 'profile', 'services', 'calendar', 'notifications', 'support'],
    owner: ['bookings', 'offers', 'parlour', 'calendar', 'notifications', 'support'],
    admin: ['bookings', 'admin', 'notifications', 'support'],
  })) {
    const { context, nodes, classes } = setup(role, sections[1]);
    await context.showDashboard();
    const html = nodes.get('#workspace').innerHTML;
    assert.ok(classes.has('dashboard-page'));
    for (const section of sections) assert.ok(html.includes(`href="/dashboard?tab=${section}"`));
    assert.ok(html.includes(`href="/dashboard?tab=${sections[1]}" aria-current="page"`));
    assert.doesNotMatch(html, /target="_blank"/);
  }
});
test('unknown or unauthorized dashboard section falls back to bookings', async () => {
  const { context, nodes } = setup('customer', 'admin');
  await context.showDashboard();
  assert.equal(context.tab, 'bookings');
  assert.doesNotMatch(nodes.get('#workspace').innerHTML, /tab=admin/);
});
test('signed-out dashboard retains a sign-in entry after the dialog is closed', async () => {
  const { context, nodes, classes } = setup(null);
  await context.showDashboard();
  assert.ok(classes.has('dashboard-page'));
  assert.ok(context.authOpened);
  assert.match(nodes.get('#workspace').innerHTML, /accountButtonDashboard/);
});
